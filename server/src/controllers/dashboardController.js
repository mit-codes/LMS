import asyncHandler  from 'express-async-handler';
import Lead  from '../models/Lead.js';
import Student  from '../models/Student.js';
import Batch  from '../models/Batch.js';
import Payment  from '../models/Payment.js';
import Installment  from '../models/Installment.js';
import Attendance  from '../models/Attendance.js';
import Expense from '../models/Expense.js';
import { successResponse }  from '../utils/apiResponse.js';

const getDashboardStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalLeads,
    newLeadsToday,
    todayFollowUps,
    demoScheduledToday,
    convertedLeads,
    newAdmissionsThisMonth,
    activeStudents,
    activeBatches,
    revenueThisMonth,
    expensesThisMonth,
    pendingFeesTotal,
    overdueFeesTotal,
  ] = await Promise.all([
    Lead.countDocuments({}),
    Lead.countDocuments({ createdAt: { $gte: startOfToday } }),
    Lead.countDocuments({
      "followUps.date": { $gte: startOfToday, $lte: endOfToday },
      isConverted: false,
    }),
    Lead.countDocuments({
      "demo.scheduledDate": { $gte: startOfToday, $lte: endOfToday },
      "demo.attended": false,
    }),
    Lead.countDocuments({ isConverted: true }),
    Student.countDocuments({ createdAt: { $gte: startOfMonth }, status: "Active" }),
    Student.countDocuments({ status: "Active" }),
    Batch.countDocuments({ status: "Active" }),
    Payment.aggregate([
      { $match: { paymentDate: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Expense.aggregate([
      { $match: { expenseDate: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Installment.aggregate([
      { $match: { status: "Pending" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Installment.aggregate([
      { $match: { status: "Overdue" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
  ]);

  const conversionRate = totalLeads > 0 ? ((convertedLeads / totalLeads) * 100).toFixed(1) : 0;
  const monthRev = revenueThisMonth[0]?.total || 0;
  const monthExp = expensesThisMonth[0]?.total || 0;
  const netIncome = monthRev - monthExp;

  return successResponse(res, "Dashboard stats fetched", {
    leads: {
      total: totalLeads,
      newToday: newLeadsToday,
      converted: convertedLeads,
      conversionRate: parseFloat(conversionRate),
    },
    todayActivities: {
      followUps: todayFollowUps,
      demosScheduled: demoScheduledToday,
    },
    admissions: {
      thisMonth: newAdmissionsThisMonth,
      activeStudents,
    },
    batches: {
      active: activeBatches,
    },
    revenue: {
      thisMonth: monthRev,
    },
    expenses: {
      thisMonth: monthExp,
    },
    netIncome: {
      thisMonth: netIncome,
    },
    fees: {
      pendingTotal: pendingFeesTotal[0]?.total || 0,
      overdueTotal: overdueFeesTotal[0]?.total || 0,
    },
  });
});

const getRevenueChart = asyncHandler(async (req, res) => {
  const now = new Date();
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const results = await Payment.aggregate([
    { $match: { paymentDate: { $gte: sixMonthsAgo } } },
    {
      $group: {
        _id: { year: { $year: "$paymentDate" }, month: { $month: "$paymentDate" } },
        total: { $sum: "$amount" },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1 } },
  ]);

  const resultsMap = {};
  results.forEach(r => {
    const key = `${r._id.year}-${r._id.month}`;
    resultsMap[key] = r.total;
  });

  const chartData = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    const month = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
    chartData.push({ month, total: resultsMap[key] || 0 });
  }

  return successResponse(res, "Revenue chart data fetched", chartData);
});

const getLeadSourceBreakdown = asyncHandler(async (req, res) => {
  const breakdown = await Lead.aggregate([
    { $group: { _id: "$source", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $project: { _id: 0, source: "$_id", count: 1 } },
  ]);

  return successResponse(res, "Lead source breakdown fetched", breakdown);
});

const getCourseEnrollmentBreakdown = asyncHandler(async (req, res) => {
  const breakdown = await Student.aggregate([
    { $match: { status: "Active" } },
    { $group: { _id: "$courseId", count: { $sum: 1 } } },
    { $lookup: { from: "courses", localField: "_id", foreignField: "_id", as: "course" } },
    { $unwind: "$course" },
    { $project: { _id: 0, courseName: "$course.name", count: 1 } },
    { $sort: { count: -1 } },
  ]);

  return successResponse(res, "Course enrollment breakdown fetched", breakdown);
});

const getTodayFollowUpList = asyncHandler(async (req, res) => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  const leads = await Lead.find({
    $or: [
      { "followUps.date": { $gte: startOfToday, $lte: endOfToday }, isConverted: false },
      { status: "Follow-up Pending", isConverted: false },
    ],
  })
    .populate("courseInterested", "name")
    .limit(10)
    .sort({ createdAt: -1 });

  const leadsWithLastFollowUp = leads.map((lead) => {
    const lastFollowUp = lead.followUps.length > 0 ? lead.followUps[lead.followUps.length - 1] : null;
    return {
      _id: lead._id,
      name: lead.name,
      mobile: lead.mobile,
      status: lead.status,
      courseInterested: lead.courseInterested,
      lastFollowUp,
    };
  });

  return successResponse(res, "Today's follow-up list fetched", leadsWithLastFollowUp);
});

const getUpcomingDemos = asyncHandler(async (req, res) => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const leads = await Lead.find({
    "demo.scheduledDate": { $gte: startOfToday },
    "demo.attended": false,
    status: { $ne: "Deleted" },
  })
    .populate("courseInterested", "name")
    .sort({ "demo.scheduledDate": 1 })
    .limit(10);

  const demos = leads.map((lead) => ({
    _id: lead._id,
    name: lead.name,
    mobile: lead.mobile,
    status: lead.status,
    courseInterested: lead.courseInterested,
    demo: lead.demo,
  }));

  return successResponse(res, "Upcoming demos fetched", demos);
});

const getEnrollmentTrends = asyncHandler(async (req, res) => {
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const results = await Student.aggregate([
    {
      $match: {
        enrollmentDate: { $gte: sixMonthsAgo },
        status: "Active",
      },
    },
    {
      $group: {
        _id: {
          year: { $year: "$enrollmentDate" },
          month: { $month: "$enrollmentDate" },
        },
        enrollments: { $sum: 1 },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1 } },
  ]);

  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  const resultsMap = {};
  results.forEach((r) => {
    const key = `${r._id.year}-${r._id.month}`;
    resultsMap[key] = r.enrollments;
  });

  const chartData = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    const month = `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
    chartData.push({ month, enrollments: resultsMap[key] || 0 });
  }

  return successResponse(res, "Enrollment trends fetched", chartData);
});

const getExtendedFeeStudents = asyncHandler(async (req, res) => {
  const extendedInstallments = await Installment.find({
    isExtended: true,
    status: { $in: ["Pending", "Overdue"] },
  })
    .populate({
      path: "studentId",
      select: "name studentId mobile batchId courseId",
      populate: [
        { path: "courseId", select: "name" },
        { path: "batchId", select: "name" },
      ],
    })
    .sort({ extendedAt: -1, dueDate: 1 })
    .limit(10);

  const formattedData = extendedInstallments.map((inst) => ({
    _id: inst._id,
    installmentNumber: inst.installmentNumber,
    amount: inst.amount,
    dueDate: inst.dueDate,
    originalDueDate: inst.originalDueDate,
    extendedAt: inst.extendedAt,
    extensionReason: inst.extensionReason,
    extendedBy: inst.extendedBy,
    status: inst.status,
    student: inst.studentId
      ? {
          _id: inst.studentId._id,
          name: inst.studentId.name,
          studentId: inst.studentId.studentId,
          mobile: inst.studentId.mobile,
          courseName: inst.studentId.courseId?.name || "N/A",
          batchName: inst.studentId.batchId?.name || "N/A",
        }
      : null,
  }));

  return successResponse(res, "Extended fee students fetched", formattedData);
});

const getThisWeekInstallments = asyncHandler(async (req, res) => {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const distanceToMonday = (dayOfWeek + 6) % 7;
  const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - distanceToMonday);
  startOfWeek.setHours(0, 0, 0, 0);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(endOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);

  const installments = await Installment.find({
    dueDate: { $gte: startOfWeek, $lte: endOfWeek },
  })
    .populate({
      path: "studentId",
      select: "name studentId mobile batchId courseId",
      populate: [
        { path: "courseId", select: "name" },
        { path: "batchId", select: "name" },
      ],
    })
    .sort({ dueDate: 1 })
    .limit(15);

  const formatted = installments.map((inst) => ({
    _id: inst._id,
    installmentNumber: inst.installmentNumber,
    amount: inst.amount,
    dueDate: inst.dueDate,
    isExtended: inst.isExtended,
    originalDueDate: inst.originalDueDate,
    extensionReason: inst.extensionReason,
    status: inst.status,
    paidAt: inst.paidAt,
    paidAmount: inst.paidAmount,
    student: inst.studentId
      ? {
          _id: inst.studentId._id,
          name: inst.studentId.name,
          studentId: inst.studentId.studentId,
          mobile: inst.studentId.mobile,
          courseName: inst.studentId.courseId?.name || "N/A",
          batchName: inst.studentId.batchId?.name || "N/A",
        }
      : null,
  }));

  return successResponse(res, "This week installments fetched", {
    startOfWeek,
    endOfWeek,
    count: formatted.length,
    installments: formatted,
  });
});

export {
  getDashboardStats,
  getRevenueChart,
  getLeadSourceBreakdown,
  getCourseEnrollmentBreakdown,
  getTodayFollowUpList,
  getUpcomingDemos,
  getEnrollmentTrends,
  getExtendedFeeStudents,
  getThisWeekInstallments,
};