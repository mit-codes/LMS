import express  from 'express';
const router = express.Router();
import {
  getDashboardStats,
  getRevenueChart,
  getLeadSourceBreakdown,
  getCourseEnrollmentBreakdown,
  getTodayFollowUpList,
  getUpcomingDemos,
  getEnrollmentTrends,
  getExtendedFeeStudents,
  getThisWeekInstallments,
}  from '../controllers/dashboardController.js';
import { protect }  from '../middleware/authMiddleware.js';
import { allowOnly }  from '../middleware/roleMiddleware.js';

router.use(protect, allowOnly("admin"));

router.get("/stats", getDashboardStats);
router.get("/revenue-chart", getRevenueChart);
router.get("/lead-sources", getLeadSourceBreakdown);
router.get("/course-enrollment", getCourseEnrollmentBreakdown);
router.get("/today-followups", getTodayFollowUpList);
router.get("/upcoming-demos", getUpcomingDemos);
router.get("/enrollment-trends", getEnrollmentTrends);
router.get("/extended-fee-students", getExtendedFeeStudents);
router.get("/this-week-installments", getThisWeekInstallments);

export default router;