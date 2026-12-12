import asyncHandler from 'express-async-handler';
import mongoose from 'mongoose';
import XLSX from 'xlsx';
import Lead from '../models/Lead.js';
import User from '../models/User.js';
import Student from '../models/Student.js';
import Course from '../models/Course.js';
import Batch from '../models/Batch.js';
import FeeStructure from '../models/FeeStructure.js';
import Installment from '../models/Installment.js';
import { generateStudentId, generateAdmissionNo } from '../utils/generateStudentId.js';
import { successResponse, errorResponse, listResponse } from '../utils/apiResponse.js';
import { parseCsvToObjects, generateCsv, escapeCsvValue } from '../utils/csv.js';
import { notifyAdmins } from '../utils/createNotification.js';

const MAX_IMPORT_ROWS = 5000;
const DANGEROUS_ROW_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const getAllLeads = asyncHandler(async (req, res) => {
  const { status, source, courseInterested, isConverted, search, dateFrom, dateTo, page = 1, limit = 20 } = req.query;
  const filter = { status: { $ne: "Deleted" } };

  if (status) filter.status = status;
  if (source) filter.source = source;
  if (courseInterested) filter.courseInterested = courseInterested;
  if (isConverted !== undefined) filter.isConverted = isConverted === "true";

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { mobile: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { whatsapp: { $regex: search, $options: "i" } },
    ];
  }

  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
    if (dateTo) filter.createdAt.$lte = new Date(dateTo);
  }

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  const total = await Lead.countDocuments(filter);
  const leads = await Lead.find(filter)
    .populate("courseInterested", "name")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum);

  return listResponse(res, "Leads fetched successfully", leads, total, pageNum, limitNum);
});

const getLeadById = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id)
    .populate("courseInterested", "name totalFee")
    .populate("convertedStudentId", "name studentId");

  if (!lead || lead.status === "Deleted") {
    return errorResponse(res, "Lead not found", "NOT_FOUND", 404);
  }

  return successResponse(res, "Lead fetched successfully", lead);
});

const OPTIONAL_LEAD_TEXT_FIELDS = [
  'whatsapp', 'email', 'gender', 'education', 'city',
  'courseInterested', 'assignedCounselor', 'notes',
];

const trimValue = (value) => (typeof value === 'string' ? value.trim() : value);

const createLead = asyncHandler(async (req, res) => {
  const name = trimValue(req.body.name);
  const mobile = trimValue(req.body.mobile);
  const source = trimValue(req.body.source);
  const courseInterested = trimValue(req.body.courseInterested);

  if (!name || !mobile || !source) {
    return errorResponse(res, "Name, mobile, and source are required", "VALIDATION_ERROR", 400);
  }

  if (courseInterested) {
    if (!mongoose.isValidObjectId(courseInterested)) {
      return errorResponse(res, "Invalid course selected", "VALIDATION_ERROR", 400);
    }
    const course = await Course.findById(courseInterested);
    if (!course || course.status === "Archived") {
      return errorResponse(res, "Invalid course selected", "VALIDATION_ERROR", 400);
    }
  }

  // Check if mobile already exists in unconverted leads
  const existingLead = await Lead.findOne({ mobile, isConverted: false, status: { $ne: "Deleted" } });
  if (existingLead) {
    return errorResponse(res, "A lead with this mobile number already exists", "DUPLICATE", 400);
  }

  // Check if mobile already exists in students
  const existingStudent = await Student.findOne({ mobile });
  if (existingStudent) {
    return errorResponse(res, "A student with this mobile number already exists", "DUPLICATE", 400);
  }

  const leadData = { name, mobile, source };
  OPTIONAL_LEAD_TEXT_FIELDS.forEach((field) => {
    const value = trimValue(req.body[field]);
    if (value !== undefined && value !== '') {
      leadData[field] = value;
    }
  });
  if (req.body.status !== undefined) leadData.status = req.body.status;

  const lead = await Lead.create(leadData);

  notifyAdmins({
    title: 'New Inquiry',
    message: `New inquiry from ${lead.name} (${lead.mobile}) — Source: ${lead.source}`,
    type: 'followup',
    link: `/admin/crm/${lead._id}`,
  }).catch((err) => console.error('[NOTIFICATION ERROR] New inquiry notification failed:', err.message));

  return successResponse(res, "Lead created successfully", lead, 201);
});

const updateLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id);

  if (!lead || lead.status === "Deleted") {
    return errorResponse(res, "Lead not found", "NOT_FOUND", 404);
  }

  const allowedFields = [
    'name', 'mobile', 'whatsapp', 'email', 'gender', 'education', 'city',
    'courseInterested', 'source', 'status', 'assignedCounselor', 'notes',
  ];

  // Empty values for optional fields mean "clear this field" — use $unset so
  // Mongoose does not try to cast "" to an ObjectId/enum.
  const optionalTextFields = new Set([
    'whatsapp', 'email', 'gender', 'education', 'city',
    'courseInterested', 'assignedCounselor', 'notes',
  ]);

  const setData = {};
  const unsetData = {};

  for (const field of allowedFields) {
    if (req.body[field] === undefined) continue;

    const value = trimValue(req.body[field]);

    if (optionalTextFields.has(field) && value === '') {
      unsetData[field] = 1;
      continue;
    }

    if (field === 'name' && value === '') {
      return errorResponse(res, "Name cannot be empty", "VALIDATION_ERROR", 400);
    }
    if (field === 'mobile' && value === '') {
      return errorResponse(res, "Mobile cannot be empty", "VALIDATION_ERROR", 400);
    }
    if (field === 'source' && value === '') {
      return errorResponse(res, "Source cannot be empty", "VALIDATION_ERROR", 400);
    }
    if (field === 'status' && value === '') {
      continue;
    }

    setData[field] = value;
  }

  if (setData.mobile && setData.mobile !== lead.mobile) {
    const existingLead = await Lead.findOne({
      _id: { $ne: lead._id },
      mobile: setData.mobile,
      isConverted: false,
      status: { $ne: "Deleted" },
    });
    if (existingLead) {
      return errorResponse(res, "A lead with this mobile number already exists", "DUPLICATE", 400);
    }

    const existingStudent = await Student.findOne({ mobile: setData.mobile });
    if (existingStudent) {
      return errorResponse(res, "A student with this mobile number already exists", "DUPLICATE", 400);
    }
  }

  if (setData.courseInterested) {
    if (!mongoose.isValidObjectId(setData.courseInterested)) {
      return errorResponse(res, "Invalid course selected", "VALIDATION_ERROR", 400);
    }
    const course = await Course.findById(setData.courseInterested);
    if (!course || course.status === "Archived") {
      return errorResponse(res, "Invalid course selected", "VALIDATION_ERROR", 400);
    }
  }

  if (setData.email) {
    setData.email = setData.email.toLowerCase();
  }

  const update = {};
  if (Object.keys(setData).length > 0) update.$set = setData;
  if (Object.keys(unsetData).length > 0) update.$unset = unsetData;

  if (Object.keys(update).length === 0) {
    return successResponse(res, "No changes to update", lead);
  }

  const updatedLead = await Lead.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true,
  });

  if (!updatedLead || updatedLead.status === "Deleted") {
    return errorResponse(res, "Lead not found", "NOT_FOUND", 404);
  }

  return successResponse(res, "Lead updated successfully", updatedLead);
});

const addFollowUp = asyncHandler(async (req, res) => {
  const { date, notes, nextAction, conductedBy } = req.body;

  if (!date || !notes) {
    return errorResponse(res, "Date and notes are required", "VALIDATION_ERROR", 400);
  }

  const lead = await Lead.findById(req.params.id);

  if (!lead || lead.status === "Deleted") {
    return errorResponse(res, "Lead not found", "NOT_FOUND", 404);
  }

  if (lead.isConverted) {
    return errorResponse(res, "Cannot add follow-up to a converted lead", "VALIDATION_ERROR", 400);
  }

  lead.followUps.push({ date, notes, nextAction, conductedBy });

  if (nextAction) {
    if (nextAction.toLowerCase().includes("follow")) {
      lead.status = "Follow-up Pending";
    } else if (nextAction.toLowerCase().includes("demo")) {
      lead.status = "Demo Scheduled";
    } else if (nextAction.toLowerCase().includes("interested")) {
      lead.status = "Interested";
    }
  }

  await lead.save();

  return successResponse(res, "Follow-up added successfully", lead);
});

