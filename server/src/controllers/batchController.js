import asyncHandler  from 'express-async-handler';
import Batch  from '../models/Batch.js';
import Course  from '../models/Course.js';
import Student  from '../models/Student.js';
import Faculty  from '../models/Faculty.js';
import Attendance from '../models/Attendance.js';
import { successResponse, errorResponse, listResponse }  from '../utils/apiResponse.js';

const validateFacultySkillConflict = async (facultyIds) => {
  if (!facultyIds || facultyIds.length < 2) return null;

  const faculty = await Faculty.find({ _id: { $in: facultyIds } }).select('name skills');
  const skillMap = {};

  for (const f of faculty) {
    for (const skill of (f.skills || [])) {
      const lower = skill.toLowerCase();
      if (!skillMap[lower]) skillMap[lower] = [];
      skillMap[lower].push(f.name);
    }
  }

  const conflicts = Object.entries(skillMap)
    .filter(([, names]) => names.length > 1)
    .map(([skill, names]) => `"${skill}" is shared by ${names.join(' & ')}`);

  return conflicts.length > 0 ? conflicts : null;
};

const getAllBatches = asyncHandler(async (req, res) => {
  const { courseId, status, facultyId } = req.query;
  const filter = {};

  if (courseId) filter.courseId = courseId;
  if (status) filter.status = status;
  if (facultyId) filter.facultyIds = facultyId;

  const batches = await Batch.find(filter)
    .populate("courseId", "name concepts")
    .populate("facultyIds", "name skills")
    .sort({ startDate: -1 });

  return listResponse(res, "Batches fetched successfully", batches, batches.length, 1, batches.length);
});

const getBatchById = asyncHandler(async (req, res) => {
  const batch = await Batch.findById(req.params.id)
    .populate("courseId")
    .populate("facultyIds", "name email mobile photo skills");

  if (!batch) {
    return errorResponse(res, "Batch not found", "NOT_FOUND", 404);
  }

  const students = await Student.find({ batchId: batch._id, status: "Active" }).select(
    "name studentId photo status"
  );

  const attendanceCovered = await Attendance.find({ batchId: batch._id, conceptId: { $ne: null, $ne: '' } }).distinct('conceptId');
  const manualCovered = batch.coveredConceptIds || [];
  const coveredConceptIds = Array.from(new Set([...attendanceCovered.map(c => c ? c.toString() : ''), ...manualCovered.map(c => c ? c.toString() : '')])).filter(Boolean);

  return successResponse(res, "Batch fetched successfully", {
    ...batch.toObject(),
    availableSeats: batch.maxCapacity - batch.enrolledCount,
    students,
    facultyId: batch.facultyIds?.[0] || batch.facultyId,
    coveredConceptIds,
  });
});

const createBatch = asyncHandler(async (req, res) => {
  const { name, courseId, startDate, endDate, timing, days, mode, maxCapacity, facultyIds } = req.body;

  if (!name || !courseId || !startDate || !maxCapacity) {
    return errorResponse(res, "Name, course, start date, and max capacity are required", "VALIDATION_ERROR", 400);
  }

  const dayMap = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
  const fullDays = days?.map(d => dayMap[d] || d) || [];

  const course = await Course.findById(courseId);

  if (!course || course.status !== "Active") {
    return errorResponse(res, "Course not found or inactive", "VALIDATION_ERROR", 400);
  }

  if (facultyIds && facultyIds.length > 0) {
    for (const fid of facultyIds) {
      const faculty = await Faculty.findById(fid);
      if (!faculty || faculty.status !== "Active") {
        return errorResponse(res, `Faculty not found or inactive (ID: ${fid})`, "VALIDATION_ERROR", 400);
      }
    }

    const conflicts = await validateFacultySkillConflict(facultyIds);
    if (conflicts) {
      return errorResponse(res, `Skill conflict: ${conflicts.join('; ')}`, "VALIDATION_ERROR", 400);
    }
  }

  const batch = await Batch.create({
    name,
    courseId,
    startDate,
    endDate,
    timing,
    days: fullDays,
    mode,
    maxCapacity,
    facultyIds: facultyIds || [],
    facultyId: facultyIds?.[0] || undefined,
  });

  return successResponse(res, "Batch created successfully", batch, 201);
});

const updateBatch = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'startDate', 'endDate', 'timing', 'days', 'mode', 'maxCapacity', 'facultyIds'];
  const updateData = {};
  allowedFields.forEach(f => {
    if (req.body[f] !== undefined) updateData[f] = req.body[f];
  });

  const dayMap = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
  if (updateData.days) {
    updateData.days = updateData.days.map(d => dayMap[d] || d);
  }

  if (updateData.facultyIds) {
    for (const fid of updateData.facultyIds) {
      const faculty = await Faculty.findById(fid);
      if (!faculty || faculty.status !== "Active") {
        return errorResponse(res, `Faculty not found or inactive (ID: ${fid})`, "VALIDATION_ERROR", 400);
      }
    }

    const conflicts = await validateFacultySkillConflict(updateData.facultyIds);
    if (conflicts) {
      return errorResponse(res, `Skill conflict: ${conflicts.join('; ')}`, "VALIDATION_ERROR", 400);
    }

    updateData.facultyId = updateData.facultyIds[0] || null;
  }

  if (req.body.facultyIds !== undefined && req.body.facultyIds.length === 0) {
    updateData.facultyId = null;
  }

  const batch = await Batch.findByIdAndUpdate(req.params.id, updateData, {
    new: true,
    runValidators: true,
  });

  if (!batch) {
    return errorResponse(res, "Batch not found", "NOT_FOUND", 404);
  }

  return successResponse(res, "Batch updated successfully", batch);
});

const deleteBatch = asyncHandler(async (req, res) => {
  const batch = await Batch.findById(req.params.id);

  if (!batch) {
    return errorResponse(res, "Batch not found", "NOT_FOUND", 404);
  }

  const activeStudents = await Student.countDocuments({ batchId: batch._id, status: "Active" });

  if (activeStudents > 0) {
    return errorResponse(res, "Cannot cancel batch with enrolled active students", "VALIDATION_ERROR", 400);
  }

  await Batch.findByIdAndUpdate(req.params.id, { status: "Cancelled" });

  return successResponse(res, "Batch cancelled successfully");
});

export {
  getAllBatches,
  getBatchById,
  createBatch,
  updateBatch,
  deleteBatch,
  updateBatchProgress,
};

const updateBatchProgress = asyncHandler(async (req, res) => {
  const { coveredConceptIds } = req.body;

  if (!Array.isArray(coveredConceptIds)) {
    return errorResponse(res, "coveredConceptIds must be an array", "VALIDATION_ERROR", 400);
  }

  const batch = await Batch.findById(req.params.id);
  if (!batch) {
    return errorResponse(res, "Batch not found", "NOT_FOUND", 404);
  }

  batch.coveredConceptIds = coveredConceptIds;
  
  // Calculate progress percentage
  const course = await Course.findById(batch.courseId);
  if (course && course.concepts && course.concepts.length > 0) {
    const totalConcepts = course.concepts.length;
    const coveredCount = coveredConceptIds.length;
    batch.progress = Math.round((coveredCount / totalConcepts) * 100);
  } else {
    batch.progress = 0;
  }

  await batch.save();

  return successResponse(res, "Batch progress updated successfully", batch);
});