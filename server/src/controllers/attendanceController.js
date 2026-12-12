import asyncHandler from 'express-async-handler';
import Attendance from '../models/Attendance.js';
import Batch from '../models/Batch.js';
import Student from '../models/Student.js';
import { successResponse, errorResponse, listResponse } from '../utils/apiResponse.js';
import { notifyStudent, notifyAdmins } from '../utils/createNotification.js';

const getBatchSessions = asyncHandler(async (req, res) => {
  const { batchId } = req.params;
  const now = new Date();
  const month = parseInt(req.query.month) || now.getMonth() + 1;
  const year = parseInt(req.query.year) || now.getFullYear();

  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59);

  const sessions = await Attendance.find({
    batchId,
    date: { $gte: startDate, $lte: endDate },
  }).sort({ date: -1 });

  const sessionsWithCounts = sessions.map((session) => {
    const totalPresent = session.records.filter((r) => r.status === "Present").length;
    const totalAbsent = session.records.filter((r) => r.status === "Absent").length;
    const totalLate = session.records.filter((r) => r.status === "Late").length;
    return {
      _id: session._id,
      date: session.date,
      totalPresent,
      totalAbsent,
      totalLate,
      markedBy: session.markedBy,
    };
  });

  return listResponse(res, "Sessions fetched successfully", sessionsWithCounts, sessionsWithCounts.length, 1, sessionsWithCounts.length);
});

const getSessionByDate = asyncHandler(async (req, res) => {
  const { batchId, date } = req.params;

  const parsedDate = new Date(date);
  parsedDate.setUTCHours(0, 0, 0, 0);

  const session = await Attendance.findOne({ batchId, date: parsedDate });

  if (session) {
    const populated = await Attendance.findById(session._id).populate(
      "records.studentId",
      "name studentId photo"
    );
    return successResponse(res, "Session found", { isExisting: true, session: populated });
  }

  const students = await Student.find({ batchId, status: "Active" }).select("_id name studentId photo");

  const template = students.map((s) => ({
    studentId: { _id: s._id, name: s.name, studentId: s.studentId, photo: s.photo },
    status: null,
  }));

  return successResponse(res, "No session found for this date", {
    isExisting: false,
    batchId,
    date: parsedDate,
    records: template,
  });
});

const markAttendance = asyncHandler(async (req, res) => {
  const { batchId, date, records, markedBy, topic, conceptId, facultyId } = req.body;

  if (!batchId || !date || !records || !Array.isArray(records) || records.length === 0) {
    return errorResponse(res, "batchId, date, and non-empty records array are required", "VALIDATION_ERROR", 400);
  }

  const validStatuses = ["Present", "Absent", "Late"];
  const invalidRecord = records.find((r) => !validStatuses.includes(r.status));
  if (invalidRecord) {
    return errorResponse(res, `Invalid status "${invalidRecord.status}". Must be Present, Absent, or Late`, "VALIDATION_ERROR", 400);
  }

  const studentIds = records.map(r => r.studentId);
  const validStudents = await Student.countDocuments({ _id: { $in: studentIds }, batchId });
  if (validStudents !== studentIds.length) {
    return errorResponse(res, "One or more students do not belong to this batch", "VALIDATION_ERROR", 400);
  }

  const parsedDate = new Date(date);
  parsedDate.setUTCHours(0, 0, 0, 0);

  const updatePayload = { records, markedBy, batchId, date: parsedDate };
  if (topic !== undefined) updatePayload.topic = topic;
  if (conceptId !== undefined) updatePayload.conceptId = conceptId;
  if (facultyId !== undefined) updatePayload.facultyId = facultyId;

  const session = await Attendance.findOneAndUpdate(
    { batchId, date: parsedDate },
    { $set: updatePayload },
    { upsert: true, new: true, runValidators: true }
  );

  if (conceptId || topic) {
    const targetConcept = conceptId || topic;
    await Batch.findByIdAndUpdate(batchId, {
      $addToSet: { coveredConceptIds: targetConcept }
    });
  }

  const batch = await Batch.findById(batchId).select('name');
  const dateStr = parsedDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  notifyAdmins({
    title: 'Attendance Marked',
    message: `Attendance for ${batch?.name || 'Batch'} on ${dateStr} has been marked`,
    type: 'attendance',
    link: `/admin/attendance?batchId=${batchId}&date=${parsedDate.toISOString().split('T')[0]}`,
  }).catch((err) => console.error('[NOTIFICATION ERROR] Attendance marked notification failed:', err.message));

  const absentLateRecords = records.filter(r => r.status === 'Absent' || r.status === 'Late');
  if (absentLateRecords.length > 0) {
    const students = await Student.find({
      _id: { $in: absentLateRecords.map(r => r.studentId) },
    }).select('userId name');
    for (const student of students) {
      const record = absentLateRecords.find(r => r.studentId.toString() === student._id.toString());
      if (student.userId) {
        notifyStudent(student.userId, {
          title: record.status === 'Absent' ? 'Marked Absent' : 'Marked Late',
          message: `You were marked ${record.status} for ${batch?.name || 'your batch'} on ${dateStr}`,
          type: 'attendance',
          link: '/student/attendance',
        }).catch((err) => console.error('[NOTIFICATION ERROR] Student attendance notification failed:', err.message));
      }
    }
  }

  return successResponse(res, "Attendance marked successfully", session);
});

