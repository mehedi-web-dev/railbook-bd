# RailBook BD — SSLCommerz Payment Integration (Sandbox) Documentation

এই ডকুমেন্টে RailBook BD-এর Phase 08 SSLCommerz Sandbox পেমেন্ট গেটওয়ে ইন্টিগ্রেশন, API এন্ডপয়েন্ট, Callback/IPN ফ্লো, লেনদেন স্টেট মেশিন, নিরাপত্তা ও Late-Payment Reconciliation নীতিমালা দেওয়া হলো।

---

## 1. Environment Variables (`server/.env`)

```env
SSLCOMMERZ_MODE=sandbox
SSLCOMMERZ_STORE_ID=
SSLCOMMERZ_STORE_PASSWORD=
SSLCOMMERZ_SANDBOX_URL=https://sandbox.sslcommerz.com
SSLCOMMERZ_PRODUCTION_URL=https://securepay.sslcommerz.com
SSLCOMMERZ_SUCCESS_URL=http://localhost:5000/api/v1/payments/sslcommerz/success
SSLCOMMERZ_FAIL_URL=http://localhost:5000/api/v1/payments/sslcommerz/fail
SSLCOMMERZ_CANCEL_URL=http://localhost:5000/api/v1/payments/sslcommerz/cancel
SSLCOMMERZ_IPN_URL=http://localhost:5000/api/v1/payments/sslcommerz/ipn
```

- `SSLCOMMERZ_STORE_ID` এবং `SSLCOMMERZ_STORE_PASSWORD` কখনোই ফ্রন্টএন্ডে বা গিট রিপোজিটরিতে এক্সপোজ করা যাবে না।

---

## 2. Payment API Endpoints (`/api/v1/payments`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/payments/initiate` | `authenticate` | Initiate SSLCommerz checkout for a `PENDING_PAYMENT` booking |
| `GET` | `/api/v1/payments/my` | `authenticate` | Paginated payment history for current user |
| `GET` | `/api/v1/payments/status/:transactionId` | `authenticate` | Live payment & booking status for owner |
| `POST` | `/api/v1/payments/sslcommerz/success` | Gateway + Server-to-Server | Validates `val_id` with SSLCommerz & confirms booking atomically |
| `POST` | `/api/v1/payments/sslcommerz/fail` | Gateway | Records `FAILED` payment without confirming booking |
| `POST` | `/api/v1/payments/sslcommerz/cancel` | Gateway | Records `CANCELLED` payment without confirming booking |
| `POST` | `/api/v1/payments/sslcommerz/ipn` | Gateway + Server-to-Server | Idempotent IPN handler validating `val_id`, amount, currency & store |

---

## 3. Transaction State Machine

- `INITIATED` → `PaymentTransaction` created before contacting SSLCommerz
- `PENDING` → SSLCommerz checkout URL generated
- `PAID` → Server-to-server validation succeeded while seat hold was still active (`Booking: CONFIRMED`, `SeatReservation: BOOKED`)
- `REFUND_REQUIRED` → Server-to-server validation succeeded **after** seat hold expired (`latePayment: true`, `Booking.reconciliationStatus: LATE_PAYMENT_NEEDS_REFUND`)
- `FAILED` → Gateway failure or validation mismatch (`amount`, `currency`, `store_id`, `tran_id`)
- `CANCELLED` → User cancelled at gateway

---

## 4. Callback & IPN Security Flow

1. SSLCommerz sends `POST` callback or IPN with `tran_id` and `val_id`.
2. Backend checks if `PaymentTransaction` is already `VALIDATED` + `PAID`/`REFUND_REQUIRED` (idempotent early return).
3. Backend calls `GET /validator/api/validationserverAPI.php` server-to-server with `val_id`, `store_id`, and `store_passwd`.
4. Backend verifies `status` (`VALID`/`VALIDATED`), `tran_id`, `amount`, `currency` (`BDT`), and `store_id`.
5. Inside a MongoDB transaction (`session.withTransaction`), `PaymentTransaction`, `Booking`, and `SeatReservation` are updated atomically.

---

## 5. Late-Payment Reconciliation Policy

যদি আসন হোল্ডের মেয়াদ (`expiresAt`) শেষ হওয়ার পর SSLCommerz থেকে সফল পেমেন্ট ভ্যালিডেশন আসে:
- বুকিং কখনোই স্বয়ংক্রিয়ভাবে `CONFIRMED` করা হয় না।
- অন্য কোনো যাত্রীর বুক করা বা মুক্ত আসন জোরপূর্বক `BOOKED` করা হয় না।
- `PaymentTransaction` `REFUND_REQUIRED` (`latePayment: true`) হিসেবে সংরক্ষিত হয়।
- `Booking.reconciliationStatus` `LATE_PAYMENT_NEEDS_REFUND` হিসেবে চিহ্নিত হয় যাতে ম্যানুয়াল রিফান্ড/সমন্বয় করা যায় এবং কোনো পেমেন্ট রেকর্ড হারিয়ে না যায়।

---

## 6. Sandbox Testing & Production Prerequisites

- **Fare Prerequisite:** ডাটাবেজে `fareBreakdown.fareStatus === 'VERIFIED'` এবং `totalAmount > 0` না থাকলে পেমেন্ট ইনিশিয়েশন `400 PAYMENT_BLOCKED: Verified fare configuration is unavailable.` দিয়ে ব্লক করা হয়।
- **Sandbox Testing:** `server/.env`-এ বৈধ `SSLCOMMERZ_STORE_ID` ও `SSLCOMMERZ_STORE_PASSWORD` সেট করে সার্ভার চালু করুন।
- **Production Prerequisites:** `SSLCOMMERZ_MODE=production`, HTTPS callback URLs, verified Bangladesh Railway fare matrix এবং live SSLCommerz merchant credentials প্রয়োজন।
