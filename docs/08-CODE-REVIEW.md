# 08-CODE-REVIEW.md

**Agent:** Agent 8 — Code Review
**Mode:** Report-Only
**Date:** 2026-02-05
**Build ID:** build-20260205-103546
**Branch:** claude/code-audit-review-0FXaQ

---

## BUILD PROOF VERIFICATION

| Check | Result |
|-------|--------|
| `build-gate-results.json` exists | PASS |
| Valid JSON | PASS |
| Gate count >= 99 | PASS (111 gates) |
| Failed gates == 0 | PASS (0 failed) |

**Verdict:** BUILD PROOF VALIDATED — AUDIT MAY PROCEED

---

## FINDINGS SUMMARY

| Severity | Count | Auto-Fixable |
|----------|-------|--------------|
| CRITICAL | 3 | YES |
| HIGH | 2 | YES |
| MEDIUM | 4 | NO |
| LOW | 7 | NO |
| INFO | 4 | NO |

---

## ENDPOINT COVERAGE AUDIT

| Check | Result |
|-------|--------|
| Total required endpoints in contract | 47 |
| Route files exist | 47 / 47 |
| Route registers correct HTTP method + path | 47 / 47 |
| Service files exist | 47 / 47 |
| Service exports required methodName | 47 / 47 |
| **PASS** | **47 / 47** |
| **FAIL** | **0 / 47** |

### Endpoint Coverage by Domain

| Domain | Endpoints | Status |
|--------|-----------|--------|
| Health | 1 | 1/1 OK |
| Auth | 5 | 5/5 OK |
| Organisation | 2 | 2/2 OK |
| Users | 5 | 5/5 OK |
| Projects | 5 | 5/5 OK |
| Data Sources | 6 | 6/6 OK |
| Canonical Schemas | 5 | 5/5 OK |
| Field Mappings | 5 | 5/5 OK |
| De-Identification Configs | 5 | 5/5 OK |
| Processing Jobs | 4 | 4/4 OK |
| Datasets | 4 | 4/4 OK |

**Verdict:** All 47 required endpoints are fully implemented with matching route registrations and service method exports.

---

## SEMANTIC CHECK RESULTS

### Check 1: Password Hashing Consistency — PASS

| Algorithm | References Found |
|-----------|-----------------|
| bcrypt | 3 (server/lib/auth.ts) |
| argon2 | 0 |
| scrypt | 0 |

Single algorithm (bcrypt, cost factor 12) used throughout. No mixed-algorithm risk.

### Check 2: Upload Handler `req.file` — PASS

| Endpoint | Route File | `req.file` Used |
|----------|------------|-----------------|
| POST /api/projects/:projectId/data-sources/upload | server/routes/dataSources.routes.ts | YES (L37: presence check, L45: passed to service) |

Multer middleware correctly applied. Service receives typed file parameter.

### Check 3: Soft Delete Cascade Completeness — FAIL (2 CRITICAL)

| Cascade | Parent Entity | Targets | Service File | Status |
|---------|---------------|---------|--------------|--------|
| 1 (Order 1) | organisations | users, projects, canonicalSchemas, dataSources | server/services/organisations.service.ts | **CRITICAL — NO DELETE FUNCTION** |
| 2 (Order 2) | projects | dataSources, fieldMappings, deIdentificationConfigs, processingJobs, datasets | server/services/projects.service.ts | PASS |
| 3 (Order 3) | dataSources | fieldMappings, processingJobs | server/services/dataSources.service.ts | PASS |
| 4 (Order 4) | processingJobs | datasets | server/services/processingJobs.service.ts | **CRITICAL — NO DELETE FUNCTION** |
| 5 (Order 5) | canonicalSchemas | fieldMappings, datasets | server/services/canonicalSchemas.service.ts | PASS |

### Check 4: Role Protection — PASS

| Endpoint | RBAC | `requireRole` Present |
|----------|------|-----------------------|
| PATCH /api/organisation | admin | YES |
| GET /api/users | admin | YES |
| POST /api/users | admin | YES |
| DELETE /api/users/:userId | admin | YES |
| POST /api/canonical-schemas | admin | YES |
| PATCH /api/canonical-schemas/:schemaId | admin | YES |
| DELETE /api/canonical-schemas/:schemaId | admin | YES |

All 7 RBAC-protected endpoints have `requireRole('admin')` middleware correctly positioned.

---

## CRITICAL FINDINGS

### [CRITICAL-1] Route handlers swallow service-layer HTTP status codes

**Files:** All 11 route files in `server/routes/`
**Impact:** Every 400, 403, 404, and 409 error from services is returned to clients as 500 "Internal Server Error"

Services use `createError(status, message)` to throw errors with specific HTTP status codes. However, every route handler catches all errors and returns a generic 500:

```typescript
// Example: server/routes/projects.routes.ts:82-84
} catch (error) {
  res.status(500).json({ error: 'Failed to update project' });
}
```

The global error handler at `server/index.ts:53-61` does properly read `err.status`, but it is never reached because route-level try/catch blocks intercept all errors first.