const schedulDemo = asyncHandler(async (req, res) => {
  const { scheduledDate, scheduledTime, mode } = req.body;

  if (!scheduledDate || !scheduledTime || !mode) {
    return errorResponse(res, "Scheduled date, time, and mode are required", "VALIDATION_ERROR", 400);
  }

  const lead = await Lead.findById(req.params.id);

  if (!lead || lead.status === "Deleted") {
    return errorResponse(res, "Lead not found", "NOT_FOUND", 404);
  }

  lead.demo = { scheduledDate, scheduledTime, mode, attended: false };
  lead.status = "Demo Scheduled";

  await lead.save();

  notifyAdmins({
    title: 'Demo Scheduled',
    message: `Demo scheduled for ${lead.name} on ${new Date(scheduledDate).toLocaleDateString('en-IN')} at ${scheduledTime} (${mode})`,
    type: 'demo',
    link: `/admin/crm/${lead._id}`,
  }).catch((err) => console.error('[NOTIFICATION ERROR] Demo scheduled notification failed:', err.message));

  return successResponse(res, "Demo scheduled successfully", lead);
});

const markDemoAttended = asyncHandler(async (req, res) => {
  const { attended } = req.body;

  const lead = await Lead.findById(req.params.id);

  if (!lead || lead.status === "Deleted") {
    return errorResponse(res, "Lead not found", "NOT_FOUND", 404);
  }

  if (!lead.demo || !lead.demo.scheduledDate) {
    return errorResponse(res, "No demo scheduled for this lead", "VALIDATION_ERROR", 400);
  }

  lead.demo.attended = attended;
  lead.status = attended ? "Demo Attended" : "Contacted";

  await lead.save();

  return successResponse(res, "Demo status updated successfully", lead);
});

