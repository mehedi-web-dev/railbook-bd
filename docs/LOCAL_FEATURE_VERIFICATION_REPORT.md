# RailBook BD — Phase 16 Local Feature Verification Report

**Verification Date:** 2026-12-10  
**Environment:** Local Windows (`Node v24.18.0`, `http://localhost:3000` & `http://localhost:5000`, MongoDB Atlas Replica Set, Google Gemini API).

Status definitions: **PASS** | **FAIL** | **BLOCKED** | **NOT TESTED**

---

## 1. Local Server Startup & Health

| Check | Status | Details |
| :--- | :--- | :--- |
| Express backend startup (`http://127.0.0.1:5000`) | **PASS** | `GET /api/v1/health/ready` returned `200` (`database: "connected"`). |
| Next.js frontend startup (`http://127.0.0.1:3000`) | **PASS** | `GET /` returned `200`. |
| Stations API (`GET /api/v1/stations`) | **PASS** | Returned `200` against live MongoDB Atlas. |

---

## 2. Live External Integrations

| Integration | Status | Details |
| :--- | :--- | :--- |
| **MongoDB Atlas (Replica Set)** | **PASS** | Live `npm run test:integration` (`railbook_bd_phase12_test`) passed all 5 suites: replica set `hello`, unique index enforcement, 5-way concurrent seat hold race (`1 x 201`, `4 x 409`), booking/ticket/PDF/QR flow, and admin import + audit log. |
| **Google Gemini AI (`gemini-3.5-flash-lite`)** | **PASS** | Fixed deprecated `gemini-2.5-flash` (404) to `gemini-3.5-flash-lite`. Live `aiService.chat` verified in both English and Bangla. |
| **SSLCommerz Sandbox** | **BLOCKED** | `SSLCOMMERZ_STORE_ID` / `SSLCOMMERZ_STORE_PASSWORD` not configured in `server/.env`, and verified railway fares are unavailable (`fareStatus: UNAVAILABLE`). Mocked payment tests pass. |
| **SMTP Live Email Delivery** | **BLOCKED** | `SMTP_HOST` / `SMTP_USER` / `SMTP_PASSWORD` not configured in `server/.env`. Mocked `NotificationOutbox` retry/idempotency tests pass. |

---

## 3. Passenger Journey Verification

| Feature | Status | Verification Type & Notes |
| :--- | :--- | :--- |
| Registration, Login, Logout, Password Reset | **PASS** | Verified via backend unit/API tests & frontend Vitest suites (`tests/auth.test.tsx`). |
| Station Search, Train Search, Filters | **PASS** | Verified via live MongoDB Atlas integration (`GET /api/v1/search/trains`) + `tests/search.test.tsx`. |
| Coach Selection, Seat Selection, Seat Hold, Concurrency | **PASS** | Verified via live MongoDB Atlas 5-way concurrent booking race (`server/tests/live.mongodb.integration.ts`) + `tests/booking.test.tsx`. |
| Payment Initiation Guard (Unverified Fare) | **PASS** | Live integration confirmed `POST /api/v1/payments/initiate` returns `400` when `fareStatus === 'UNAVAILABLE'`. |
| Payment Callback / IPN / Reconciliation | **PASS** | Verified with mocked SSLCommerz gateway responses (`server/tests/payment.api.test.ts`, `tests/payment.test.tsx`); live sandbox checkout is **BLOCKED**. |
| Digital Ticket Issuance, PDF Download, QR Verification | **PASS** | Verified on live MongoDB Atlas (`GET /api/v1/tickets/my`, `GET /api/v1/tickets/:ref/pdf` returning `application/pdf`, `GET /api/v1/tickets/verify/:ref` zero-PII + disclaimer) + `tests/ticket.test.tsx`. |
| Interactive Browser Click-Through (Chrome/Mobile) | **NOT TESTED** | Automated HTTP, API, and Vitest RTL tests ran; manual live browser UI click-through was not executed in this CLI session. |

---

## 4. Admin System & AI Assistant Verification

| Feature | Status | Details |
| :--- | :--- | :--- |
| Admin Auth & RBAC (`401`/`403`) | **PASS** | Verified on live MongoDB integration + `server/tests/admin.api.test.ts` + `tests/admin.test.tsx`. |
| Admin CRUD, Bookings, Payments, Reconciliation, Users, Reports, Audit Logs, Tickets, Import | **PASS** | All endpoints and UI suites tested; `admin.import.ts` preview/apply verified against live MongoDB Atlas. |
| RailBook AI Chat Widget & Read-Only Tools | **PASS** | 9 backend tests (`server/tests/ai.api.test.ts`) + 4 frontend tests (`tests/ai.test.tsx`) + live Gemini EN/BN responses (`gemini-3.5-flash-lite`). |

---

## 5. Bug Fixed During Phase 16
- **Deprecated Default Gemini Model (`404`):** Live testing revealed `gemini-2.5-flash` returned HTTP `404` ("no longer available to new users. Please update your code to use `models/gemini-3.5-flash-lite`"). Updated default `GEMINI_MODEL` to `gemini-3.5-flash-lite` across `env.ts`, `server/.env.example`, `server/.env`, and docs, and added explicit `404` model error messaging in `ai.service.ts`.
