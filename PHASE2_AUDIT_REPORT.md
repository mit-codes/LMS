# Phase 2 — Full Codebase Audit Report

**Project:** Toptel LMS (Toptel Skill Academy)
**Date:** 2025-07-07
**Auditor:** Hermes Agent
**Status:** Complete

---

## Overview

| Severity | Count | What's affected |
|---|---|---|
| 🔴 Critical | 8 | Data integrity, security, unreachable features |
| 🟡 Functional | 11 | Missing endpoints, broken features, UX flows |
| 🟠 UI/UX | 7 | Visual consistency, missing components, empty states |
| **Total** | **26 issues** | |

---

## 🔴 CRITICAL ISSUES

---

### Issue #1 — Lead Conversion Lacks MongoDB Transaction

| Field | Value |
|---|---|
| Severity | 🔴 Critical |
| File | `/mnt/d/2 Work/Toptel/LMS/server/src/controllers/leadController.js` |
| Line | 212–368 |
| Affected function | `convertLead` |

**Problem:**
`convertLead` performs 7 sequential MongoDB writes without wrapping them in a MongoDB transaction:

1. `User.create` — creates login credentials
2. `Student.create` — creates student record
3. `User.findByIdAndUpdate` — sets `studentRef` on user
4. `FeeStructure.create` — creates fee plan
5. `Installment.insertMany` — creates payment schedule
6. `Batch.findByIdAndUpdate` — increments `enrolledCount`
7. `Lead.findByIdAndUpdate` — marks lead as converted

If the server crashes between any two operations, the catch block's manual rollback (lines 363–366) never executes, leaving orphan records. For example, if the crash happens after User.create but before Student.create, a User exists with no corresponding Student and no `studentRef`, consuming a user identity that can never be used.

**Blueprint says:**
"Multi-document transactions are required for financial operations involving admissions, where partial failures would create data inconsistency."

**Solution:**
Wrap all writes inside `mongoose.startSession()` + `session.startTransaction()`:

```javascript
const session = await mongoose.startSession();
session.startTransaction();
try {
  const [newUser] = await User.create([{...}], { session });
  const [newStudent] = await Student.create([{...}], { session });
  await User.findByIdAndUpdate(newUser._id, { studentRef: newStudent._id }, { session });
  const [newFeeStructure] = await FeeStructure.create([{...}], { session });
  await Installment.insertMany(installmentDocs, { session });
  await Batch.findByIdAndUpdate(batchId, { $inc: { enrolledCount: 1 } }, { session });
  await Lead.findByIdAndUpdate(req.params.id, { ... }, { session });
  await session.commitTransaction();
  session.endSession();
} catch (err) {
  await session.abortTransaction();
  session.endSession();
  throw err;
}
```

---

### Issue #2 — Student Creation Lacks MongoDB Transaction

| Field | Value |
|---|---|
| Severity | 🔴 Critical |
| File | `/mnt/d/2 Work/Toptel/LMS/server/src/controllers/studentController.js` |
| Line | 457–529 |
| Affected function | `createStudent` |

**Problem:**
Same transactionless pattern as Issue #1 — admin-side direct student admission creates User, Student, FeeStructure, Installments, and increments batch enrolledCount with no atomicity. Same orphan-record risk on crash.

**Blueprint says:**
"Multi-document transactions required for admissions."

**Solution:**
Same transaction wrapping as Issue #1.

---

### Issue #3 — Payment Recording Lacks MongoDB Transaction

| Field | Value |
|---|---|
| Severity | 🔴 Critical |
| File | `/mnt/d/2 Work/Toptel/LMS/server/src/controllers/feeController.js` |
| Line | 130–165 |
| Affected function | `recordPayment` |

**Problem:**
`recordPayment` creates a Payment document, marks an Installment as "Paid", and updates FeeStructure.amountPaid/amountPending — all without a transaction. If the server crashes after Payment.create but before FeeStructure.findByIdAndUpdate, the FeeStructure shows incorrect amountPaid. This creates a permanent accounting discrepancy because:

1. The Payment exists in the database
2. The Installment is still "Pending"
3. The FeeStructure.amountPaid is wrong
4. There is no reconciliation tool in the UI to detect or fix this mismatch

**Blueprint says:**
"Payment records must be atomic — receipts and balance updates must succeed or fail together."

**Solution:**
Wrap all three writes in a MongoDB transaction:

