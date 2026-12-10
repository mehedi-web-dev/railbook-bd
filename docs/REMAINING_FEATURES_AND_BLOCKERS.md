# RailBook BD — Remaining Features & Blockers

## 1. External / Business Blockers
1. **Official Bangladesh Railway API & Verified Fares (`BLOCKED`)**
   - Currently operates in `demo` data mode (`dataSource: 'demo'`).
   - Verified fares are unavailable (`fareStatus: 'UNAVAILABLE'`), so payment initiation remains intentionally blocked for unverified fares.
   - Ticket verification displays the RailBook BD disclaimer and does not claim official Bangladesh Railway ticket issuance.
2. **SSLCommerz Credentials (`BLOCKED` for live sandbox/production)**
   - `SSLCOMMERZ_STORE_ID` and `SSLCOMMERZ_STORE_PASSWORD` are not configured in `server/.env`.
   - Production payment mode (`SSLCOMMERZ_MODE=production`) remains disabled.
3. **SMTP Credentials (`BLOCKED` for live email delivery)**
   - `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASSWORD` are not configured in `server/.env`.
   - `NotificationOutboxModel` records `SKIPPED_NO_SMTP` safely without affecting bookings or tickets.

## 2. Deployment & Operations Pending User Action
- **Render Backend Deployment:** Ready via `render.yaml` and `docs/RENDER_BACKEND_DEPLOYMENT.md`, pending manual Render service creation and secret entry.
- **Vercel Connection (`https://railbook-bd.vercel.app`):** Pending `NEXT_PUBLIC_SERVER_BASE_URL` update after Render backend URL is assigned.

## 3. Not Implemented (Out of Current Scope)
- **Automated SSLCommerz Refund API:** Late payments are tracked and reconciled manually by admins (`MANUAL_REFUND_INITIATED`, `MANUAL_REFUND_COMPLETED`, `RESOLVED_NO_REFUND`).
- **Automated Background Cron Worker for `NotificationOutbox`:** `notificationService.retryFailedNotifications()` is implemented and ready to be wired to a cron/worker when live SMTP is enabled.
