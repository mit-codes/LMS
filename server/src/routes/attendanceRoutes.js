const express = require("express");
const router = express.Router();
const {
  getBatchSessions,
  getSessionByDate,
  markAttendance,
  getStudentAttendance,
  getAttendanceReport,
  getAlerts,
} = require("../controllers/attendanceController");
const { protect } = require("../middleware/authMiddleware");
const { allowOnly } = require("../middleware/roleMiddleware");

router.use(protect);

router.get("/student/:studentId", getStudentAttendance);

router.get("/batch/:batchId/sessions", allowOnly("admin"), getBatchSessions);
router.get("/batch/:batchId/date/:date", allowOnly("admin"), getSessionByDate);
router.post("/mark", allowOnly("admin"), markAttendance);
router.get("/report", allowOnly("admin"), getAttendanceReport);
router.get("/alerts", allowOnly("admin"), getAlerts);

module.exports = router;