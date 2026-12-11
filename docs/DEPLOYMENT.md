# RailBook BD — Deployment & Production Configuration Guide

## 1. Architecture Overview
- **Frontend:** Next.js 16 (`src/`), deployed independently (e.g., Vercel or Node container).
- **Backend:** Express 5 + TypeScript (`server/`), deployed independently (e.g., Render, Railway, Fly.io, or VPS behind Nginx/TLS).
- **Database:** MongoDB Atlas (Replica Set required for multi-document transactions).

---

## 2. Environment Separation

| Environment | `NODE_ENV` | `SSLCOMMERZ_MODE` | Requirements |
| :--- | :--- | :--- | :--- |
| **Development** | `development` | `sandbox` | Localhost URLs allowed; `morgan` dev logs enabled. |
| **Test** | `test` | `sandbox` | Mocked unit/API tests; structured request logs suppressed. |
| **Sandbox Staging** | `production` | `sandbox` | HTTPS public URLs required for `CLIENT_URL` & `BETTER_AUTH_URL`; SSLCommerz sandbox store ID/password. |
| **Production** | `production` | `production` | HTTPS public URLs required; verified SSLCommerz live merchant credentials; real SMTP credentials; verified railway fares. |

> **Startup Safety:** `server/src/config/env.ts` fails fast on startup if `NODE_ENV=production` and `CLIENT_URL` or `BETTER_AUTH_URL` points to `localhost`, or if `SSLCOMMERZ_MODE=production` without `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, and non-localhost HTTPS callback URLs.

---

## 3. Required Environment Variables

### Frontend (`.env.local` / Hosting Env)
- `NEXT_PUBLIC_SERVER_BASE_URL=https://api.yourdomain.com`
- **Never** prefix database URIs, `BETTER_AUTH_SECRET`, SMTP passwords, or SSLCommerz passwords with `NEXT_PUBLIC_`.

### Backend (`server/.env` / Hosting Env)
- `PORT=5000`
- `NODE_ENV=production`
- `CLIENT_URL=https://yourdomain.com` (comma-separated for multiple allowed origins; `*` is rejected)
- `BETTER_AUTH_URL=https://api.yourdomain.com`
- `BETTER_AUTH_SECRET=<minimum 32-char cryptographically random string>`
- `MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<db>?retryWrites=true&w=majority`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_NAME`, `SMTP_FROM_EMAIL`
- `SSLCOMMERZ_MODE=sandbox` (keep `sandbox` until merchant verification & official fare data are ready)
- `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`
- `SSLCOMMERZ_SUCCESS_URL=https://api.yourdomain.com/api/v1/payments/sslcommerz/success`
- `SSLCOMMERZ_FAIL_URL=https://api.yourdomain.com/api/v1/payments/sslcommerz/fail`
- `SSLCOMMERZ_CANCEL_URL=https://api.yourdomain.com/api/v1/payments/sslcommerz/cancel`
- `SSLCOMMERZ_IPN_URL=https://api.yourdomain.com/api/v1/payments/sslcommerz/ipn`
- `GEMINI_API_KEY=<server-side Google AI Studio API key>`
- `GEMINI_MODEL=gemini-3.5-flash-lite`
- `GEMINI_TIMEOUT_MS=20000`
- `GEMINI_MAX_OUTPUT_TOKENS=1024`

> **Staging Readiness:** The application is **ready for controlled staging deployment** (Render backend + Vercel frontend + staging MongoDB Atlas) in `SSLCOMMERZ_MODE=sandbox` once hosting secrets are configured. **Live public ticketing remains blocked** until official Bangladesh Railway fares, SSLCommerz live merchant credentials, and live SMTP credentials are provisioned and verified.

---

## 4. Enabling Live SSLCommerz Payments (Checklist)
1. Obtain approved live merchant credentials from SSLCommerz.
2. Confirm official/verified railway fares are imported (`fareStatus === 'VERIFIED'`).
3. Configure HTTPS callback URLs (`SSLCOMMERZ_*_URL`) reachable by SSLCommerz servers.
4. Set `SSLCOMMERZ_MODE=production` and verify `GET /api/v1/health/ready` reports `sslcommerzMode: "production"` and `sslcommerzConfigured: true`.

---

## 5. Database Indexes & Build Commands
- Mongoose models define required unique, compound, and partial unique indexes (including `SeatReservation` active-seat partial unique index).
- Before cutting over traffic:
  1. Build backend: `cd server && npm ci && npm run build`
  2. Start backend: `node dist/server.js` (triggers `connectDatabase()` and Mongoose index synchronization)
  3. Build frontend: `npm ci && npm run build`
  4. Start frontend: `npm run start`

---

## 6. Rollback Procedure
1. Keep previous release build artifacts / container image tagged by Git commit SHA.
2. If a regression occurs after deployment:
   - Revert deployment pointer to the previous known-good release tag.
   - Verify `/api/v1/health/ready` returns `200`.
   - Do **not** drop production indexes or collections during rollback; schema additions (`Ticket`, `NotificationOutbox`) are backwards-compatible.
