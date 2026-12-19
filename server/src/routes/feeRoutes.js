import express  from 'express';
const router = express.Router();
import {
  getStudentFees,
  getPendingFees,
  getOverdueFees,
  getNextPayableInstallment,
  recordPayment,
  waiveInstallment,
  extendInstallmentDueDate,
  downloadReceipt,
  getRevenueStats,
  getRevenueDetailed,
}  from '../controllers/feeController.js';
import { protect }  from '../middleware/authMiddleware.js';
import { allowOnly }  from '../middleware/roleMiddleware.js';
import validate from '../middleware/validationMiddleware.js';
import { paymentSchema, extendDueDateSchema }  from '../validations/feeValidation.js';

const forceOwnStudentId = (req, res, next) => {
  if (req.user.role === 'student') {
    req.params.studentId = req.user.studentRef.toString();
  }
  next();
};

router.use(protect);

router.get("/student/:studentId", forceOwnStudentId, getStudentFees);
router.get("/payment/:id/receipt", downloadReceipt);

router.get("/pending", allowOnly("admin"), getPendingFees);
router.get("/overdue", allowOnly("admin"), getOverdueFees);
router.get("/student/:studentId/payment-installment", allowOnly("admin"), getNextPayableInstallment);
router.post("/payment", allowOnly("admin"), validate(paymentSchema), recordPayment);
router.patch("/installment/:id/waive", allowOnly("admin"), waiveInstallment);
router.patch("/installment/:id/extend", allowOnly("admin"), validate(extendDueDateSchema), extendInstallmentDueDate);
router.get("/revenue", allowOnly("admin"), getRevenueStats);
router.get("/revenue/detailed", allowOnly("admin"), getRevenueDetailed);

export default router;
