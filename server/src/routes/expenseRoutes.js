import express from 'express';
import {
  createExpense,
  getExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
  getExpenseSummary,
  getFinancialOverview,
  exportExpensesCSV,
} from '../controllers/expenseController.js';
import { protect } from '../middleware/authMiddleware.js';
import { allowOnly } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.use(protect);
router.use(allowOnly('admin'));

router.get('/summary', getExpenseSummary);
router.get('/financial-overview', getFinancialOverview);
router.get('/export', exportExpensesCSV);

router.route('/')
  .get(getExpenses)
  .post(createExpense);

router.route('/:id')
  .get(getExpenseById)
  .put(updateExpense)
  .delete(deleteExpense);

export default router;
