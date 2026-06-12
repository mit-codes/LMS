const express = require("express");
const router = express.Router();
const {
  getDashboardStats,
  getRevenueChart,
  getLeadSourceBreakdown,
  getCourseEnrollmentBreakdown,
  getTodayFollowUpList,
} = require("../controllers/dashboardController");
const { protect } = require("../middleware/authMiddleware");
const { allowOnly } = require("../middleware/roleMiddleware");

router.use(protect, allowOnly("admin"));

router.get("/stats", getDashboardStats);
router.get("/revenue-chart", getRevenueChart);
router.get("/lead-sources", getLeadSourceBreakdown);
router.get("/course-enrollment", getCourseEnrollmentBreakdown);
router.get("/today-followups", getTodayFollowUpList);

module.exports = router;