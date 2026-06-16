import asyncHandler from 'express-async-handler';
import FeeStructure from '../models/FeeStructure.js';
import Installment from '../models/Installment.js';
import Payment from '../models/Payment.js';
import Student from '../models/Student.js';
import { generateReceiptNo } from '../utils/generateStudentId.js';
import generateReceiptPDF from '../utils/generateReceipt.js';
import { cloudinary } from '../config/cloudinary.js';
import { successResponse, errorResponse, listResponse } from '../utils/apiResponse.js';
import { notifyStudent, notifyAdmins } from '../utils/createNotification.js';

const getStudentFees = asyncHandler(async (req, res) => {
  const studentId = req.user.role === "student" ? req.user.studentRef : req.params.studentId;

  if (!studentId) {
    return errorResponse(res, "Student ID is required", "VALIDATION_ERROR", 400);
  }

  const feeStructure = await FeeStructure.findOne({ studentId }).populate("courseId", "name totalFee");

  if (!feeStructure) {
    return errorResponse(res, "Fee record not found for this student", "NOT_FOUND", 404);
  }

  const installments = await Installment.find({ studentId }).sort("installmentNumber");
  const payments = await Payment.find({ studentId }).sort("-paymentDate");

  return successResponse(res, "Fee data fetched successfully", {
    feeStructure,
    installments,
    payments,
  });
});

const getPendingFees = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  const filter = { status: "Pending" };
  const total = await Installment.countDocuments(filter);

  const installments = await Installment.find(filter)
    .populate({
      path: "studentId",
      select: "name studentId mobile batchId",
      populate: { path: "batchId", select: "name" },
    })
    .sort({ dueDate: 1 })
    .skip(skip)
    .limit(limitNum);

  return listResponse(res, "Pending fees fetched successfully", installments, total, pageNum, limitNum);
});

const getOverdueFees = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  const filter = { status: "Overdue" };
  const total = await Installment.countDocuments(filter);

  const installments = await Installment.find(filter)
    .populate({
      path: "studentId",
      select: "name studentId mobile batchId",
      populate: { path: "batchId", select: "name" },
    })
    .sort({ dueDate: -1 })
    .skip(skip)
    .limit(limitNum);

  const now = new Date();
  const installmentsWithOverdue = installments.map((inst) => {
    const daysOverdue = Math.floor((now - inst.dueDate) / (1000 * 60 * 60 * 24));
    return { ...inst.toObject(), daysOverdue };
  });

  return listResponse(res, "Overdue fees fetched successfully", installmentsWithOverdue, total, pageNum, limitNum);
});

const recordPayment = asyncHandler(async (req, res) => {
  const { studentId, installmentId, amount, paymentDate, paymentMode, referenceNo, notes } = req.body;

  if (!studentId || !installmentId || !amount || !paymentDate || !paymentMode) {
    return errorResponse(res, "studentId, installmentId, amount, paymentDate, and paymentMode are required", "VALIDATION_ERROR", 400);
  }

  if (amount <= 0) {
    return errorResponse(res, "Amount must be greater than zero", "VALIDATION_ERROR", 400);
  }

  const installment = await Installment.findById(installmentId);

  if (!installment) {
    return errorResponse(res, "Installment not found", "NOT_FOUND", 404);
  }

  if (installment.status === "Paid") {
    return errorResponse(res, "This installment is already paid", "VALIDATION_ERROR", 400);
  }

  if (installment.studentId.toString() !== studentId) {
    return errorResponse(res, "Installment does not belong to this student", "VALIDATION_ERROR", 400);
  }

  const receiptNo = await generateReceiptNo();
  const student = await Student.findById(studentId).populate("courseId", "name").select('userId name');

  // Generate and Upload Receipt before starting DB transaction to avoid long-running transactions
  let receiptUrl = "";
  try {
    const pdfBuffer = await generateReceiptPDF({
      receiptNo,
      studentName: student.name,
      studentId: student.studentId,
      courseName: student.courseId?.name || "N/A",
      amount,
      paymentDate: new Date(paymentDate),
      paymentMode,
      referenceNo,
      installmentNumber: installment.installmentNumber,
    });

    const uploadResult = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { folder: "toptel-receipts", resource_type: "raw", format: "pdf", public_id: receiptNo },
          (err, result) => {
            if (err) reject(err);
            else resolve(result);
          }
        )
        .end(pdfBuffer);
    });
    receiptUrl = uploadResult.secure_url;
  } catch (error) {
    console.error("Receipt generation/upload failed (payment still recorded):", error.message);
  }

  let payment;
  try {
    payment = await Payment.create({
      studentId,
      installmentId,
      feeStructureId: installment.feeStructureId,
      amount,
      paymentDate: new Date(paymentDate),
      paymentMode,
      referenceNo,
      receiptNo,
      receiptUrl,
      notes,
      recordedBy: req.user.name,
    });

    await Installment.findByIdAndUpdate(installmentId, { status: "Paid", paidAt: new Date() });

    await FeeStructure.findByIdAndUpdate(installment.feeStructureId, {
      $inc: { amountPaid: amount, amountPending: -amount },
    });

    if (student?.userId) {
      notifyStudent(student.userId, {
        title: 'Payment Received',
        message: `₹${amount} received — Installment #${installment.installmentNumber} marked as Paid`,
        type: 'fee',
        link: '/student/fees',
      }).catch(() => {});
    }
    notifyAdmins({
      title: 'Payment Recorded',
      message: `₹${amount} received from ${student?.name || 'Student'} — Receipt #${receiptNo}`,
      type: 'fee',
      link: `/admin/fees?studentId=${studentId}`,
    }).catch(() => {});

    return successResponse(res, "Payment recorded successfully", { payment, receiptUrl }, 201);
  } catch (err) {
    if (payment) {
      await Payment.findByIdAndDelete(payment._id);
      await Installment.findByIdAndUpdate(installmentId, { status: installment.status });
      await FeeStructure.findByIdAndUpdate(installment.feeStructureId, {
        $inc: { amountPaid: -amount, amountPending: amount },
      });
    }
    throw err;
  }
});

