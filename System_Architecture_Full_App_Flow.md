# 🧠 System Architecture — Full App Working Flow
## Toptel Skill Academy — How Every Piece Connects

> **Purpose of this document:** The previous 5 documents (PRD, App Flow, Tech Stack, Backend Schema, Implementation Plan) each describe **one slice** of the system. This document wires all 5 slices together — showing exactly how a click on the frontend travels through state management, hits an API, touches the database, triggers automations, and comes back to update the screen. Read this when you're confused about **"how does X actually talk to Y."**

---

## 1. The Big Picture — One Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                          BROWSER (Client)                           │
│                                                                       │
│   ┌─────────────┐    ┌──────────────┐    ┌────────────────────┐    │
│   │  React UI    │───►│   Zustand    │    │   React Query      │    │
│   │  Components  │◄───│  (client     │    │   (server state     │    │
│   │              │    │   state)     │    │    cache)           │    │
│   └──────┬───────┘    └──────────────┘    └─────────┬──────────┘    │
│          │                                            │               │
│          │  user clicks "Save Attendance"             │ useQuery /    │
│          ▼                                            ▼ useMutation   │
│   ┌──────────────────────────────────────────────────────────┐      │
│   │              axiosInstance.js (single gateway)            │      │
│   │   - Attaches JWT from authStore to every request          │      │
│   │   - Base URL: http://localhost:5000/api                   │      │
│   └────────────────────────┬───────────────────────────────────┘      │
└────────────────────────────┼─────────────────────────────────────────┘
                             │  HTTPS Request (JSON)
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                       NODE.JS / EXPRESS SERVER                      │
│                                                                       │
│   ┌──────────────┐   ┌──────────────┐   ┌─────────────────────┐    │
│   │ authMiddleware│──►│roleMiddleware│──►│   Route Handler      │    │
│   │ (verify JWT)  │   │ (check role) │   │   (e.g. POST /mark)  │    │
│   └──────────────┘   └──────────────┘   └──────────┬──────────┘    │
│                                                       │               │
│                                                       ▼               │
│                                          ┌─────────────────────┐     │
│                                          │   Controller         │     │
│                                          │ (business logic)     │     │
│                                          └──────────┬──────────┘     │
│                                                       │               │
│                                                       ▼               │
│                                          ┌─────────────────────┐     │
│                                          │  Mongoose Model      │     │
│                                          │  (schema + query)    │     │
│                                          └──────────┬──────────┘     │
└──────────────────────────────────────────────────────┼───────────────┘
                                                        │
                                                        ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      MONGODB ATLAS (Cloud Database)                 │
│   11 Collections — users, leads, students, courses, batches,        │
│   faculty, attendances, feestructures, installments, payments,      │
│   counters                                                          │
└─────────────────────────────────────────────────────────────────────┘
                                                        │
                            ┌───────────────────────────┘
                            ▼  Response flows back UP through every layer
┌─────────────────────────────────────────────────────────────────────┐
│   React Query receives response → updates cache → component         │
│   re-renders automatically → user sees the result (toast + UI update)│
└─────────────────────────────────────────────────────────────────────┘
```

**The one rule that makes this whole system work:** Every piece of data has exactly ONE source of truth, and every layer only talks to the layer directly next to it. The UI never touches MongoDB directly. Zustand never stores server data. React Query never stores UI state. This separation is what makes the app debuggable.

---

## 2. The Three Layers — What Lives Where

| Layer | Owns | Never Touches |
|---|---|---|
| **Frontend — Zustand** | Auth token, logged-in user, role, sidebar open/close, active modal | Never stores leads, students, fees — anything from the database |
| **Frontend — React Query** | Every single piece of server data: leads, students, courses, batches, attendance, fees, dashboard stats | Never stores UI-only state like "is this dropdown open" |
| **Frontend — useState** | Form input values (before submit), search box text, table filter selections, tab index | Never stores data that should survive a page refresh or be shared between components |
| **Backend — Controller** | Business logic, validation, orchestration of multiple models | Never talks to the frontend directly — only returns JSON |
| **Backend — Model (Mongoose)** | Schema shape, field validation, indexes, relationships | Never contains business logic — only data shape and direct queries |
| **Database — MongoDB** | The actual persisted truth | Never trusted blindly — every read is filtered by role/ownership in the controller |

---

## 3. Authentication — The Full Request Lifecycle (Traced Step-by-Step)

This is the most important flow to understand because **every other flow depends on it.**

```
STEP 1 — User types email + password, clicks "Login"
         File: pages/auth/LoginPage.jsx
         │
         ▼
