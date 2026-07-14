# AGENT HANDOFF — Toptel LMS Phase 3 Execution

**Source:** PHASE2_AUDIT_REPORT.md (26 issues, DeepSeek V4 Flash)
**Manager:** DeepSeek V4 Flash
**Workers:** Nemotron 3 Ultra (Backend), MiMo V2.5 (Frontend)
**Rule:** Each worker touches ONLY the files in their own section below.
         Do not modify files outside your assigned list.
         Work sequentially through your tasks, one at a time.
         After each file is modified, report what changed and why.
         Do NOT delete working functionality.
         Do NOT change backend API contracts without flagging it first.

---

## ⚠️ FALSE POSITIVES — DO NOT ACTION THESE

Per audit verification table, these Phase 1 claims were WRONG. Skip them:
- Sidebar collapse button location — already correct, it IS at the bottom
- MyCourses.jsx / AttendanceManagement.jsx / FeesManagement.jsx "shells" — these files don't exist; real files (BatchSchedule.jsx, AttendanceBoard.jsx, FeeManagement.jsx) are fully implemented
- `<select>` styling — already using the custom Select component correctly

---

## 🔧 SECTION A — NEMOTRON 3 ULTRA (Backend / Logic / Security)

You are a senior backend engineer. Fix the following 15 issues in order.
For each, read the file first, make the exact change, then move to the next.
Use MongoDB transactions wherever specified — do not skip error handling.

### Task N1 — Lead Conversion Lacks MongoDB Transaction
**File:** `server/src/controllers/leadController.js` (lines 212–368, function `convertLead`)
**Problem:** 7 sequential writes (User, Student, FeeStructure, Installments, Batch update, Lead update) with no transaction. Crash mid-sequence leaves orphan records.
**Fix:** Wrap all 7 writes in `mongoose.startSession()` + `session.startTransaction()`. Pass `{ session }` to every write. Commit on success, abort + rethrow on error.
**Acceptance:** Simulate a forced error after step 3 — confirm zero documents persist (full rollback).

### Task N2 — Student Creation Lacks MongoDB Transaction
**File:** `server/src/controllers/studentController.js` (lines 457–529, function `createStudent`)
**Problem:** Same transactionless pattern as N1 for direct admin-side admission.
**Fix:** Apply identical transaction wrapping pattern as N1.
**Acceptance:** Same rollback test as N1.

### Task N3 — Payment Recording Lacks MongoDB Transaction
**File:** `server/src/controllers/feeController.js` (lines 130–165, function `recordPayment`)
**Problem:** Payment.create, Installment status update, and FeeStructure balance update happen without a transaction — partial failure causes accounting mismatch with no reconciliation tool.
**Fix:** Wrap Payment.create, Installment.findByIdAndUpdate, and FeeStructure.findByIdAndUpdate in one transaction. Calculate `newAmountPaid` and `amountPending` inside the transaction before committing.
**Acceptance:** Forced failure after Payment.create — confirm Payment is also rolled back, no orphan payment record.

### Task N4 — Counter Race Condition Produces Duplicate IDs
**File:** `server/src/utils/generateStudentId.js` (lines 20–30, function `getOrCreateCounter`)
**Problem:** Read-then-write pattern (`findById` then separate `findByIdAndUpdate`) causes duplicate Student IDs under concurrent admissions.
**Fix:** Replace with single atomic `findOneAndUpdate` using `$inc`, `upsert: true`, `new: true`.
**Acceptance:** Fire 2 simultaneous admission requests — confirm two different sequential IDs are generated, never duplicates.

### Task N5 — Weak Default Password Pattern
**File:** `server/src/controllers/leadController.js` (line 279, variable `defaultPassword`)
**Problem:** Predictable pattern `name@123`, dictionary-attackable, returned in plaintext in API response.
**Fix:** Generate using `crypto.randomBytes(4).toString('hex') + '@Tsa' + random 2-digit number`.
**Acceptance:** Confirm generated passwords are non-sequential, non-guessable, and still work with bcrypt hashing already in place.

### Task N6 — Missing SMTP Credentials
**File:** `.env` (configuration)
**Problem:** `email.js` expects EMAIL_USER, EMAIL_PASS, SMTP_HOST, SMTP_PORT — none exist in `.env`. Forgot-password and admin alert emails fail silently.
**Fix:** Add placeholder SMTP variable names to `.env.example` (do NOT commit real credentials). Flag to the user that they must supply real SMTP credentials before this works in production.
**Acceptance:** `.env.example` updated; clear comment that user must fill in real values.

