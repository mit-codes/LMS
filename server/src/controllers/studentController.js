import asyncHandler from 'express-async-handler';
import mongoose from 'mongoose';
import XLSX from 'xlsx';
import { cloudinary } from '../config/cloudinary.js';
import User from '../models/User.js';
import Student from '../models/Student.js';
import Course from '../models/Course.js';
import Batch  from '../models/Batch.js';
import FeeStructure  from '../models/FeeStructure.js';
import Installment  from '../models/Installment.js';
import Payment  from '../models/Payment.js';
import Attendance  from '../models/Attendance.js';
import { generateStudentId, generateAdmissionNo }  from '../utils/generateStudentId.js';
import { successResponse, errorResponse, listResponse }  from '../utils/apiResponse.js';
import { notifyStudent, notifyAdmins } from '../utils/createNotification.js';

const getAllStudents = asyncHandler(async (req, res) => {
  const { status, courseId, batchId, search, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (courseId) filter.courseId = courseId;
  if (batchId) filter.batchId = batchId;

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { studentId: { $regex: search, $options: "i" } },
      { mobile: { $regex: search, $options: "i" } },
    ];
  }

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  const total = await Student.countDocuments(filter);
  const students = await Student.find(filter)
    .select("name studentId photo mobile email status courseId batchId enrollmentDate createdAt")
    .populate("courseId", "name")
    .populate("batchId", "name timing mode")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum);

  return listResponse(res, "Students fetched successfully", students, total, pageNum, limitNum);
});

const getStudentById = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id)
    .populate("courseId")
    .populate({
      path: "batchId",
      populate: { path: "courseId", select: "name" }
    })
    .populate("leadId", "name source")
    .populate("userId", "email lastLogin");

  if (!student) {
    return errorResponse(res, "Student not found", "NOT_FOUND", 404);
  }

  const feeData = await FeeStructure.findOne({ studentId: student._id });
  const installments = await Installment.find({ studentId: student._id }).sort("installmentNumber");

  return successResponse(res, "Student fetched successfully", {
    ...student.toObject(),
    feeData,
    installments,
  });
});

const updateStudent = asyncHandler(async (req, res) => {
  const allowedFields = [
    "name", "dob", "gender", "mobile", "whatsapp", "email", "address",
    "qualification", "institution", "passingYear", "parent", "emergencyContact",
  ];

  const updateData = {};
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) updateData[field] = req.body[field];
  });

  const student = await Student.findByIdAndUpdate(req.params.id, updateData, {
    new: true,
    runValidators: true,
  });

  if (!student) {
    return errorResponse(res, "Student not found", "NOT_FOUND", 404);
  }

  return successResponse(res, "Student updated successfully", student);
});