const convertLead = asyncHandler(async (req, res) => {
  const {
    name, dob, gender, mobile, whatsapp, email, address,
    qualification, institution, passingYear,
    parent, emergencyContact,
    courseId, batchId,
    totalFee, registrationFee, discount, discountReason, scholarship, netPayable,
    installmentPlan,
  } = req.body;

  const lead = await Lead.findById(req.params.id);
  if (!lead || lead.status === "Deleted") {
    return errorResponse(res, "Lead not found", "NOT_FOUND", 404);
  }
  if (lead.isConverted) {
    return errorResponse(res, "Lead is already converted", "VALIDATION_ERROR", 400);
  }

  const course = await Course.findById(courseId);
  if (!course || course.status !== "Active") {
    return errorResponse(res, "Invalid course", "VALIDATION_ERROR", 400);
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

  if (!installmentPlan || installmentPlan.length < 1) {
    return errorResponse(res, "At least one installment is required", "VALIDATION_ERROR", 400);
  }

  const installmentTotal = installmentPlan.reduce((sum, inst) => sum + inst.amount, 0);
  if (Math.abs(installmentTotal - netPayable) > 1) {
    return errorResponse(res, "Installment amounts must equal net payable amount", "VALIDATION_ERROR", 400);
  }

  const studentMobile = mobile || lead.mobile;
  const studentEmail = email || lead.email;

  if (!studentEmail) {
    return errorResponse(res, "Email is required to convert lead to student", "VALIDATION_ERROR", 400);
  }

  const existingStudent = await Student.findOne({ mobile: studentMobile });
  if (existingStudent) {
    return errorResponse(res, "A student with this mobile number already exists", "VALIDATION_ERROR", 400);
  }

  if (studentEmail) {
    const existingUser = await User.findOne({ email: studentEmail.toLowerCase() });
    if (existingUser) {
      return errorResponse(res, "A user with this email already exists", "VALIDATION_ERROR", 400);
    }
    const existingStudentByEmail = await Student.findOne({ email: studentEmail.toLowerCase() });
    if (existingStudentByEmail) {
      return errorResponse(res, "A student with this email already exists", "VALIDATION_ERROR", 400);
    }
  }

  const newStudentId = await generateStudentId();
  const newAdmissionNo = await generateAdmissionNo();
  const studentName = (name || lead.name).trim();
  const defaultPassword = `${studentName.replace(/\s+/g, '')}@123`;

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    let newUser = await User.create([{
      name: studentName,
      email: studentEmail ? studentEmail.toLowerCase() : `${newStudentId.toLowerCase()}@toptel.com`,
      password: defaultPassword,
      role: "student",
    }], { session });

    newUser = newUser[0];

    let newStudent = await Student.create([{
      studentId: newStudentId,
      admissionNumber: newAdmissionNo,
      userId: newUser._id,
      leadId: lead._id,
      name: studentName, dob, gender, mobile: studentMobile, whatsapp, email: studentEmail ? studentEmail.toLowerCase() : undefined,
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

    await Lead.findByIdAndUpdate(req.params.id, {
      isConverted: true,
      convertedAt: new Date(),
      convertedStudentId: newStudent._id,
      status: "Converted",
    }, { session });

    console.log(`[CONVERSION] ${studentName} (${newStudentId}) - Email: ${newUser.email}`);

    notifyAdmins({
      title: 'Lead Converted',
      message: `${studentName} (${newStudentId}) converted from lead to student`,
      type: 'admission',
      link: `/admin/students/${newStudent._id}`,
    }).catch((err) => console.error('[NOTIFICATION ERROR] Lead conversion notification failed:', err.message));

    await session.commitTransaction();
    session.endSession();

    return successResponse(
      res,
      "Lead converted to admission successfully",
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

const deleteLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findById(req.params.id);

  if (!lead) {
    return errorResponse(res, "Lead not found", "NOT_FOUND", 404);
  }

  if (lead.isConverted) {
    return errorResponse(res, "Cannot delete a converted lead — it is linked to a student record", "VALIDATION_ERROR", 400);
  }

  // Soft Delete
  lead.status = "Deleted";
  await lead.save();

  return successResponse(res, "Lead deleted (archived) successfully");
});

const exportLeads = asyncHandler(async (req, res) => {
  const { status, source, courseInterested, isConverted, search, dateFrom, dateTo } = req.query;
  const filter = { status: { $ne: "Deleted" } };

  if (status) filter.status = status;
  if (source) filter.source = source;
  if (courseInterested) filter.courseInterested = courseInterested;
  if (isConverted !== undefined) filter.isConverted = isConverted === "true";

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { mobile: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { whatsapp: { $regex: search, $options: "i" } },
    ];
  }

  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
    if (dateTo) filter.createdAt.$lte = new Date(dateTo);
  }

  const headers = [
    'name', 'mobile', 'whatsapp', 'email', 'gender', 'education', 'city',
    'courseInterested', 'source', 'status', 'assignedCounselor', 'notes',
    'isConverted', 'createdAt', 'updatedAt'
  ];

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="leads-export-${new Date().toISOString().split('T')[0]}.csv"`);

  const cursor = Lead.find(filter)
    .populate('courseInterested', 'name')
    .sort({ createdAt: -1 })
    .cursor();

  let firstChunk = true;
  for await (const lead of cursor) {
    const courseName = lead.courseInterested?.name || '';
    const row = {
      name: lead.name,
      mobile: lead.mobile,
      whatsapp: lead.whatsapp || '',
      email: lead.email || '',
      gender: lead.gender || '',
      education: lead.education || '',
      city: lead.city || '',
      courseInterested: courseName,
      source: lead.source,
      status: lead.status,
      assignedCounselor: lead.assignedCounselor || '',
      notes: lead.notes || '',
      isConverted: lead.isConverted ? 'Yes' : 'No',
      createdAt: lead.createdAt.toISOString(),
      updatedAt: lead.updatedAt.toISOString(),
    };

    if (firstChunk) {
      res.write(generateCsv([row], headers) + '\r\n');
      firstChunk = false;
    } else {
      res.write(generateCsv([row], headers).split('\r\n').slice(1).join('\r\n') + '\r\n');
    }
  }

  res.end();
});

const importLeads = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) {
    return errorResponse(res, "CSV or Excel file is required", "VALIDATION_ERROR", 400);
  }

  let leadsData = [];
  const originalName = req.file.originalname || '';

  if (/\.xls$/i.test(originalName)) {
    return errorResponse(
      res,
      "Legacy .xls files are not supported. Please save the file as .xlsx or .csv",
      "VALIDATION_ERROR",
      400
    );
  }

  if (/\.xlsx$/i.test(originalName)) {
    // Handle Excel file
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    leadsData = XLSX.utils.sheet_to_json(worksheet);
  } else {
    // Handle CSV file
    const csvString = req.file.buffer.toString('utf-8');
    leadsData = parseCsvToObjects(csvString);
  }

  if (leadsData.length === 0) {
    return errorResponse(res, "File is empty or invalid", "VALIDATION_ERROR", 400);
  }

  if (leadsData.length > MAX_IMPORT_ROWS) {
    return errorResponse(
      res,
      `File exceeds the ${MAX_IMPORT_ROWS}-row limit`,
      "VALIDATION_ERROR",
      400
    );
  }

  // Normalize keys to lowercase for consistent handling. Skip keys that could
  // pollute Object.prototype when assigning into a plain object.
  leadsData = leadsData.map(row => {
    const normalized = {};
    Object.keys(row).forEach(key => {
      const normalizedKey = key.replace(/^\uFEFF/, '').trim().toLowerCase();
      if (DANGEROUS_ROW_KEYS.has(normalizedKey)) return;
      normalized[normalizedKey] = row[key];
    });
    return normalized;
  });

  const validLeads = [];
  const errors = [];
  const seenMobiles = new Set();
  const existingMobiles = new Set(
    (await Lead.find({ mobile: { $in: leadsData.map(row => String(row.mobile ?? '').trim()).filter(Boolean) } })
      .select('mobile')
      .lean())
      .map(lead => lead.mobile)
  );
  const courses = await Course.find({}).select('_id name').lean();
  const coursesByName = new Map(courses.map(course => [course.name.trim().toLowerCase(), course._id]));

  for (let i = 0; i < leadsData.length; i++) {
    const row = leadsData[i];
    const rowNum = i + 2;

    const mobile = String(row.mobile ?? '').trim();
    
    if (!mobile) {
      errors.push(`Row ${rowNum}: Mobile number is required`);
      continue;
    }

    if (seenMobiles.has(mobile)) {
      errors.push(`Row ${rowNum}: Duplicate mobile ${mobile}`);
      continue;
    }
    seenMobiles.add(mobile);

    if (existingMobiles.has(mobile)) {
      errors.push(`Row ${rowNum}: Lead with mobile ${mobile} already exists`);
      continue;
    }

    const courseValue = String(row.courseinterested ?? '').trim();
    let courseInterested;
    if (courseValue) {
      if (mongoose.Types.ObjectId.isValid(courseValue)) {
        courseInterested = courseValue;
      } else {
        courseInterested = coursesByName.get(courseValue.toLowerCase());
        if (!courseInterested) {
          errors.push(`Row ${rowNum}: Course ${courseValue} was not found`);
          continue;
        }
      }
    }

    validLeads.push({
      name: String(row.name ?? '').trim(),
      mobile,
      whatsapp: String(row.whatsapp ?? '').trim(),
      email: String(row.email ?? '').trim().toLowerCase(),
      gender: String(row.gender ?? '').trim() || undefined,
      education: String(row.education ?? '').trim(),
      city: String(row.city ?? '').trim(),
      courseInterested,
      source: String(row.source ?? 'Website').trim(),
      assignedCounselor: String(row.assignedcounselor ?? '').trim(),
      notes: String(row.notes ?? '').trim(),
      status: String(row.status ?? 'New').trim(),
      isConverted: false,
    });
  }

  if (validLeads.length === 0) {
    return errorResponse(res, "No valid leads to import", "VALIDATION_ERROR", 400, { errors });
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const inserted = await Lead.insertMany(validLeads, { session, ordered: false });
    await session.commitTransaction();

    return successResponse(res, `${inserted.length} leads imported successfully`, {
      imported: inserted.length,
      errors: errors.length > 0 ? errors : undefined,
    }, 201);
  } catch (err) {
    await session.abortTransaction();
    if (err.writeErrors) {
      const dupErrors = err.writeErrors.map(e => `Row: Mobile ${e.err.op?.mobile} - ${e.errmsg}`);
      return errorResponse(res, "Some leads failed to import", "IMPORT_ERROR", 400, { errors: [...errors, ...dupErrors] });
    }
    throw err;
  } finally {
    session.endSession();
  }
});

export {
  getAllLeads,
  getLeadById,
  createLead,
  updateLead,
  addFollowUp,
  schedulDemo,
  markDemoAttended,
  convertLead,
  deleteLead,
  exportLeads,
  importLeads,
};
