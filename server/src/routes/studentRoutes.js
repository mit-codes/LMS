const express = require("express");
const router = express.Router();
const {
  getAllStudents,
  getStudentById,
  createStudent,
  updateStudent,
  changeStudentStatus,
  uploadStudentDocument,
  uploadStudentPhoto,
  getStudentAttendanceSummary,
  getMyProfile,
  getMyAttendance,
  getMyFees,
  getMyBatch,
  getDashboardStats,
} = require("../controllers/studentController");
const { protect } = require("../middleware/authMiddleware");
const { allowOnly } = require("../middleware/roleMiddleware");
const { uploadPhoto, uploadDocument } = require("../middleware/uploadMiddleware");
const { conversionSchema } = require("../validations/studentValidation");
const validate = require("../middleware/validationMiddleware");

router.use(protect);

router.get("/my/profile", allowOnly("student"), getMyProfile);
router.get("/my/attendance", allowOnly("student"), getMyAttendance);
router.get("/my/fees", allowOnly("student"), getMyFees);
router.get("/my/batch", allowOnly("student"), getMyBatch);
router.get("/my/dashboard", allowOnly("student"), getDashboardStats);

router.get("/", allowOnly("admin"), getAllStudents);
router.post("/", allowOnly("admin"), validate(conversionSchema), createStudent);
router.get("/:id", allowOnly("admin"), getStudentById);
router.put("/:id", allowOnly("admin"), updateStudent);
router.patch("/:id/status", allowOnly("admin"), changeStudentStatus);
router.post("/:id/photo", allowOnly("admin"), uploadPhoto, uploadStudentPhoto);
router.post("/:id/documents", allowOnly("admin"), uploadDocument, uploadStudentDocument);
router.get("/:id/attendance", allowOnly("admin"), getStudentAttendanceSummary);

module.exports = router;