const reassignStudentBatch = asyncHandler(async (req, res) => {
  const { batchId } = req.body;

  if (!batchId || !mongoose.isValidObjectId(batchId)) {
    return errorResponse(res, "A valid batch ID is required", "VALIDATION_ERROR", 400);
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const student = await Student.findById(req.params.id).session(session);
    if (!student) {
      await session.abortTransaction();
      session.endSession();
      return errorResponse(res, "Student not found", "NOT_FOUND", 404);
    }

    if (student.status === "Dropped") {
      await session.abortTransaction();
      session.endSession();
      return errorResponse(res, "Dropped students cannot be reassigned", "VALIDATION_ERROR", 400);
    }

    if (student.batchId?.toString() === batchId) {
      await session.abortTransaction();
      session.endSession();
      return errorResponse(res, "Student is already assigned to this batch", "VALIDATION_ERROR", 400);
    }

    const targetBatch = await Batch.findById(batchId).session(session);
    if (!targetBatch) {
      await session.abortTransaction();
      session.endSession();
      return errorResponse(res, "Target batch not found", "NOT_FOUND", 404);
    }

    if (targetBatch.courseId.toString() !== student.courseId.toString()) {
      await session.abortTransaction();
      session.endSession();
      return errorResponse(res, "Target batch must belong to the student's course", "VALIDATION_ERROR", 400);
    }

    if (["Completed", "Cancelled"].includes(targetBatch.status)) {
      await session.abortTransaction();
      session.endSession();
      return errorResponse(res, "Students cannot be assigned to a completed or cancelled batch", "VALIDATION_ERROR", 400);
    }

    const reservedBatch = await Batch.findOneAndUpdate(
      { _id: targetBatch._id, enrolledCount: { $lt: targetBatch.maxCapacity } },
      { $inc: { enrolledCount: 1 } },
      { new: true, session },
    );

    if (!reservedBatch) {
      await session.abortTransaction();
      session.endSession();
      return errorResponse(res, "Target batch is full", "VALIDATION_ERROR", 400);
    }

    if (student.batchId) {
      await Batch.findOneAndUpdate(
        { _id: student.batchId, enrolledCount: { $gt: 0 } },
        { $inc: { enrolledCount: -1 } },
        { session },
      );
    }

    student.batchId = targetBatch._id;
    await student.save({ session });

    await session.commitTransaction();
    session.endSession();

    const updatedStudent = await Student.findById(student._id)
      .populate("courseId")
      .populate({
        path: "batchId",
        populate: { path: "courseId", select: "name" },
      })
      .populate("leadId", "name source")
      .populate("userId", "email lastLogin");

    return successResponse(res, "Student batch changed successfully", updatedStudent);
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
});

const changeStudentStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  if (!status || !["Active", "On Hold", "Completed", "Dropped"].includes(status)) {
    return errorResponse(res, "Valid status is required", "VALIDATION_ERROR", 400);
  }

  const student = await Student.findById(req.params.id);

  if (!student) {
    return errorResponse(res, "Student not found", "NOT_FOUND", 404);
  }

  if (status === "Dropped") {
    const batch = await Batch.findById(student.batchId);
    if (batch && batch.enrolledCount > 0) {
      await Batch.findByIdAndUpdate(student.batchId, { $inc: { enrolledCount: -1 } });
    }
    student.completionDate = new Date();
  }

  if (status === "Completed") {
    student.completionDate = new Date();
  }

  student.status = status;
  await student.save();

  if (student.userId) {
      notifyStudent(student.userId, {
        title: 'Status Updated',
        message: `Your status has been changed to "${status}"`,
        type: 'system',
        link: '/student/profile',
      }).catch((err) => console.error('[NOTIFICATION ERROR] Student status update notification failed:', err.message));
    }
    notifyAdmins({
      title: 'Student Status Changed',
      message: `${student.name} (${student.studentId}) status changed to "${status}"`,
      type: 'system',
      link: `/admin/students/${student._id}`,
    }).catch((err) => console.error('[NOTIFICATION ERROR] Admin status change notification failed:', err.message));

  return successResponse(res, "Student status updated successfully", student);
});

const MAX_DOCUMENTS = 5;

const getCloudinaryResourceType = (url) =>
  url?.match(/res\.cloudinary\.com\/[^/]+\/([^/]+)\//)?.[1] || "image";

const uploadStudentDocument = asyncHandler(async (req, res) => {
  if (!req.file) {
    return errorResponse(res, "No file uploaded", "VALIDATION_ERROR", 400);
  }

  const { docType } = req.body;

  if (!docType) {
    return errorResponse(res, "Document type is required", "VALIDATION_ERROR", 400);
  }

  const student = await Student.findById(req.params.id);

  if (!student) {
    return errorResponse(res, "Student not found", "NOT_FOUND", 404);
  }

  if (student.documents.length >= MAX_DOCUMENTS) {
    return errorResponse(res, `Maximum ${MAX_DOCUMENTS} documents allowed per student`, "VALIDATION_ERROR", 400);
  }

  // Upload to Cloudinary directly from the in-memory buffer — same proven path
  // as fee receipts (feeController.recordPayment). PDFs are raw resources;
  // images are image resources. No orphan can be created before the limit check.
  const isPdf =
    req.file.mimetype === "application/pdf" ||
    req.file.originalname.toLowerCase().endsWith(".pdf");

  let uploadResult;
  try {
    uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "toptel-skill-academy",
          resource_type: isPdf ? "raw" : "image",
        },
        (err, result) => {
          if (err) reject(err);
          else resolve(result);
        }
      );
      stream.end(req.file.buffer);
    });
  } catch (err) {
    console.error("[DOCUMENT UPLOAD ERROR]", err);
    return errorResponse(
      res,
      err?.error?.message || err?.message || "Failed to upload document to Cloudinary",
      "CLOUDINARY_ERROR",
      502
    );
  }

  student.documents.push({
    docType,
    originalName: req.file.originalname,
    publicId: uploadResult.public_id,
    url: uploadResult.secure_url,
    uploadedAt: new Date(),
  });

  await student.save();

  return successResponse(res, "Document uploaded successfully", student.documents);
});

