import assert from 'node:assert/strict';
import { beforeEach, describe, it, mock } from 'node:test';

Object.assign(process.env, {
  NODE_ENV: process.env.NODE_ENV ?? 'test',
  CLIENT_URL: process.env.CLIENT_URL ?? 'http://localhost:3000',
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL ?? 'http://localhost:5000',
  BETTER_AUTH_SECRET:
    process.env.BETTER_AUTH_SECRET ??
    'railbook-bd-test-secret-minimum-32-characters-long',
  MONGODB_URI:
    process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/railbook-bd-test',
});

const { BookingModel } = await import('../src/modules/bookings/booking.model.js');
const { FareModel } = await import('../src/modules/fares/fare.model.js');
const { PaymentTransactionModel } = await import(
  '../src/modules/payment/payment.model.js'
);
const { paymentService } = await import(
  '../src/modules/payment/payment.service.js'
);
const { SeatReservationModel } = await import(
  '../src/modules/seat-reservations/seatReservation.model.js'
);
const { emailService } = await import('../src/services/email.service.js');

const OID_BOOKING = '65f1a1a1a1a1a1a1a1a1a201';
const OID_FARE = '65f1a1a1a1a1a1a1a1a1a202';

describe('Phase 20 — Payment & Notification Hardening Tests', () => {
  beforeEach(() => {
    mock.restoreAll();
  });

  it('1. blocks payment when fare snapshot version or amount mismatches current verified FareModel', async () => {
    mock.method(BookingModel, 'findById', () => ({
      lean: async () => ({
        _id: OID_BOOKING,
        userId: 'user-1',
        bookingStatus: 'PENDING_PAYMENT',
        paymentStatus: 'UNPAID',
        expiresAt: new Date(Date.now() + 600_000),
        selectedSeats: ['s1'],
        passengerCount: 1,
        totalAmount: 500,
        fareBreakdown: {
          fareStatus: 'VERIFIED',
          fareId: OID_FARE,
          fareVersion: 1,
        },
      }),
    }));
    mock.method(SeatReservationModel, 'countDocuments', async () => 1);
    mock.method(FareModel, 'findById', () => ({
      select: () => ({
        lean: async () => ({
          verificationStatus: 'VERIFIED',
          dataSource: 'official_verified',
          version: 2, // Changed version!
          totalFare: 500,
          effectiveUntil: null,
        }),
      }),
    }));

    await assert.rejects(
      () =>
        paymentService.initiatePayment({
          bookingId: OID_BOOKING,
          userId: 'user-1',
          userEmail: 'u1@example.com',
          userName: 'User 1',
        }),
      /PAYMENT_BLOCKED.*modified/i
    );
  });

  it('2. blocks duplicate payment initiation when booking already has PAID or REFUND_REQUIRED transaction', async () => {
    mock.method(BookingModel, 'findById', () => ({
      lean: async () => ({
        _id: OID_BOOKING,
        userId: 'user-1',
        bookingStatus: 'PENDING_PAYMENT',
        paymentStatus: 'UNPAID',
        expiresAt: new Date(Date.now() + 600_000),
        selectedSeats: ['s1'],
        passengerCount: 1,
        totalAmount: 500,
        fareBreakdown: {
          fareStatus: 'VERIFIED',
          fareId: null,
        },
      }),
    }));
    mock.method(SeatReservationModel, 'countDocuments', async () => 1);
    mock.method(PaymentTransactionModel, 'findOne', () => ({
      select: () => ({
        lean: async () => ({ transactionId: 'TXN-EXISTING' }),
      }),
    }));

    await assert.rejects(
      () =>
        paymentService.initiatePayment({
          bookingId: OID_BOOKING,
          userId: 'user-1',
          userEmail: 'u1@example.com',
          userName: 'User 1',
        }),
      /already been completed/i
    );
  });

  it('3. emailService.verifyConnection returns SMTP_NOT_CONFIGURED safely when unconfigured', async () => {
    const res = await emailService.verifyConnection();
    assert.equal(res.verified, false);
    assert.equal(res.reason, 'SMTP_NOT_CONFIGURED');
  });
});
