/**
 * ============================================================================
 * TOPTEL SKILL ACADEMY — Backend API
 * ============================================================================
 *
 * API REFERENCE — ALL ENDPOINTS
 * ============================================================================
 *
 * --- AUTH ---
 * POST   /api/auth/login              [PUBLIC]        Admin or Student login
 * GET    /api/auth/me                 [ANY]           Get logged-in user profile
 * PUT    /api/auth/change-password    [ANY]           Change logged-in user password
 *
 * --- LEADS (CRM) ---
 * GET    /api/leads                   [ADMIN]         List all leads with filters & pagination
 * POST   /api/leads                   [ADMIN]         Create a new lead
 * GET    /api/leads/:id               [ADMIN]         Get lead by ID with follow-ups
 * PUT    /api/leads/:id               [ADMIN]         Update lead details
 * DELETE /api/leads/:id               [ADMIN]         Delete an unconverted lead
 * POST   /api/leads/:id/followup      [ADMIN]         Add follow-up entry to a lead
 * POST   /api/leads/:id/demo          [ADMIN]         Schedule a demo for a lead
 * PATCH  /api/leads/:id/demo/attended [ADMIN]         Mark demo as attended or not
 * POST   /api/leads/:id/convert       [ADMIN]         Convert lead to student (full admission)
 *
 * --- STUDENTS ---
 * GET    /api/students/my/profile     [STUDENT]       Get own profile
 * GET    /api/students/my/attendance  [STUDENT]       Get own attendance (month/year)
 * GET    /api/students/my/fees        [STUDENT]       Get own fee structure & payments
 * GET    /api/students/my/batch       [STUDENT]       Get own batch & faculty info
 * GET    /api/students/my/dashboard   [STUDENT]       Get student dashboard stats
 * GET    /api/students                [ADMIN]         List all students with filters & pagination
 * GET    /api/students/:id            [ADMIN]         Get student by ID with fee & installment data
 * PUT    /api/students/:id            [ADMIN]         Update student details
 * PATCH  /api/students/:id/status     [ADMIN]         Change student status
 * POST   /api/students/:id/photo      [ADMIN]         Upload student photo
 * POST   /api/students/:id/documents  [ADMIN]         Upload student document
 * GET    /api/students/:id/attendance [ADMIN]         Get student attendance summary
 *
 * --- COURSES ---
 * GET    /api/courses                 [ADMIN]         List all courses
 * POST   /api/courses                 [ADMIN]         Create a new course
 * GET    /api/courses/:id             [ADMIN]         Get course by ID with batches & enrollment
 * PUT    /api/courses/:id             [ADMIN]         Update course
 * DELETE /api/courses/:id             [ADMIN]         Soft-delete (archive) course
 *
 * --- BATCHES ---
 * GET    /api/batches                 [ADMIN]         List all batches with filters
 * POST   /api/batches                 [ADMIN]         Create a new batch
 * GET    /api/batches/:id             [ADMIN]         Get batch by ID with enrolled students
 * PUT    /api/batches/:id             [ADMIN]         Update batch
 * DELETE /api/batches/:id             [ADMIN]         Soft-delete (cancel) batch
 *
 * --- FACULTY ---
 * GET    /api/faculty                 [ADMIN]         List all faculty with active batch count
 * POST   /api/faculty                 [ADMIN]         Create faculty (with photo upload)
 * GET    /api/faculty/:id             [ADMIN]         Get faculty by ID with active batches
 * PUT    /api/faculty/:id             [ADMIN]         Update faculty (with photo upload)
 * PATCH  /api/faculty/:id/status      [ADMIN]         Toggle faculty active/inactive
 *
 * --- ATTENDANCE ---
 * GET    /api/attendance/student/:studentId  [ANY]    Get student attendance (own data for student)
 * GET    /api/attendance/batch/:batchId/sessions [ADMIN]  List attendance sessions for a batch
 * GET    /api/attendance/batch/:batchId/date/:date [ADMIN]  Get session by date or get template
 * POST   /api/attendance/mark         [ADMIN]         Mark/update attendance for a batch session
 * GET    /api/attendance/report       [ADMIN]         Attendance report for a batch in date range
 * GET    /api/attendance/alerts       [ADMIN]         Students with attendance below 75%
 *
 * --- FEES ---
 * GET    /api/fees/student/:studentId [ANY]           Get fee data (own data for student)
 * GET    /api/fees/payment/:id/receipt [ANY]          Download receipt (own payments for student)
 * GET    /api/fees/pending            [ADMIN]         List pending installments
 * GET    /api/fees/overdue            [ADMIN]         List overdue installments with days overdue
 * POST   /api/fees/payment            [ADMIN]         Record payment (generates receipt PDF)
 * GET    /api/fees/revenue            [ADMIN]         Revenue stats & monthly breakdown
 *
 * --- DASHBOARD ---
 * GET    /api/dashboard/stats                     [ADMIN]  Full dashboard stats
 * GET    /api/dashboard/revenue-chart             [ADMIN]  Last 6 months revenue data
 * GET    /api/dashboard/lead-sources              [ADMIN]  Lead source breakdown
 * GET    /api/dashboard/course-enrollment         [ADMIN]  Course enrollment breakdown
 * GET    /api/dashboard/today-followups           [ADMIN]  Today's follow-up list
 *
 * --- NOTIFICATIONS ---
 * GET    /api/notifications                     [ANY]    Get current user's notifications (paginated)
 * GET    /api/notifications/unread-count        [ANY]    Get unread notification count
 * PATCH  /api/notifications/:id/read            [ANY]    Mark a notification as read
 * PATCH  /api/notifications/read-all            [ANY]    Mark all notifications as read
 * DELETE /api/notifications/:id                 [ANY]    Delete a notification
 *
 * ============================================================================
 * 
 * --- AUTH (Additional) ---
 * POST   /api/auth/forgot-password              [PUBLIC] Request password reset link
 * POST   /api/auth/reset-password/:token        [PUBLIC] Reset password with token
 *
 * --- STUDENTS (Additional) ---
 * POST   /api/students                          [ADMIN]  Direct admission (without lead)
 *
 * ============================================================================
 */

const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const dotenv = require("dotenv");

dotenv.config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const leadRoutes = require("./routes/leadRoutes");
const studentRoutes = require("./routes/studentRoutes");
const courseRoutes = require("./routes/courseRoutes");
const batchRoutes = require("./routes/batchRoutes");
const facultyRoutes = require("./routes/facultyRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const feeRoutes = require("./routes/feeRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");
const markOverdueInstallments = require("./jobs/markOverdueInstallments");

connectDB();
markOverdueInstallments();

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || "*", credentials: true }));
app.use(morgan("dev"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Toptel API is running",
    version: "1.0.0",
    timestamp: new Date(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/leads", leadRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/batches", batchRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/fees", feeRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/notifications", notificationRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