const getStudentAttendance = asyncHandler(async (req, res) => {
  const studentId = req.params.id;

  if (!studentId) {
    return errorResponse(res, "Student ID is required", "VALIDATION_ERROR", 400);
  }

  const student = await Student.findById(studentId).select("batchId name studentId");
  if (!student) {
    return errorResponse(res, "Student not found", "NOT_FOUND", 404);
  }

  // Fetch all attendance records containing this student, including prior batches.
  const sessions = await Attendance.find({
    "records.studentId": student._id,
  })
    .populate({
      path: "batchId",
      select: "name",
      populate: {
        path: "facultyIds",
        select: "name",
      }
    })
    .sort({ date: -1 });

  const calendar = sessions.reduce((acc, session) => {
    const record = session.records.find((r) => r.studentId.toString() === studentId.toString());
    if (!record) return acc; // Skip sessions where no attendance was taken for this student
    const batch = session.batchId;
    let facultyName = "N/A";
    if (batch?.facultyIds?.length > 0) {
      const activeFaculty = batch.facultyIds.find(f => f.name);
      facultyName = activeFaculty?.name || batch.facultyIds[0]?.name || "N/A";
    }
    acc.push({
      date: session.date,
      status: record.status,
      topic: record?.topic || session.topic || null,
      notes: record?.topic || session.topic || null,
      batchName: batch?.name || "N/A",
      facultyName,
    });
    return acc;
  }, []);

  const total = calendar.length;
  const present = calendar.filter((c) => c.status === "Present" || c.status === "Late").length;
  const absent = calendar.filter((c) => c.status === "Absent").length;
  const late = calendar.filter((c) => c.status === "Late").length;
  const percentage = total > 0 ? ((present + late) / total * 100).toFixed(1) : 0;

  return successResponse(res, "Attendance fetched successfully", {
    calendar,
    stats: { total, present, absent, late, percentage: parseFloat(percentage) },
  });
});

const getAttendanceReport = asyncHandler(async (req, res) => {
  const { batchId, startDate, endDate } = req.query;

  if (!batchId) {
    return errorResponse(res, "batchId is required", "VALIDATION_ERROR", 400);
  }

  const batch = await Batch.findById(batchId).populate("courseId", "name");
  if (!batch) {
    return errorResponse(res, "Batch not found", "NOT_FOUND", 404);
  }

  const dateFilter = {};
  if (startDate) dateFilter.$gte = new Date(startDate);
  if (endDate) dateFilter.$lte = new Date(endDate);

  const query = { batchId };
  if (startDate || endDate) query.date = dateFilter;

  const sessions = await Attendance.find(query);

  const students = await Student.find({ batchId, status: "Active" }).select("name studentId mobile");

  const studentReport = students.map((student) => {
    let present = 0;
    let absent = 0;
    let late = 0;

    sessions.forEach((session) => {
      const record = session.records.find((r) => r.studentId.toString() === student._id.toString());
      if (record) {
        if (record.status === "Present") present++;
        else if (record.status === "Absent") absent++;
        else if (record.status === "Late") late++;
      }
    });

    const total = present + absent + late;
    const percentage = total > 0 ? (present / total * 100).toFixed(1) : 0;

    return {
      studentId: student.studentId,
      name: student.name,
      mobile: student.mobile,
      present,
      absent,
      late,
      total,
      percentage: parseFloat(percentage),
    };
  });

  studentReport.sort((a, b) => a.percentage - b.percentage);

  return successResponse(res, "Report generated successfully", {
    batch: { _id: batch._id, name: batch.name, course: batch.courseId },
    students: studentReport,
    totalSessions: sessions.length,
    dateRange: { startDate: startDate || null, endDate: endDate || null },
  });
});

const getAlerts = asyncHandler(async (req, res) => {
  const result = await Attendance.aggregate([
    { $unwind: "$records" },
    {
      $group: {
        _id: "$records.studentId",
        totalSessions: { $sum: 1 },
        present: {
          $sum: {
            $cond: [{ $in: ["$records.status", ["Present", "Late"]] }, 1, 0],
          },
        },
      },
    },
    {
      $project: {
        studentId: "$_id",
        totalSessions: 1,
        present: 1,
        percentage: {
          $cond: [
            { $eq: ["$totalSessions", 0] },
            0,
            { $multiply: [{ $divide: ["$present", "$totalSessions"] }, 100] },
          ],
        },
      },
    },
    { $match: { percentage: { $lt: 75 } } },
    { $sort: { percentage: 1 } },
    {
      $lookup: {
        from: "students",
        localField: "studentId",
        foreignField: "_id",
        as: "student",
      },
    },
    { $unwind: "$student" },
    {
      $lookup: {
        from: "batches",
        localField: "student.batchId",
        foreignField: "_id",
        as: "batch",
      },
    },
    {
      $project: {
        studentObjectId: "$student._id",
        studentId: "$student.studentId",
        name: "$student.name",
        batchName: { $ifNull: [{ $arrayElemAt: ["$batch.name", 0] }, "N/A"] },
        mobile: "$student.mobile",
        percentage: { $round: ["$percentage", 1] },
      },
    },
  ]);

  return successResponse(res, "Low attendance alerts", result);
});

export {
  getBatchSessions,
  getSessionByDate,
  markAttendance,
  getStudentAttendance,
  getAttendanceReport,
  getAlerts,
};