STEP 2 — React Hook Form validates with Zod schema (client-side)
         If invalid: red error text shown under field, STOP HERE
         If valid: continue
         │
         ▼
STEP 3 — useMutation (React Query) fires:
         authApi.login({ email, password })
         │
         ▼
STEP 4 — axiosInstance.js sends:
         POST http://localhost:5000/api/auth/login
         Body: { email, password }
         (No JWT attached yet — this is the one request that doesn't need one)
         │
         ▼
STEP 5 — Backend: authRoutes.js receives it
         → routes to authController.loginUser
         │
         ▼
STEP 6 — Controller logic:
         User.findOne({ email }) → found
         user.comparePassword(password) → bcrypt compares hash → true
         jwt.sign({ userId, role, name }, JWT_SECRET) → token created
         │
         ▼
STEP 7 — Response sent back:
         { success: true, data: { token, user: {...} } }
         │
         ▼
STEP 8 — Frontend useMutation onSuccess fires:
         authStore.login(token, user)   ← Zustand updates
         localStorage.setItem("token", token)   ← persists across refresh
         │
         ▼
STEP 9 — Role-based redirect:
         if (user.role === "admin") navigate("/admin/dashboard")
         if (user.role === "student") navigate("/student/dashboard")
         │
         ▼
STEP 10 — EVERY subsequent request automatically includes the JWT:
          axiosInstance interceptor reads authStore.token
          and attaches: Authorization: Bearer <token>
          │
          ▼
STEP 11 — On every protected route, ProtectedRoute.jsx checks:
          authStore.isAuthenticated && authStore.role === requiredRole
          If false → redirect to /login
          If true → render the page
```

**Why this matters:** Once you understand this one flow completely, every other feature in the app follows the exact same pattern — just with a different endpoint and a different piece of UI at the end.

---

## 4. State Management — How Frontend State Mirrors Backend Truth

```
┌────────────────────────────────────────────────────────────┐
│  ZUSTAND STORES (small, never holds server data)           │
├────────────────────────────────────────────────────────────┤
│  authStore.js                                               │
│    user: { _id, name, email, role, studentRef }             │
│    token: "eyJhbGc..."                                      │
│    isAuthenticated: true                                     │
│    login(token, user) / logout()                            │
│                                                               │
│  uiStore.js                                                  │
│    sidebarOpen: true                                          │
│    activeModal: null | "recordPayment" | "addFollowUp"       │
│    modalData: {} (whatever data the open modal needs)        │
└────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────┐
│  REACT QUERY CACHE (mirrors the database, auto-syncs)       │
├────────────────────────────────────────────────────────────┤
│  Query Key                  │  Maps to Backend Endpoint     │
│  ["leads", filters]         │  GET /api/leads?...           │
│  ["lead", leadId]           │  GET /api/leads/:id           │
│  ["students", filters]      │  GET /api/students?...        │
│  ["student", studentId]     │  GET /api/students/:id        │
│  ["courses"]                │  GET /api/courses             │
│  ["batches", courseId]      │  GET /api/batches?courseId=.. │
│  ["dashboard-stats"]        │  GET /api/dashboard/stats     │
│  ["attendance", batchId,    │  GET /api/attendance/batch/.. │
│    date]                    │                                │
│  ["student-fees", studentId]│  GET /api/fees/student/:id    │
└────────────────────────────────────────────────────────────┘
```

### The Cache Invalidation Map (Critical — This Is Where Apps Break If Done Wrong)

When a **mutation** (POST/PUT/DELETE) succeeds, specific query keys must be invalidated so the UI refreshes with new data automatically. This table is your bible for wiring `onSuccess` callbacks:

| Action (Mutation) | Invalidates These Query Keys | Why |
|---|---|---|
| Create Lead | `["leads"]` | List must show new lead |
| Add Follow-up | `["lead", leadId]`, `["dashboard-stats"]` | Detail + dashboard follow-up count |
| Convert Lead | `["leads"]`, `["students"]`, `["batches"]`, `["dashboard-stats"]` | Lead gone from list, student appears, batch seat count changes |
| Mark Attendance | `["attendance", batchId, date]`, `["student", studentId]` | Session saved, student % updates |
| Record Payment | `["student-fees", studentId]`, `["fees-pending"]`, `["fees-overdue"]`, `["dashboard-stats"]` | Ledger, lists, and revenue all change |
| Create Course | `["courses"]` | Dropdown lists everywhere refresh |
| Create Batch | `["batches"]`, `["course", courseId]` | Batch list + course's batch count |

> **Rule:** Every `useMutation` in the entire app must have an `onSuccess` that calls `queryClient.invalidateQueries()` with the correct keys from this table. Skipping this is the #1 cause of "I saved it but the UI still shows old data" bugs.

---

## 5. The Core Business Flow — Fully Wired, Lead to Graduate

This is the **single most important flow in the entire application.** Here is how it connects across every layer, beginning to end.

```
═══════════════════════════════════════════════════════════════
STAGE 1: LEAD CAPTURE
═══════════════════════════════════════════════════════════════
Frontend:  LeadFormModal.jsx → useMutation(createLead)
Backend:   POST /api/leads → leadController.createLead
Database:  INSERT into `leads` collection (status: "New")
UI Update: leads list query invalidated → new row appears
Dashboard: "Total Leads" KPI increments (next dashboard fetch)

═══════════════════════════════════════════════════════════════
STAGE 2: FOLLOW-UP CYCLE (repeats N times)
═══════════════════════════════════════════════════════════════
Frontend:  LeadDetailPage.jsx → "Add Follow-up" → useMutation
Backend:   POST /api/leads/:id/followup → addFollowUp controller
Database:  PUSH into leads.followUps[] array (embedded, no new collection)
           UPDATE leads.status (e.g. "Contacted")
UI Update: Activity timeline re-renders with new entry
Dashboard: "Today's Follow-ups" count reflects this if dated today

═══════════════════════════════════════════════════════════════
STAGE 3: DEMO SCHEDULING
═══════════════════════════════════════════════════════════════
Frontend:  LeadDetailPage.jsx → Demo form → useMutation
Backend:   POST /api/leads/:id/demo → scheduleDemo controller
Database:  SET leads.demo = { scheduledDate, scheduledTime, mode }
           SET leads.status = "Demo Scheduled"
UI Update: Status badge changes color, demo info card appears
Dashboard: "Demo Scheduled Today" KPI picks this up if date = today

═══════════════════════════════════════════════════════════════
STAGE 4: CONVERSION — THE BIG ONE (Transaction-wrapped)
═══════════════════════════════════════════════════════════════
Frontend:  "Convert to Admission" button → AdmissionFormModal.jsx
           Form pre-filled from lead data (name, mobile already cached
           in React Query from ["lead", leadId])
           Admin fills: course, batch, fee plan → Submit
           useMutation(convertLead)

Backend:   POST /api/leads/:id/convert → leadController.convertLead
           
           ┌─── INSIDE ONE MONGODB TRANSACTION ───┐
           │ 1. Counter.findByIdAndUpdate("studentId", $inc)│
           │    → generates TSA-2024-048             │
           │ 2. Counter.findByIdAndUpdate("admissionNo")│
           │    → generates ADM-2024-048              │
           │ 3. User.create({ role: "student", ... }) │
           │    → login account created                │
           │ 4. Student.create({ ...all fields })     │
           │    → linked to userId AND leadId          │
           │ 5. FeeStructure.create({ netPayable, ...})│
           │ 6. Installment.insertMany([...])          │
           │    → one doc per installment in the plan  │
           │ 7. Batch.findByIdAndUpdate(batchId,        │
           │      { $inc: { enrolledCount: 1 } })       │
           │ 8. Lead.findByIdAndUpdate(leadId,          │
           │      { isConverted: true, status: "Converted",│
           │        convertedStudentId: newStudent._id })│
           └─────────────────────────────────────────┘
           
           If ANY step throws → ALL steps roll back → no partial data

Database:  5 collections touched in one atomic operation:
           leads (updated) | students (created) | users (created)
           feestructures (created) | installments (created, ×N)
           batches (updated)

UI Update: queryClient invalidates: ["leads"], ["students"], 
           ["batches"], ["dashboard-stats"]
           → Lead disappears from pipeline (or shows "Converted")
           → New student appears in Students list
           → Batch's enrolled count updates everywhere it's shown
           → Admin is redirected to new StudentProfilePage.jsx

═══════════════════════════════════════════════════════════════
STAGE 5: ONGOING LIFECYCLE — Attendance (repeats daily per batch)
═══════════════════════════════════════════════════════════════
Frontend:  MarkAttendancePage.jsx → select batch+date → 
           bulk toggle Present/Absent/Late → useMutation(markAttendance)
Backend:   POST /api/attendance → attendanceController.markAttendance
           Uses findOneAndUpdate with upsert on { batchId, date }
           (compound unique index prevents duplicate sessions)
Database:  INSERT or UPDATE one `attendances` document with embedded
           records[] array — ALL students for that day in ONE document
UI Update: ["attendance", batchId, date] invalidated
           Student's attendance % recalculates on next profile view
           Students below 75% appear in Alerts page (aggregation query)

═══════════════════════════════════════════════════════════════
STAGE 6: ONGOING LIFECYCLE — Fee Payment (repeats per installment)
═══════════════════════════════════════════════════════════════
Frontend:  StudentProfilePage.jsx → Fees tab → "Record Payment" →
           RecordPaymentModal.jsx → useMutation(recordPayment)
Backend:   POST /api/fees/payment → feeController.recordPayment
           STEP 1: Validate installment is not already paid
           STEP 2: Counter generates RCP-2024-312
           STEP 3: PDFKit generates receipt buffer (in memory)
           STEP 4: Cloudinary uploads buffer → returns secure URL
           STEP 5: Payment.create({ ...receiptUrl })
           STEP 6: Installment.findByIdAndUpdate(status: "Paid")
           STEP 7: FeeStructure.findByIdAndUpdate(
                     $inc: { amountPaid: +amount, amountPending: -amount })
Database:  3 collections touched: payments (created), installments
           (updated), feestructures (updated) — NOT in a transaction
           here because PDF/Cloudinary calls happen between DB writes,
           but Installment+FeeStructure updates use a transaction
UI Update: ["student-fees", studentId] invalidated → ledger refreshes
           ["fees-pending"], ["fees-overdue"] invalidated → lists update
           ["dashboard-stats"] invalidated → revenue numbers update
           Toast: "Payment recorded successfully"
           Receipt download link appears immediately in the row

═══════════════════════════════════════════════════════════════
STAGE 7: BACKGROUND AUTOMATION — Midnight Cron (no user action)
═══════════════════════════════════════════════════════════════
Trigger:   node-cron fires at 00:00 every day (server-side, always running)
Backend:   jobs/markOverdueInstallments.js
Database:  Installment.updateMany(
             { dueDate: { $lt: today }, status: "Pending" },
             { $set: { status: "Overdue" } }
           )
UI Update: Nothing happens until next time admin opens the app —
           then GET /api/fees/overdue returns the newly-flagged
           installments, and ["fees-overdue"] query shows them
```

---

## 6. Module Interconnection Map

This shows which frontend pages, backend controllers, and database collections are wired to each other. Use this when you're unsure "if I change X, what else breaks?"

```
┌─────────────────┐
│   leads          │──┐
└─────────────────┘  │
                      │ convertLead() creates ──┐
┌─────────────────┐  │                          ▼
│   courses        │◄─┼───────────────┐  ┌─────────────────┐
└────────┬─────────┘  │   referenced  │  │   students       │
         │ referenced │   by           │  └────────┬─────────┘
         ▼            │                │           │
┌─────────────────┐   │                │           │ referenced by
│   batches        │◄──┘                │           ▼
└────────┬─────────┘                    │  ┌─────────────────┐
         │ referenced by                │  │  feestructures   │
         ▼                              │  └────────┬─────────┘
┌─────────────────┐                     │           │ referenced by
│   faculty        │                     │           ▼
└─────────────────┘                     │  ┌─────────────────┐
                                          │  │  installments    │
┌─────────────────┐                     │  └────────┬─────────┘
│  attendances     │◄── references batchId          │ referenced by
│  (embeds         │    references students[]        ▼
│   studentId in   │                     │  ┌─────────────────┐
│   records[])     │                     │  │   payments       │
└─────────────────┘                     │  └─────────────────┘
                                          │
┌─────────────────┐                     │
│   users          │◄────────────────────┘
│  (login layer)   │   created during conversion
└─────────────────┘
```

**Reading this map:** `students` is the hub. Almost everything either creates a student (leads), or references a student (fees, attendance, batches). If you're debugging a "data not showing up" issue, trace it through this map first — 90% of bugs are a missing populate() or a wrong ObjectId reference along one of these arrows.

---

## 7. The Frontend File Connection Chain (One Concrete Example)

To make this completely concrete, here is the **exact file-to-file chain** for the "Record Payment" feature, from click to database and back:

```
1.  pages/admin/students/StudentProfilePage.jsx
    → renders <FeesTab studentId={id} />

2.  components/admin/FeesTab.jsx
    → useQuery(["student-fees", studentId], () => feeApi.getStudentFees(studentId))
    → renders installment table
    → "Record Payment" button → uiStore.openModal("recordPayment", { installmentId })

3.  components/shared/modals/RecordPaymentModal.jsx
    → reads uiStore.modalData for installmentId
    → React Hook Form + Zod (paymentSchema)
    → onSubmit → useMutation(feeApi.recordPayment)

4.  api/feeApi.js
    → recordPayment(data) { return axiosInstance.post("/fees/payment", data) }

5.  api/axiosInstance.js
    → attaches JWT from authStore
    → sends POST http://localhost:5000/api/fees/payment

      ─────────────── NETWORK BOUNDARY ───────────────

6.  server/src/routes/feeRoutes.js
    → router.post("/payment", protect, allowOnly("admin"), recordPayment)

7.  server/src/middleware/authMiddleware.js → verifies JWT
    server/src/middleware/roleMiddleware.js → confirms role === "admin"

8.  server/src/controllers/feeController.js → recordPayment()
    → validates installment, generates receipt, uploads PDF,
      updates 3 collections (described in Stage 6 above)

9.  server/src/models/Payment.js, Installment.js, FeeStructure.js
    → Mongoose writes to MongoDB Atlas

      ─────────────── RESPONSE TRAVELS BACK UP ───────────────

10. Response: { success: true, data: { payment, receiptUrl } }

11. RecordPaymentModal.jsx onSuccess:
    → queryClient.invalidateQueries(["student-fees", studentId])
    → queryClient.invalidateQueries(["fees-pending"])
    → queryClient.invalidateQueries(["fees-overdue"])
    → queryClient.invalidateQueries(["dashboard-stats"])
    → toast.success("Payment recorded successfully")
    → uiStore.closeModal()

12. FeesTab.jsx automatically re-renders because its useQuery
    key was invalidated — React Query refetches in the background
    → installment row flips from "Overdue" (red) to "Paid" (green)
    → receipt download link appears
```

**This exact 12-step chain pattern repeats for every single feature in the app.** Once you build this once and understand it deeply, every other feature (mark attendance, convert lead, create course) is the same shape with different names.

---

## 8. What Makes This an "Ideal" App — The Non-Negotiable Principles

| Principle | What It Means in This App |
|---|---|
| **Single source of truth** | MongoDB is truth. React Query is a cache mirror of that truth, never a second source. |
| **One gateway in, one gateway out** | Every API call goes through `axiosInstance.js`. Every response goes through the `{ success, message, data }` format. No exceptions, no shortcuts. |
| **Atomic multi-step writes** | Anything touching 2+ collections (conversion, payment) uses a Transaction. Partial writes are treated as bugs, not edge cases. |
| **UI never lies** | If the database says "Overdue," the UI shows red immediately on next fetch — no manual refresh buttons needed anywhere, because cache invalidation is wired correctly. |
| **Role boundaries are enforced twice** | Once in the UI (don't show the button), once in the backend (reject the request even if someone calls the API directly). The backend check is the real security; the frontend check is just UX politeness. |
| **Soft deletes only** | Nothing is ever actually gone. `status: "Archived"` or `isDeleted: true` — because institutes need audit trails and "oops" recovery. |
| **Denormalize only when it earns its keep** | `Batch.enrolledCount`, `FeeStructure.amountPaid` — these are duplicated data, kept in sync via controller logic, purely because recalculating them on every page load would be slow. Every denormalized field has a clear owner that updates it. |
| **One loading state pattern everywhere** | Skeleton loaders, not spinners. Every list page looks the same while loading, so the app feels coherent instead of stitched together. |

---

## 9. Quick Reference — "Where Do I Look?" Table

| If you're debugging... | Look here first |
|---|---|
| "Data doesn't update after I save" | Cache Invalidation Map (Section 4) — missing `invalidateQueries` call |
| "I get a 401 error" | Authentication Lifecycle (Section 3) — token missing/expired/wrong role |
| "Student created but no fee record" | Conversion Transaction (Section 5, Stage 4) — transaction may have partially failed before this codebase had transactions wired correctly |
| "Attendance % looks wrong" | Module Interconnection Map (Section 6) — check `attendances.records[].studentId` references the right student |
| "Dashboard number is stale" | Section 4 table — `["dashboard-stats"]` must be invalidated by the mutation that changed the underlying data |
| "New course doesn't show in batch dropdown" | `["courses"]` query not invalidated after `createCourse` mutation |

---

*This document is the connective tissue between PRD, App Flow, Tech Stack, Backend Schema, and Implementation Plan. Keep it open in a side tab while building — it answers "why" when the other 5 documents only answer "what."*
