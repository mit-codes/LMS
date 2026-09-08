import asyncHandler from 'express-async-handler';
import Expense from '../models/Expense.js';
import Payment from '../models/Payment.js';
import { successResponse, errorResponse, listResponse } from '../utils/apiResponse.js';

// @desc    Create a new expense
// @route   POST /api/expenses
// @access  Private (Admin)
const createExpense = asyncHandler(async (req, res) => {
  const {
    title,
    categoryType,
    category,
    amount,
    expenseDate,
    paymentMode,
    referenceNo,
    vendorName,
    notes,
    receiptUrl,
  } = req.body;

  if (!title || !categoryType || !category || amount === undefined) {
    return errorResponse(res, 'Title, Category Type, Category, and Amount are required', 'MISSING_FIELDS', 400);
  }

  const numericAmount = Number(amount);
  if (isNaN(numericAmount) || numericAmount < 0) {
    return errorResponse(res, 'Amount must be a valid positive number', 'INVALID_AMOUNT', 400);
  }

  const recordedBy = req.user?.name || req.user?.email || 'Admin';

  const expense = await Expense.create({
    title,
    categoryType,
    category,
    amount: numericAmount,
    expenseDate: expenseDate ? new Date(expenseDate) : new Date(),
    paymentMode: paymentMode || 'UPI',
    referenceNo: referenceNo || '',
    vendorName: vendorName || '',
    notes: notes || '',
    receiptUrl: receiptUrl || '',
    recordedBy,
  });

  return successResponse(res, 'Expense recorded successfully', expense, 201);
});

// @desc    Get paginated & filtered list of expenses
// @route   GET /api/expenses
// @access  Private (Admin)
const getExpenses = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;

  const { categoryType, category, paymentMode, dateFrom, dateTo } = req.query;

  const query = {};

  if (categoryType && ['Fixed', 'Other'].includes(categoryType)) {
    query.categoryType = categoryType;
  }

  if (category) {
    query.category = category;
  }

  if (paymentMode) {
    query.paymentMode = paymentMode;
  }

  if (dateFrom || dateTo) {
    query.expenseDate = {};
    if (dateFrom) query.expenseDate.$gte = new Date(dateFrom);
    if (dateTo) {
      const dTo = new Date(dateTo);
      dTo.setHours(23, 59, 59, 999);
      query.expenseDate.$lte = dTo;
    }
  }

  const [expenses, total] = await Promise.all([
    Expense.find(query).sort({ expenseDate: -1, createdAt: -1 }).skip(skip).limit(limit),
    Expense.countDocuments(query),
  ]);

  return listResponse(res, 'Expenses fetched successfully', expenses, total, page, limit);
});

// @desc    Get single expense by ID
// @route   GET /api/expenses/:id
// @access  Private (Admin)
const getExpenseById = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);

  if (!expense) {
    return errorResponse(res, 'Expense not found', 'NOT_FOUND', 404);
  }

  return successResponse(res, 'Expense fetched successfully', expense);
});

// @desc    Update expense by ID
// @route   PUT /api/expenses/:id
// @access  Private (Admin)
const updateExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);

  if (!expense) {
    return errorResponse(res, 'Expense not found', 'NOT_FOUND', 404);
  }

  const {
    title,
    categoryType,
    category,
    amount,
    expenseDate,
    paymentMode,
    referenceNo,
    vendorName,
    notes,
    receiptUrl,
  } = req.body;

  if (title !== undefined) expense.title = title;
  if (categoryType !== undefined) expense.categoryType = categoryType;
  if (category !== undefined) expense.category = category;
  if (amount !== undefined) {
    const numericAmount = Number(amount);
    if (isNaN(numericAmount) || numericAmount < 0) {
      return errorResponse(res, 'Amount must be a valid positive number', 'INVALID_AMOUNT', 400);
    }
    expense.amount = numericAmount;
  }
  if (expenseDate !== undefined) expense.expenseDate = new Date(expenseDate);
  if (paymentMode !== undefined) expense.paymentMode = paymentMode;
  if (referenceNo !== undefined) expense.referenceNo = referenceNo;
  if (vendorName !== undefined) expense.vendorName = vendorName;
  if (notes !== undefined) expense.notes = notes;
  if (receiptUrl !== undefined) expense.receiptUrl = receiptUrl;

  await expense.save();

  return successResponse(res, 'Expense updated successfully', expense);
});

