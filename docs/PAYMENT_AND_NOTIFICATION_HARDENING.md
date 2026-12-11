# RailBook BD — Phase 20 Payment & Notification Hardening Report

## 1. SSLCommerz Sandbox Configuration & Hardening
- **Gateway Timeouts (`server/src/modules/payment/sslcommerz.gateway.ts`):** Added `AbortSignal.timeout(15_000)` to both `initiateCheckout` and `validateTransaction` HTTP calls so gateway stalls fail cleanly instead of hanging workers.
- **Fare Snapshot & Version Integrity (`server/src/modules/payment/payment.service.ts`):**
  - Verifies `fareStatus === 'VERIFIED'`, `totalAmount > 0`, `effectiveUntil > now`, `dataSource === 'official_verified'`, `fareRecord.version === booking.fareBreakdown.fareVersion`, and `fareRecord.totalFare * passengerCount === booking.totalAmount`.
  - Rejects duplicate payment initiation (`409`) if a `PAID` or `REFUND_REQUIRED` transaction already exists for the booking.
  - Marks `INITIATED` transactions as `FAILED` if gateway checkout throws a network/timeout error.
- **Live Sandbox Status:** **BLOCKED** — `SSLCOMMERZ_STORE_ID` / `SSLCOMMERZ_STORE_PASSWORD` are not configured and no verified official railway fares exist (`SSLCOMMERZ_MODE=sandbox` remains active).

## 2. SMTP & Notification Outbox Hardening
- **TLS & Timeouts (`server/src/services/email.service.ts`):** Configured `minVersion: 'TLSv1.2'`, `connectionTimeout: 10_000`, `greetingTimeout: 10_000`, `socketTimeout: 15_000`, and added `verifyConnection()`.
- **Outbox Reliability (`NotificationOutboxModel`):** Enforces `idempotencyKey` uniqueness, max 3 retry attempts, and non-blocking failure recording (`SKIPPED_NO_SMTP` / `FAILED`).
- **Live SMTP Status:** **BLOCKED** — `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASSWORD` are not configured in `server/.env`.
