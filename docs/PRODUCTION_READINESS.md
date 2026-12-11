# RailBook BD — Production Readiness Checklist

Status legend:
- **READY**: Implemented, hardened, and verified without external blockers.
- **NEEDS CONFIGURATION**: Code is ready, but production environment variables/secrets or external infrastructure must be provisioned before launch.
- **BLOCKED**: Cannot go live until an external dependency, official agreement, or verified dataset is obtained.
- **NOT IMPLEMENTED**: Feature or capability does not exist yet.

| Domain | Status | Evidence & Notes |
| :--- | :--- | :--- |
| **Authentication** | **READY** | Better Auth with `httpOnly`, `useSecureCookies` in production, `sameSite=none` in production HTTPS, 7-day expiry, password reset, built-in rate limits (`server/src/config/auth.ts`). |
| **Authorization** | **READY** | Server-side `authenticate` + `authorizeAdmin`, ownership checks on bookings, payments, tickets, and PDFs (`403` on cross-user access), admin role cannot be self-assigned. |
| **Database** | **NEEDS CONFIGURATION** | Pooling (`maxPoolSize: 20`, `minPoolSize: 2`), timeouts, partial unique indexes, and transactions implemented (`server/src/config/db.ts`). Requires production MongoDB Atlas replica set URI & IP allowlist. |
| **Railway Data** | **BLOCKED** | Demo/unverified data mode active; no authorized Bangladesh Railway integration exists. Safe admin import (`POST /api/v1/admin/import/preview` & `apply`) implemented with provenance & audit logging. |
| **Verified Fares** | **BLOCKED** | Official Bangladesh Railway fares are not verified. Payment initiation intentionally remains blocked (`fareStatus !== 'VERIFIED'`) until verified fares are imported/integrated. |
| **Booking** | **READY** | Atomic seat holds with MongoDB transactions, `SEAT_HOLD_MINUTES` expiration, and `SeatReservation` partial unique index preventing double-booking. |
| **Seat Inventory** | **READY** | Coach & seat CRUD, active/booked guards against deleting/modifying held or booked seats, and atomic `HELD` -> `BOOKED` / `EXPIRED` / `CANCELLED` transitions. |
| **Payment** | **NEEDS CONFIGURATION** | SSLCommerz integration runs in `sandbox` mode by default with server-side validation, amount/currency/store checks, and idempotent callbacks. Live launch requires verified merchant `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, and `SSLCOMMERZ_MODE=production` over HTTPS. |
| **Refunds** | **READY** | Late payments after hold expiry are flagged `LATE_PAYMENT_NEEDS_REFUND` / `REFUND_REQUIRED` and reconciled by admins (`MANUAL_REFUND_INITIATED`, `MANUAL_REFUND_COMPLETED`, `RESOLVED_NO_REFUND`) with audit logs. Automated gateway refund API is **NOT IMPLEMENTED**. |
| **Ticket Generation** | **READY** | Idempotent issuance only for `CONFIRMED` + `PAID` + `VALIDATED` bookings, printable PDF (`pdfkit`), QR verification token (`qrcode`), and zero-PII public verification with RailBook BD disclaimer. |
| **Email** | **NEEDS CONFIGURATION** | `NotificationOutboxModel` with `idempotencyKey`, EN/BN HTML/text templates, failure resilience, and retry helper. Requires production `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` credentials. |
| **Admin** | **READY** | Protected `/admin` dashboard, analytics, CRUD, booking/payment/ticket inspection, reconciliation queue, user management, audit logs, and verified data import. |
| **Monitoring** | **READY** | Structured JSON logging with `X-Request-Id` and token redaction, `/api/v1/health`, `/api/v1/health/database`, and `/api/v1/health/ready`. External log sink/APM alert routing **NEEDS CONFIGURATION**. |
| **Backups** | **NEEDS CONFIGURATION** | Documented in `docs/DATABASE_BACKUP_RESTORE.md`. MongoDB Atlas automated snapshots & restore drills must be enabled in the production cluster. |
| **Deployment** | **NEEDS CONFIGURATION** | Separate frontend/backend `.env.example` and `docs/DEPLOYMENT.md` prepared; live DNS, TLS, and hosting secrets are not yet provisioned. |
| **Security** | **READY** | Strict production env validation, `trust proxy`, Helmet headers, strict CORS allowlist, 16KB body limit, Express 5-safe NoSQL operator sanitization, rate limiting, HTML-escaped email templates, and non-leaking production error responses. |
| **AI Assistant** | **READY (Needs Prod Key)** | `gemini-3.5-flash-lite` via `@google/genai` with `thoughtSignature` preservation, read-only DB tools, Better Auth user-scoped personal lookups, and verified-fare refusal rules. Requires `GEMINI_API_KEY` on backend host. |

> **Important:** Live MongoDB Atlas replica-set integration, 5-way seat-hold concurrency, live Gemini `gemini-3.5-flash-lite` tool calling, and 18 Playwright E2E checks (1280px, 768px, 390px) have been verified locally. Live SSLCommerz checkout and live SMTP email delivery remain **NOT TESTED** externally because merchant/SMTP credentials and verified official railway fares are not yet provisioned.