// @desc    Delete expense by ID
// @route   DELETE /api/expenses/:id
// @access  Private (Admin)
const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);

  if (!expense) {
    return errorResponse(res, 'Expense not found', 'NOT_FOUND', 404);
  }

  await expense.deleteOne();

  return successResponse(res, 'Expense deleted successfully', { id: req.params.id });
});

// @desc    Get expense summary analytics
// @route   GET /api/expenses/summary
// @access  Private (Admin)
const getExpenseSummary = asyncHandler(async (req, res) => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  const { year, dateFrom, dateTo } = req.query;
  const targetYear = parseInt(year, 10) || now.getFullYear();

  const filterStart = dateFrom ? new Date(dateFrom) : new Date(targetYear, 0, 1);
  const filterEnd = dateTo ? new Date(dateTo) : new Date(targetYear, 11, 31, 23, 59, 59, 999);

  const [
    todayExpenses,
    monthExpenses,
    yearExpenses,
    typeBreakdown,
    categoryBreakdown,
    monthlyTrend,
  ] = await Promise.all([
    Expense.aggregate([
      { $match: { expenseDate: { $gte: startOfToday } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Expense.aggregate([
      { $match: { expenseDate: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Expense.aggregate([
      { $match: { expenseDate: { $gte: startOfYear } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Expense.aggregate([
      { $match: { expenseDate: { $gte: filterStart, $lte: filterEnd } } },
      { $group: { _id: '$categoryType', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Expense.aggregate([
      { $match: { expenseDate: { $gte: filterStart, $lte: filterEnd } } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 }, type: { $first: '$categoryType' } } },
      { $sort: { total: -1 } },
    ]),
    Expense.aggregate([
      { $match: { expenseDate: { $gte: filterStart, $lte: filterEnd } } },
      {
        $group: {
          _id: { year: { $year: '$expenseDate' }, month: { $month: '$expenseDate' }, type: '$categoryType' },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
  ]);

  // Format type breakdown map
  const typeMap = { Fixed: 0, Other: 0 };
  typeBreakdown.forEach((t) => {
    if (t._id) typeMap[t._id] = t.total;
  });

  // Format monthly trend array (12 months)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyData = Array.from({ length: 12 }, (_, i) => ({
    month: monthNames[i],
    monthNum: i + 1,
    year: targetYear,
    fixed: 0,
    other: 0,
    total: 0,
  }));

  monthlyTrend.forEach((m) => {
    if (m._id.year === targetYear && m._id.month >= 1 && m._id.month <= 12) {
      const idx = m._id.month - 1;
      if (m._id.type === 'Fixed') {
        monthlyData[idx].fixed += m.total;
      } else {
        monthlyData[idx].other += m.total;
      }
      monthlyData[idx].total += m.total;
    }
  });

  return successResponse(res, 'Expense summary fetched successfully', {
    expensesToday: todayExpenses[0]?.total || 0,
    expensesThisMonth: monthExpenses[0]?.total || 0,
    expensesThisYear: yearExpenses[0]?.total || 0,
    byCategoryType: typeMap,
    byCategory: categoryBreakdown.map((c) => ({
      category: c._id,
      categoryType: c.type,
      total: c.total,
      count: c.count,
    })),
    monthlyTrend: monthlyData,
  });
});

// @desc    Get complete Financial Overview (Fee Revenue vs Total Expenses)
// @route   GET /api/expenses/financial-overview
// @access  Private (Admin)
const getFinancialOverview = asyncHandler(async (req, res) => {
  const now = new Date();
  const { year, dateFrom, dateTo } = req.query;
  const targetYear = parseInt(year, 10) || now.getFullYear();

  const filterStart = dateFrom ? new Date(dateFrom) : new Date(targetYear, 0, 1);
  const filterEnd = dateTo ? new Date(dateTo) : new Date(targetYear, 11, 31, 23, 59, 59, 999);

  const [incomeByMonth, expensesByMonth, totalIncomeAgg, totalExpenseAgg] = await Promise.all([
    Payment.aggregate([
      { $match: { paymentDate: { $gte: filterStart, $lte: filterEnd } } },
      {
        $group: {
          _id: { year: { $year: '$paymentDate' }, month: { $month: '$paymentDate' } },
          total: { $sum: '$amount' },
        },
      },
    ]),
    Expense.aggregate([
      { $match: { expenseDate: { $gte: filterStart, $lte: filterEnd } } },
      {
        $group: {
          _id: { year: { $year: '$expenseDate' }, month: { $month: '$expenseDate' } },
          total: { $sum: '$amount' },
        },
      },
    ]),
    Payment.aggregate([
      { $match: { paymentDate: { $gte: filterStart, $lte: filterEnd } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    Expense.aggregate([
      { $match: { expenseDate: { $gte: filterStart, $lte: filterEnd } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  const totalIncome = totalIncomeAgg[0]?.total || 0;
  const totalExpenses = totalExpenseAgg[0]?.total || 0;
  const netProfit = totalIncome - totalExpenses;
  const profitMargin = totalIncome > 0 ? parseFloat(((netProfit / totalIncome) * 100).toFixed(1)) : 0;

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyComparison = Array.from({ length: 12 }, (_, i) => {
    const monthNum = i + 1;
    const inc = incomeByMonth.find((item) => item._id.month === monthNum)?.total || 0;
    const exp = expensesByMonth.find((item) => item._id.month === monthNum)?.total || 0;
    const profit = inc - exp;
    return {
      month: monthNames[i],
      monthNum,
      year: targetYear,
      income: inc,
      expense: exp,
      netProfit: profit,
    };
  });

  return successResponse(res, 'Financial overview fetched successfully', {
    totalIncome,
    totalExpenses,
    netProfit,
    profitMargin,
    monthlyComparison,
  });
});

// @desc    Export expenses detailed report as CSV
// @route   GET /api/expenses/export
// @access  Private (Admin)
const exportExpensesCSV = asyncHandler(async (req, res) => {
  const { dateFrom, dateTo, categoryType } = req.query;

  const query = {};
  if (categoryType && ['Fixed', 'Other'].includes(categoryType)) {
    query.categoryType = categoryType;
  }

  if (dateFrom || dateTo) {
    query.expenseDate = {};
    if (dateFrom) query.expenseDate.$gte = new Date(dateFrom);
    if (dateTo) {
      const dTo = new Date(dateTo);
      dTo.setHours(23, 59, 59, 999);
      query.expenseDate.$lte = dTo;
    }
  }

  const expenses = await Expense.find(query).sort({ expenseDate: -1 });

  const headers = [
    'Date',
    'Title',
    'Category Type',
    'Category',
    'Amount (INR)',
    'Payment Mode',
    'Reference No',
    'Vendor Name',
    'Notes',
    'Recorded By',
  ];

  const rows = [headers.join('\t')];

  expenses.forEach((e) => {
    const dateFormatted = new Date(e.expenseDate).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const cleanField = (val) => String(val || '').replace(/[\t\n\r]/g, ' ');

    rows.push(
      [
        dateFormatted,
        cleanField(e.title),
        cleanField(e.categoryType),
        cleanField(e.category),
        e.amount,
        cleanField(e.paymentMode),
        cleanField(e.referenceNo),
        cleanField(e.vendorName),
        cleanField(e.notes),
        cleanField(e.recordedBy),
      ].join('\t')
    );
  });

  const csvContent = rows.join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename=expenses-report-${new Date().toISOString().split('T')[0]}.csv`
  );
  return res.status(200).send(csvContent);
});

export {
  createExpense,
  getExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
  getExpenseSummary,
  getFinancialOverview,
  exportExpensesCSV,
};
