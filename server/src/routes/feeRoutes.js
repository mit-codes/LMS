const express = require("express");
const router = express.Router();
const {
  getStudentFees,
  getPendingFees,
  getOverdueFees,
  recordPayment,
  downloadReceipt,
  getRevenueStats,
} = require("../controllers/feeController");
const { protect } = require("../middleware/authMiddleware");
const { allowOnly } = require("../middleware/roleMiddleware");

router.use(protect);

router.get("/student/:studentId", getStudentFees);
router.get("/payment/:id/receipt", downloadReceipt);

router.get("/pending", allowOnly("admin"), getPendingFees);
router.get("/overdue", allowOnly("admin"), getOverdueFees);
router.post("/payment", allowOnly("admin"), recordPayment);
router.get("/revenue", allowOnly("admin"), getRevenueStats);

module.exports = router;