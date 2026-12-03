# Server Audit Remediation Plan

Repo: `D:\2 Work\Toptel\LMS` (server: `server/`)
Branch: `security-fixes`
Created: 2026-12-03
Status: **executed** — all phases complete, `npm audit` clean.

## 1. Context and decisions

- The project is **not deployed**; it is in testing. No production data, no
  migration constraints.
- Runtime target: `engines.node >= 20`; the deployment platform should use
  **Node 22 LTS** when it is deployed later. No deployment check was needed.
- Only `.xlsx` matters; legacy `.xls` support was dropped.
- Lead import is admin-only. Verified: `server/src/routes/leadRoutes.js` applies
  `router.use(protect, allowOnly("admin"))` before every route, including
  `/import` and `/import-excel`.
- `npm audit fix --force` was **never** run.

### Baseline (before any change)

| Check | Result |
|---|---|
| `npm test` | 7 suites / 12 tests passed |
| `npm audit` | 28 vulnerabilities: 23 moderate, 5 high |
| `npm audit --omit=dev` | 9 vulnerabilities: 4 moderate, 5 high |

### Final (after all phases)

| Check | Result |
|---|---|
| `npm test` | 9 suites / 18 tests passed |
| `npm audit` | **0 vulnerabilities** |
| `npm audit --omit=dev` | **0 vulnerabilities** |

### Finding → fix map

| Package | Severity | Action taken |
|---|---|---|
| `cloudinary` < 2.7.0 | high | `^2.11.0` |
| `multer-storage-cloudinary` | high | removed; direct `upload_stream` via `utils/cloudinaryUpload.js` |
| `nodemailer` <= 10.1.3 | high | `^10.6.3` |
| `zod` < 4.6.6 | high | `^4.6.7` |
| `xlsx` (all registry versions) | high | SheetJS `0.20.3` tarball |
| `express` / `qs` | moderate | `express ^4.22.3` |
| `node-cron` / `uuid` | moderate | `node-cron ^4.6.0` |
| `glob` / `minimatch` (dev only) | moderate | npm `overrides` (Phase 5) |

## 2. Phases and commits

| Phase | Commit | Summary |
|---|---|---|
| 0 | — | Created branch `security-fixes`; recorded baseline; left unrelated dirty files untouched |
| 1 | `d3394f6` | express 4.22.3, nodemailer 10.6.3, node-cron 4.6.0, zod 4.6.7, Node >=20; Zod 4 fixes |
| 2 | `a27b064` | cloudinary 2.11.0, removed `multer-storage-cloudinary`, added Cloudinary param allowlist, fixed empty profile-photo buffer, added test |
| 3 | `8aba901` | SheetJS xlsx 0.20.3 tarball, lead import hardening (2 MB, .xlsx/.csv only, 5000 rows, prototype-safe keys), added Excel import test |
| 4 | — | Final verification and this document |
| 5 | `7735e33` | optional dev-only `glob`/`minimatch` overrides; `npm test` and `npm run dev` verified |

Rollback: each phase is one commit. Use `git revert <sha>` and run
`npm install` to regenerate the lockfile.

## 3. Phase details

### Phase 1 — runtime bumps + Zod 4

- `server/package.json`: `engines.node >=20`, `express ^4.22.3`,
  `nodemailer ^10.6.3`, `node-cron ^4.6.0`, `zod ^4.6.7`.
- `server/src/middleware/validationMiddleware.js`: `error.errors` →
  `error.issues` (Zod 4 removed `.errors`; without this every validation
  failure threw a `TypeError`). Handles a non-Zod error defensively.
- `server/src/validations/leadValidation.js`: replaced the date `.or()` chain
  with an explicit union carrying the custom message:
  `z.union([...], { error: "Invalid date format" })`.
- Zod v3-only API audit (`.errors`, `invalid_type_error`, `required_error`,
  `errorMap`, `.nonempty()`, `.strict()`, `.passthrough()`, `.flatten()`,
  `.format()`, `.deepPartial()`, `z.record()`, `z.nativeEnum()`, `z.coerce`,
  `.merge()`, `.email()`, `.date()`, `.datetime()`): only `.errors` and the
  date union needed fixes. `.email()`, `.date()`, `.datetime()` are deprecated
  but still work and preserve custom messages. `z.enum(..., { message })` and
  `.int("...")` behave correctly in Zod 4.
- Invalid-request checks (admin token) confirmed the wire shape is unchanged:
  `{ success: false, message, error: "VALIDATION_ERROR" }` with the same first
  messages for leads, students, follow-ups, fee payment and fee extension.

### Phase 2 — Cloudinary 2.x

- `server/src/config/cloudinary.js`: SDK configuration only.
- `server/src/utils/cloudinaryUpload.js` (new):
  - `assertSafeCloudinaryParam(name, value)` — allowlist
    `^[A-Za-z0-9][A-Za-z0-9._/-]{0,254}$` for `folder`, `public_id`, `tags`.
    Blocks `&`, `?`, `#`, `=`, `%`, whitespace and control characters.
  - `uploadBuffer(buffer, options)` — rejects empty buffers, validates params,
    wraps `upload_stream`.
