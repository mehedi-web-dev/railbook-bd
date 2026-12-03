# RailBook BD — Operations & Troubleshooting Guide

## 1. Health & Readiness Endpoints
- `GET /api/v1/health` — Liveness check (`200` when Express process is running).
- `GET /api/v1/health/database` — MongoDB ping check (`200` connected, `503` disconnected).
- `GET /api/v1/health/ready` — Full readiness summary (`database`, `environment`, `smtpConfigured`, `sslcommerzMode`, `sslcommerzConfigured`) with zero secrets exposed.

## 2. Structured Request Logging
- Every request receives an `X-Request-Id` response header.
- Non-test logs emit JSON lines:
  `{"timestamp":"...","severity":"INFO|WARN|ERROR","requestId":"...","method":"GET","path":"/api/v1/...","statusCode":200,"durationMs":12.4}`
- Query strings (such as `?token=...` on ticket verification) are stripped from logged `path` values.

## 3. Inspecting & Retrying Failed Email Notifications
- Notification delivery attempts are stored in `NotificationOutbox` (`notificationoutboxes` collection) with statuses `PENDING`, `SENT`, `FAILED`, `SKIPPED_NO_SMTP`.
- Email failures **never** roll back confirmed bookings or issued tickets.
- To retry failed notifications (up to 3 attempts):
  1. Confirm `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` are valid in `server/.env`.
  2. Invoke `notificationService.retryFailedNotifications(limit)` from an operator script or scheduled job.

## 4. Late-Payment Reconciliation
- When SSLCommerz validates a payment after the booking's `SEAT_HOLD_MINUTES` window expired and seats were released:
  - Booking is marked `EXPIRED` + `reconciliationStatus: 'LATE_PAYMENT_NEEDS_REFUND'`.
  - Payment transaction is marked `REFUND_REQUIRED` + `latePayment: true`.
  - **No ticket is issued.**
- Operators must review `/admin/payment-reconciliation` and record `MANUAL_REFUND_INITIATED`, `MANUAL_REFUND_COMPLETED`, or `RESOLVED_NO_REFUND`.
