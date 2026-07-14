# Backend Report (Express + MongoDB / Mongoose)

This document describes what the backend server can do, the full request flow (which middleware runs and how), every available API endpoint (grouped by module), and the technical differences/implementation approach used across the system.

---

## 1) High-level: What this backend is responsible for

The backend is an Express.js + MongoDB (Mongoose) REST API for an academy / training system. It supports:

- **Authentication & Authorization**
  - Login/logout style auth via **JWT Bearer token**
  - Role-based access control: **admin** and **student**
  - Password change + forgot/reset password flows
- **CRM / Leads**
  - Create/update leads, follow-ups, schedule demo
  - Convert lead to **admission** (creates `User`, `Student`, `FeeStructure`, `Installments`, updates `Batch`)
  - Export/import leads using CSV
- **Students / Admissions**
  - Student CRUD (admin)
  - Update student status (admin), including batch capacity adjustments on “Dropped”
  - Upload student photo/documents (Cloudinary)
  - Attendance summary for a student (admin)
  - Student “my” endpoints: profile, attendance, fees, batch info, dashboard stats
- **Courses & Batches**
  - CRUD for courses and batches (admin only)
- **Faculty**
  - Faculty CRUD (admin only)
  - Faculty photo upload (Cloudinary)
  - Faculty status toggle
- **Attendance**
  - For admins: sessions list by batch/month, mark attendance (upsert), generate reports, low-attendance alerts
  - For students: attendance calendar for month/year
- **Fees & Payments**
  - For admins: pending/overdue lists, record payments (with receipt PDF upload to Cloudinary)
  - For students: view fee structure, installments, and payments
  - Download/serve receipt (generates and uploads if missing)
  - Revenue stats
- **Dashboard (Admin)**
  - Aggregated stats, revenue chart (last 6 months), lead sources breakdown, course enrollment breakdown, today follow-ups, upcoming demos
- **Notifications**
  - User notifications feed, unread count, mark as read, mark all as read, delete

---

## 2) Server entrypoint & base paths

### Entry file
- `server/src/server.js`

### Base URL mount points
The server mounts routes on both:

- `app.use('/api/v1', mainRoutes);`
- `app.use('/api', mainRoutes);`

So every endpoint inside `mainRoutes` is reachable under:
- `/api/v1/...`
- `/api/...`

Example:
- `router.use('/auth', authRoutes)` becomes:
  - `GET /api/v1/auth/me`
  - `GET /api/auth/me`

---

## 3) Global middleware chain (full request flow)

The middleware order in `server/src/server.js` is the key to understanding request behavior.

### Environment requirements
At startup, it requires:
- `MONGO_URI`
- `JWT_SECRET`

If missing, the server throws immediately.

### Security & performance middlewares
1. **CORS**
   - Uses `CORS_ORIGIN` or `CLIENT_URL`
   - If `CORS_ORIGIN` is `*`, CORS allows all origins
   - Enables credentials only when origin is not `*`

2. **Compression**
   - `app.use(compression())`

3. **Helmet**
   - `helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false })`

4. **Mongo sanitize**
   - `express-mongo-sanitize()` prevents Mongo operator injection

5. **HTTP Parameter Pollution protection**
   - `hpp({ whitelist: ['status','source','courseInterested','mode','days','role'] })`

6. **Rate limiting** (skipped in test)
   - Global: 100 requests / 15 minutes per IP
   - Auth-specific limiter for:
     - `POST /api/auth/login`
     - `POST /api/auth/forgot-password`
     - `PUT /api/auth/change-password`
     - `POST /api/auth/reset-password`
   - Max auth attempts: 15 / 15 minutes per IP

7. **Logger**
   - `morgan("dev")`

8. **Body parsers**
   - `express.json({ limit: "1mb" })`
   - `express.urlencoded({ extended: true, limit: "1mb" })`

### Health endpoint
- `GET /api/health`
  - Checks `mongoose.connection.readyState`
  - Returns:
    - `200` if connected
    - `503` if DB not connected
  - Includes:
    - `success`, `message`, `version`, `dbState`, `timestamp`

### Routing & error flow
1. Routes:
   - `app.use('/api/v1', mainRoutes)`
   - `app.use('/api', mainRoutes)`
2. 404 handler:
   - `notFound` from `middleware/errorMiddleware.js`
3. Central error handler:
   - `errorHandler` from `middleware/errorMiddleware.js`

---

## 4) How authorization works (middleware)

### `protect` middleware
File: `server/src/middleware/authMiddleware.js`

Applies to most routes using `router.use(protect)` or per-route.

