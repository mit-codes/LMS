import asyncHandler  from 'express-async-handler';
import Lead  from '../models/Lead.js';
import Student  from '../models/Student.js';
import Batch  from '../models/Batch.js';
import Payment  from '../models/Payment.js';
import Installment  from '../models/Installment.js';
import Attendance  from '../models/Attendance.js';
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
      thisMonth: revenueThisMonth[0]?.total || 0,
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

export {
  getDashboardStats,
  getRevenueChart,
  getLeadSourceBreakdown,
  getCourseEnrollmentBreakdown,
  getTodayFollowUpList,
  getUpcomingDemos,
  getEnrollmentTrends,
};