const deleteStudentDocument = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);

  if (!student) {
    return errorResponse(res, "Student not found", "NOT_FOUND", 404);
  }

  const doc = student.documents.id(req.params.docId);

  if (!doc) {
    return errorResponse(res, "Document not found", "NOT_FOUND", 404);
  }

  // Move the file from the main folder to the deleted-docs folder (soft delete)
  if (doc.publicId) {
    try {
      const basename = doc.publicId.split("/").pop();
      await cloudinary.uploader.rename(
        doc.publicId,
        `toptel-skill-academy/deleted-docs/${basename}`,
        { resource_type: getCloudinaryResourceType(doc.url) }
      );
    } catch (err) {
      return errorResponse(
        res,
        err?.error?.message || err?.message || "Failed to move document to deleted folder",
        "CLOUDINARY_ERROR",
        500
      );
    }
  }

  student.documents.pull(req.params.docId);
  await student.save();

  return successResponse(res, "Document deleted successfully", student.documents);
});

const uploadStudentPhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    return errorResponse(res, "No file uploaded", "VALIDATION_ERROR", 400);
  }

  const student = await Student.findById(req.params.id);

  if (!student) {
    return errorResponse(res, "Student not found", "NOT_FOUND", 404);
  }

  student.photo = req.file.path;
  await student.save();

  if (student.userId) {
    await User.findByIdAndUpdate(student.userId, { photo: req.file.path });
  }

  return successResponse(res, "Photo uploaded successfully", { photo: student.photo });
});

const getStudentAttendanceSummary = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);

  if (!student) {
    return errorResponse(res, "Student not found", "NOT_FOUND", 404);
  }

  const stats = await Attendance.aggregate([
    { $match: { "records.studentId": student._id } },
    { $unwind: "$records" },
    { $match: { "records.studentId": student._id } },
    {
      $group: {
        _id: null,
        totalSessions: { $sum: 1 },
        presentCount: { $sum: { $cond: [{ $eq: ["$records.status", "Present"] }, 1, 0] } },
        absentCount: { $sum: { $cond: [{ $eq: ["$records.status", "Absent"] }, 1, 0] } },
        lateCount: { $sum: { $cond: [{ $eq: ["$records.status", "Late"] }, 1, 0] } },
      },
    },
  ]);

  const summary = stats[0] || { totalSessions: 0, presentCount: 0, absentCount: 0, lateCount: 0 };
  const percentage = summary.totalSessions > 0 
    ? Math.round(((summary.presentCount + summary.lateCount) / summary.totalSessions) * 100) 
    : 0;

  // Monthly breakdown for last 6 months
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const monthlyStats = await Attendance.aggregate([
    { 
      $match: { 
        "records.studentId": student._id,
        date: { $gte: sixMonthsAgo }
      } 
    },
    { $unwind: "$records" },
    { $match: { "records.studentId": student._id } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$date" } },
        total: { $sum: 1 },
        present: { $sum: { $cond: [{ $in: ["$records.status", ["Present", "Late"]] }, 1, 0] } },
      },
    },
    { $sort: { "_id": 1 } },
    {
      $project: {
        _id: 0,
        month: "$_id",
        total: 1,
        present: 1,
        percentage: { $round: [{ $multiply: [{ $divide: ["$present", "$total"] }, 100] }, 0] },
      },
    },
  ]);

  return successResponse(res, "Attendance summary fetched", {
    ...summary,
    percentage,
    monthly: monthlyStats,
  });
});

const getMyProfile = asyncHandler(async (req, res) => {
  if (!req.user.studentRef) {
    return errorResponse(res, "No student profile found", "NOT_FOUND", 404);
  }

  const student = await Student.findById(req.user.studentRef)
    .populate("courseId", "name category description duration totalFee")
    .populate("batchId", "name timing days mode startDate endDate");

  if (!student) {
    return errorResponse(res, "Student not found", "NOT_FOUND", 404);
  }

  const studentObj = student.toObject();
  delete studentObj.documents;

  return successResponse(res, "Profile fetched successfully", studentObj);
});

