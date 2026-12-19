import asyncHandler from 'express-async-handler';
import mongoose from 'mongoose';
import FeeStructure from '../models/FeeStructure.js';
import Installment from '../models/Installment.js';
import Payment from '../models/Payment.js';
import Student from '../models/Student.js';
import { generateReceiptNo } from '../utils/generateStudentId.js';
import generateReceiptPDF from '../utils/generateReceipt.js';
import { cloudinary } from '../config/cloudinary.js';
import { uploadBuffer, assertSafeCloudinaryParam } from '../utils/cloudinaryUpload.js';
import { successResponse, errorResponse, listResponse } from '../utils/apiResponse.js';
import { notifyStudent, notifyAdmins } from '../utils/createNotification.js';

const isDeliverableReceiptUrl = (url) => url?.includes('/image/upload/') && url.includes('/s--');
const payableStatuses = ["Pending", "Overdue"];

const findNextPayableInstallment = (studentId) => Installment.findOne({
  studentId,
  status: { $in: payableStatuses },
  amount: { $gt: 0 },
}).sort({ installmentNumber: 1, _id: 1 });

const getSignedReceiptUrl = (uploadResult) => cloudinary.url(uploadResult.public_id, {
  resource_type: 'image',
  type: 'upload',
  secure: true,
  sign_url: true,
  version: uploadResult.version,
  format: 'pdf',
});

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
  // TODO: scope by branchId when multi-branch is implemented
  const { page = 1, limit = 20, search } = req.query;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  const filter = search
    ? { status: { $in: ["Pending", "Overdue"] } }
    : { status: "Pending" };

  // Search filter - search by student name, studentId, mobile
  if (search) {
    const students = await Student.find({
      $or: [
        { name: { $regex: search, $options: "i" } },
        { studentId: { $regex: search, $options: "i" } },
        { mobile: { $regex: search, $options: "i" } },
      ],
    }).select("_id");

    filter.studentId = { $in: students.map(s => s._id) };
  }

  const total = await Installment.countDocuments(filter);

  const installments = await Installment.find(filter)
    .populate({
      path: "studentId",
      select: "name studentId mobile batchId",
      populate: { path: "batchId", select: "name" },
    })
    .sort({ installmentNumber: 1 })
    .skip(skip)
    .limit(limitNum);

  return listResponse(res, "Pending fees fetched successfully", installments, total, pageNum, limitNum);
});

const getOverdueFees = asyncHandler(async (req, res) => {
  // TODO: scope by branchId when multi-branch is implemented
  const { page = 1, limit = 20, search } = req.query;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  const filter = search
    ? { status: { $in: ["Pending", "Overdue"] } }
    : { status: "Overdue" };

  // Search filter - search by student name, studentId, mobile
  if (search) {
    const students = await Student.find({
      $or: [
        { name: { $regex: search, $options: "i" } },
        { studentId: { $regex: search, $options: "i" } },
        { mobile: { $regex: search, $options: "i" } },
      ],
    }).select("_id");

    filter.studentId = { $in: students.map(s => s._id) };
  }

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

  // Sort by daysOverdue descending
  installmentsWithOverdue.sort((a, b) => b.daysOverdue - a.daysOverdue);

  return listResponse(res, "Overdue fees fetched successfully", installmentsWithOverdue, total, pageNum, limitNum);
});

