# RailBook BD — Phase 21 Comprehensive Security & Reliability Audit

**Audit Date:** 2026-12-11  
**Scope:** Full-stack application (`src/` Next.js 16, `server/` Express 5 + Mongoose + Better Auth + SSLCommerz + Nodemailer + `@google/genai`).

---

## 1. Domain-by-Domain Audit Summary

| Domain | Audit Result | Key Controls Verified |
| :--- | :--- | :--- |
| **Authentication & Sessions** | **PASS** | Better Auth (`httpOnly`, `useSecureCookies` & `sameSite=none` in production, 7-day expiry, `trustedOrigins`, `admin` plugin with `defaultRole: 'user'`). |
| **Authorization & IDOR** | **PASS** | Server-side `authenticate` + `authorizeAdmin`; `userId` ownership checks on bookings, payments, tickets, and PDFs (`403` on cross-user access). |
| **Booking & Seat Concurrency** | **PASS** | MongoDB transactions + partial unique index on `SeatReservation(schedule, journeyDate, seat)` verified in 5-way live Atlas race (`1 x 201`, `4 x 409`). |
| **Payment & Fare Integrity** | **PASS** | Server-side SSLCommerz validation (`val_id`, `amount`, `currency`, `store_id`), `AbortSignal.timeout(15_000)`, fare version/amount snapshot verification, duplicate-payment block (`409`), late-payment `REFUND_REQUIRED` reconciliation, unverified fares blocked (`400`). |
| **Fare Management** | **PASS** | `DRAFT` default, self-approval blocked (`403`), demo fares blocked from `VERIFIED`, immutable booking fare snapshots, `AuditLog` persistence. |
| **Gemini AI Security** | **PASS** | `GEMINI_API_KEY` backend-only, Zod validation (max 1000 chars, max 12 history turns, `user`/`model` roles only), read-only tools, Better Auth `req.user.id` enforced on personal tools, 20 req/min rate limit. |
| **OWASP & API Hardening** | **PASS** | Helmet + `Referrer-Policy`, strict CORS allowlist, 16KB body limits, Express 5-safe `nosqlSanitize`, `sanitizeCallbackUrl` open-redirect protection, non-leaking error responses, `X-Request-Id` + query-string redaction. |
| **Database & Backups** | **PASS (Config Required for Prod)** | Connection pooling (`maxPoolSize: 20`, `minPoolSize: 2`), timeouts, replica set transactions, documented backup/restore runbook (`docs/DATABASE_BACKUP_RESTORE.md`). |
| **Tickets & QR Verification** | **PASS** | Idempotent issuance only for `CONFIRMED` + `PAID` + `VALIDATED`, 64-hex `verificationToken`, zero-PII public verification with RailBook BD disclaimer, owner/admin PDF auth. |
| **Notifications & Logging** | **REMEDIATED** | Added HTML escaping (`escapeHtml`) across email templates and removed recipient email PII from `console.warn` logs. |
| **Dependencies (`npm audit --omit=dev`)** | **LOW / DEV-ONLY** | Backend production dependencies: **0 vulnerabilities**. Frontend `vitest@3.2.7` dev-dependency reports 3 advisories (`@vitest/mocker`, `tinypool`, fix requires breaking `vitest@5.1.2`, not shipped in production runtime). |

---

## 2. Classified Findings

### MEDIUM — Unescaped Dynamic Fields in HTML Email Templates (`REMEDIATED`)
- **Affected Component:** `server/src/modules/notifications/email.templates.ts`, `server/src/services/email.service.ts`
- **Root Cause:** Dynamic values (`passengerName`, `bookingReference`, `ticketReference`, `trainName`, `userName`, URLs) were interpolated directly into HTML strings.
- **Impact:** Crafted user/passenger names could inject arbitrary HTML markup into transactional emails.
- **Remediation:** Added `escapeHtml()` escaping for all dynamic values in HTML templates and added regression test #10 in `server/tests/security.hardening.test.ts`.

### LOW — Email Address Logged in Unconfigured SMTP Console Warning (`REMEDIATED`)
- **Affected Component:** `server/src/services/email.service.ts` (`sendVerificationEmail`, `sendPasswordResetEmail`)
- **Root Cause:** `console.warn` included `${input.to}` when SMTP credentials were missing.
- **Remediation:** Removed recipient email address from warning log messages.

### INFORMATIONAL — Dev-Only Advisories in Frontend `vitest@3.2.7` (`ACCEPTED / MONITOR`)
- **Affected Component:** Root `package.json` (`vitest` devDependency)
- **Root Cause:** `@vitest/mocker` / `tinypool` advisories require major upgrade to `vitest@5.1.2`.
- **Impact:** Not bundled into Next.js production builds (`npm audit --omit=dev` shows 0 production runtime vulnerabilities).
