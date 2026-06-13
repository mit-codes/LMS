import asyncHandler  from 'express-async-handler';
import Faculty  from '../models/Faculty.js';
import Batch  from '../models/Batch.js';
import { successResponse, errorResponse, listResponse }  from '../utils/apiResponse.js';

const getAllFaculty = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (search) filter.name = { $regex: search, $options: "i" };

  const faculty = await Faculty.find(filter).sort({ createdAt: -1 });

  const facultyWithBatches = await Promise.all(
    faculty.map(async (f) => {
      const activeBatches = await Batch.countDocuments({
        facultyId: f._id,
        status: { $in: ["Upcoming", "Active"] },
      });
      return { ...f.toObject(), activeBatches };
    })
  );

  return listResponse(res, "Faculty fetched successfully", facultyWithBatches, facultyWithBatches.length, 1, facultyWithBatches.length);
});

const getFacultyById = asyncHandler(async (req, res) => {
  const faculty = await Faculty.findById(req.params.id);

  if (!faculty) {
    return errorResponse(res, "Faculty not found", "NOT_FOUND", 404);
  }

  const activeBatches = await Batch.find({
    facultyId: faculty._id,
    status: { $in: ["Upcoming", "Active"] },
  }).populate("courseId", "name");

  return successResponse(res, "Faculty fetched successfully", {
    ...faculty.toObject(),
    activeBatches,
  });
});

const createFaculty = asyncHandler(async (req, res) => {
  const { name, mobile, email, specialization, qualifications, joiningDate } = req.body;

  if (!name || !mobile) {
    return errorResponse(res, "Name and mobile are required", "VALIDATION_ERROR", 400);
  }

  const facultyData = { name, mobile, email, specialization, qualifications, joiningDate };

  if (req.file) {
    facultyData.photo = req.file.path;
  }

  const faculty = await Faculty.create(facultyData);

  return successResponse(res, "Faculty created successfully", faculty, 201);
});

const updateFaculty = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'mobile', 'email', 'specialization', 'qualifications', 'joiningDate'];
  const updateData = {};
  allowedFields.forEach(f => {
    if (req.body[f] !== undefined) updateData[f] = req.body[f];
  });

  if (req.file) {
    updateData.photo = req.file.path;
  }

  const faculty = await Faculty.findByIdAndUpdate(req.params.id, updateData, {
    new: true,
    runValidators: true,
  });

  if (!faculty) {
    return errorResponse(res, "Faculty not found", "NOT_FOUND", 404);
  }

  return successResponse(res, "Faculty updated successfully", faculty);
});

const toggleFacultyStatus = asyncHandler(async (req, res) => {
  const faculty = await Faculty.findById(req.params.id);

  if (!faculty) {
    return errorResponse(res, "Faculty not found", "NOT_FOUND", 404);
  }

  if (faculty.status === "Active") {
    const activeBatches = await Batch.countDocuments({
      facultyId: faculty._id,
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
  toggleFacultyStatus,
};