import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, beforeEach, describe, it, mock } from 'node:test';
import mongoose from 'mongoose';

Object.assign(process.env, {
  NODE_ENV: process.env.NODE_ENV ?? 'test',
  CLIENT_URL: process.env.CLIENT_URL ?? 'http://localhost:3000',
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL ?? 'http://localhost:5000',
  BETTER_AUTH_SECRET:
    process.env.BETTER_AUTH_SECRET ??
    'railbook-bd-test-secret-minimum-32-characters-long',
  MONGODB_URI:
    process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/railbook-bd-test',
  SSLCOMMERZ_MODE: 'sandbox',
  SSLCOMMERZ_STORE_ID: 'railbook_sandbox_store',
  SSLCOMMERZ_STORE_PASSWORD: 'railbook_sandbox_password',
});

const { default: app } = await import('../src/app.js');
const { auth } = await import('../src/config/auth.js');
const { BookingModel } = await import(
  '../src/modules/bookings/booking.model.js'
);
const { SeatReservationModel } = await import(
  '../src/modules/seat-reservations/seatReservation.model.js'
);
const { PaymentTransactionModel } = await import(
  '../src/modules/payment/payment.model.js'
);
const { sslcommerzGateway } = await import(
  '../src/modules/payment/sslcommerz.gateway.js'
);

const BOOK_1 = '65f1a1a1a1a1a1a1a1a1a701';
const SEAT_1 = '65f1a1a1a1a1a1a1a1a1a601';
const TXN_1 = 'TXN-TEST-001';

let server: Server;
let baseUrl = '';

function stubLean<T>(val: T) {
  const chain = {
    lean: async () => val,
    select: () => chain,
    populate: () => chain,
    sort: () => chain,
    skip: () => chain,
    limit: () => chain,
  };
  return chain;
}