const getNextPayableInstallment = asyncHandler(async (req, res) => {
  const installment = await findNextPayableInstallment(req.params.studentId);
  if (!installment) {
    return errorResponse(res, "This student has no unpaid installments", "NOT_FOUND", 404);
  }

  return successResponse(res, "Next payable installment fetched", installment);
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

  if (installment.status === "Paid" || installment.status === "Waived") {
    return errorResponse(res, `This installment is already ${installment.status}`, "VALIDATION_ERROR", 400);
  }

  if (installment.studentId.toString() !== studentId) {
    return errorResponse(res, "Installment does not belong to this student", "VALIDATION_ERROR", 400);
  }

  const nextPayable = await findNextPayableInstallment(studentId);
  if (!nextPayable) {
    return errorResponse(res, "This student has no unpaid installments", "NOT_FOUND", 404);
  }
  if (!nextPayable._id.equals(installment._id)) {
    return errorResponse(res, `Settle installment #${nextPayable.installmentNumber} first.`, "PAYMENT_OUT_OF_ORDER", 409);
  }

  const receiptNo = await generateReceiptNo();
  const student = await Student.findById(studentId)
    .populate("courseId", "name")
    .select('userId name studentId mobile courseId');

  // Generate and Upload Receipt before starting DB transaction to avoid long-running transactions
  let receiptUrl = "";
  try {
    const pdfBuffer = await generateReceiptPDF({
      receiptNo,
      studentName: student.name,
      mobile: student.mobile,
      studentId: student.studentId,
      courseName: student.courseId?.name || "N/A",
      amount,
      paymentDate: new Date(paymentDate),
      paymentMode,
      referenceNo,
      installmentNumber: installment.installmentNumber,
    });

    const uploadResult = await uploadBuffer(pdfBuffer, {
      folder: "toptel-receipts",
      resource_type: "image",
      public_id: assertSafeCloudinaryParam("public_id", receiptNo),
      format: "pdf",
      type: "upload",
    });
    receiptUrl = getSignedReceiptUrl(uploadResult);
  } catch (error) {
    console.error("Receipt generation/upload failed (payment still recorded):", error?.error?.message || error?.message || error);
  }

  const session = await mongoose.startSession();
  let payment;
  try {
    payment = await session.withTransaction(async () => {
      const payable = await findNextPayableInstallment(studentId).session(session);
      if (!payable?._id.equals(installment._id) || payable.amount !== installment.amount) {
        return null;
      }

      payable.status = "Paid";
      payable.paidAt = new Date();
      payable.paidAmount = amount;
      await payable.save({ session });

      const [recordedPayment] = await Payment.create([{
        studentId,
        installmentId,
        feeStructureId: payable.feeStructureId,
        amount,
        paymentDate: new Date(paymentDate),
        paymentMode,
        referenceNo,
        receiptNo,
        receiptUrl,
        notes,
        recordedBy: req.user.name,
      }], { session });

      const difference = amount - payable.amount;
      if (difference !== 0) {
        const nextInstallment = await Installment.findOne({
          studentId,
          status: "Pending",
          installmentNumber: { $gt: payable.installmentNumber },
        }).sort({ installmentNumber: 1 }).session(session);

        if (nextInstallment) {
          nextInstallment.amount = Math.max(0, nextInstallment.amount - difference);
          await nextInstallment.save({ session });
        }
      }

      await FeeStructure.findByIdAndUpdate(payable.feeStructureId, {
        $inc: { amountPaid: amount, amountPending: -amount },
      }, { session });
      return recordedPayment;
    });
  } finally {
    await session.endSession();
  }

  if (!payment) {
    return errorResponse(res, "This student's payable installment changed. Reopen the payment form to review it.", "PAYMENT_INSTALLMENT_CHANGED", 409);
  }

  if (student?.userId) {
    notifyStudent(student.userId, {
      title: 'Payment Received',
      message: `₹${amount} received — Installment #${installment.installmentNumber} marked as Paid`,
      type: 'fee',
      link: '/student/fees',
    }).catch((err) => console.error('[NOTIFICATION ERROR] Payment notification to student failed:', err.message));
  }
  notifyAdmins({
    title: 'Payment Recorded',
    message: `₹${amount} received from ${student?.name || 'Student'} — Receipt #${receiptNo}`,
    type: 'fee',
    link: `/admin/fees?studentId=${studentId}`,
  }).catch((err) => console.error('[NOTIFICATION ERROR] Payment notification to admins failed:', err.message));

  return successResponse(res, "Payment recorded successfully", { payment, receiptUrl }, 201);
});

const downloadReceipt = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);

  if (!payment) {
    return errorResponse(res, "Payment not found", "NOT_FOUND", 404);
  }

  if (req.user.role === "student" && payment.studentId.toString() !== req.user.studentRef.toString()) {
    return errorResponse(res, "Access denied", "AUTH_ERROR", 403);
  }

  if (req.query.json === "true" && isDeliverableReceiptUrl(payment.receiptUrl)) {
    return successResponse(res, "Receipt fetched successfully", { receiptUrl: payment.receiptUrl, receiptNo: payment.receiptNo });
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
      mobile: student.mobile,
      studentId: student.studentId,
      courseName: student.courseId?.name || "N/A",
      amount: payment.amount,
      paymentDate: payment.paymentDate,
      paymentMode: payment.paymentMode,
      referenceNo: payment.referenceNo,
      installmentNumber: installment ? installment.installmentNumber : null,
    });

    if (!isDeliverableReceiptUrl(payment.receiptUrl)) {
      try {
        const uploadResult = await uploadBuffer(pdfBuffer, {
          folder: "toptel-receipts",
          resource_type: "image",
          public_id: assertSafeCloudinaryParam("public_id", payment.receiptNo),
          format: "pdf",
          type: "upload",
        });
        payment.receiptUrl = getSignedReceiptUrl(uploadResult);
        await payment.save();
      } catch (cloudErr) {
        console.error("Cloudinary receipt upload failed:", cloudErr?.error?.message || cloudErr?.message || cloudErr);
      }
    }

    if (req.query.json === "true") {
      return successResponse(res, "Receipt fetched successfully", { receiptUrl: payment.receiptUrl, receiptNo: payment.receiptNo });
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${payment.receiptNo}.pdf"`);
    return res.send(pdfBuffer);
  } catch (error) {
    console.error("Receipt generation/upload failed:", error?.error?.message || error?.message || error);
    return errorResponse(res, "Receipt generation failed. Please try again later.", "RECEIPT_ERROR", 500);
  }
});

const getRevenueStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const year = parseInt(req.query.year) || now.getFullYear();

  // Support custom date range via dateFrom/dateTo
  const dateFrom = req.query.dateFrom ? new Date(req.query.dateFrom) : null;
  const dateTo = req.query.dateTo ? new Date(req.query.dateTo) : null;

  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(year, 0, 1);
  const endOfYear = new Date(year, 11, 31, 23, 59, 59);

  // Build date filter for revenue queries
  const dateFilter = {};
  if (dateFrom && dateTo) {
    dateFilter.$gte = dateFrom;
    dateFilter.$lte = dateTo;
  } else if (dateFrom) {
    dateFilter.$gte = dateFrom;
  } else if (dateTo) {
    dateFilter.$lte = dateTo;
  }

  const hasCustomDateRange = dateFrom || dateTo;
  const yearStart = hasCustomDateRange ? (dateFrom || startOfYear) : startOfYear;
  const yearEnd = hasCustomDateRange ? (dateTo || endOfYear) : endOfYear;

  // Compute weekly breakdown if single month selected
  const isSingleMonth = hasCustomDateRange && dateFrom && dateTo &&
    new Date(dateFrom).getMonth() === new Date(dateTo).getMonth() &&
    new Date(dateFrom).getFullYear() === new Date(dateTo).getFullYear();

  let weeklyBreakdown = undefined;
  if (isSingleMonth) {
    const monthStart = new Date(dateFrom.getFullYear(), dateFrom.getMonth(), 1);
    const monthEnd = new Date(dateFrom.getFullYear(), dateFrom.getMonth() + 1, 0, 23, 59, 59);
    const weekly = await Payment.aggregate([
      { $match: { paymentDate: { $gte: monthStart, $lte: monthEnd } } },
      {
        $group: {
          _id: { week: { $week: "$paymentDate" }, year: { $year: "$paymentDate" } },
          total: { $sum: "$amount" },
        }
      },
      { $sort: { "_id.year": 1, "_id.week": 1 } },
      {
        $project: {
          _id: 0,
          week: "$_id.week",
          year: "$_id.year",
          total: 1,
        }
      }
    ]);
    weeklyBreakdown = weekly;
  }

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
        { $match: { paymentDate: { $gte: yearStart, $lte: yearEnd } } },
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
        { $match: { paymentDate: { $gte: yearStart, $lte: yearEnd } } },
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
    isSingleMonth,
    weeklyBreakdown,
  });
});

const getRevenueDetailed = asyncHandler(async (req, res) => {
  const { dateFrom, dateTo } = req.query;

  if (!dateFrom || !dateTo) {
    return errorResponse(res, "dateFrom and dateTo are required", "VALIDATION_ERROR", 400);
  }

  const from = new Date(dateFrom);
  const to = new Date(dateTo);
  to.setHours(23, 59, 59, 999);

  const payments = await Payment.aggregate([
    {
      $match: {
        paymentDate: { $gte: from, $lte: to }
      }
    },
    {
      $lookup: {
        from: "students",
        localField: "studentId",
        foreignField: "_id",
        as: "student"
      }
    },
    { $unwind: "$student" },
    {
      $lookup: {
        from: "installments",
        localField: "installmentId",
        foreignField: "_id",
        as: "installment"
      }
    },
    { $unwind: { path: "$installment", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 1,
        paymentDate: 1,
        amount: 1,
        paymentMode: 1,
        receiptNo: 1,
        "student.name": 1,
        "student.studentId": 1,
        "installment.installmentNumber": 1,
      }
    },
    { $sort: { paymentDate: 1 } }
  ]);

  return successResponse(res, "Detailed revenue data fetched", { payments });
});