Flow:
1. Reads JWT from header:
   - `Authorization: Bearer <token>`
2. Verifies with `jwt.verify(token, JWT_SECRET)`
3. Fetches user from Mongo: `User.findById(decoded.userId).select("-password")`
4. Checks `user.isActive`
5. Sets:
   - `req.user = user`
6. Calls `next()`

Errors:
- Missing token → `401 Not authorized, no token`
- Invalid/expired token → `401`

### `allowOnly(...roles)` middleware
File: `server/src/middleware/roleMiddleware.js`

Used like:
- `router.use(protect, allowOnly("admin"))`

Flow:
- If `req.user.role` is not in roles → `403 Access denied`

---

## 5) Validation & error response style

### Zod validation middleware
File: `server/src/middleware/validationMiddleware.js`

- `validate(schema, source="body")`
- `schema.parse(req[source])`
- On Zod error:
  - Uses `errorResponse(...)` from `utils/apiResponse.js`
  - Response:
    - `success: false`
    - `message: first error message`
    - `error: "VALIDATION_ERROR"`

### Centralized error handler
File: `server/src/middleware/errorMiddleware.js`

Converts common errors to readable HTTP responses:
- `CastError` → `404 Resource not found`
- `ValidationError` → `400`
- Duplicate key `11000` → `400 Duplicate value...`
- `JsonWebTokenError` → `401 Invalid token`
- `TokenExpiredError` → `401 Token expired...`

---

## 6) Uploads & file handling (multer + Cloudinary)

### Cloudinary config + upload storage
File: `server/src/config/cloudinary.js`

- Uses `cloudinary` credentials from env:
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- Storage folder: `toptel-skill-academy`
- Allowed formats: `jpg`, `jpeg`, `png`, `pdf`
- `resource_type: "auto"`

### multer middleware wrappers
File: `server/src/middleware/uploadMiddleware.js`

Uploads:
- `uploadPhoto = upload.single("photo")`
- `uploadDocument = upload.single("document")`
- `uploadCsv = multer({ storage: multer.memoryStorage(), ... }).single("file")`

Important note:
- CSV import uses **memory** (buffer in RAM), then controller parses it.
- Photos/docs use Cloudinary storage directly (files uploaded to Cloudinary).

---

## 7) Unified response helpers (success/error/pagination)

File: `server/src/utils/apiResponse.js`

Common patterns:
- `successResponse(res, message, data?, statusCode=200)`
- `errorResponse(res, message, errorCode="ERROR", statusCode=400)`
- `listResponse(res, message, data, total, page, limit)`
  - Includes `pagination: { total, page, limit, pages }`

Most list endpoints use `page` and `limit`.

---

## 8) API endpoints list (grouped by module)

All endpoints exist under:
- `/api/...` and `/api/v1/...`

Unless otherwise stated, endpoints are JSON.

---

# A) Health

## `GET /api/health`
- Response: service/DB health
- No auth required.

---

# B) Authentication & User

## `POST /auth/login`
- Body: `{ email, password }`
- Protected: No
- Returns: `{ token, user: { _id, name, email, role, studentRef } }`

## `GET /auth/me`
- Auth: `protect`
- Role: any authenticated user
- Response: populated student info (if exists) via `populate("studentRef", ...)`

## `PUT /auth/change-password`
- Auth: `protect`
- Body: `{ currentPassword, newPassword }`

## `POST /auth/forgot-password`
- Body: `{ email }`
- Sends reset email with tokenized URL

## `POST /auth/reset-password/:token`
- Body: `{ password }`
- Resets token if not expired.

---

# C) Leads (Admin)

Routes mounted with:
- `router.use(protect, allowOnly("admin"))`

## `GET /leads/`
### Query params:
- `status, source, courseInterested, isConverted`
- `search` (name/mobile regex)
- `dateFrom, dateTo`
- `page, limit`
### Returns:
- paginated lead list

## `GET /leads/export`
- No explicit validate schema
- Query supports same filters as list
- Response:
  - `Content-Type: text/csv`
  - `Content-Disposition: attachment`
- Streams CSV using cursor.

## `POST /leads/import`
- Auth admin
- Upload: `uploadCsv` expects multipart field `file`
- Response: imported count + optional errors

## `POST /leads/`
- Auth admin
- Body validated by Zod `leadCreateSchema`
- Creates lead with checks:
  - mobile must be unique among unconverted leads and students

## `GET /leads/:id`
- Returns lead with:
  - populated course
  - populated convertedStudentId (if converted)

## `PUT /leads/:id`
- Auth admin
- Validates by `leadUpdateSchema`
- Updates allowed fields; handles soft-deleted leads.

