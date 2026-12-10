# RailBook BD — Express Backend Deployment Guide for Render

**Frontend (Live):** `https://railbook-bd.vercel.app`  
**Backend Deployment Status:** **BLOCKED** until you create the Render Web Service and enter the environment variables below.

---

## 1. GitHub Repository Connection
1. Push your latest `main` branch to GitHub (`git push origin main`).
2. Log in to **Render Dashboard** → **New +** → **Web Service**.
3. Connect your GitHub repository (`mehedi-web-dev/railbook-bd`) and select branch `main`.
4. (Optional) You can also use **New + → Blueprint** to load `render.yaml` from the repository root, then fill in the `sync: false` secrets.

---

## 2. Render Service Configuration
- **Service Type:** Web Service (`Node`)
- **Region:** Choose closest region to your MongoDB Atlas cluster (e.g., Singapore / Mumbai for South Asia).
- **Node Version:** `>=22.0.0` (declared in `server/package.json` `engines.node`, required by `@google/genai`).

---

## 3. Root Directory
```text
server
```

---

## 4. Build Command
```bash
npm ci --include=dev && npm run build
```
> `--include=dev` is required when `NODE_ENV=production` is set in Render so `typescript` and `@types/*` are installed for `tsc` (`dist/server.js`).

---

## 5. Start Command
```bash
npm run start
```
(`npm run start` executes `node dist/server.js`, binding to `0.0.0.0` on Render's injected `PORT`.)

---

## 6. Environment Variables (Render Dashboard)

### Required
- `NODE_ENV` = `production`
- `CLIENT_URL` = `https://railbook-bd.vercel.app`
- `BETTER_AUTH_URL` = `https://<your-render-service>.onrender.com` *(replace after Render assigns your service URL)*
- `BETTER_AUTH_SECRET` = `<cryptographically-random-32+-char-string>`
- `MONGODB_URI` = `<production-mongodb-atlas-replica-set-uri>`
- *(Note: Render injects `PORT` automatically; do not hardcode a conflicting port unless needed.)*

### Optional Operational
- `LOG_LEVEL` = `combined`
- `SEAT_HOLD_MINUTES` = `10`

### Optional Google Gemini AI Assistant
- `GEMINI_API_KEY` = `<your-google-ai-studio-api-key>`
- `GEMINI_MODEL` = `gemini-3.5-flash-lite`

### Optional SMTP (Email Notifications)
- `SMTP_HOST`, `SMTP_PORT` (`587`), `SMTP_SECURE` (`false`), `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_NAME` (`RailBook BD`), `SMTP_FROM_EMAIL`

### SSLCommerz (Keep Sandbox Until Verified Fares & Live Credentials Exist)
- `SSLCOMMERZ_MODE` = `sandbox`
- `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD` *(optional until testing sandbox payments)*
- `SSLCOMMERZ_SUCCESS_URL` = `https://<your-render-service>.onrender.com/api/v1/payments/sslcommerz/success`
- `SSLCOMMERZ_FAIL_URL` = `https://<your-render-service>.onrender.com/api/v1/payments/sslcommerz/fail`
- `SSLCOMMERZ_CANCEL_URL` = `https://<your-render-service>.onrender.com/api/v1/payments/sslcommerz/cancel`
- `SSLCOMMERZ_IPN_URL` = `https://<your-render-service>.onrender.com/api/v1/payments/sslcommerz/ipn`

---

## 7. MongoDB Atlas Connection
- Use a **separate production MongoDB Atlas replica set database** (transactions are required for seat holds and payment confirmation).
- Configure a dedicated least-privilege DB user (`readWrite` on the production database only).
- Restrict MongoDB Atlas Network Access to Render's outbound static IPs (if available on your Render plan) or tightest permitted allowlist.
- Mongoose automatically synchronizes unique, compound, and partial unique indexes on startup.

---

## 8. Health Check Path
```text
/api/v1/health/ready
```
- Returns `200` when Express and MongoDB Atlas are healthy (`503` if MongoDB is disconnected).
- Liveness-only alternative: `/api/v1/health`.

---

## 9. CORS Configuration
- `server/src/config/cors.ts` reads `CLIENT_URL` (`https://railbook-bd.vercel.app`) and enables `credentials: true` with `GET, POST, PUT, PATCH, DELETE, OPTIONS`.
- Wildcard `*` is rejected by `env.ts`.

---

## 10. Better Auth Cross-Origin Configuration
- `server/src/app.ts` enables `app.set('trust proxy', 1)` in `NODE_ENV=production` so Render's TLS proxy is trusted.
- `server/src/config/auth.ts` sets `useSecureCookies: true`, `httpOnly: true`, `sameSite: 'none'`, `secure: true` in production, and `trustedOrigins` from `CLIENT_URL`.
- **Important:** After Render deploys and gives you `https://<your-render-service>.onrender.com`:
  1. Set `BETTER_AUTH_URL` (and SSLCommerz callback URLs) in Render to that exact `https://...onrender.com` URL and redeploy/restart Render.
  2. Set `NEXT_PUBLIC_SERVER_BASE_URL=https://<your-render-service>.onrender.com` in **Vercel → Environment Variables** and redeploy `https://railbook-bd.vercel.app`.

---

## 11. Deployment Verification
1. `GET https://<your-render-service>.onrender.com/api/v1/health/ready` → HTTP `200` (`status: "ready"`, `database: "connected"`).
2. Open `https://railbook-bd.vercel.app/login` → test registration/login and verify `Set-Cookie` has `HttpOnly; Secure; SameSite=None` in browser DevTools.
3. Verify `/search` loads stations/trains from Render without CORS errors.

---

## 12. Troubleshooting
- **Startup exits immediately (`Invalid environment configuration`):** Check Render logs; `env.ts` blocks `localhost` in `CLIENT_URL` or `BETTER_AUTH_URL` when `NODE_ENV=production`.
- **`tsc: not found` during build:** Ensure Build Command includes `--include=dev` (`npm ci --include=dev && npm run build`).
- **401 after login on Vercel:** Confirm `NODE_ENV=production`, `CLIENT_URL=https://railbook-bd.vercel.app` (no trailing slash), `BETTER_AUTH_URL` matches the Render HTTPS URL, and Vercel was redeployed after setting `NEXT_PUBLIC_SERVER_BASE_URL`.