- `server/src/middleware/uploadMiddleware.js`: photo uploads use
  `multer.memoryStorage()` then Cloudinary; `req.file.path = secure_url` and
  `req.file.filename = public_id`, so student/faculty controllers are
  unchanged. Removed unused `uploadMultiple`. Added `uploadPhotoBuffer` for the
  profile route.
- `server/src/routes/authRoutes.js` + `controllers/authController.js`: profile
  photo uses memory storage + `uploadBuffer` with `public_id: user-<id>`.
  **Fixed latent bug:** the old `CloudinaryStorage` never set
  `req.file.buffer`, so profile photos were uploaded as empty streams.
- `feeController.js` / `studentController.js`: receipt and document uploads use
  `uploadBuffer`; receipt numbers and document public ids pass through the
  allowlist.
- Test `src/tests/profilePhoto.test.js`: mocks `uploadBuffer`, asserts the
  profile route receives a **non-empty Buffer**, saves the returned URL, and
  rejects a non-image file with 400.

Cloudinary parameter audit: the only dynamic values are server-generated
(`user-<ObjectId>`, `RCP-YYYY-NNN`, Cloudinary-issued document ids). No raw
request value reached a Cloudinary parameter; the allowlist is
defense-in-depth.

### Phase 3 — xlsx + lead import hardening

- Installed `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`
  (`xlsx@0.20.3`). No xlsx advisory remains.
- `server/src/middleware/uploadMiddleware.js`: new `uploadLeadFile` —
  `memoryStorage`, 2 MB limit, `.xlsx`/`.csv` extension **and** mimetype
  allowlist.
- `server/src/routes/leadRoutes.js`: both `/import` and `/import-excel` use
  `uploadLeadFile` + `handleUploadError`.
- `server/src/controllers/leadController.js`:
  - legacy `.xls` rejected with a clear 400;
  - 5000-row cap;
  - key normalization skips `__proto__`, `constructor`, `prototype`;
  - existing per-row validation / transactional insert unchanged.
- Removed unused `XLSX` imports from `uploadMiddleware.js` and
  `studentController.js`.
- Test `src/tests/leadImportExcel.test.js`: builds a workbook with
  `aoa_to_sheet`/`book_new`/`write`, imports it through the API, asserts the
  inserted count; also covers CSV, `.xls` rejection and the 2 MB limit.

### Phase 5 — dev-only overrides

`server/package.json`:

```json
"overrides": {
  "glob": "15.0.0",
  "minimatch": "11.0.10"
}
```

- `npm install`: 0 vulnerabilities.
- `npm test`: 9/9 suites, 18/18 tests.
- `npm run dev`: nodemon 3.1.14 starts, `node src/server.js` boots, MongoDB
  connects, no module errors.
- Remove the `overrides` block once Jest updates its own `glob`/`minimatch`
  ranges.

## 4. Findings discovered during planning

**A. Validation error payload drops field details (open).**
`validationMiddleware.js` passes a 5th argument (`formattedErrors`) to
`errorResponse`, but `errorResponse` accepts only four, so field-level details
are silently dropped. The wire shape is
`{ success: false, message, error }`. This effort preserved the shape to avoid
client breakage. Recommended follow-up: add `data: formattedErrors` to the
response if the UI needs field-level errors.

**B. Faculty/course/batch schemas are unused (open).**
`createFacultySchema`, `createCourseSchema`, `createBatchSchema` exist but are
not wired into routes. Only leads, student conversion and fees call
`validate(...)`. Out of scope for the audit; recommended follow-up.

**C. `protect` accepts a JWT via `?token=` (open).**
`authMiddleware.js` allows tokens in the query string, which can leak via logs
or referrers. Used by the client for receipt links. Out of scope; recommended
follow-up.

**D. Profile photo empty-buffer bug (fixed in Phase 2).**

## 5. Remaining warnings

- `npm audit` and `npm audit --omit=dev`: **0 vulnerabilities**.
- Runtime/test logs still show pre-existing Mongoose/mongodb-driver warnings
  (`useNewUrlParser`, `useUnifiedTopology`, duplicate `studentId` index). These
  are unrelated to the audit and were not changed.
- `package-lock.json` had unrelated uncommitted resolution churn before this
  work; the security commits include the regenerated lockfile.

## 6. Manual smoke-test checklist

1. **Login** as admin and as student; dashboard loads.
2. **Student photo**: admin → student profile → upload JPG/PNG; image appears
   from `res.cloudinary.com`.
3. **Faculty photo**: admin → faculty → create/update with a photo; image
   appears.
4. **Profile photo**: settings → upload; image appears (confirms the
   non-empty-buffer fix).
5. **CSV import**: admin → leads → import a small `.csv`; imported count shown.
6. **Excel import**: same with `.xlsx`; imported count shown. Confirm `.xls`
   is rejected with the clear message.
7. **Forgot password**: request a reset; in dev mode the email is logged to the
   server console and the endpoint returns 200.
8. **Server boot with cron**: `npm start`; server listens, no module/engine
   errors, overdue-installment job registers.
9. Optional: record a fee payment and open the generated receipt; upload and
   delete a student document.
