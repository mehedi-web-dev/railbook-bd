# RailBook BD — Production Go-Live Checklist

**Recommendation:** **NO-GO FOR LIVE PUBLIC TICKETING** until the external blockers below are resolved. Ready for controlled **sandbox/staging** deployment once hosting secrets are provisioned.

| # | Gate | Status | Notes |
| :---: | :--- | :--- | :--- |
| 1 | Authentication, RBAC, IDOR, OWASP Hardening | **READY** | Verified across 125+ backend tests, 47 frontend tests, and 18 Playwright E2E tests. |
| 2 | MongoDB Atlas Replica Set & Transactions | **READY (Needs Prod URI)** | Live Atlas replica set integration & 5-way concurrency race verified. |
| 3 | RailBook AI (Google Gemini) | **READY (Needs Prod Key)** | Live `gemini-3.5-flash-lite` verified in EN/BN; backend-only key. |
| 4 | Express Backend Deployment (Render) | **BLOCKED** | Pending manual Render Web Service creation (`docs/RENDER_BACKEND_DEPLOYMENT.md`). |
| 5 | Vercel Frontend Backend URL | **BLOCKED** | Pending `NEXT_PUBLIC_SERVER_BASE_URL` pointing to deployed Render backend. |
| 6 | Live SMTP Credentials | **BLOCKED** | Pending `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` for live email delivery. |
| 7 | Official Bangladesh Railway Data & Fares | **BLOCKED** | No public BR API; verified fares must be imported & approved by 2 admins before enabling payments. |
| 8 | SSLCommerz Live Merchant Credentials | **BLOCKED** | Remains in `sandbox` mode; live payments require verified merchant credentials and verified fares. |
