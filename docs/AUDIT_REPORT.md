# RailBook BD — Phase 11 Security & Production Readiness Audit Report

**Audit Date:** 2026-12-03  
**Scope:** Full-stack repository (`src/` Next.js 16 frontend, `server/` Express 5 + Mongoose + Better Auth backend).

---

## Prioritized Findings

### P0 — Critical (Must Fix Before Any Production Deployment)

1. **Production Environment Validation Allows Localhost Defaults**
   - **Location:** `server/src/config/env.ts`
   - **Issue:** `CLIENT_URL`, `BETTER_AUTH_URL`, and `SSLCOMMERZ_*_URL` silently default to `http://localhost:*`. In `NODE_ENV=production`, startup did not enforce non-localhost HTTPS URLs or fail fast if `SSLCOMMERZ_MODE=production` lacked `SSLCOMMERZ_STORE_ID` / `SSLCOMMERZ_STORE_PASSWORD`.
   - **Remediation:** Enforce strict production validation in `env.ts` when `NODE_ENV === 'production'`.

2. **Missing Reverse Proxy Trust (`trust proxy`)**
   - **Location:** `server/src/app.ts`
   - **Issue:** Behind a production reverse proxy (Render, Railway, Nginx, Cloudflare), `req.ip` and `req.protocol` are inaccurate unless `app.set('trust proxy', 1)` is configured, affecting rate-limiting buckets and secure cookie detection.
   - **Remediation:** Enable `app.set('trust proxy', 1)` when `NODE_ENV === 'production'` (or behind proxies).

3. **Unverified Railway Fares & Demo Data Mode**
   - **Location:** `BookingModel`, `ScheduleModel`, `TrainModel`, `payment.service.ts`
   - **Issue:** No authorized Bangladesh Railway API integration exists. Verified fares are not populated in `demo` mode, so payment initiation intentionally blocks bookings with `fareStatus !== 'VERIFIED'` or `totalAmount <= 0`.
   - **Status:** **Expected safety guard (KEEP)**. Documented in `docs/PRODUCTION_READINESS.md` and `docs/RAILWAY_DATA_PROVENANCE.md`; added safe Admin Verified Data Import (`preview` + `apply`) with provenance metadata and audit logging.

### P1 — High (Security Hardening & Observability)

4. **NoSQL Operator Injection Defense**
   - **Location:** `server/src/app.ts`
   - **Issue:** While Mongoose + Zod cover most routes, nested objects in `req.body` or query strings containing `$`-prefixed MongoDB operators (e.g., `$ne`, `$gt`) should be globally blocked/sanitized in an Express 5-safe middleware.
   - **Remediation:** Add `nosqlSanitize` middleware that rejects `$`-prefixed keys in `req.query`/`req.params` and strips `$`-prefixed / dotted keys in `req.body`.

5. **Structured Logging & Sensitive Data Redaction**
   - **Location:** `server/src/app.ts`, `server/src/middlewares/error.middleware.ts`
   - **Issue:** `morgan` alone does not attach `requestId`, `timestamp`, `severity`, `durationMs`, or redact query tokens (e.g., `?token=...` on `/api/v1/tickets/verify/:ticketReference`).
   - **Remediation:** Add structured JSON request logger with `X-Request-Id` correlation, execution duration, and query/body redaction.

6. **Global API Rate Limiting**
   - **Location:** `server/src/app.ts`
   - **Issue:** Payment and ticket verification endpoints have route-level rate limits, and Better Auth has built-in rate limiting, but general `/api/v1/*` routes lacked a baseline rate limiter.
   - **Remediation:** Add baseline IP rate limiting on `/api/v1` while keeping stricter limits on `/api/v1/payments/initiate` and `/api/v1/tickets/verify`.

### P2 — Medium (Operations, Pooling & Documentation)

7. **MongoDB Connection Pool & Timeout Configuration**
   - **Location:** `server/src/config/db.ts`
   - **Issue:** `maxPoolSize`, `minPoolSize`, `connectTimeoutMS`, and `socketTimeoutMS` were left to driver defaults.
   - **Remediation:** Configure explicit pool bounds and timeouts in `db.ts`.

8. **Readiness Endpoint (`/api/v1/health/ready`)**
   - **Location:** `server/src/modules/health/`
   - **Issue:** Operations need a single non-sensitive readiness probe checking MongoDB connectivity, SMTP readiness, and SSLCommerz mode/configuration without leaking secrets.
   - **Remediation:** Add `GET /api/v1/health/ready`.

9. **Operational & Deployment Documentation**
   - **Issue:** Missing consolidated `docs/PRODUCTION_READINESS.md`, `docs/DEPLOYMENT.md`, `docs/DATABASE_BACKUP_RESTORE.md`, `docs/OPERATIONS_TROUBLESHOOTING.md`, and `docs/RAILWAY_DATA_PROVENANCE.md`.
   - **Remediation:** Author complete operational runbooks and readiness checklist.

---

## Verified Existing Protections (Confirmed Intact)

- **Better Auth (`server/src/config/auth.ts`):** `httpOnly: true`, `useSecureCookies: isProduction`, `sameSite: isProduction ? 'none' : 'lax'`, `trustedOrigins` with wildcard rejection, 7-day session expiry, built-in rate limiting, `admin` plugin with `defaultRole: 'user'`.
- **RBAC & Ownership:** `authenticate` + `authorizeAdmin` enforce server-side role checks; bookings, payments, tickets, and PDFs enforce `userId` ownership (`403` on cross-user access).
- **Booking & Payment Integrity:** MongoDB transactions + partial unique index on `SeatReservation(schedule, journeyDate, seat)` prevent double-booking; `payment.service.ts` validates server-side via SSLCommerz, verifies `amount` + `currency` + `store_id`, guards against replay/duplicate IPN, and flags late payments as `LATE_PAYMENT_NEEDS_REFUND`.
- **Ticket & Notification Integrity:** Tickets issue idempotently only for `CONFIRMED` + `PAID` + `VALIDATED` bookings; public verification exposes zero PII; `NotificationOutboxModel` deduplicates by `idempotencyKey` and never rolls back confirmed bookings/tickets on SMTP failure.
- **Frontend Secrets:** Only `NEXT_PUBLIC_SERVER_BASE_URL` / `NEXT_PUBLIC_API_URL` are exposed to the browser; no SSLCommerz, SMTP, or MongoDB secrets appear in `src/`.