## `DELETE /leads/:id`
- Soft delete:
  - sets `lead.status = "Deleted"`

## `POST /leads/:id/followup`
- Zod: `followUpSchema`
- Cannot add follow-up if already converted (`lead.isConverted`)

## `POST /leads/:id/demo`
- Schedules demo:
  - body `{ scheduledDate, scheduledTime, mode }`
- Updates `lead.demo` + sets `lead.status = "Demo Scheduled"`

## `PATCH /leads/:id/demo/attended`
- body: `{ attended }`
- Updates demo attended flag & lead status

## `POST /leads/:id/convert`
Converts lead → admission (student). Admin-only.

Body includes:
- Student profile fields
- `courseId`, `batchId`
- Fee structure:
  - `totalFee`, `registrationFee`, `discount`, `discountReason`, `scholarship`, `netPayable`
- `installmentPlan` array with amounts/dueDates

Side effects / internal flow:
1. Validates lead not deleted, not already converted
2. Validates course is Active
3. Validates batch exists and belongs to course
4. Validates batch capacity (`enrolledCount < maxCapacity`)
5. Validates installment plan total equals `netPayable`
6. Checks student mobile/email uniqueness
7. Creates:
   - `User` (role: student, default password)
   - `Student` (studentId + admissionNumber generated)
   - `FeeStructure`
   - `Installments`
8. Updates:
   - `Batch.enrolledCount += 1`
   - Lead:
     - `isConverted = true`
     - `convertedStudentId` set
     - status = "Converted"
9. On success:
   - returns login credentials to share with student
10. Uses try/catch to rollback created docs on failure.

---

# D) Students (Admin + Student)

