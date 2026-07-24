import asyncHandler from 'express-async-handler';
import Faculty from '../models/Faculty.js';
import Batch from '../models/Batch.js';
import { successResponse, errorResponse, listResponse } from '../utils/apiResponse.js';

const getAllFaculty = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { mobile: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }

  const faculty = await Faculty.find(filter).populate("courses", "name").sort({ createdAt: -1 });

  const batchCounts = await Batch.aggregate([
    { $match: { status: { $in: ["Upcoming", "Active"] } } },
    { $unwind: "$facultyIds" },
    { $group: { _id: "$facultyIds", count: { $sum: 1 } } },
  ]);
  const countMap = Object.fromEntries(batchCounts.map(b => [b._id.toString(), b.count]));

  const facultyWithBatches = faculty.map(f => ({
    ...f.toObject(),
    activeBatches: countMap[f._id.toString()] || 0,
  }));

  return listResponse(res, "Faculty fetched successfully", facultyWithBatches, facultyWithBatches.length, 1, facultyWithBatches.length);
});

const getFacultyById = asyncHandler(async (req, res) => {
  const faculty = await Faculty.findById(req.params.id).populate("courses", "name totalFee");

  if (!faculty) {
    return errorResponse(res, "Faculty not found", "NOT_FOUND", 404);
  }

  const activeBatches = await Batch.find({
    facultyIds: faculty._id,
    status: { $in: ["Upcoming", "Active"] },
  }).populate("courseId", "name");

  return successResponse(res, "Faculty fetched successfully", {
    ...faculty.toObject(),
    activeBatches,
  });
});

const createFaculty = asyncHandler(async (req, res) => {
  const { name, mobile, email, courses, skills, qualifications, joiningDate } = req.body;

  if (!name || !mobile) {
    return errorResponse(res, "Name and mobile are required", "VALIDATION_ERROR", 400);
  }

  const facultyData = { name, mobile, email, qualifications, joiningDate };

  if (courses) {
    facultyData.courses = Array.isArray(courses) ? courses : JSON.parse(courses);
  }

  if (skills) {
    facultyData.skills = Array.isArray(skills) ? skills : JSON.parse(skills);
  }

  if (req.file) {
    facultyData.photo = req.file.path;
  }

  const faculty = await Faculty.create(facultyData);
  await faculty.populate("courses", "name");

  return successResponse(res, "Faculty created successfully", faculty, 201);
});

const updateFaculty = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'mobile', 'email', 'courses', 'skills', 'qualifications', 'joiningDate', 'status'];
  const updateData = {};
  allowedFields.forEach(f => {
    if (req.body[f] !== undefined) {
      if (f === 'courses') {
        updateData.courses = Array.isArray(req.body.courses) ? req.body.courses : JSON.parse(req.body.courses);
      } else {
        updateData[f] = req.body[f];
      }
    }
  });

  if (req.file) {
    updateData.photo = req.file.path;
  }

  const faculty = await Faculty.findByIdAndUpdate(req.params.id, updateData, {
    new: true,
    runValidators: true,
  }).populate("courses", "name");

  if (!faculty) {
    return errorResponse(res, "Faculty not found", "NOT_FOUND", 404);
  }

  return successResponse(res, "Faculty updated successfully", faculty);
});

const deleteFaculty = asyncHandler(async (req, res) => {
  const faculty = await Faculty.findById(req.params.id);

  if (!faculty) {
    return errorResponse(res, "Faculty not found", "NOT_FOUND", 404);
  }

  const activeBatches = await Batch.countDocuments({
    facultyIds: faculty._id,
    status: { $in: ["Upcoming", "Active"] },
  });

  if (activeBatches > 0) {
    return errorResponse(res, "Cannot delete faculty with active batches. Remove them from batches first.", "VALIDATION_ERROR", 400);
  }

  await Faculty.findByIdAndDelete(req.params.id);

  return successResponse(res, "Faculty deleted successfully", null);
});

const toggleFacultyStatus = asyncHandler(async (req, res) => {
  const faculty = await Faculty.findById(req.params.id);

  if (!faculty) {
    return errorResponse(res, "Faculty not found", "NOT_FOUND", 404);
  }

  if (faculty.status === "Active") {
    const activeBatches = await Batch.countDocuments({
      facultyIds: faculty._id,
      status: { $in: ["Upcoming", "Active"] },
    });

    if (activeBatches > 0) {
      return errorResponse(res, "Cannot deactivate faculty with active batches", "VALIDATION_ERROR", 400);
    }

    faculty.status = "Inactive";
  } else {
    faculty.status = "Active";
  }

  await faculty.save();

  return successResponse(res, `Faculty ${faculty.status === "Active" ? "activated" : "deactivated"} successfully`, faculty);
});

export {
  getAllFaculty,
  getFacultyById,
  createFaculty,
  updateFaculty,
  deleteFaculty,
  toggleFacultyStatus,
};
