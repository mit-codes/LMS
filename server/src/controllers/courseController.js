import asyncHandler  from 'express-async-handler';
import Course  from '../models/Course.js';
import Batch  from '../models/Batch.js';
import Student  from '../models/Student.js';
import { successResponse, errorResponse, listResponse }  from '../utils/apiResponse.js';

const getAllCourses = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }

  const courses = await Course.find(filter).sort({ createdAt: -1 });

  return listResponse(res, "Courses fetched successfully", courses, courses.length, 1, courses.length);
});

const getCourseById = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);

  if (!course) {
    return errorResponse(res, "Course not found", "NOT_FOUND", 404);
  }

  const batches = await Batch.find({ courseId: course._id });
  const enrolledStudents = await Student.countDocuments({ courseId: course._id });

  return successResponse(res, "Course fetched successfully", {
    ...course.toObject(),
    batches,
    enrolledStudents,
  });
});

const createCourse = asyncHandler(async (req, res) => {
  const { name, duration, totalFee, registrationFee, category, description, isCertificateEligible, concepts } = req.body;

  if (!name || !duration?.value || !totalFee) {
    return errorResponse(res, "Name, duration value, and total fee are required", "VALIDATION_ERROR", 400);
  }

  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const existingCourse = await Course.findOne({ name: { $regex: new RegExp(`^${escaped}$`, "i") } });

  if (existingCourse) {
    return errorResponse(res, "Course with this name already exists", "DUPLICATE", 400);
  }

  const conceptsWithOrder = (concepts || []).map((c, index) => ({
    name: c.name || c,
    order: c.order !== undefined ? c.order : index,
    isCompleted: false,
  }));

  const course = await Course.create({
    name,
    duration,
    totalFee,
    registrationFee,
    category,
    description,
    isCertificateEligible,
    concepts: conceptsWithOrder,
  });

  return successResponse(res, "Course created successfully", course, 201);
});

const updateCourse = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'duration', 'totalFee', 'registrationFee', 'category', 'description', 'isCertificateEligible', 'concepts'];
  const updateData = {};
  allowedFields.forEach(f => {
    if (req.body[f] !== undefined) updateData[f] = req.body[f];
  });

  if (updateData.concepts) {
    updateData.concepts = updateData.concepts.map((c, index) => ({
      name: c.name || c,
      order: c.order !== undefined ? c.order : index,
      isCompleted: c.isCompleted || false,
    }));
  }

  const course = await Course.findByIdAndUpdate(req.params.id, updateData, {
    new: true,
    runValidators: true,
  });

  if (!course) {
    return errorResponse(res, "Course not found", "NOT_FOUND", 404);
  }

  return successResponse(res, "Course updated successfully", course);
});

const deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);

  if (!course) {
    return errorResponse(res, "Course not found", "NOT_FOUND", 404);
  }

  const activeBatches = await Batch.countDocuments({ courseId: course._id, status: "Active" });

  if (activeBatches > 0) {
    return errorResponse(res, "Cannot delete course with active batches", "VALIDATION_ERROR", 400);
  }

  await Course.findByIdAndDelete(req.params.id);

  return successResponse(res, "Course deleted successfully");
});

export {
  getAllCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
};