Mounted with:
- `router.use(protect)`
- Admin-only endpoints guarded by `allowOnly("admin")`
- Student “my/*” endpoints guarded by `allowOnly("student")`

## Student endpoints (role: student)

### `GET /students/my/profile`
- returns student profile populated with course and batch
- removes `documents` from response

### `GET /students/my/attendance?month=...&year=...`
- returns monthly calendar:
  - for each session date: status or `"N/A"`

### `GET /students/my/fees`
- returns:
  - feeStructure
  - installments
  - payments (sorted by paymentDate desc)

### `GET /students/my/batch`
- returns batch + course info
- populates faculty minimal fields from batch

### `GET /students/my/dashboard`
- returns aggregated dashboard stats:
  - attendance percentage
  - pending fee
  - next pending installment

---

## Admin endpoints (role: admin)

### `GET /students/`
Query params:
- `status, courseId, batchId, search, page, limit`

Uses listResponse with pagination.

### `POST /students/`
Body validated by Zod `conversionSchema` (from studentValidation.js)

Creates admission with:
- `installmentPlan` and fee validation:
  - sum(installmentPlan.amount) equals netPayable
- Checks:
  - unique mobile
  - unique email -> both `User` and `Student`

Also creates:
- `User` + `Student` + `FeeStructure` + `Installments`
- Updates `Batch.enrolledCount += 1`

### `GET /students/:id`
- admin fetch with populated related models
- additionally fetches fee structure and installments

### `PUT /students/:id`
- updates allowed student fields

### `PATCH /students/:id/status`
- body `{ status }`
- Valid statuses: `Active`, `On Hold`, `Completed`, `Dropped`
- Side effects:
  - if `Dropped`: decrements batch enrolledCount and sets completionDate
  - if `Completed`: sets completionDate
  - sends notifications to student user + admins

### `POST /students/:id/photo`
- multipart upload field `"photo"`
- Cloudinary upload middleware `uploadPhoto`
- Updates student photo (and User.photo if exists)

### `POST /students/:id/documents`
- multipart upload field `"document"`
- body must include `docType`
- Appends to `student.documents[]`

### `GET /students/:id/attendance`
- summary for admin:
  - attendance totals + last 6 months breakdown

---

# E) Courses (Admin)

Routes:
- `router.use(protect, allowOnly("admin"))`

## `GET /courses/`
- list courses
## `POST /courses/`
- create course
## `GET /courses/:id`
## `PUT /courses/:id`
## `DELETE /courses/:id`

(Implementation detail is in `courseController.js`—endpoints are standard CRUD guarded by admin.)

---

# F) Batches (Admin)

Routes:
- `router.use(protect, allowOnly("admin"))`

## `GET /batches/`
## `POST /batches/`
## `GET /batches/:id`
## `PUT /batches/:id`
## `DELETE /batches/:id`

---

# G) Faculty (Admin)

Routes:
- `router.use(protect, allowOnly("admin"))`

## `GET /faculty/`
## `POST /faculty/`
- multipart field `"photo"` uploaded to Cloudinary
## `GET /faculty/:id`
## `PUT /faculty/:id`
- multipart field `"photo"` uploaded to Cloudinary
## `DELETE /faculty/:id`
## `PATCH /faculty/:id/status`
- toggle active/inactive

---

# H) Attendance (Admin + Student)

Routes:
- `router.use(protect)` on the router
- Admin endpoints guarded by `allowOnly("admin")`
- A special middleware force for students:
  - `forceOwnStudentId` for `GET /attendance/student/:studentId`

## Student view

### `GET /attendance/student/:studentId?month=...&year=...`
- If user is student:
  - middleware overwrites `req.params.studentId` to their own `studentRef`
- Returns student calendar + stats:
  - present/absent/late + percentage

## Admin session management

### `GET /attendance/batch/:batchId/sessions?month=...&year=...`
- returns sessions for month:
  - date + counts (present/absent/late)
  - markedBy

### `GET /attendance/batch/:batchId/date/:date`
- checks if a session exists for that date (UTC normalized)
- If exists:
  - populates `records.studentId` (name/studentId/photo)
- If not:
  - returns a template array of active students with status=null

### `POST /attendance/mark`
- body:
  - `{ batchId, date, records: [{ studentId, status }], markedBy }`
- Validates:
  - non-empty records array
  - status is one of Present/Absent/Late
  - all students belong to batch
- Upserts attendance session document.
- Sends admin notification + student notifications for Absent/Late.

### `GET /attendance/report?batchId=...&startDate=...&endDate=...`
- Builds per-student attendance report for active students in the batch
- Calculates:
  - present/absent/late/percentage
- Returns sorted report (by percentage ascending)

### `GET /attendance/alerts`
- Aggregation-based “low attendance alerts”
- Looks for percentage < 75%

---

# I) Fees & Payments (Admin + Student)

Routes:
- `router.use(protect)`
- student self-access handled via `forceOwnStudentId` for `/fees/student/:studentId`

## Student view

### `GET /fees/student/:studentId`
- If user.role === "student":
  - overrides `req.params.studentId` to `req.user.studentRef`
- Returns fee structure + installments + payments

### `GET /fees/payment/:id/receipt`
- Generates or fetches receipt PDF URL
- If logged in as student:
  - ensures payment.studentId matches studentRef

## Admin fee management

### `GET /fees/pending?page=&limit=`
- returns installments with status Pending
- populated student + batch

### `GET /fees/overdue?page=&limit=`
- returns installments with status Overdue + daysOverdue

### `POST /fees/payment`
- body validated by `paymentSchema` (Zod)
- body required fields:
  - `studentId, installmentId, amount, paymentDate, paymentMode, referenceNo?, notes?`
- Flow:
  1. Validate installment exists and belongs to student
  2. If installment already Paid → reject
  3. Generate receipt PDF into buffer
  4. Upload receipt PDF to Cloudinary (upload_stream)
  5. Create Payment record
  6. Update Installment status Paid
  7. Update FeeStructure:
     - amountPaid += amount
     - amountPending -= amount
  8. Notify student + admins

### `GET /fees/revenue?year=...`
- returns revenue summary for:
  - today, this month, this year
  - total collected
  - pending total (sum of pending installments)
  - overdue total (sum of overdue installments)

---

# J) Dashboard (Admin)

Routes:
- `router.use(protect, allowOnly("admin"))`

## `GET /dashboard/stats`
- Aggregated counts:
  - total leads, new leads today, converted leads today, conversionRate
  - follow-ups today
  - demos scheduled today
  - admissions this month, active students, active batches
  - revenue this month
  - pending & overdue fees total

## `GET /dashboard/revenue-chart`
- last 6 months revenue chart from Payment aggregates

## `GET /dashboard/lead-sources`
- aggregation of Lead.source counts

## `GET /dashboard/course-enrollment`
- aggregation of active students by courseId

## `GET /dashboard/today-followups`
- list of up to 10 leads requiring follow-up today or “Follow-up Pending”
- includes lastFollowUp snapshot

## `GET /dashboard/upcoming-demos`
- upcoming demos scheduled from today
- excludes attended demos and deleted leads

---

# K) Notifications (Authenticated)

Routes:
- `router.use(protect)`

## `GET /notifications/`
- Query:
  - `page, limit`
  - `unreadOnly=true` optional
- Filters by `userId=req.user._id`

## `GET /notifications/unread-count`
- returns unread count

## `PATCH /notifications/read-all`
- marks all unread notifications as read

## `PATCH /notifications/:id/read`
- marks one notification as read

## `DELETE /notifications/:id`
- deletes a notification for current user

---

## 9) Middleware & flow examples (end-to-end)

### Example: Admin creates a lead
Request:
- `POST /leads`
- Headers: `Authorization: Bearer <admin-jwt>`
Flow:
1. Global middlewares run (CORS/helmet/sanitize/hpp/rateLimit)
2. `/api/auth...`? no; route is `/leads`
3. `protect`
   - validates JWT and sets `req.user`
4. `allowOnly("admin")` verifies role
5. `validate(leadCreateSchema)` parses req.body with Zod
6. `leadController.createLead`
   - checks mobile uniqueness across leads/students
   - validates courseInterested if provided
   - creates Lead
   - triggers `notifyAdmins(...)` (async; failure ignored)
7. returns `successResponse(...)`

### Example: Admin records fee payment
Request:
- `POST /fees/payment`
Flow:
1. `protect` + `allowOnly("admin")`
2. `validate(paymentSchema)` for body
3. `feeController.recordPayment`
   - generate receipt PDF buffer
   - Cloudinary `upload_stream` to store PDF
   - create Payment doc
   - mark Installment paid + update FeeStructure totals
   - notify student/admin
4. `successResponse` with `{ payment, receiptUrl }`

### Example: Student reads own fee record
Request:
- `GET /fees/student/:studentId`
Flow:
1. `protect` sets req.user
2. `forceOwnStudentId` overwrites params if role is student
3. `feeController.getStudentFees` reads effective studentId
4. returns fee structure + installments + payments

---

## 10) “Different tech used anywhere?” — key implementation differences

These are the notable tech patterns you should understand as a dev:

1. **JWT Auth vs Role Middleware**
   - `protect` handles identity (JWT → `req.user`)
   - `allowOnly` handles authorization (role check)

2. **Zod Validation for request bodies**
   - Used via `validationMiddleware.validate(schema)`
   - Ensures payload shape/constraints before hitting controllers

3. **Cloudinary uploads**
   - File uploads:
     - Photo/doc uploads: multer directly stores via `CloudinaryStorage`
     - Receipt PDFs: generated in-memory buffer then uploaded with `cloudinary.uploader.upload_stream(...)`

4. **Mongo soft delete strategy**
   - Leads use `status="Deleted"` instead of physical deletion

5. **CSV Export vs CSV Import**
   - Export:
     - uses Mongo cursor streaming
     - writes CSV chunks directly to response stream
   - Import:
     - uses multer memory storage (file buffer)
     - controller parses CSV into objects and validates rows
     - uses Mongo transaction (`mongoose.startSession()`) and `insertMany` with `ordered:false`

6. **Attendance “upsert” model**
   - Mark attendance uses `findOneAndUpdate(..., { upsert: true })`
   - Date is normalized to UTC midnight to avoid mismatches

7. **Aggregations for dashboards & reports**
   - Admin dashboard and alerts use MongoDB aggregation pipelines (`aggregate`, `$group`, `$lookup`, `$unwind`, `$project`).

---

## 11) Notes for junior devs (important behavioral points)

- This backend is designed so **almost every request returns either**
  - `successResponse` format or
  - `errorResponse` format
- Authorization:
  - If you add a new endpoint, you almost always need:
    - `protect` and sometimes `allowOnly("admin")`
- Validation:
  - Use Zod validation middleware for any endpoint that accepts user input.
- When using uploaded files:
  - Ensure the frontend sends multipart fields named exactly:
    - `"photo"`, `"document"`, `"file"`
- When adding new list endpoints:
  - Prefer `listResponse` with `page/limit` pagination.

---

## 12) Quick map: “What can the server perform?”

From the first to last feature:

1. `GET /api/health` → health check (including DB state)
2. Auth:
   - login
   - me/profile
   - password change
   - forgot/reset password
3. CRM:
   - leads CRUD
   - follow-ups
   - schedule demo + mark attended
   - convert leads to full admissions
   - export/import via CSV
4. Admissions / students:
   - students CRUD + status transitions
   - upload photo/documents
   - student “my/*” pages
5. Courses/batches/faculty:
   - basic CRUD and admin-only operations
6. Attendance:
   - sessions listing
   - mark attendance (upsert)
   - student calendars
   - admin reports + alerts
7. Fees:
   - view student fee data
   - admin pending/overdue lists
   - record payment + receipt generation/upload
   - download receipt
   - revenue stats
8. Dashboard:
   - admin aggregated stats + charts-style breakdown
9. Notifications:
   - user notifications feed and read/unread management

---