```javascript
const session = await mongoose.startSession();
session.startTransaction();
try {
  const [newPayment] = await Payment.create([{
    feeStructureId, studentId, installmentId,
    amount: paymentAmount, paymentDate: new Date(),
    paymentMode, referenceNo: paymentRef,
    receiptUrl, notes, recordedBy: req.user._id,
  }], { session });
  await Installment.findByIdAndUpdate(installmentId, { status: "Paid", paidDate: new Date() }, { session });
  const feeStructure = await FeeStructure.findById(feeStructureId, null, { session });
  const newAmountPaid = (feeStructure.amountPaid || 0) + paymentAmount;
  await FeeStructure.findByIdAndUpdate(feeStructureId, {
    amountPaid: newAmountPaid,
    amountPending: feeStructure.netPayable - newAmountPaid,
  }, { session });
  await session.commitTransaction();
  session.endSession();
} catch (err) {
  await session.abortTransaction();
  session.endSession();
  throw err;
}
```

---

### Issue #4 — Counter Race Condition Produces Duplicate IDs

| Field | Value |
|---|---|
| Severity | 🔴 Critical |
| File | `/mnt/d/2 Work/Toptel/LMS/server/src/utils/generateStudentId.js` |
| Line | 20–30 |
| Affected function | `getOrCreateCounter` |

**Problem:**
The counter function reads the current sequence number (`Counter.findById`), then separately increments it (`Counter.findByIdAndUpdate` with `$inc`). Under concurrent requests — e.g., two students admitted simultaneously — both requests read `seq=5`, then both set it to 6, producing **duplicate Student IDs** (e.g., both receive "TSA-2025-006") and **duplicate Admission Numbers**.

**Blueprint says:**
"Sequential unique IDs must be generated atomically — no two students shall ever receive the same ID."

**Solution:**
Replace the read-then-write pattern with a single atomic `findOneAndUpdate` that upserts and increments in one operation:

```javascript
const getOrCreateCounter = async (name, currentYear) => {
  const counter = await Counter.findOneAndUpdate(
    { _id: name, year: currentYear },
    { $inc: { seq: 1 } },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: { seq: 1, year: currentYear },
    }
  );
  return counter;
};
```

---

### Issue #5 — Weak Default Password Pattern

| Field | Value |
|---|---|
| Severity | 🔴 Critical |
| File | `/mnt/d/2 Work/Toptel/LMS/server/src/controllers/leadController.js` |
| Line | 279 |
| Affected variable | `defaultPassword` |

**Problem:**
The default password is generated as `${studentName.toLowerCase().replace(/\s+/g, '')}@123`. This produces predictable passwords like:
- "Rahul Sharma" → `rahulsharma@123`
- "Priya Singh" → `priyasingh@123`
- "Amit Kumar" → `amitkumar@123`

