const asyncHandler = require("express-async-handler");
const Lead = require("../models/Lead");
const Student = require("../models/Student");
const Batch = require("../models/Batch");
const Payment = require("../models/Payment");
const Installment = require("../models/Installment");
const Attendance = require("../models/Attendance");
const { successResponse, errorResponse, listResponse } = require("../utils/apiResponse");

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
  const chartData = [];

  for (let i = 5; i >= 0; i--) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const startDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
    const endDate = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0, 23, 59, 59);

    const result = await Payment.aggregate([
      { $match: { paymentDate: { $gte: startDate, $lte: endDate } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);

    chartData.push({
      month: `${monthNames[monthDate.getMonth()]} ${monthDate.getFullYear()}`,
      total: result[0]?.total || 0,
    });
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

module.exports = {
  getDashboardStats,
  getRevenueChart,
  getLeadSourceBreakdown,
  getCourseEnrollmentBreakdown,
  getTodayFollowUpList,
};