### Task N7 — Notification Error Swallowing
**File:** `server/src/controllers/leadController.js` (lines 342–347) and parallel locations in `studentController.js`, `notificationController.js`
**Problem:** Every `notifyAdmins(...).catch(() => {})` silently swallows all errors — zero visibility into failures.
**Fix:** Replace empty catch with `console.error('[NOTIFICATION ERROR] ...', err.message)` at every occurrence.
**Acceptance:** Grep the codebase for `.catch(() => {})` — confirm zero remaining empty catches related to notifications.

### Task N8 — Unscoped Fee Queries on Pending/Overdue Routes
**File:** `server/src/routes/feeRoutes.js` (lines 28–29), affected controllers `getPendingFees`, `getOverdueFees`
**Problem:** Returns ALL pending/overdue installments with no scoping — acceptable for single-branch but flagged as future risk.
**Fix:** Add a clear `// TODO: scope by branchId when multi-branch is implemented` comment above each query. Do not add actual branch filtering logic since this is single-branch by design per blueprint — just document it clearly.
**Acceptance:** TODO comments present and accurate.

### Task N9 — Kanban Paginated Data (Backend Support)
**File:** API layer supporting `client/src/pages/admin/CRMInquiries.jsx`
**Problem:** Kanban view reuses the paginated list query (limit 10), hiding most leads from the board.
**Fix:** Ensure the `/api/leads` endpoint supports a high `limit` query param (e.g. `limit=500`) cleanly without breaking existing pagination behavior for the table view.
**Acceptance:** Confirm `/api/leads?limit=500` returns up to 500 leads correctly; existing `/api/leads?limit=10` table behavior unchanged.

### Task N10 — Revenue Date Range Filter (Backend)
**File:** `server/src/controllers/feeController.js`, function `getRevenueStats`
**Problem:** Backend only accepts `?year=2025`. No `dateFrom`/`dateTo` support for custom ranges.
**Fix:** Update `getRevenueStats` to accept optional `dateFrom` and `dateTo` query params and filter the aggregation accordingly. Keep `year` param working for backward compatibility.
**Acceptance:** `/fees/revenue?dateFrom=2026-03-01&dateTo=2026-04-01` returns correctly scoped data.

### Task N11 — Student Login ID-vs-Email Logic
**File:** `server/src/controllers/authController.js`, function `loginUser`
**Problem:** Login only checks `User.findOne({ email })`. Students who type their Student ID (as the UI label suggests) get "Invalid credentials."
**Fix:** If email lookup fails, fall back to looking up `Student.findOne({ studentId: identifier })`, then fetch the linked `User` by `student.userId`.
**Acceptance:** Login succeeds with either valid email OR valid Student ID for the same student account.