This is dictionary-attackable (common `@123` suffix), shares patterns across all students, and the plain text is returned in the API response body (lines 355–357) where any frontend code or browser extension could log it. Students are never notified of their password via email (see Issue #6), so this weak password persists until manually changed.

**Blueprint says:**
"Auto-generated credentials must use strong random passwords that meet minimum security standards."

**Solution:**
Use `crypto.randomBytes` to generate a strong 12+ character password:

```javascript
import crypto from 'crypto';
const defaultPassword = crypto.randomBytes(4).toString('hex') + '@Tsa' + Math.floor(10 + Math.random() * 89);
// Example output: "c3a1b2f9@Tsa42"
```

---

### Issue #6 — Missing SMTP Credentials — All Email Fails Silently

| Field | Value |
|---|---|
| Severity | 🔴 Critical |
| File | `/mnt/d/2 Work/Toptel/LMS/.env` (configuration) |
| Line | N/A — missing variables |
| Affected files | `server/src/utils/email.js`, `authController.js` |

**Problem:**
The email module (`server/src/utils/email.js`) configures nodemailer with environment variables EMAIL_USER, EMAIL_PASS, SMTP_HOST, SMTP_PORT. The `.env` file only contains MONGO_URI, JWT_SECRET, CLOUDINARY_URL, and NODE_ENV — **no SMTP credentials exist**. The email transport will fail authentication on every send attempt. There are three places this breaks:

1. `authController.forgotPassword` calls `sendPasswordResetEmail` — users can never reset their password
2. `authController.loginUser` sends no welcome email on new admission
3. `leadController.convertLead` and `notificationController` never deliver admin alerts via email

All failures are silent because `.catch(() => {})` swallows errors (see Issue #7).

**Blueprint says:**
"Email notifications must work for password reset, admission confirmation, and admin alerts."

**Solution:**
Add SMTP credentials to `.env`:

```
EMAIL_USER=noreply@toptelacademy.com
EMAIL_PASS=<actual-email-app-password-or-smtp-credentials>
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
```

---

### Issue #7 — Notification Error Swallowing

| Field | Value |
|---|---|
| Severity | 🔴 Critical |
| File | `/mnt/d/2 Work/Toptel/LMS/server/src/controllers/leadController.js` |
| Line | 342–347 (and parallel locations in studentController.js, notificationController.js) |

**Problem:**
Every call to `notifyAdmins(...)` appends `.catch(() => {})` — an empty catch handler that completely swallows all errors. If Notification.create fails (Mongoose error), if the email send fails (nodemailer auth error), or if the database is unreachable, the system logs nothing. There is zero visibility into notification failures. When combined with Issue #6 (missing SMTP credentials), admins receive no alert that email system is broken.

**Blueprint says:**
"Non-critical notification failures should be logged, not silently ignored."

**Solution:**
Replace empty `.catch()` with error logging:

```javascript
notifyAdmins({
  title: 'Lead Converted',
  message: `${studentName} (${newStudentId}) converted from lead to student`,
  type: 'admission',
  link: `/admin/students/${newStudent._id}`,
}).catch(err => console.error('[NOTIFICATION ERROR] Lead conversion notification failed:', err.message));
```

---

### Issue #8 — Unscoped Fee Queries on Pending/Overdue Routes

| Field | Value |
|---|---|
| Severity | 🔴 Critical |
| File | `/mnt/d/2 Work/Toptel/LMS/server/src/routes/feeRoutes.js` |
| Line | 28–29 |
| Affected routes | `GET /fees/pending`, `GET /fees/overdue` |

**Problem:**
The `getPendingFees` and `getOverdueFees` controllers perform `Installment.find(...)` with no filter scoping them to a specific branch or admin role. They return ALL pending/overdue installments across ALL students to any authenticated admin. While this is functionally correct for the current single-academy deployment, it creates a data leakage risk if the system ever supports multiple branches. Additionally, the route protection is data-level insecure — it relies on `allowOnly("admin")` but does not verify the admin's scope within the controller.

**Blueprint says:**
"All fee data access must be scoped to the requesting user's authorized domain."

**Solution:**
Either:
- Add a `createdBy` or `branchId` filter to the query, referencing `req.user._id` or `req.user.branch`
- Or clearly comment this as intentional single-branch behavior with a TODO for multi-branch support

---

## 🟡 FUNCTIONAL ISSUES

---

### Issue #9 — Kanban View Uses Paginated Data

| Field | Value |
|---|---|
| Severity | 🟡 Functional |
| File | `/mnt/d/2 Work/Toptel/LMS/client/src/pages/admin/CRMInquiries.jsx` |
| Line | 295–332 |

**Problem:**
The Kanban view (`view === 'kanban'`) uses the same `data` query result as the list table view. The list query is paginated at 10 leads per page (`line 102: params.set('limit', 10)`). The kanban then distributes these 10 leads across 5 columns. This means the kanban board never displays more than 10 total leads — all older leads are invisible in kanban mode. An admin using kanban view cannot see the true status distribution of their full lead pipeline.

**Blueprint says:**
"Kanban view must show ALL leads grouped by their current status column, enabling drag-and-drop status changes."

**Solution:**
Add a separate query for kanban with a high or unlimited page size:

```javascript
const { data: kanbanData } = useQuery({
  queryKey: ['leads-kanban'],
  queryFn: () => api.get('/leads?limit=500').then(r => r.data),
  enabled: view === 'kanban',
});
```

---

### Issue #10 — Kanban View Missing Status Columns

| Field | Value |
|---|---|
| Severity | 🟡 Functional |
| File | `/mnt/d/2 Work/Toptel/LMS/client/src/pages/admin/CRMInquiries.jsx` |
| Line | 297 |

**Problem:**
Kanban columns are hardcoded to five statuses: `['New', 'Contacted', 'Demo Scheduled', 'Interested', 'Converted']`. Three lead statuses are missing:

| Missing Status | Leads with this status appear... |
|---|---|
| `Follow-up Pending` | NOWHERE on the kanban board |
| `Demo Attended` | NOWHERE on the kanban board |
| `Not Interested` | NOWHERE on the kanban board |

If a lead is marked "Follow-up Pending" after initial contact, they vanish from the kanban view entirely.

**Blueprint says:**
"All lead statuses must be represented as kanban columns."

**Solution:**
Include all 8 statuses:

```javascript
{['New', 'Contacted', 'Follow-up Pending', 'Demo Scheduled', 'Demo Attended', 'Interested', 'Not Interested', 'Converted'].map(status => (
  <KanbanColumn key={status} status={status} leads={...} />
))}
```

---

### Issue #11 — Student Profile Has No Tabbed Navigation

| Field | Value |
|---|---|
| Severity | 🟡 Functional |
| File | `/mnt/d/2 Work/Toptel/LMS/client/src/pages/admin/StudentProfile.jsx` |
| Line | Entire file (21,139 chars) |

**Problem:**
The Student Profile page renders ALL sections as continuously stacked vertical cards:

1. Personal Details
2. Education Background
3. Address
4. Parent/Guardian
5. Fee Installments with Payment History

This creates a very long single-scroll page. The blueprint specifies a 5-tab interface for organized navigation (Profile, Fees, Attendance, Batch, Documents). The `Tabs` component exists in the codebase (`components/ui/tabs.jsx`) but is never imported in this page. No tabs exist.

**Blueprint says:**
"Student profile must have tabbed navigation across 5 sections."

**Solution:**
Import and implement Tabs:

```javascript
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

<Tabs defaultValue="profile" className="space-y-5">
  <TabsList>
    <TabsTrigger value="profile">Profile</TabsTrigger>
    <TabsTrigger value="fees">Fees</TabsTrigger>
    <TabsTrigger value="attendance">Attendance</TabsTrigger>
    <TabsTrigger value="batch">Batch</TabsTrigger>
    <TabsTrigger value="documents">Documents</TabsTrigger>
  </TabsList>
  <TabsContent value="profile">...</TabsContent>
  <TabsContent value="fees">...</TabsContent>
  <TabsContent value="attendance">...</TabsContent>
  <TabsContent value="batch">...</TabsContent>
  <TabsContent value="documents">...</TabsContent>
</Tabs>
```

---

### Issue #12 — Revenue Analytics Lacks Date Range Filtering

| Field | Value |
|---|---|
| Severity | 🟡 Functional |
| File | `/mnt/d/2 Work/Toptel/LMS/client/src/pages/admin/RevenueAnalytics.jsx` |
| Line | 16–22 |

**Problem:**
Revenue Analytics only has a single year dropdown (select 2024, 2025, etc.). There is no custom date range picker. The backend endpoint `/fees/revenue` only receives `?year=2025`. Users cannot view revenue for:

- This week vs last week
- This month vs last month
- A custom date range (e.g., March 15 — April 15)
- Current quarter

The blueprint specifies weekly, monthly, quarterly, and custom range options.

**Blueprint says:**
"Revenue analytics must support customizable date range filtering."

**Solution:**
Add date range inputs and pass `dateFrom`/`dateTo` to the API:

```javascript
const [dateFrom, setDateFrom] = useState(
  new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0]
);
const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);

// API call: api.get(`/fees/revenue?dateFrom=${dateFrom}&dateTo=${dateTo}`)

// JSX:
<Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
<Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
```

The backend `getRevenueStats` must also be updated to accept `dateFrom`/`dateTo`.

---

### Issue #13 — No Confirmation Dialog for Destructive Actions

| Field | Value |
|---|---|
| Severity | 🟡 Functional |
| File | Multiple pages — `FacultyDirectory.jsx`, `CoursesBatches.jsx`, `BatchDetail.jsx`, notification components |
| Line | All delete/mutate event handlers |

**Problem:**
There is no `ConfirmDialog` component anywhere in the frontend. Every destructive action executes immediately on a single click:

- Delete faculty → student record deleted with no confirmation
- Delete course → course and all associated data deleted with no confirmation
- Delete batch → batch and enrollment removed with no confirmation
- Delete notification → notification deleted with no confirmation

One accidental click can permanently delete data.

**Blueprint says:**
"All destructive operations must have confirmation dialogs."

**Solution:**
Create a reusable `ConfirmDialog` component and wrap each delete handler:

```javascript
// components/ui/confirm-dialog.jsx
export function ConfirmDialog({ open, onClose, onConfirm, title, message }) {
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl p-6 max-w-sm w-full mx-4 shadow-xl">
        <h3 className="text-lg font-bold mb-2">{title}</h3>
        <p className="text-sm text-muted-foreground mb-6">{message}</p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant="destructive" onClick={onConfirm}>Delete</Button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// Usage:
<ConfirmDialog
  open={confirmOpen}
  onClose={() => setConfirmOpen(false)}
  onConfirm={handleDelete}
  title="Delete Faculty"
  message="This action will permanently remove this faculty member. This cannot be undone."
/>
```

---

### Issue #14 — No 404 / Catch-All Route

| Field | Value |
|---|---|
| Severity | 🟡 Functional |
| File | `/mnt/d/2 Work/Toptel/LMS/client/src/App.jsx` |
| Line | 1–130 |

**Problem:**
There is no `<Route path="*">` catch-all in the React Router configuration. If a user navigates to `/admin/some-nonexistent-page` or `/random-path`, the router renders **nothing** — a completely blank white page. There is no error message, no redirect button, no breadcrumb, no back-navigation hint. Users will think the system crashed.

**Blueprint says:**
"All user-facing routes must have error boundaries and 404 states."

**Solution:**
Add a 404 catch-all route in both admin and student route groups:

```javascript
<Route path="*" element={
  <div className="flex items-center justify-center min-h-[60vh]">
    <div className="text-center">
      <h1 className="text-6xl font-bold text-muted-foreground/20 mb-2">404</h1>
      <p className="text-muted-foreground mb-6">Page not found</p>
      <Button onClick={() => navigate('/admin/dashboard')}>Go to Dashboard</Button>
    </div>
  </div>
} />
```

---

### Issue #15 — Student Login Labels Field as "Student ID" but Uses Email

| Field | Value |
|---|---|
| Severity | 🟡 Functional |
| File | `/mnt/d/2 Work/Toptel/LMS/client/src/pages/Login.jsx` |
| Line | 147–148, 154 |

**Problem:**
The "Student Login" tab labels the email input as **"Student ID"** with placeholder **"TSA-2024-001"**. Students naturally type their Student ID (e.g., "TSA-2025-050") into this field. The backend `loginUser` controller searches only by email:

```javascript
const user = await User.findOne({ email: identifier.toLowerCase() });
```

Every student who enters their Student ID instead of their email receives **"Invalid credentials"** — leading to confusion and support calls.

**Blueprint says:**
"Students should be able to log in using their Student ID or email address."

**Solution (Option A — recommended):**
Add Student-ID-based login on the backend. When the email check fails, also check for a Student with matching studentId:

```javascript
let user = await User.findOne({ email: identifier.toLowerCase() }).select('+password');
if (!user) {
  const student = await Student.findOne({ studentId: identifier });
  if (student) {
    user = await User.findById(student.userId).select('+password');
  }
}
```

**Solution (Option B — quick fix):**
Relabel the input to say "Email" with placeholder "your@email.com" so students know what to enter.

---

### Issue #16 — Non-Functional UI Elements on Login Page

| Field | Value |
|---|---|
| Severity | 🟡 Functional |
| File | `/mnt/d/2 Work/Toptel/LMS/client/src/pages/Login.jsx` |
| Line | 167, 213 |

**Problem:**
Two UI elements on the login page have no click handlers:

1. **"Forgot Password?" button (line 167):** Has no `onClick` handler. The backend has fully working `POST /api/auth/forgot-password` and `POST /api/auth/reset-password/:token` endpoints with email-based password reset, but users cannot reach them because there is no frontend navigation. There are also no `ForgotPassword.jsx` or `ResetPassword.jsx` pages.

2. **"Request Portal Access" button (line 213):** Is a decorative `<span>` inside a button. It has no `onClick`, no href, no navigation. It does nothing when clicked.

**Blueprint says:**
"Password reset functionality must be available from the login page."

**Solution:**
Wire the Forgot Password button and create the required pages:

```javascript
// Login.jsx line 167
<button type="button" className="..." onClick={() => navigate('/forgot-password')}>
  Forgot Password?
</button>

// App.jsx — add routes
<Route path="/forgot-password" element={<ForgotPassword />} />
<Route path="/reset-password/:token" element={<ResetPassword />} />
```

---

### Issue #17 — Batch Progress API Not Called from Frontend

| Field | Value |
|---|---|
| Severity | 🟡 Functional |
| File | `/mnt/d/2 Work/Toptel/LMS/client/src/pages/admin/BatchDetail.jsx` |
| Line | 1–500 |

**Problem:**
The backend has a `PATCH /api/batches/:id/progress` endpoint (batchRoutes.js line 17) designed to persist which concept IDs have been covered in a batch. However, the BatchDetail frontend page never calls this endpoint. Covered concepts are tracked in local component state only—when the page is refreshed, the covered selection is lost. Progress percentage isn't persisted.

**Blueprint says:**
"Batch progress tracking should persist covered concept IDs and calculate progress percentages server-side."

**Solution:**
Add a mutation that sends covered concepts to the backend whenever the selection changes:

```javascript
const progressMutation = useMutation({
  mutationFn: (coveredIds) =>
    api.patch(`/batches/${id}/progress`, { coveredConceptIds: coveredIds }),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['batch', id] });
    toast.success('Progress updated');
  },
});

// In effect or handler:
useEffect(() => {
  if (coveredConceptIds.length > 0) {
    progressMutation.mutate(coveredConceptIds);
  }
}, [coveredConceptIds]);
```

---

### Issue #18 — Password Reset Pages Missing Entirely

| Field | Value |
|---|---|
| Severity | 🟡 Functional |
| File | `/mnt/d/2 Work/Toptel/LMS/client/src/pages/` (no files exist) |
| Line | N/A |

**Problem:**
The backend fully implements password reset:
- `POST /api/auth/forgot-password` — accepts email, generates reset token, stores hash + expiry on user, calls sendPasswordResetEmail
- `POST /api/auth/reset-password/:token` — validates token, checks expiry, updates password

But the frontend has **zero corresponding pages**:
- No ForgotPassword.jsx (email input form)
- No ResetPassword.jsx (new password form reading :token from URL)
- No success messaging
- No error handling for expired/invalid tokens

The password reset flow is completely inaccessible to end users.

**Blueprint says:**
"Users must be able to reset their own password via email."

**Solution:**
Build two frontend pages:

**ForgotPassword.jsx:**
- Email input field
- Calls `POST /api/auth/forgot-password`
- Shows "Check your email for reset link" on success
- Shows error on failure

**ResetPassword.jsx:**
- Reads `:token` from URL params
- New password + confirm password fields
- Calls `POST /api/auth/reset-password/:token`
- Shows success with "Redirecting to login..."
- Shows error if token expired/invalid

---

### Issue #19 — Misleading Navigation Label on Student Schedule Page

| Field | Value |
|---|---|
| Severity | 🟡 Functional |
| File | `/mnt/d/2 Work/Toptel/LMS/client/src/pages/student/BatchSchedule.jsx` |
| Line | 1–169 |

**Problem:**
The student sidebar nav has a "My Courses" item linking to `/student/courses`, which renders `BatchSchedule.jsx`. The page shows the student's batch schedule (class days, timings, faculty, course name, syllabus list). This is a schedule/timeline view, not a course catalog or enrollment page. The nav label ("My Courses") and actual page content (schedule) create a mismatch in user expectations.

**Blueprint says:**
"Student portal should have a 'My Courses' page showing enrolled courses and batch schedule."

**Solution:**
Option A — Rename the nav item to "My Schedule" and route to `/student/schedule`.
Option B — Keep the route but add a course overview header above the schedule: "You are enrolled in: Full Stack Development — Batch A (Mon-Wed-Fri, 10:00 AM — 12:00 PM)".

---

## 🟠 UI/UX ISSUES

---

### Issue #20 — Search Input Uses Raw `<input>` Instead of Shared Component

| Field | Value |
|---|---|
| Severity | 🟠 UI/UX |
| File | `/mnt/d/2 Work/Toptel/LMS/client/src/pages/admin/CRMInquiries.jsx` |
| Line | 137–143 |

**Problem:**
The search input is a native `<input>` element with hardcoded Tailwind classes:

```jsx
<input
  type="text"
  placeholder="Search by name, phone..."
  className="w-full rounded-xl border border-border/50 bg-white px-4 py-2.5 pl-10 text-sm placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all duration-200"
/>
```

The shared `Input` component (`components/ui/input.jsx`) exists and is used everywhere else. The custom classes differ from the Input component's classes:
- `bg-white` vs `bg-surface`
- `border-border/50` vs `border-border/60`
- Missing `disabled:cursor-not-allowed`
- Missing `file` button styling

**Blueprint says:**
"All form inputs must use the shared UI component library for consistent styling."

**Solution:**
Replace with the shared Input component:

```javascript
<Input
  type="text"
  placeholder="Search by name, phone..."
  value={searchInput}
  onChange={(e) => setSearchInput(e.target.value)}
  className="pl-10"
/>
```

---

### Issue #21 — No Reusable Textarea Component

| Field | Value |
|---|---|
| Severity | 🟠 UI/UX |
| File | `/mnt/d/2 Work/Toptel/LMS/client/src/pages/admin/CRMInquiries.jsx` |
| Line | 399–405 |

**Problem:**
The "New Inquiry" modal's notes field uses a raw `<textarea>` with inline classes:

```jsx
<textarea
  className="w-full rounded-xl border border-border/60 bg-white px-3.5 py-2.5 text-sm min-h-[80px] focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all duration-200 resize-none"
  placeholder="Add notes..."
/>
```

No `Textarea` component exists in `components/ui/`. The same textarea uses DIFFERENT styling in FeeManagement.jsx (see Issue #22). There is no standardized textarea component to reuse across the application.

**Blueprint says:**
"Consistent form components must be used throughout the application."

**Solution:**
Create a reusable Textarea component:

```javascript
// components/ui/textarea.jsx
export const Textarea = ({ className, ...props }) => (
  <textarea
    className={`flex min-h-[80px] w-full rounded-xl border border-border/60 bg-white px-3.5 py-2.5 text-sm placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary/30 transition-all duration-200 resize-none ${className || ''}`}
    {...props}
  />
);
```

---

### Issue #22 — FeeManagement Textarea Uses Different Styling

| Field | Value |
|---|---|
| Severity | 🟠 UI/UX |
| File | `/mnt/d/2 Work/Toptel/LMS/client/src/pages/admin/FeeManagement.jsx` |
| Line | 262–263 |

**Problem:**
The payment recording modal's notes textarea uses completely different styling from the CRMInquiries notes field:

| Property | CRMInquiries (Issue #21) | FeeManagement (Issue #22) |
|---|---|---|
| Border radius | `rounded-xl` | `rounded-md` |
| Border color | `border-border/60` | `border-input` |
| Background | `bg-white` | `bg-transparent` |
| Padding X | `px-3.5` | `px-3` |
| Padding Y | `py-2.5` | `py-2` |

These two textareas look visually distinct despite serving the same purpose (free-text notes).

**Blueprint says:**
"Consistent styling across all form elements."

**Solution:**
Replace with the shared Textarea component from Issue #21 once created.

---

### Issue #23 — No Profile Photo Upload in Settings

| Field | Value |
|---|---|
| Severity | 🟠 UI/UX |
| File | `/mnt/d/2 Work/Toptel/LMS/client/src/pages/admin/Settings.jsx` |
| Line | Entire file (~130 lines) |

**Problem:**
The Settings page shows the user's initials inside a colored avatar circle (`bg-primary/10 text-primary font-semibold`). There is no file uploader, no camera icon, no "change photo" button. The User model has a `photo` field (String type), Cloudinary is configured and imported in the project (used by faculty create/edit for photo upload), but the Settings page never uses any of this infrastructure.

**Blueprint says:**
"Users should be able to upload and change their profile photo."

**Solution:**
Add photo upload with preview:

```javascript
const [photoFile, setPhotoFile] = useState(null);
const [photoPreview, setPhotoPreview] = useState(user?.photo || '');

const handlePhotoChange = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  setPhotoFile(file);
  setPhotoPreview(URL.createObjectURL(file));
};

const handleUploadPhoto = async () => {
  if (!photoFile) return;
  const formData = new FormData();
  formData.append('photo', photoFile);
  await api.put('/users/me/photo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  toast.success('Photo updated');
};
```

---

### Issue #24 — No Skeleton Loaders on Any Page

| Field | Value |
|---|---|
| Severity | 🟠 UI/UX |
| File | All data-fetching pages: CRMInquiries, FeeManagement, StudentDirectory, FacultyDirectory, CoursesBatches, RevenueAnalytics, Dashboard, AttendanceBoard, BatchSchedule, FeesLedger, MyProfile |
| Line | All loading state branches |

**Problem:**
Every page uses the exact same loading pattern:

```jsx
<div className="flex items-center justify-center min-h-[50vh]">
  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
</div>
```

When a page loads, users see a blank page with a tiny spinning circle in the center. There are zero skeleton loaders anywhere — no pulsing row outlines for tables, no card-shaped placeholders for data cards, no chart outlines for analytics pages. This makes every page transition feel slow and uninformative.

**Blueprint says:**
"Loading states should use content-shaped skeleton placeholders for perceived performance."

**Solution:**
Create a Skeleton component and use content-appropriate skeletons:

```javascript
// components/ui/skeleton.jsx
const Skeleton = ({ className }) => (
  <div className={`animate-pulse bg-muted/50 rounded-xl ${className}`} />
);

// Table skeleton (match column count of the actual table):
const TableSkeleton = ({ rows = 5, cols = 5 }) => (
  <div className="space-y-2">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex gap-4 p-4 border-b border-border/50">
        {Array.from({ length: cols }).map((_, j) => (
          <Skeleton key={j} className="h-4 flex-1" />
        ))}
      </div>
    ))}
  </div>
);
```

---

### Issue #25 — FacultyDirectory Empty State Is Bare Text

| Field | Value |
|---|---|
| Severity | 🟠 UI/UX |
| File | `/mnt/d/2 Work/Toptel/LMS/client/src/pages/admin/FacultyDirectory.jsx` |
| Line | N/A (empty state branch) |

**Problem:**
When no faculty members exist, the page displays just the text **"No faculty found"** — no icon, no illustration, no "Add Faculty" call-to-action button. Compare with CRMInquiries.jsx which has a visual empty state with an illustration and "Let's create your first lead" messaging. The inconsistency creates a poor first-time user experience.

**Blueprint says:**
"Every list page must have a visual empty state with a call to action."

**Solution:**
Add a proper empty state:

```jsx
{!isLoading && (!facultyList || facultyList.length === 0) && (
  <Card>
    <CardContent className="p-12 text-center">
      <UserPlus className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
      <h3 className="text-lg font-medium mb-2">No faculty members</h3>
      <p className="text-sm text-muted-foreground mb-6">
        Add your first faculty member to start assigning batches.
      </p>
      <Button onClick={() => setShowCreateModal(true)}>
        <UserPlus className="w-4 h-4 mr-2" /> Add Faculty
      </Button>
    </CardContent>
  </Card>
)}
```

---

### Issue #26 — Attendance Topic Selector Hides When No Concepts Exist

| Field | Value |
|---|---|
| Severity | 🟠 UI/UX |
| File | `/mnt/d/2 Work/Toptel/LMS/client/src/pages/admin/AttendanceBoard.jsx` |
| Line | 156 |

**Problem:**
The lecture topic `<Select>` element is conditionally rendered only when `appliedBatch && concepts.length > 0` (line 156). If a batch exists but its course has no syllabus concepts defined, the topic selector is hidden. However, the attendance mutation always sends `conceptId: selectedTopic || ''` and `topic: selectedTopic || ''` (line 107). This creates inconsistent attendance records — some have empty topic fields and there's no UI indicator that the topic was not recorded. Staff may not realize they should be setting topics.

**Blueprint says:**
"Attendance records must always include the topic/concept taught during the session."

**Solution:**
Always show the topic selector when a batch is selected, with a fallback "No topic selected" option:

```jsx
{appliedBatch && (
  <Select value={selectedTopic || ''} onChange={(e) => setSelectedTopic(e.target.value)} className="w-full">
    <option value="">-- No topic selected --</option>
    {concepts.map(c => (
      <option key={c.name} value={c.name}>{c.name}</option>
    ))}
  </Select>
)}
```

---

## Known Gaps Verification (from Phase 1 report)

| # | Phase 1 Claim | Actual Status | Verdict |
|---|---|---|---|
| 1 | MyCourses.jsx is a 560-char placeholder | File does not exist in this codebase. Student "courses" route uses BatchSchedule.jsx (8,253 chars, fully implemented). | **Not a bug** — Phase 1 was examining a different copy of the code |
| 2 | AttendanceManagement.jsx (368 chars) — shell | File does not exist. Admin attendance page is AttendanceBoard.jsx (15,588 chars). | **Not a bug** |
| 3 | FeesManagement.jsx (570 chars) — shell | File does not exist. Admin fees page is FeeManagement.jsx (14,358 chars). | **Not a bug** |
| 4 | Email/SMTP not configured | CONFIRMED — .env has no SMTP credentials. Email module will fail silently. | **Confirmed bug** (Issue #6) |
| 5 | Sidebar has section dividers + Settings nav item | CONFIRMED — AdminLayout divides nav into "MENU" and "GENERAL" groups with labels. Settings is in separate bottom section. | **Design choice, not a bug** |
| 6 | Collapse button is at top not bottom | **FALSE** — Collapse button is at the bottom (AdminLayout.jsx line 181, inside border-t section at line 164). Phase 1 was incorrect. | **No action needed** |
| 7 | Browser-default `<select>` elements | VERIFIED — All pages import custom `Select` component from `@/components/ui/select`. | **Styled correctly** |
| 8 | Zod validation on forms | PARTIAL — Backend Zod schemas exist for leads (create/update/followup), students (conversion), fees (payment). Missing for courses, batches, faculty, student update, change password. Frontend: react-hook-form + zod in package.json but ZERO imports. | **Confirmed gap** |

---

## Phase 2 Complete — Ready for Phase 3 (Refactoring)