const getMyAttendance = asyncHandler(async (req, res) => {
  if (!req.user.studentRef) {
    return errorResponse(res, "No student profile found", "NOT_FOUND", 404);
  }

  const student = await Student.findById(req.user.studentRef);

  if (!student) {
    return errorResponse(res, "Student not found", "NOT_FOUND", 404);
  }

  const now = new Date();
  const month = parseInt(req.query.month) || now.getMonth() + 1;
  const year = parseInt(req.query.year) || now.getFullYear();

  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59);

  const sessions = await Attendance.find({
    "records.studentId": student._id,
    date: { $gte: startDate, $lte: endDate },
  }).sort("date");

  const calendar = sessions.map((session) => {
    const record = session.records.find((r) => r.studentId.toString() === student._id.toString());
    return {
      date: session.date,
      status: record ? record.status : "N/A",
      topic: record?.topic || session.topic || null,
      conceptId: record?.conceptId || session.conceptId || null,
    };
  });

  const total = calendar.length;
  const present = calendar.filter((c) => c.status === "Present").length;
  const absent = calendar.filter((c) => c.status === "Absent").length;
  const late = calendar.filter((c) => c.status === "Late").length;
  const percentage = total > 0 ? parseFloat(((present + late) / total * 100).toFixed(1)) : 0;

  // Fetch batch schedule for "No Class" day highlighting in the calendar
  let batchDays = [];
  try {
    const batch = await Batch.findById(student.batchId).select("days").lean();
    if (batch && batch.days) {
      batchDays = batch.days;
    }
  } catch (_) {
    // Gracefully degrade to empty batchDays if batch not found
  }

  return successResponse(res, "Attendance fetched successfully", {
    month,
    year,
    calendar,
    batchDays,
    stats: { total, present, absent, late, percentage },
  });
});

const getMyFees = asyncHandler(async (req, res) => {
  if (!req.user.studentRef) {
    return errorResponse(res, "No student profile found", "NOT_FOUND", 404);
  }

  const feeStructure = await FeeStructure.findOne({ studentId: req.user.studentRef });
  const installments = await Installment.find({ studentId: req.user.studentRef }).sort("installmentNumber");
  const payments = await Payment.find({ studentId: req.user.studentRef }).sort("-paymentDate");

  return successResponse(res, "Fee data fetched successfully", {
    feeStructure,
    installments,
    payments,
  });
});

const getMyBatch = asyncHandler(async (req, res) => {
  if (!req.user.studentRef) {
    return errorResponse(res, "No student profile found", "NOT_FOUND", 404);
  }

  const student = await Student.findById(req.user.studentRef)
    .populate({
      path: "batchId",
      populate: { path: "facultyIds", select: "name email mobile photo courses skills" },
    })
    .populate("courseId", "name description duration concepts");

  if (!student) {
    return errorResponse(res, "Student not found", "NOT_FOUND", 404);
  }

  return successResponse(res, "Batch info fetched successfully", {
    batch: student.batchId,
    course: student.courseId,
  });
});

const getDashboardStats = asyncHandler(async (req, res) => {
  if (!req.user.studentRef) {
    return errorResponse(res, "No student profile found", "NOT_FOUND", 404);
  }

  const student = await Student.findById(req.user.studentRef).populate("batchId", "name timing days mode");

  if (!student) {
    return errorResponse(res, "Student not found", "NOT_FOUND", 404);
  }

  // Match attendance module's pattern: use find (not aggregate) for reliable ObjectId casting
  const attendanceDocs = await Attendance.find({ batchId: student.batchId._id || student.batchId });

  let totalSessions = 0, presentCount = 0;
  for (const doc of attendanceDocs) {
    const record = doc.records.find(
      (r) => r.studentId.toString() === student._id.toString()
    );
    if (record) {
      totalSessions++;
      if (record.status === "Present" || record.status === "Late") presentCount++;
    }
  }

  const attendancePercentage = totalSessions > 0 ? Math.round((presentCount / totalSessions) * 100) : 0;

  const feeData = await FeeStructure.findOne({ studentId: student._id });
  const pendingFee = feeData ? feeData.amountPending : 0;

  const nextInstallment = await Installment.findOne({
    studentId: student._id,
    status: "Pending",
  }).sort("dueDate");

  return successResponse(res, "Dashboard stats fetched", {
    student: { name: student.name, studentId: student.studentId, status: student.status },
    attendance: { totalSessions, presentCount, percentage: attendancePercentage },
    fees: { pendingFee, totalFee: feeData?.netPayable || 0, amountPaid: feeData?.amountPaid || 0 },
    nextInstallment: nextInstallment
      ? { installmentNumber: nextInstallment.installmentNumber, amount: nextInstallment.amount, dueDate: nextInstallment.dueDate }
      : null,
    batch: student.batchId,
  });
});

