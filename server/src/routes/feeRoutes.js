import express  from 'express';
const router = express.Router();
import {
  getStudentFees,
  getPendingFees,
  getOverdueFees,
  recordPayment,
  downloadReceipt,
  getRevenueStats,
}  from '../controllers/feeController.js';
import { protect }  from '../middleware/authMiddleware.js';
import { allowOnly }  from '../middleware/roleMiddleware.js';

router.use(protect);

router.get("/student/:studentId", getStudentFees);
router.get("/payment/:id/receipt", downloadReceipt);

router.get("/pending", allowOnly("admin"), getPendingFees);
router.get("/overdue", allowOnly("admin"), getOverdueFees);
router.post("/payment", allowOnly("admin"), recordPayment);
router.get("/revenue", allowOnly("admin"), getRevenueStats);

export default router;