const downloadReceipt = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);

  if (!payment) {
    return errorResponse(res, "Payment not found", "NOT_FOUND", 404);
  }

  if (req.user.role === "student" && payment.studentId.toString() !== req.user.studentRef.toString()) {
    return errorResponse(res, "Access denied", "AUTH_ERROR", 403);
  }

  if (payment.receiptUrl) {
    return successResponse(res, "Receipt fetched successfully", { receiptUrl: payment.receiptUrl });
  }

  const student = await Student.findById(payment.studentId).populate("courseId", "name");
  if (!student) {
    return errorResponse(res, "Student not found for this payment", "NOT_FOUND", 404);
  }

  const installment = await Installment.findById(payment.installmentId);

  try {
    const pdfBuffer = await generateReceiptPDF({
      receiptNo: payment.receiptNo,
      studentName: student.name,
      studentId: student.studentId,
      courseName: student.courseId?.name || "N/A",
      amount: payment.amount,
      paymentDate: payment.paymentDate,
      paymentMode: payment.paymentMode,
      referenceNo: payment.referenceNo,
      installmentNumber: installment ? installment.installmentNumber : null,
    });

    const uploadResult = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { folder: "toptel-receipts", resource_type: "raw", format: "pdf", public_id: payment.receiptNo },
          (err, result) => {
            if (err) reject(err);
            else resolve(result);
          }
        )
        .end(pdfBuffer);
    });

    await Payment.findByIdAndUpdate(payment._id, { receiptUrl: uploadResult.secure_url });

    return successResponse(res, "Receipt fetched successfully", { receiptUrl: uploadResult.secure_url });
  } catch (error) {
    console.error("Receipt generation/upload failed:", error.message);
    return errorResponse(res, "Receipt generation failed. Please try again later.", "RECEIPT_ERROR", 500);
  }
});

const getRevenueStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const year = parseInt(req.query.year) || now.getFullYear();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(year, 0, 1);
  const endOfYear = new Date(year, 11, 31, 23, 59, 59);

  const [revenueToday, revenueThisMonth, revenueThisYear, totalCollected, pendingTotal, overdueTotal, monthlyBreakdown] =
    await Promise.all([
      Payment.aggregate([
        { $match: { paymentDate: { $gte: startOfDay } } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Payment.aggregate([
        { $match: { paymentDate: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Payment.aggregate([
        { $match: { paymentDate: { $gte: startOfYear } } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Payment.aggregate([
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Installment.aggregate([
        { $match: { status: "Pending" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Installment.aggregate([
        { $match: { status: "Overdue" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Payment.aggregate([
        { $match: { paymentDate: { $gte: startOfYear, $lte: endOfYear } } },
        {
          $group: {
            _id: { month: { $month: "$paymentDate" }, year: { $year: "$paymentDate" } },
            total: { $sum: "$amount" },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
        {
          $project: {
            _id: 0,
            month: "$_id.month",
            year: "$_id.year",
            total: 1,
          },
        },
      ]),
    ]);

  return successResponse(res, "Revenue stats fetched", {
    revenueToday: revenueToday[0]?.total || 0,
    revenueThisMonth: revenueThisMonth[0]?.total || 0,
    revenueThisYear: revenueThisYear[0]?.total || 0,
    totalCollected: totalCollected[0]?.total || 0,
    pendingTotal: pendingTotal[0]?.total || 0,
    overdueTotal: overdueTotal[0]?.total || 0,
    monthlyBreakdown,
  });
});

export {
  getStudentFees,
  getPendingFees,
  getOverdueFees,
  recordPayment,
  downloadReceipt,
  getRevenueStats,
};