const waiveInstallment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { waiveAmount } = req.body;

  const installment = await Installment.findById(id);
  if (!installment) {
    return errorResponse(res, "Installment not found", "NOT_FOUND", 404);
  }

  if (installment.status === "Paid") {
    return errorResponse(res, "Cannot waive a paid installment", "VALIDATION_ERROR", 400);
  }

  if (installment.status === "Waived") {
    return errorResponse(res, "Installment is already waived", "VALIDATION_ERROR", 400);
  }

  const isFullWaive = !waiveAmount || waiveAmount >= installment.amount;
  const waiveAmt = isFullWaive ? installment.amount : waiveAmount;

  if (waiveAmt <= 0 || waiveAmt > installment.amount) {
    return errorResponse(res, "Invalid waive amount", "VALIDATION_ERROR", 400);
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    if (isFullWaive) {
      await Installment.findByIdAndUpdate(id, { status: "Waived" }, { session });
    } else {
      await Installment.findByIdAndUpdate(id, { amount: installment.amount - waiveAmt }, { session });
    }

    await FeeStructure.findByIdAndUpdate(installment.feeStructureId, {
      $inc: { amountPending: -waiveAmt, netPayable: -waiveAmt, discount: waiveAmt },
    }, { session });

    await session.commitTransaction();
    session.endSession();

    return successResponse(res, "Installment waived successfully", { installmentId: id, waiveAmount: waiveAmt });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    throw err;
  }
});

const extendInstallmentDueDate = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { newDueDate, reason } = req.body;

  if (!newDueDate) {
    return errorResponse(res, "New due date is required", "VALIDATION_ERROR", 400);
  }

  const extendedDate = new Date(newDueDate);
  if (isNaN(extendedDate.getTime())) {
    return errorResponse(res, "Invalid date format", "VALIDATION_ERROR", 400);
  }

  const now = new Date();
  // Ensure time part is end-of-day or keep exact date
  if (extendedDate <= now) {
    return errorResponse(res, "New due date must be in the future", "VALIDATION_ERROR", 400);
  }

  const installment = await Installment.findById(id);
  if (!installment) {
    return errorResponse(res, "Installment not found", "NOT_FOUND", 404);
  }

  if (installment.status === "Paid" || installment.status === "Waived") {
    return errorResponse(res, `Cannot extend due date for an installment that is already ${installment.status}`, "VALIDATION_ERROR", 400);
  }

  // Set originalDueDate on first extension
  if (!installment.originalDueDate) {
    installment.originalDueDate = installment.dueDate;
  }

  installment.dueDate = extendedDate;
  installment.isExtended = true;
  installment.extendedAt = now;
  installment.extensionReason = reason || "";
  installment.extendedBy = req.user?.name || "Admin";

  // If it was overdue, reset status to Pending since new date is in the future
  if (installment.status === "Overdue") {
    installment.status = "Pending";
  }

  await installment.save();

  // Populate student details to send notification
  const student = await Student.findById(installment.studentId).select("userId name studentId");

  const formattedDate = extendedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  if (student?.userId) {
    notifyStudent(student.userId, {
      title: "Fee Due Date Extended",
      message: `Your due date for Installment #${installment.installmentNumber} (₹${installment.amount}) has been extended to ${formattedDate}.${reason ? ` Reason: ${reason}` : ""}`,
      type: "fee",
      link: "/student/fees",
    }).catch((err) => console.error("[NOTIFICATION ERROR] Extension student notification failed:", err.message));
  }

  notifyAdmins({
    title: "Fee Due Date Extended",
    message: `Due date for ${student?.name || "Student"} (Installment #${installment.installmentNumber}) extended to ${formattedDate}`,
    type: "fee",
    link: `/admin/fees?search=${encodeURIComponent(student?.name || "")}`,
  }).catch((err) => console.error("[NOTIFICATION ERROR] Extension admin notification failed:", err.message));

  return successResponse(res, "Fee due date extended successfully", { installment });
});

export {
  getStudentFees,
  getPendingFees,
  getOverdueFees,
  getNextPayableInstallment,
  recordPayment,
  waiveInstallment,
  extendInstallmentDueDate,
  downloadReceipt,
  getRevenueStats,
  getRevenueDetailed,
};