### Task N12 — Forgot Password Backend Wiring Confirmation
**File:** `server/src/controllers/authController.js` (functions `forgotPassword`, `resetPassword`)
**Problem:** Backend endpoints exist but are unreachable from frontend (frontend half is MiMo's task — see F4). Your job: confirm these two endpoints work correctly end-to-end via direct API test (e.g. curl or Postman-style test), and fix any bugs found in token generation/expiry/validation.
**Acceptance:** `POST /api/auth/forgot-password` generates valid reset token; `POST /api/auth/reset-password/:token` correctly updates password and rejects expired/invalid tokens.

### Task N13 — Batch Progress API Not Called
**File:** Backend support for `client/src/pages/admin/BatchDetail.jsx`, endpoint `PATCH /api/batches/:id/progress`
**Problem:** Endpoint exists but frontend never calls it (frontend half is MiMo's task — see F-equivalent). Your job: verify the endpoint correctly persists `coveredConceptIds` and recalculates progress percentage server-side.
**Acceptance:** Direct API test confirms `PATCH /api/batches/:id/progress` with a `coveredConceptIds` array correctly updates the batch document.

### Task N14 — Password Reset Pages (Backend API Confirmation)
**File:** Same endpoints as N12 — `forgotPassword`, `resetPassword`
**Problem:** This overlaps with N12. Treat N12 as the authoritative backend task; this entry exists to confirm both reset token hashing and expiry windows match security best practice (token should be hashed before storage, not stored plaintext).
**Acceptance:** Reset token is stored as a hash in the database, not plaintext; expiry window is reasonable (e.g. 1 hour).

### Task N15 — Attendance Topic Selector Logic Bug
**File:** `client/src/pages/admin/AttendanceBoard.jsx` (line 156) — this is primarily a frontend file but the bug is logic-level
**Problem:** Topic `<Select>` is conditionally hidden when `concepts.length === 0`, but the mutation always sends `conceptId`/`topic` fields regardless, creating inconsistent records with no UI indication.
**Fix:** Always render the topic selector when a batch is selected (remove the `concepts.length > 0` condition), with a "-- No topic selected --" fallback option when concepts array is empty.
**Acceptance:** Topic selector is visible whenever a batch is applied, even with zero concepts defined.

---

## 🎨 SECTION B — MIMO V2.5 (Frontend / UI / Component Work)

You are a senior frontend engineer specializing in React + Tailwind CSS.
Fix the following 11 issues in order. Match the EXACT existing design system
(Tailwind tokens: `border-border/60`, `rounded-xl`, `bg-surface`, `focus:ring-primary/15`)
already used elsewhere in this codebase — do not invent new style patterns.

### Task F1 — Kanban Missing Status Columns
**File:** `client/src/pages/admin/CRMInquiries.jsx` (line 297)
**Problem:** Kanban hardcodes 5 statuses, missing `Follow-up Pending`, `Demo Attended`, `Not Interested` — leads in these states vanish from kanban view.
**Fix:** Update the column array to all 8 statuses: `['New', 'Contacted', 'Follow-up Pending', 'Demo Scheduled', 'Demo Attended', 'Interested', 'Not Interested', 'Converted']`.
**Acceptance:** A lead in any of the 3 previously-missing statuses now appears in its correct kanban column.

### Task F2 — Student Profile Missing Tabbed Navigation
**File:** `client/src/pages/admin/StudentProfile.jsx` (entire file, 21,139 chars)
**Problem:** All sections (Personal, Education, Address, Parent, Fees) are stacked vertically with no tabs, despite the `Tabs` component already existing in `components/ui/tabs.jsx`.
**Fix:** Import `Tabs, TabsList, TabsTrigger, TabsContent` and restructure into 5 tabs: Profile, Fees, Attendance, Batch, Documents. Move existing JSX content into the matching `TabsContent` blocks — do not lose any existing fields or functionality, just reorganize into tabs.
**Acceptance:** All 5 tabs render, switch correctly, and contain all previously-existing content with zero data loss.

### Task F3 — No Confirmation Dialog for Destructive Actions
**File:** New component `components/ui/confirm-dialog.jsx`, then wire into `FacultyDirectory.jsx`, `CoursesBatches.jsx`, `BatchDetail.jsx`, and notification delete handlers.
**Problem:** Every delete action executes immediately with no confirmation — one misclick permanently deletes data.
**Fix:** Build a reusable `ConfirmDialog` component using `createPortal` (consistent with the codebase's existing modal pattern). Wrap every delete/destructive handler with it.
**Acceptance:** Clicking any delete button now shows a confirmation modal; data is only deleted after explicit "Delete" confirmation click.

### Task F4 — No 404 / Catch-All Route
**File:** `client/src/App.jsx`
**Problem:** No `<Route path="*">` exists — unknown routes render a blank white page.
**Fix:** Add a styled 404 catch-all route inside both the `/admin/*` and `/student/*` route groups (role-appropriate redirect button per blueprint requirement).
**Acceptance:** Navigating to any nonexistent route shows a proper 404 page with a "Go to Dashboard" button instead of blank white screen.

### Task F5 — Misleading "My Courses" Navigation Label
**File:** `client/src/pages/student/BatchSchedule.jsx` and sidebar nav config
**Problem:** Nav says "My Courses" but the page shows batch/schedule info, not a course catalog — mismatched expectation.
**Fix:** Add a course overview header at the top of the page: "You are enrolled in: [Course Name] — Batch [Name] ([Days], [Time])" above the existing schedule content. Keep the existing nav label and route as-is (Option B from audit).
**Acceptance:** Page now clearly shows enrolled course info before the schedule details.

### Task F6 — Search Input Uses Raw `<input>` Instead of Shared Component
**File:** `client/src/pages/admin/CRMInquiries.jsx` (lines 137–143)
**Problem:** Hardcoded native `<input>` with classes that drift from the shared `Input` component (`bg-white` vs `bg-surface`, missing `disabled:cursor-not-allowed`, etc).
**Fix:** Replace with the shared `Input` component from `components/ui/input.jsx`, passing `className="pl-10"` for the icon spacing.
**Acceptance:** Search input now uses the shared component; visually identical or better, fully consistent with the rest of the app.

### Task F7 — No Reusable Textarea Component
**File:** New component `components/ui/textarea.jsx`, then replace usage in `CRMInquiries.jsx` (lines 399–405)
**Problem:** Raw `<textarea>` with inline classes, no shared component exists.
**Fix:** Create `Textarea` component matching the existing design system (`rounded-xl`, `border-border/60`, `bg-white`, `px-3.5 py-2.5`, focus ring pattern). Replace the CRMInquiries textarea usage with it.
**Acceptance:** New `Textarea` component exists and is used in CRMInquiries notes field.

### Task F8 — FeeManagement Textarea Style Mismatch
**File:** `client/src/pages/admin/FeeManagement.jsx` (lines 262–263)
**Problem:** This textarea uses different styling (`rounded-md`, `border-input`, `bg-transparent`) than the CRMInquiries one — visually inconsistent despite same purpose.
**Fix:** Replace with the same shared `Textarea` component built in Task F7.
**Acceptance:** Both textareas (CRMInquiries and FeeManagement) now look visually identical, using the shared component.

### Task F9 — No Profile Photo Upload in Settings
**File:** `client/src/pages/admin/Settings.jsx` (entire file, ~130 lines)
**Problem:** Shows initials-only avatar with no upload capability, despite Cloudinary already being configured and used elsewhere (faculty photos).
**Fix:** Add a file input with image preview, "Change Photo" button, and wire to a photo upload mutation (coordinate the exact endpoint path with Nemotron's backend work if a new endpoint is needed — flag if `/users/me/photo` doesn't exist yet).
**Acceptance:** User can select an image, see a live preview, and successfully upload it (or a clear note if backend endpoint is missing and needs to be added).

### Task F10 — No Skeleton Loaders on Any Page
**File:** New component `components/ui/skeleton.jsx`, then apply across all data-fetching pages (CRMInquiries, FeeManagement, StudentDirectory, FacultyDirectory, CoursesBatches, RevenueAnalytics, Dashboard, AttendanceBoard, BatchSchedule, FeesLedger, MyProfile)
**Problem:** Every page uses a generic spinning circle instead of content-shaped skeleton placeholders.
**Fix:** Build a base `Skeleton` component plus a `TableSkeleton` variant (matching column count per page). Replace the spinner pattern with content-appropriate skeletons across the listed pages.
**Acceptance:** Each listed page shows a skeleton matching its content shape (table rows, cards, or chart outlines) during loading instead of a spinner.

### Task F11 — FacultyDirectory Empty State Is Bare Text
**File:** `client/src/pages/admin/FacultyDirectory.jsx`
**Problem:** Shows only plain text "No faculty found" with no icon or CTA, inconsistent with CRMInquiries' polished empty state.
**Fix:** Add a proper empty state card with icon (`UserPlus` from lucide-react), heading, description, and "Add Faculty" CTA button — matching the visual pattern already used in CRMInquiries.jsx.
**Acceptance:** Empty faculty list now shows icon + message + working "Add Faculty" button that opens the create modal.

---

## 📋 EXECUTION RULES (Both Workers)

1. Work through your tasks in order (N1→N15 or F1→F11) — do not skip ahead
2. After EVERY file modification, output: file changed, what changed, why
3. Never touch a file outside your assigned section
4. If a task requires coordination with the other worker (e.g. F9 needs a backend endpoint), clearly flag it as "NEEDS BACKEND: [description]" and continue to your next task
5. Do not run database migrations or destructive scripts without explicit user confirmation
6. When all your tasks are complete, output a summary table: Task ID | Status | Files Changed

---

## 🔁 AFTER BOTH WORKERS FINISH — Return to DeepSeek (Manager) for Review

Paste both workers' summary outputs back into a FRESH DeepSeek session with this prompt:

```
You are the MANAGER agent reviewing completed work from your workers.

Below are the completion reports from Nemotron 3 Ultra (backend) and 
MiMo V2.5 (frontend). Review each against the original AGENT_HANDOFF.md 
task briefs and the Phase 2 audit report.

For each task, verify:
1. Was the fix actually applied as specified?
2. Does it match the blueprint requirement?
3. Are there any regressions or broken functionality?
4. Are there any "NEEDS BACKEND" or "NEEDS FRONTEND" flags that require 
   a follow-up task for the other worker?

Output a final verification report with any issues that need fixing 
before this is considered production-ready.

[paste Nemotron's summary here]
[paste MiMo's summary here]
```
