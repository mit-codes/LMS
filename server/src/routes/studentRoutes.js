import express  from 'express';
const router = express.Router();
import {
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
}  from '../controllers/studentController.js';
import { getStudentAttendance } from '../controllers/attendanceController.js';
import { protect }  from '../middleware/authMiddleware.js';
import { allowOnly }  from '../middleware/roleMiddleware.js';
import { uploadPhotoBuffer, uploadDocument, handleUploadError } from '../middleware/uploadMiddleware.js';
import { conversionSchema }  from '../validations/studentValidation.js';
import validate  from '../middleware/validationMiddleware.js';

router.use(protect);

router.get("/my/profile", allowOnly("student"), getMyProfile);
router.get("/my/attendance", allowOnly("student"), getMyAttendance);
router.get("/my/fees", allowOnly("student"), getMyFees);
router.get("/my/batch", allowOnly("student"), getMyBatch);
router.get("/my/dashboard", allowOnly("student"), getDashboardStats);

router.get("/", allowOnly("admin"), getAllStudents);
router.post("/", allowOnly("admin"), validate(conversionSchema), createStudent);
router.get("/:id", allowOnly("admin"), getStudentById);
router.patch("/:id/batch", allowOnly("admin"), reassignStudentBatch);
router.put("/:id", allowOnly("admin"), updateStudent);
router.patch("/:id/status", allowOnly("admin"), changeStudentStatus);
router.post("/:id/photo", allowOnly("admin"), uploadPhotoBuffer, handleUploadError, uploadStudentPhoto);
router.post("/:id/documents", allowOnly("admin"), uploadDocument, handleUploadError, uploadStudentDocument);
router.delete("/:id/documents/:docId", allowOnly("admin"), deleteStudentDocument);
router.get("/:id/attendance", allowOnly("admin"), getStudentAttendanceSummary);
router.get("/:id/attendance/calendar", allowOnly("admin"), getStudentAttendance);

export default router;