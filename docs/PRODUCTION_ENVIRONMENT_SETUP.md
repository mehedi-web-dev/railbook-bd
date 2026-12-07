# RailBook BD — Live Production Environment Configuration Guide

**Live Frontend URL:** `https://railbook-bd.vercel.app`  
**Backend Deployment Status:** **NOT DEPLOYED / BLOCKED** (Express backend public HTTPS URL must be provisioned before Vercel can connect to live APIs).

---

## 1. Vercel Frontend Environment Variables (`https://railbook-bd.vercel.app`)

Set in **Vercel → Project Settings → Environment Variables** (Production), then trigger a **Redeploy** (Next.js inlines `NEXT_PUBLIC_*` at build time):

| Variable | Required | Value for Production | Notes |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SERVER_BASE_URL` | **Yes** | `https://<your-deployed-backend-domain>` (**BLOCKED until backend is deployed**) | Used by `src/lib/auth-client.ts`, `src/lib/railway-api.ts`, `src/lib/admin-api.ts`. Without this, frontend falls back to `http://localhost:5000`. |

- **Secret Safety:** Never place `MONGODB_URI`, `BETTER_AUTH_SECRET`, `SMTP_PASSWORD`, or `SSLCOMMERZ_STORE_PASSWORD` in Vercel `NEXT_PUBLIC_*` variables.
- **Credentialed Requests:** All frontend fetchers (`authClient`, `fetchApi`, `adminFetch`) already send `credentials: 'include'`.

---

## 2. Express Backend Environment Variables (`server/`)

Validated at startup by `server/src/config/env.ts` (startup fails fast if production invariants are violated).

### A. Required Variables (All Environments)

| Variable | Production Requirement |
| :--- | :--- |
| `NODE_ENV` | Must be `production` (enables `trust proxy`, `useSecureCookies`, `sameSite: 'none'`, and non-leaking error responses). |
| `PORT` | `5000` (or platform-injected `PORT`). |
| `CLIENT_URL` | `https://railbook-bd.vercel.app` (must NOT be `*` or `localhost` in production; comma-separated if adding a custom domain). |
| `BETTER_AUTH_URL` | `https://<your-deployed-backend-domain>` (must NOT be `localhost` in production). |
| `BETTER_AUTH_SECRET` | Minimum 32-character cryptographically random secret (separate from any dev/staging secret). |
| `MONGODB_URI` | Production MongoDB Atlas replica set URI (`mongodb+srv://...`), separate from dev/staging DBs. |

### B. Optional Variables

| Variable | Default | Production Recommendation |
| :--- | :--- | :--- |
| `LOG_LEVEL` | `dev` | `combined` (structured JSON request logger in `security.middleware.ts` also runs in production). |
| `SEAT_HOLD_MINUTES` | `10` | `10` (clamped `1..60` in `booking.service.ts`). |

### C. SMTP Variables (Optional; Required for Live Email Delivery)

| Variable | Notes |
| :--- | :--- |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | e.g. `587` with `false` (STARTTLS) or `465` with `true`. |
| `SMTP_USER`, `SMTP_PASSWORD` (or `SMTP_PASS`) | Provider SMTP credentials. Never commit to Git. |
| `SMTP_FROM_NAME`, `SMTP_FROM_EMAIL` | Sender display name (`RailBook BD`) and verified sender email (falls back to `EMAIL_FROM`). |

### D. SSLCommerz Variables (Sandbox vs Production)

| Variable | Sandbox Default | Production Requirement |
| :--- | :--- | :--- |
| `SSLCOMMERZ_MODE` | `sandbox` | Keep `sandbox` until merchant approval **and** verified railway fares are imported. |
| `SSLCOMMERZ_STORE_ID` | Sandbox store ID | Live merchant Store ID (required if `SSLCOMMERZ_MODE=production`). |
| `SSLCOMMERZ_STORE_PASSWORD` | Sandbox store password | Live merchant Store Password (required if `SSLCOMMERZ_MODE=production`). |
| `SSLCOMMERZ_SANDBOX_URL` | `https://sandbox.sslcommerz.com` | Gateway sandbox base URL. |
| `SSLCOMMERZ_PRODUCTION_URL` | `https://securepay.sslcommerz.com` | Gateway live base URL. |
| `SSLCOMMERZ_SUCCESS_URL` | `http://localhost:5000/...` | `https://<backend-domain>/api/v1/payments/sslcommerz/success` |
| `SSLCOMMERZ_FAIL_URL` | `http://localhost:5000/...` | `https://<backend-domain>/api/v1/payments/sslcommerz/fail` |
| `SSLCOMMERZ_CANCEL_URL` | `http://localhost:5000/...` | `https://<backend-domain>/api/v1/payments/sslcommerz/cancel` |
| `SSLCOMMERZ_IPN_URL` | `http://localhost:5000/...` | `https://<backend-domain>/api/v1/payments/sslcommerz/ipn` |

---

## 3. Better Auth Cross-Origin Configuration (`https://railbook-bd.vercel.app`)

- Because Vercel (`https://railbook-bd.vercel.app`) and the Express backend run on different origins, Better Auth in `server/src/config/auth.ts` automatically sets:
  - `useSecureCookies: true`
  - `httpOnly: true`
  - `sameSite: 'none'`
  - `secure: true`
  when `NODE_ENV=production`.
- `CLIENT_URL=https://railbook-bd.vercel.app` populates both `corsOptions` (`credentials: true`) and Better Auth `trustedOrigins`.
- `app.set('trust proxy', 1)` is active in `NODE_ENV=production` so TLS-terminated reverse proxies preserve HTTPS protocol detection.

---

## 4. Recommended Express Backend Hosting Options

The Express backend (`server/`) is a stateful-connection Node.js service with `pdfkit`, `nodemailer`, and Mongoose pooling; it is compatible with:
1. **Render** (Web Service: Root Directory `server`, Build `npm ci && npm run build`, Start `npm start`, Health Check `/api/v1/health/ready`)
2. **Railway** (Service root `server`, auto-HTTPS, built-in `PORT`)
3. **Fly.io** / **DigitalOcean App Platform** / **VPS + Nginx + Let's Encrypt**

After deploying the backend:
1. Verify `GET https://<backend-domain>/api/v1/health/ready` returns `200`.
2. Set `NEXT_PUBLIC_SERVER_BASE_URL=https://<backend-domain>` in Vercel and redeploy `https://railbook-bd.vercel.app`.