const createStudent = asyncHandler(async (req, res) => {
  const {
    name, dob, gender, mobile, whatsapp, email, address,
    qualification, institution, passingYear,
    parent, emergencyContact,
    courseId, batchId,
    totalFee, registrationFee, discount, discountReason, scholarship, netPayable,
    installmentPlan,
  } = req.body;

  if (!name || !mobile || !email || !courseId || !batchId || !totalFee || !netPayable) {
    return errorResponse(res, "Name, mobile, email, course, batch, total fee, and net payable are required", "VALIDATION_ERROR", 400);
  }

  if (!installmentPlan || installmentPlan.length < 1) {
    return errorResponse(res, "At least one installment is required", "VALIDATION_ERROR", 400);
  }

  const existingStudent = await Student.findOne({ mobile });
  if (existingStudent) {
    return errorResponse(res, "A student with this mobile number already exists", "DUPLICATE", 400);
  }

  const existingUser = await User.findOne({ email: email?.toLowerCase() });
  if (existingUser) {
    return errorResponse(res, "A user with this email already exists", "DUPLICATE", 400);
  }

  const course = await Course.findById(courseId);
  if (!course || course.status !== "Active") {
    return errorResponse(res, "Invalid or inactive course", "VALIDATION_ERROR", 400);
  }

  const batch = await Batch.findById(batchId);
  if (!batch) {
    return errorResponse(res, "Invalid batch", "VALIDATION_ERROR", 400);
  }

  if (batch.courseId.toString() !== courseId) {
    return errorResponse(res, "Batch does not belong to selected course", "VALIDATION_ERROR", 400);
  }

  if (batch.enrolledCount >= batch.maxCapacity) {
    return errorResponse(res, "Selected batch is full", "VALIDATION_ERROR", 400);
  }

  const installmentTotal = installmentPlan.reduce((sum, inst) => sum + inst.amount, 0);
  if (Math.abs(installmentTotal - netPayable) > 1) {
    return errorResponse(res, "Installment amounts must equal net payable amount", "VALIDATION_ERROR", 400);
  }

  const newStudentId = await generateStudentId();
    const newAdmissionNo = await generateAdmissionNo();
    const studentName = name.trim();
    const defaultPassword = `${studentName.replace(/\s+/g, '')}@123`;

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      let newUser = await User.create([{
        name: studentName,
        email: email || `${newStudentId.toLowerCase()}@toptel.com`,
        password: defaultPassword,
        role: "student",
      }], { session });

      newUser = newUser[0];

      let newStudent = await Student.create([{
        studentId: newStudentId,
        admissionNumber: newAdmissionNo,
        userId: newUser._id,
        name: studentName, dob, gender, mobile, whatsapp, email,
        address, qualification, institution, passingYear,
        parent, emergencyContact,
        courseId, batchId,
        enrollmentDate: new Date(),
        status: "Active",
      }], { session });

      newStudent = newStudent[0];

      await User.findByIdAndUpdate(newUser._id, { studentRef: newStudent._id }, { session });

      let newFeeStructure = await FeeStructure.create([{
        studentId: newStudent._id,
        courseId,
        totalFee,
        registrationFee: registrationFee || 0,
        discount: discount || 0,
        discountReason,
        scholarship: scholarship || 0,
        netPayable,
        amountPaid: 0,
        amountPending: netPayable,
        totalInstallments: installmentPlan.length,
      }], { session });

      newFeeStructure = newFeeStructure[0];

      const installmentDocs = installmentPlan.map((inst) => ({
        feeStructureId: newFeeStructure._id,
        studentId: newStudent._id,
        installmentNumber: inst.installmentNumber,
        amount: inst.amount,
        dueDate: inst.dueDate,
        status: "Pending",
      }));
      await Installment.insertMany(installmentDocs, { session });

      await Batch.findByIdAndUpdate(batchId, { $inc: { enrolledCount: 1 } }, { session });
      let batchIncremented = true;

      console.log(`[ADMISSION] ${studentName} (${newStudentId}) - Email: ${newUser.email}`);

      await session.commitTransaction();
      session.endSession();

      return successResponse(
        res,
        "Student admitted successfully",
        {
          student: { _id: newStudent._id, studentId: newStudentId, admissionNumber: newAdmissionNo, name: studentName },
          loginCredentials: {
            email: newUser.email,
            password: defaultPassword,
            note: "Share this with student — they should change on first login",
          },
        },
        201
      );
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw err;
    }
});

export {
  getAllStudents,
  getStudentById,
  createStudent,
  reassignStudentBatch,
  updateStudent,
  changeStudentStatus,
  uploadStudentDocument,
  deleteStudentDocument,
  uploadStudentPhoto,
  getStudentAttendanceSummary,
  getMyProfile,
  getMyAttendance,
  getMyFees,
  getMyBatch,
  getDashboardStats,
};