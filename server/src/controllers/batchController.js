import asyncHandler  from 'express-async-handler';
import Batch  from '../models/Batch.js';
import Course  from '../models/Course.js';
import Student  from '../models/Student.js';
import Faculty  from '../models/Faculty.js';
import { successResponse, errorResponse, listResponse }  from '../utils/apiResponse.js';

const getAllBatches = asyncHandler(async (req, res) => {
  const { courseId, status, facultyId } = req.query;
  const filter = {};

  if (courseId) filter.courseId = courseId;
  if (status) filter.status = status;
  if (facultyId) filter.facultyId = facultyId;

  const batches = await Batch.find(filter)
    .populate("courseId", "name")
    .populate("facultyId", "name")
    .sort({ startDate: -1 });

  return listResponse(res, "Batches fetched successfully", batches, batches.length, 1, batches.length);
});

const getBatchById = asyncHandler(async (req, res) => {
  const batch = await Batch.findById(req.params.id)
    .populate("courseId")
    .populate("facultyId", "name email mobile");

  if (!batch) {
    return errorResponse(res, "Batch not found", "NOT_FOUND", 404);
  }

  const students = await Student.find({ batchId: batch._id, status: "Active" }).select(
    "name studentId photo status"
  );

  return successResponse(res, "Batch fetched successfully", {
    ...batch.toObject(),
    availableSeats: batch.maxCapacity - batch.enrolledCount,
    students,
  });
});

const createBatch = asyncHandler(async (req, res) => {
  const { name, courseId, startDate, endDate, timing, days, mode, maxCapacity, facultyId } = req.body;

  if (!name || !courseId || !startDate || !maxCapacity) {
    return errorResponse(res, "Name, course, start date, and max capacity are required", "VALIDATION_ERROR", 400);
  }

  const course = await Course.findById(courseId);

  if (!course || course.status !== "Active") {
    return errorResponse(res, "Course not found or inactive", "VALIDATION_ERROR", 400);
  }

  if (facultyId) {
    const faculty = await Faculty.findById(facultyId);
    if (!faculty || faculty.status !== "Active") {
      return errorResponse(res, "Faculty not found or inactive", "VALIDATION_ERROR", 400);
    }
  }

  const batch = await Batch.create({
    name,
    courseId,
    startDate,
    endDate,
    timing,
    days,
    mode,
    maxCapacity,
    facultyId,
  });

  return successResponse(res, "Batch created successfully", batch, 201);
});

const updateBatch = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'startDate', 'endDate', 'timing', 'days', 'mode', 'maxCapacity', 'facultyId'];
  const updateData = {};
  allowedFields.forEach(f => {
    if (req.body[f] !== undefined) updateData[f] = req.body[f];
  });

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

  batch.status = "Cancelled";
  await batch.save();

  return successResponse(res, "Batch cancelled successfully");
});

export {
  getAllBatches,
  getBatchById,
  createBatch,
  updateBatch,
  deleteBatch,
};