function mockUserSession(userId = 'user-1') {
  return mock.method(auth.api, 'getSession', async () => ({
    session: {
      id: 'sess-user',
      userId,
      token: 'tok-user',
      expiresAt: new Date(Date.now() + 3_600_000),
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    user: {
      id: userId,
      email: 'passenger@railbook.bd',
      name: 'Passenger',
      emailVerified: true,
      role: 'user',
      banned: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  }));
}

function mockMongoSession() {
  const fakeSession = {
    withTransaction: async (fn: () => Promise<void>) => {
      await fn();
    },
    endSession: async () => undefined,
  };
  return mock.method(
    mongoose,
    'startSession',
    async () => fakeSession as never
  );
}

describe('RailBook BD — Phase 08 SSLCommerz Payment Integration Tests', () => {
  before(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  beforeEach(() => {
    mock.restoreAll();
  });

  after(async () => {
    mock.restoreAll();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  // 1. Unauthenticated payment initiation
  it('1. rejects unauthenticated payment initiation (401)', async () => {
    mock.method(auth.api, 'getSession', async () => null);
    const res = await fetch(`${baseUrl}/api/v1/payments/initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId: BOOK_1 }),
    });
    assert.equal(res.status, 401);
  });

  // 2. Booking ownership validation
  it('2. rejects payment initiation when user does not own the booking (403)', async () => {
    mockUserSession('user-other');
    mock.method(BookingModel, 'findById', () =>
      stubLean({
        _id: BOOK_1,
        userId: 'user-owner',
        bookingStatus: 'PENDING_PAYMENT',
        paymentStatus: 'UNPAID',
      })
    );

    const res = await fetch(`${baseUrl}/api/v1/payments/initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId: BOOK_1 }),
    });
    assert.equal(res.status, 403);
  });

  // 3. Invalid booking status
  it('3. rejects payment initiation when bookingStatus is not PENDING_PAYMENT (400)', async () => {
    mockUserSession('user-1');
    mock.method(BookingModel, 'findById', () =>
      stubLean({
        _id: BOOK_1,
        userId: 'user-1',
        bookingStatus: 'CANCELLED',
        paymentStatus: 'UNPAID',
      })
    );

    const res = await fetch(`${baseUrl}/api/v1/payments/initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId: BOOK_1 }),
    });
    assert.equal(res.status, 400);
  });

  // 4. Expired seat hold
  it('4. rejects payment initiation when seat hold has expired (400)', async () => {
    mockUserSession('user-1');
    mock.method(BookingModel, 'findById', () =>
      stubLean({
        _id: BOOK_1,
        userId: 'user-1',
        bookingStatus: 'PENDING_PAYMENT',
        paymentStatus: 'UNPAID',
        expiresAt: new Date(Date.now() - 60_000),
        selectedSeats: [SEAT_1],
      })
    );
    mock.method(BookingModel, 'updateOne', async () => ({ modifiedCount: 1 }));
    mock.method(SeatReservationModel, 'updateMany', async () => ({
      modifiedCount: 1,
    }));

    const res = await fetch(`${baseUrl}/api/v1/payments/initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId: BOOK_1 }),
    });
    assert.equal(res.status, 400);
  });

  // 5. Missing verified fare
  it('5. blocks payment initiation when verified fare is unavailable (400 PAYMENT_BLOCKED)', async () => {
    mockUserSession('user-1');
    mock.method(BookingModel, 'findById', () =>
      stubLean({
        _id: BOOK_1,
        userId: 'user-1',
        bookingStatus: 'PENDING_PAYMENT',
        paymentStatus: 'UNPAID',
        expiresAt: new Date(Date.now() + 600_000),
        selectedSeats: [SEAT_1],
        totalAmount: null,
        fareBreakdown: { fareStatus: 'UNAVAILABLE' },
      })
    );
    mock.method(SeatReservationModel, 'countDocuments', async () => 1);

    const res = await fetch(`${baseUrl}/api/v1/payments/initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId: BOOK_1 }),
    });
    const body = (await res.json()) as { message: string };
    assert.equal(res.status, 400);
    assert.match(body.message, /PAYMENT_BLOCKED/);
  });

  // 6. Successful mocked gateway initiation
  it('6. initiates SSLCommerz sandbox checkout when booking & verified fare are valid (200)', async () => {
    mockUserSession('user-1');
    mock.method(BookingModel, 'findById', () =>
      stubLean({
        _id: BOOK_1,
        bookingReference: 'RB-VERIFIED-1',
        userId: 'user-1',
        bookingStatus: 'PENDING_PAYMENT',
        paymentStatus: 'UNPAID',
        expiresAt: new Date(Date.now() + 600_000),
        selectedSeats: [SEAT_1],
        passengers: [{ phone: '01700000000' }],
        totalAmount: 695,
        fareBreakdown: { fareStatus: 'VERIFIED' },
      })
    );
    mock.method(SeatReservationModel, 'countDocuments', async () => 1);
    mock.method(PaymentTransactionModel, 'findOne', () => ({
      select: () => ({ lean: async () => null }),
    }));
    mock.method(PaymentTransactionModel, 'create', async (doc: Record<string, unknown>) => ({
      _id: 'tx-id-1',
      ...doc,
    }));
    mock.method(PaymentTransactionModel, 'updateOne', async () => ({
      modifiedCount: 1,
    }));
    mock.method(sslcommerzGateway, 'initiateCheckout', async () => ({
      status: 'SUCCESS',
      GatewayPageURL: 'https://sandbox.sslcommerz.com/EasyCheckOut/test-session',
    }));

    const res = await fetch(`${baseUrl}/api/v1/payments/initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId: BOOK_1 }),
    });
    const body = (await res.json()) as {
      data: { checkoutUrl: string; amount: number; currency: string };
    };
    assert.equal(res.status, 200);
    assert.match(body.data.checkoutUrl, /sandbox\.sslcommerz\.com/);
    assert.equal(body.data.amount, 695);
    assert.equal(body.data.currency, 'BDT');
  });

  // 7. Invalid transaction ID
  it('7. rejects callback with unknown transactionId (404)', async () => {
    mock.method(PaymentTransactionModel, 'findOne', async () => null);
    const res = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/success`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ tran_id: 'TXN-UNKNOWN', val_id: 'val-1' }),
    });
    assert.equal(res.status, 404);
  });

  // 8. Invalid gateway response
  it('8. rejects callback when SSLCommerz validation returns INVALID status (400)', async () => {
    mock.method(PaymentTransactionModel, 'findOne', async () => ({
      _id: 'tx-1',
      transactionId: TXN_1,
      amount: 695,
      currency: 'BDT',
      paymentStatus: 'PENDING',
      validationStatus: 'UNVALIDATED',
    }));
    mock.method(PaymentTransactionModel, 'updateOne', async () => ({
      modifiedCount: 1,
    }));
    mock.method(sslcommerzGateway, 'validateTransaction', async () => ({
      status: 'INVALID_TRANSACTION',
    }));

    const res = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/success`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ tran_id: TXN_1, val_id: 'val-bad' }),
    });
    assert.equal(res.status, 400);
  });

  // 9. Amount mismatch
  it('9. rejects callback when validated amount mismatches transaction amount (400)', async () => {
    mock.method(PaymentTransactionModel, 'findOne', async () => ({
      _id: 'tx-1',
      transactionId: TXN_1,
      amount: 695,
      currency: 'BDT',
      paymentStatus: 'PENDING',
      validationStatus: 'UNVALIDATED',
    }));
    mock.method(PaymentTransactionModel, 'updateOne', async () => ({
      modifiedCount: 1,
    }));
    mock.method(sslcommerzGateway, 'validateTransaction', async () => ({
      status: 'VALID',
      tran_id: TXN_1,
      amount: '100.00',
      currency: 'BDT',
    }));

    const res = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/success`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ tran_id: TXN_1, val_id: 'val-1' }),
    });
    assert.equal(res.status, 400);
  });

  // 10. Currency mismatch
  it('10. rejects callback when validated currency is not BDT (400)', async () => {
    mock.method(PaymentTransactionModel, 'findOne', async () => ({
      _id: 'tx-1',
      transactionId: TXN_1,
      amount: 695,
      currency: 'BDT',
      paymentStatus: 'PENDING',
      validationStatus: 'UNVALIDATED',
    }));
    mock.method(PaymentTransactionModel, 'updateOne', async () => ({
      modifiedCount: 1,
    }));
    mock.method(sslcommerzGateway, 'validateTransaction', async () => ({
      status: 'VALID',
      tran_id: TXN_1,
      amount: '695.00',
      currency: 'USD',
    }));

    const res = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/success`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ tran_id: TXN_1, val_id: 'val-1' }),
    });
    assert.equal(res.status, 400);
  });

  // 11. Invalid store identity
  it('11. rejects callback with invalid store_id (400)', async () => {
    mock.method(PaymentTransactionModel, 'findOne', async () => ({
      _id: 'tx-1',
      transactionId: TXN_1,
      amount: 695,
      currency: 'BDT',
      paymentStatus: 'PENDING',
      validationStatus: 'UNVALIDATED',
    }));

    const res = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/success`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        tran_id: TXN_1,
        val_id: 'val-1',
        store_id: 'wrong_store',
      }),
    });
    assert.equal(res.status, 400);
  });

  // 12. Duplicate success callback & 17. Transaction replay
  it('12, 17. handles duplicate success callback / replay idempotently without re-validating', async () => {
    mock.method(PaymentTransactionModel, 'findOne', async () => ({
      _id: 'tx-1',
      booking: BOOK_1,
      transactionId: TXN_1,
      amount: 695,
      currency: 'BDT',
      paymentStatus: 'PAID',
      validationStatus: 'VALIDATED',
    }));
    const valSpy = mock.method(sslcommerzGateway, 'validateTransaction');

    const res = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/success`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ tran_id: TXN_1, val_id: 'val-1' }),
    });
    const body = (await res.json()) as { data: { outcome: string } };
    assert.equal(res.status, 200);
    assert.equal(body.data.outcome, 'ALREADY_PROCESSED');
    assert.equal(valSpy.mock.callCount(), 0);
  });

  // 13. Duplicate IPN
  it('13. handles duplicate IPN idempotently (200 ALREADY_PROCESSED)', async () => {
    mock.method(PaymentTransactionModel, 'findOne', async () => ({
      _id: 'tx-1',
      booking: BOOK_1,
      transactionId: TXN_1,
      paymentStatus: 'PAID',
      validationStatus: 'VALIDATED',
    }));

    const res = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/ipn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tran_id: TXN_1, val_id: 'val-1', status: 'VALID' }),
    });
    const body = (await res.json()) as { data: { outcome: string } };
    assert.equal(res.status, 200);
    assert.equal(body.data.outcome, 'ALREADY_PROCESSED');
  });

  // 14. Payment failure
  it('14. records FAILED status on fail callback without confirming booking', async () => {
    const saveMock = mock.fn(async () => undefined);
    mock.method(PaymentTransactionModel, 'findOne', async () => ({
      _id: 'tx-1',
      booking: BOOK_1,
      transactionId: TXN_1,
      paymentStatus: 'PENDING',
      save: saveMock,
    }));

    const res = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/fail`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ tran_id: TXN_1, error: 'Insufficient funds' }),
    });
    const body = (await res.json()) as { data: { paymentStatus: string } };
    assert.equal(res.status, 200);
    assert.equal(body.data.paymentStatus, 'FAILED');
    assert.equal(saveMock.mock.callCount(), 1);
  });

  // 15. Payment cancellation
  it('15. records CANCELLED status on cancel callback without confirming booking', async () => {
    const saveMock = mock.fn(async () => undefined);
    mock.method(PaymentTransactionModel, 'findOne', async () => ({
      _id: 'tx-1',
      booking: BOOK_1,
      transactionId: TXN_1,
      paymentStatus: 'PENDING',
      save: saveMock,
    }));

    const res = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ tran_id: TXN_1 }),
    });
    const body = (await res.json()) as { data: { paymentStatus: string } };
    assert.equal(res.status, 200);
    assert.equal(body.data.paymentStatus, 'CANCELLED');
    assert.equal(saveMock.mock.callCount(), 1);
  });

  // 16. Late successful payment after seat hold expiry
  it('16. marks late verified payment as REFUND_REQUIRED and flags booking for reconciliation', async () => {
    mockMongoSession();
    const txDoc = {
      _id: 'tx-1',
      booking: BOOK_1,
      transactionId: TXN_1,
      amount: 695,
      currency: 'BDT',
      paymentStatus: 'PENDING',
      validationStatus: 'UNVALIDATED',
      latePayment: false,
      save: mock.fn(async () => undefined),
    };
    const bookingDoc = {
      _id: BOOK_1,
      bookingStatus: 'EXPIRED',
      paymentStatus: 'UNPAID',
      reconciliationStatus: 'NONE',
      expiresAt: new Date(Date.now() - 60_000),
      selectedSeats: [SEAT_1],
      save: mock.fn(async () => undefined),
    };

    mock.method(PaymentTransactionModel, 'findOne', async () => txDoc);
    mock.method(sslcommerzGateway, 'validateTransaction', async () => ({
      status: 'VALID',
      tran_id: TXN_1,
      val_id: 'val-late',
      amount: '695.00',
      currency: 'BDT',
      card_type: 'BKASH',
    }));
    mock.method(PaymentTransactionModel, 'findById', () => ({
      session: async () => txDoc,
    }));
    mock.method(BookingModel, 'findById', () => ({
      session: async () => bookingDoc,
    }));
    mock.method(SeatReservationModel, 'find', () => ({
      session: async () => [],
    }));

    const res = await fetch(`${baseUrl}/api/v1/payments/sslcommerz/success`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ tran_id: TXN_1, val_id: 'val-late' }),
    });
    const body = (await res.json()) as { data: { outcome: string } };
    assert.equal(res.status, 200);
    assert.equal(body.data.outcome, 'LATE_PAYMENT_NEEDS_REFUND');
    assert.equal(txDoc.paymentStatus, 'REFUND_REQUIRED');
    assert.equal(txDoc.latePayment, true);
    assert.equal(bookingDoc.bookingStatus, 'EXPIRED');
    assert.equal(
      bookingDoc.reconciliationStatus,
      'LATE_PAYMENT_NEEDS_REFUND'
    );
  });

  // 18. Concurrent callback processing & 19. Booking confirmation after verified payment
  it('18, 19. confirms booking & marks seats BOOKED on valid payment, and handles concurrent callbacks safely', async () => {
    mockMongoSession();
    const txDoc = {
      _id: 'tx-1',
      booking: BOOK_1,
      transactionId: TXN_1,
      amount: 695,
      currency: 'BDT',
      paymentStatus: 'PENDING',
      validationStatus: 'UNVALIDATED',
      latePayment: false,
      save: mock.fn(async () => undefined),
    };
    const bookingDoc = {
      _id: BOOK_1,
      bookingStatus: 'PENDING_PAYMENT',
      paymentStatus: 'UNPAID',
      reconciliationStatus: 'NONE',
      expiresAt: new Date(Date.now() + 600_000),
      selectedSeats: [SEAT_1],
      save: mock.fn(async () => undefined),
    };

    mock.method(PaymentTransactionModel, 'findOne', async () => txDoc);
    mock.method(sslcommerzGateway, 'validateTransaction', async () => ({
      status: 'VALID',
      tran_id: TXN_1,
      val_id: 'val-ok',
      amount: '695.00',
      currency: 'BDT',
      card_type: 'VISA',
    }));
    mock.method(PaymentTransactionModel, 'findById', () => ({
      session: async () => txDoc,
    }));
    mock.method(BookingModel, 'findById', () => ({
      session: async () => bookingDoc,
    }));
    mock.method(SeatReservationModel, 'find', () => ({
      session: async () => [{ _id: 'res-1', status: 'HELD' }],
    }));
    const seatUpdateMock = mock.method(
      SeatReservationModel,
      'updateMany',
      async () => ({ modifiedCount: 1 })
    );

    const [resA, resB] = await Promise.all([
      fetch(`${baseUrl}/api/v1/payments/sslcommerz/success`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ tran_id: TXN_1, val_id: 'val-ok' }),
      }),
      fetch(`${baseUrl}/api/v1/payments/sslcommerz/ipn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tran_id: TXN_1,
          val_id: 'val-ok',
          status: 'VALID',
        }),
      }),
    ]);

    assert.equal(resA.status, 200);
    assert.equal(resB.status, 200);
    assert.equal(bookingDoc.bookingStatus, 'CONFIRMED');
    assert.equal(bookingDoc.paymentStatus, 'PAID');
    assert.equal(txDoc.paymentStatus, 'PAID');
    assert.equal(seatUpdateMock.mock.callCount(), 1);
  });

  // 20. Payment history ownership
  it('20. enforces user ownership on payment status and payment history endpoints', async () => {
    mockUserSession('user-1');
    mock.method(PaymentTransactionModel, 'findOne', () =>
      stubLean({
        _id: 'tx-1',
        transactionId: TXN_1,
        userId: 'different-user',
      })
    );

    const forbiddenRes = await fetch(
      `${baseUrl}/api/v1/payments/status/${TXN_1}`
    );
    assert.equal(forbiddenRes.status, 403);

    mock.method(PaymentTransactionModel, 'find', () =>
      stubLean([{ _id: 'tx-1', transactionId: TXN_1, amount: 695 }])
    );
    mock.method(PaymentTransactionModel, 'countDocuments', async () => 1);

    const historyRes = await fetch(`${baseUrl}/api/v1/payments/my`);
    const historyBody = (await historyRes.json()) as {
      data: { items: { transactionId: string }[] };
    };
    assert.equal(historyRes.status, 200);
    assert.equal(historyBody.data.items[0].transactionId, TXN_1);
  });
});
