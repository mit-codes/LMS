import express  from 'express';
const router = express.Router();
import {
  getBatchSessions,
  getSessionByDate,
  markAttendance,
  getStudentAttendance,
  getAttendanceReport,
  getAlerts,
}  from '../controllers/attendanceController.js';
import { protect }  from '../middleware/authMiddleware.js';
import { allowOnly }  from '../middleware/roleMiddleware.js';

router.use(protect);

router.get("/student/:studentId", getStudentAttendance);

router.get("/batch/:batchId/sessions", allowOnly("admin"), getBatchSessions);
router.get("/batch/:batchId/date/:date", allowOnly("admin"), getSessionByDate);
router.post("/mark", allowOnly("admin"), markAttendance);
router.get("/report", allowOnly("admin"), getAttendanceReport);
router.get("/alerts", allowOnly("admin"), getAlerts);

export default router;