**Affected error codes:** 400 (validation), 403 (forbidden), 404 (not found), 409 (conflict) — all masked as 500.

### [CRITICAL-2] Organisation soft-delete cascade entirely unimplemented

**File:** `server/services/organisations.service.ts`
**Impact:** If an organisation is soft-deleted, child records (users, projects, canonicalSchemas, dataSources) will be orphaned

The service contains only `getOrganisation()` and `updateOrganisation()`. There is no `deleteOrganisation()` function, and no cascade logic exists for the 4 specified targets. The API contract also has no DELETE endpoint for organisations.

**Missing cascades:**
- organisations → users (organisationId)
- organisations → projects (organisationId)
- organisations → canonicalSchemas (organisationId)
- organisations → dataSources (organisationId)

**Mitigating factor:** No DELETE endpoint exists in the API contract, so this cascade cannot be triggered through the API. However, the data-relationships specification requires this cascade logic to exist.

### [CRITICAL-3] ProcessingJobs soft-delete cascade to datasets unimplemented

**File:** `server/services/processingJobs.service.ts`
**Impact:** If a processingJob is soft-deleted directly, child datasets will be orphaned

The service has no `deleteProcessingJob()` function. The `cancelProcessingJob()` function only changes status — it does not set `deletedAt` and does not cascade to datasets.

**Missing cascade:**
- processingJobs → datasets (processingJobId)

**Mitigating factor:** Parent-level cascades from `projects.service.ts` and `dataSources.service.ts` do handle datasets directly during their own cascade operations. However, the specification requires the processingJobs service to implement its own standalone cascade.

---

## HIGH FINDINGS

### [HIGH-1] Login error message mismatch — 401 handler is dead code

**Files:**
- `server/routes/auth.routes.ts:68`
- `server/services/auth.service.ts:109-116`

The route handler checks for `error.message === 'Invalid credentials'` but the service throws `createError(401, 'Invalid email or password')`. The strings do not match, making the 401 branch dead code. All login failures return **500 "Login failed"** instead of **401**.

### [HIGH-2] No JWT token revocation mechanism

**Files:**
- `server/services/auth.service.ts:133-136`
- `server/lib/auth.ts`

The `logout()` function is a no-op (comment-only). Access tokens live for 15 minutes, refresh tokens for 7 days. There is no token blacklist, no refresh token rotation detection, and no mechanism to invalidate a compromised token before natural expiry.

---

## MEDIUM FINDINGS

### [MEDIUM-1] Same JWT secret used for access and refresh tokens

**File:** `server/lib/auth.ts:13-22`

Both `generateAccessToken` and `generateRefreshToken` use `env.JWT_SECRET`. If the secret is compromised, both token types are compromised. Separate secrets would limit blast radius.

### [MEDIUM-2] `process.env.DATABASE_URL!` bypasses validated env module

**File:** `server/db/index.ts:5`

Uses TypeScript non-null assertion directly on `process.env.DATABASE_URL` instead of the Zod-validated `env` module from `server/lib/env.ts`. Could produce confusing runtime errors if the DB module loads before env validation.

### [MEDIUM-3] User role field not validated as enum at API layer

**File:** `server/routes/users.routes.ts:24-28, 64-68`

The `role` field in invite and update routes uses `z.string().min(1)` instead of `z.enum(['admin', 'member'])`. Invalid role values reach the database layer where the PostgreSQL enum constraint rejects them with an unformatted error.

### [MEDIUM-4] UUID format not validated on sub-resource route parameters

**Files:** `server/routes/dataSources.routes.ts`, `fieldMappings.routes.ts`, `deIdentificationConfigs.routes.ts`, `processingJobs.routes.ts`, `datasets.routes.ts`

Sub-resource ID parameters (`dataSourceId`, `mappingId`, `configId`, `jobId`, `datasetId`) lack UUID format validation before being passed to services. Contrast with `users.routes.ts` and `canonicalSchemas.routes.ts` which correctly use `validateParams()`.

---

## LOW FINDINGS

### [LOW-1] No explicit JWT algorithm specified

**File:** `server/lib/auth.ts:13-22`

Neither `jwt.sign()` nor `jwt.verify()` specifies an explicit `algorithm` option. Defaults to HS256 which is acceptable, but explicitly setting `{ algorithms: ['HS256'] }` in `jwt.verify()` prevents algorithm confusion attacks.

### [LOW-2] `process.env.NODE_ENV` used directly in auth routes

**File:** `server/routes/auth.routes.ts:27, 60, 102`

Cookie security settings read `process.env.NODE_ENV` directly instead of the validated `env` module, creating inconsistent access patterns.

### [LOW-3] `parsePagination` duplicated across 8 service files

**Files:** All service files with list operations

Identical function copy-pasted in 8 files. Hardcodes `100` and `20` instead of referencing `config.maxPageSize` and `config.defaultPageSize` from `server/lib/config.ts`.

### [LOW-4] `createError` helper duplicated across 8 service files

**Files:** All service files

