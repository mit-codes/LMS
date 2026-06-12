GLOBAL PROJECT CONTEXT (read this carefully before writing any code):

Project: Toptel Skill Academy — an institute management system combining LMS + CRM + ERP functionality.
Stack: MERN (MongoDB Atlas + Express.js + React + Node.js)
Current focus: Backend only (Node.js + Express.js + MongoDB/Mongoose)

--- FOLDER STRUCTURE (follow exactly, never deviate) ---

server/
  src/
    config/
      db.js
      cloudinary.js
    controllers/
      authController.js
      leadController.js
      studentController.js
      courseController.js
      batchController.js
      facultyController.js
      attendanceController.js
      feeController.js
      dashboardController.js
    middleware/
      authMiddleware.js
      roleMiddleware.js
      uploadMiddleware.js
      errorMiddleware.js
    models/
      User.js | Lead.js | Student.js | Course.js | Batch.js
      Faculty.js | Attendance.js | FeeStructure.js
      Installment.js | Payment.js | Counter.js
    routes/
      authRoutes.js | leadRoutes.js | studentRoutes.js
      courseRoutes.js | batchRoutes.js | facultyRoutes.js
      attendanceRoutes.js | feeRoutes.js | dashboardRoutes.js
    utils/
      generateStudentId.js
      generateReceipt.js
      apiResponse.js
    validations/
      leadValidation.js
      studentValidation.js
      feeValidation.js
  server.js
  .env

--- API RESPONSE FORMAT (use this in every single controller, no exceptions) ---

// Success:
res.status(200).json({ success: true, message: "...", data: {...} });

// Error:
res.status(400).json({ success: false, message: "...", error: "ERROR_CODE" });

// List with pagination:
res.status(200).json({ success: true, message: "...", data: [...], pagination: { total, page, limit, pages } });

--- PATTERNS (follow all of these always) ---

1. Every controller function must be wrapped with express-async-handler
2. Never use try/catch inside controllers — the global errorMiddleware handles it
3. Passwords are ALWAYS hashed with bcryptjs before saving — never stored plaintext
4. JWT tokens contain: { userId, role, name }
5. All delete operations are SOFT deletes: set status = "Archived" or isDeleted = true
6. Never return the password field in any API response (use .select("-password"))
7. All monetary values in INR (Indian Rupees)
8. Student IDs format: TSA-YYYY-NNN (e.g. TSA-2024-001)
9. Admission Numbers format: ADM-YYYY-NNN
10. Receipt Numbers format: RCP-YYYY-NNN
11. Multi-collection writes MUST use MongoDB Transactions (Session)
12. Controllers only contain logic — no inline route definitions
13. Routes files only define routes — no business logic
```