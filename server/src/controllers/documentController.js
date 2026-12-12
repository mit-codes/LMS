import asyncHandler from 'express-async-handler';
import Student from '../models/Student.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';

export const uploadDocument = asyncHandler(async (req, res) => {
  const { docType } = req.body;
  if (!req.file) return errorResponse(res, 'No file uploaded', 'VALIDATION_ERROR', 400);
  if (!docType?.trim()) return errorResponse(res, 'Document type is required', 'VALIDATION_ERROR', 400);

  const student = await Student.findById(req.params.id);
  if (!student) return errorResponse(res, 'Student not found', 'NOT_FOUND', 404);

  const fileUrl = `/uploads/${req.file.filename}`;
  student.documents.push({
    docType: docType.trim(),
    url: fileUrl,
    uploadedAt: new Date(),
  });
  if (docType.trim() === 'Photo') {
    student.photo = fileUrl;
  }
  await student.save();

  return successResponse(res, 'Document uploaded', student.documents);
});

export const deleteDocument = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return errorResponse(res, 'Student not found', 'NOT_FOUND', 404);

  const doc = student.documents.id(req.params.docId);
  if (!doc) return errorResponse(res, 'Document not found', 'NOT_FOUND', 404);

  doc.deleteOne();
  await student.save();
  return successResponse(res, 'Document removed', student.documents);
});

export const listDocuments = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return errorResponse(res, 'Student not found', 'NOT_FOUND', 404);
  return successResponse(res, 'Documents fetched', student.documents || []);
});