Identical `createError(status, message)` function duplicated in every service file. Should be centralized in a shared utility.

### [LOW-5] Synchronous file I/O in upload handler blocks event loop

**File:** `server/services/dataSources.service.ts:96-101`

Uses `fs.readFileSync`, `fs.writeFileSync`, and `fs.unlinkSync` which block the Node.js event loop during file encryption. For 50MB uploads, this blocks the server for a noticeable period.

### [LOW-6] `verifyToken` does not validate decoded payload shape at runtime

**File:** `server/lib/auth.ts:22`

Uses `as TokenPayload` which is a compile-time cast only. A malformed token payload with missing fields (`organisationId`, `role`) would silently produce `undefined` values.

### [LOW-7] User PATCH route schema mismatch with service

**File:** `server/routes/users.routes.ts:64-68`

The Zod schema allows `name` (which the users table has no column for) but does NOT allow `email` or `password`, even though `usersService.updateUser` accepts both. The `email` and `password` update paths in the service are unreachable through this route.

---

## INFO FINDINGS

### [INFO-1] TypeScript `strict: true` is enabled

Both `tsconfig.json` and `tsconfig.server.json` have `"strict": true`. No `@ts-ignore` or `@ts-nocheck` directives found. Minimal `any` usage limited to pagination parameters and Express error handler signatures.

### [INFO-2] No SQL injection vectors detected

All database access uses Drizzle ORM with parameterized query builders. The only raw SQL usage (`sql` template literals) is for safe aggregate counts and health checks with no user input interpolation.

### [INFO-3] Multi-tenant isolation consistently enforced

Every service method that accesses tenant-scoped data filters by `organisationId` — either directly in the query condition or indirectly via `verifyProjectAccess(organisationId, projectId)`. All 11 service files verified.

### [INFO-4] Soft-delete filtering consistently applied

Every SELECT, UPDATE, and count query includes `isNull(table.deletedAt)` in its WHERE clause. The two exceptions (email uniqueness checks in `auth.service.ts` and `users.service.ts`) intentionally skip the filter to prevent re-registration collisions.

---

## PASSING CHECKS

| Check | Status | Notes |
|-------|--------|-------|
| Build Proof Verification | PASS | 111/111 gates passed |
| Endpoint Coverage | PASS | 47/47 required endpoints implemented |
| Password Hashing Consistency | PASS | Single algorithm (bcrypt) |
| Upload Handler req.file | PASS | 1/1 upload endpoints correct |
| Role Protection | PASS | 7/7 RBAC endpoints protected |
| SQL Injection | PASS | All queries use Drizzle ORM parameterized builders |
| CORS Configuration | PASS | Origin locked to `env.APP_URL`, no wildcards |
| Encryption | PASS | AES-256-GCM with random IVs, auth tags verified |
| Environment Variables | PASS | Zod validation at startup |
| Multi-tenant Isolation | PASS | All 11 services filter by organisationId |
| Soft-delete Awareness | PASS | All queries filter `isNull(deletedAt)` |
| Pagination | PASS | All list endpoints support page/limit with max=100 clamping |
| Input Validation (Zod) | PASS | All POST/PATCH routes use `validateBody` |
| TypeScript Strictness | PASS | `strict: true`, minimal `any` usage |
| Async/Await | PASS | No unhandled promises |
| Cookie Security | PASS | httpOnly, secure in production, sameSite strict |

---

## RECOMMENDED PRIORITY ACTIONS

| Priority | Finding | Action |
|----------|---------|--------|
| 1 | CRITICAL-1 | Fix error propagation: either remove route-level try/catch to let errors reach global handler, or check `error.status` in each catch block |
| 2 | HIGH-1 | Fix login error message: change `auth.routes.ts:68` from `'Invalid credentials'` to `'Invalid email or password'` |
| 3 | CRITICAL-2 | Implement `deleteOrganisation()` with cascade to users, projects, canonicalSchemas, dataSources |
| 4 | CRITICAL-3 | Implement `deleteProcessingJob()` with cascade to datasets |
| 5 | HIGH-2 | Implement refresh token blacklisting or rotation detection |
| 6 | MEDIUM-3 | Change role validation to `z.enum(['admin', 'member'])` |
| 7 | MEDIUM-4 | Add `validateParams()` to all sub-resource routes |
| 8 | MEDIUM-2 | Use validated `env.DATABASE_URL` instead of `process.env.DATABASE_URL!` |
| 9 | MEDIUM-1 | Use separate secrets for access and refresh tokens |

---

## AUDIT METADATA

| Field | Value |
|-------|-------|
| Agent | Agent 8 — Code Review v68 |
| Mode | Report-Only |
| Build ID | build-20260205-103546 |
| Gates Verified | 111 / 111 |
| Endpoints Audited | 47 / 47 |
| Service Files Audited | 11 |
| Route Files Audited | 11 |
| Schema Files Audited | 9 |
| Total Findings | 20 (3 CRITICAL, 2 HIGH, 4 MEDIUM, 7 LOW, 4 INFO) |
