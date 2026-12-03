# RailBook BD — Digital Ticket & Notification API

## Overview

Phase 10 introduces idempotent digital ticket issuance, printable PDF generation with QR verification codes, public zero-PII ticket verification, reliable outbox-backed email notifications, and admin ticket oversight.

## Ticket Lifecycle

- `ISSUED`: Issued only after `Booking.bookingStatus === 'CONFIRMED'`, `Booking.paymentStatus === 'PAID'`, `PaymentTransaction` is `PAID` + `VALIDATED` (not `latePayment`), and active `BOOKED` `SeatReservation`s exist.
- `CANCELLED`: Synchronized when a booking is cancelled.
- `REFUND_PENDING`: Synchronized when admin marks a late/refund-required transaction as `MANUAL_REFUND_INITIATED`.
- `REFUNDED`: Synchronized only when admin marks a transaction as `MANUAL_REFUND_COMPLETED`.

## Endpoints

### Passenger & Public Ticket Routes (`/api/v1/tickets`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/tickets/my` | Passenger (`authenticate`) | Paginated list of authenticated user's digital tickets (`?page=1&limit=10&ticketStatus=ISSUED`). |
| `GET` | `/api/v1/tickets/:ticketReference` | Owner or Admin | Detailed ticket DTO for the ticket owner or an admin (`403` for other users). |
| `GET` | `/api/v1/tickets/:ticketReference/pdf` | Owner or Admin | Streams `application/pdf` printable ticket with embedded QR code encoding the verification URL. |
| `GET` | `/api/v1/tickets/verify/:ticketReference` | Public (Rate-limited) | Returns minimal verification status (`valid`, `ticketStatus`, `bookingStatus`, train, stations, date, disclaimer). Exposes **zero PII**. |

### Admin Ticket Route (`/api/v1/admin/tickets`)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/tickets` | Admin (`authenticate` + `authorizeAdmin`) | Searchable, filterable paginated list of all issued/cancelled/refunded tickets. |

## Public Verification Disclaimer

All public verification responses and UI views include:
> "RailBook BD booking verification. This is not an official Bangladesh Railway verification unless an authorized railway integration is established."

## Reliable Email Notifications (`NotificationOutbox`)

- Notification types: `BOOKING_CREATED`, `PAYMENT_VERIFIED`, `TICKET_ISSUED`, `BOOKING_CANCELLED`, `REFUND_UPDATED`.
- Deduplicated by unique `idempotencyKey`.
- Supports English (`en`) and Bengali (`bn`) responsive HTML + plain-text templates.
- SMTP errors or missing SMTP credentials never break booking confirmation or payment validation; failed records are persisted in `NotificationOutbox` for `notificationService.retryFailedNotifications()`.
