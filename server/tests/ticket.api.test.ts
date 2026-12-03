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
});

const { default: app } = await import('../src/app.js');
const { auth } = await import('../src/config/auth.js');
const { BookingModel } = await import('../src/modules/bookings/booking.model.js');
const { PaymentTransactionModel } = await import(
  '../src/modules/payment/payment.model.js'
);
const { SeatReservationModel } = await import(
  '../src/modules/seat-reservations/seatReservation.model.js'
);
const { TicketModel } = await import('../src/modules/tickets/ticket.model.js');
const { ticketService } = await import('../src/modules/tickets/ticket.service.js');
const { generateTicketPdfBuffer } = await import(
  '../src/modules/tickets/ticket.pdf.js'
);
const { NotificationOutboxModel } = await import(
  '../src/modules/notifications/notification.model.js'
);
const { notificationService } = await import(
  '../src/modules/notifications/notification.service.js'
);
const { renderNotificationEmail } = await import(
  '../src/modules/notifications/email.templates.js'
);
const { emailService } = await import('../src/services/email.service.js');

const OID_BOOKING = '65f1a1a1a1a1a1a1a1a1a101';
const OID_TX = '65f1a1a1a1a1a1a1a1a1a102';
const OID_SEAT = '65f1a1a1a1a1a1a1a1a1a103';
const OID_TICKET = '65f1a1a1a1a1a1a1a1a1a104';

let server: Server;
let baseUrl = '';

function mockUserSession(userId = 'user-1', role = 'user') {
  return mock.method(auth.api, 'getSession', async () => ({
    session: {
      id: `sess-${userId}`,
      userId,
      token: `tok-${userId}`,
      expiresAt: new Date(Date.now() + 3_600_000),
    },
    user: {
      id: userId,
      email: `${userId}@example.com`,
      name: `User ${userId}`,
      role,
      banned: false,
    },
  }));
}

function makeTicketDoc(overrides: Record<string, unknown> = {}) {
  return {
    _id: OID_TICKET,
    ticketReference: 'TKT-ABCD-123456',
    ticketStatus: 'ISSUED',
    issuedAt: new Date('2026-12-03T10:00:00Z'),
    issuedBy: 'SYSTEM',
    userId: 'user-1',
    verificationToken: 'a'.repeat(64),
    booking: {
      _id: OID_BOOKING,
      bookingReference: 'RB-1234-ABCDEF',
      journeyDate: '2026-12-10',
      bookingStatus: 'CONFIRMED',
      paymentStatus: 'PAID',
      passengerCount: 1,
      passengers: [{ fullName: 'Tariq Ahmed', seatNumber: 'KA-1' }],
      coachClass: 'SNIGDHA',
      totalAmount: 650,
      train: { name: 'Suborno Express', trainNumber: '702' },
      departureStation: { name: 'Dhaka', code: 'DA' },
      arrivalStation: { name: 'Chattogram', code: 'CG' },
      schedule: { departureTime: '16:30' },
      coach: { coachName: 'KA' },
    },
    paymentTransaction: {
      transactionId: 'TXN-1234-ABCD',
      amount: 650,
      currency: 'BDT',
      paymentStatus: 'PAID',
      validationStatus: 'VALIDATED',
      completedAt: new Date('2026-12-03T09:59:00Z'),
    },
    ...overrides,
  };
}

describe('Phase 10 — Digital Tickets & Notifications Tests', () => {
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

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  beforeEach(() => {
    mock.restoreAll();
  });

  it('1. issues a ticket for a CONFIRMED + PAID + VALIDATED booking with BOOKED seats', async () => {
    mock.method(BookingModel, 'findById', async () => ({
      _id: OID_BOOKING,
      userId: 'user-1',
      bookingStatus: 'CONFIRMED',
      paymentStatus: 'PAID',
      reconciliationStatus: 'NONE',
      selectedSeats: [OID_SEAT],
    }));
    mock.method(TicketModel, 'findOne', async () => null);
    mock.method(PaymentTransactionModel, 'findOne', async () => ({
      _id: OID_TX,
      paymentStatus: 'PAID',
      validationStatus: 'VALIDATED',
      latePayment: false,
    }));
    mock.method(SeatReservationModel, 'find', async () => [{ _id: 'res-1', status: 'BOOKED' }]);
    mock.method(TicketModel, 'create', async (doc: Record<string, unknown>) => ({
      _id: OID_TICKET,
      ...doc,
    }));

    const ticket = await ticketService.issueTicketForConfirmedBooking(OID_BOOKING);
    assert.equal(ticket.ticketStatus, 'ISSUED');
    assert.match(ticket.ticketReference, /^TKT-/);
    assert.equal(ticket.verificationToken.length, 64);
  });

  it('2. rejects ticket issuance for PENDING_PAYMENT booking', async () => {
    mock.method(BookingModel, 'findById', async () => ({
      _id: OID_BOOKING,
      bookingStatus: 'PENDING_PAYMENT',
      paymentStatus: 'UNPAID',
    }));
    await assert.rejects(
      () => ticketService.issueTicketForConfirmedBooking(OID_BOOKING),
      /confirmed and paid/i
    );
  });

  it('3. rejects ticket issuance for UNPAID booking even if CONFIRMED', async () => {
    mock.method(BookingModel, 'findById', async () => ({
      _id: OID_BOOKING,
      bookingStatus: 'CONFIRMED',
      paymentStatus: 'UNPAID',
    }));
    await assert.rejects(
      () => ticketService.issueTicketForConfirmedBooking(OID_BOOKING),
      /confirmed and paid/i
    );
  });

  it('4. rejects ticket issuance for FAILED, EXPIRED, and CANCELLED bookings', async () => {
    for (const status of ['FAILED', 'EXPIRED', 'CANCELLED']) {
      mock.method(BookingModel, 'findById', async () => ({
        _id: OID_BOOKING,
        bookingStatus: status,
        paymentStatus: 'PAID',
      }));
      await assert.rejects(
        () => ticketService.issueTicketForConfirmedBooking(OID_BOOKING),
        /confirmed and paid/i
      );
      mock.restoreAll();
    }
  });

  it('5. rejects ticket issuance for late-payment reconciliation booking', async () => {
    mock.method(BookingModel, 'findById', async () => ({
      _id: OID_BOOKING,
      bookingStatus: 'CONFIRMED',
      paymentStatus: 'PAID',
      reconciliationStatus: 'LATE_PAYMENT_NEEDS_REFUND',
    }));
    await assert.rejects(
      () => ticketService.issueTicketForConfirmedBooking(OID_BOOKING),
      /confirmed and paid/i
    );
  });

  it('6. returns existing ticket idempotently without creating duplicate', async () => {
    let createCalled = false;
    mock.method(BookingModel, 'findById', async () => ({
      _id: OID_BOOKING,
      bookingStatus: 'CONFIRMED',
      paymentStatus: 'PAID',
      reconciliationStatus: 'NONE',
      selectedSeats: [OID_SEAT],
    }));
    mock.method(TicketModel, 'findOne', async () => makeTicketDoc());
    mock.method(TicketModel, 'create', async () => {
      createCalled = true;
      return makeTicketDoc();
    });

    const ticket = await ticketService.issueTicketForConfirmedBooking(OID_BOOKING);
    assert.equal(createCalled, false);
    assert.equal(ticket.ticketReference, 'TKT-ABCD-123456');
  });

  it('7. requires authentication on GET /api/v1/tickets/my', async () => {
    mock.method(auth.api, 'getSession', async () => null);
    const res = await fetch(`${baseUrl}/api/v1/tickets/my`);
    assert.equal(res.status, 401);
  });

  it('8. lists tickets for authenticated user via GET /api/v1/tickets/my', async () => {
    mockUserSession('user-1');
    mock.method(TicketModel, 'find', () => ({
      populate: () => ({
        sort: () => ({
          skip: () => ({
            limit: async () => [makeTicketDoc()],
          }),
        }),
      }),
    }));
    mock.method(TicketModel, 'countDocuments', async () => 1);

    const res = await fetch(`${baseUrl}/api/v1/tickets/my`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      data: { tickets: Array<{ ticketReference: string }> };
    };
    assert.equal(body.data.tickets.length, 1);
    assert.equal(body.data.tickets[0].ticketReference, 'TKT-ABCD-123456');
  });

  it('9. blocks access to another user ticket with 403', async () => {
    mockUserSession('user-2');
    mock.method(TicketModel, 'findOne', () => ({
      populate: async () => makeTicketDoc({ userId: 'user-1' }),
    }));

    const res = await fetch(`${baseUrl}/api/v1/tickets/TKT-ABCD-123456`);
    assert.equal(res.status, 403);
  });

  it('10. blocks PDF download for unauthorized user with 403', async () => {
    mockUserSession('user-2');
    mock.method(TicketModel, 'findOne', () => ({
      populate: async () => makeTicketDoc({ userId: 'user-1' }),
    }));

    const res = await fetch(`${baseUrl}/api/v1/tickets/TKT-ABCD-123456/pdf`);
    assert.equal(res.status, 403);
  });

  it('11. streams PDF buffer for authorized ticket owner', async () => {
    mockUserSession('user-1');
    mock.method(TicketModel, 'findOne', () => ({
      populate: async () => makeTicketDoc(),
    }));

    const res = await fetch(`${baseUrl}/api/v1/tickets/TKT-ABCD-123456/pdf`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/pdf');
    const buf = Buffer.from(await res.arrayBuffer());
    assert.equal(buf.subarray(0, 4).toString(), '%PDF');
  });

  it('12. generates PDF buffer directly with QR verification token and unavailable fare fallback', async () => {
    const buf = await generateTicketPdfBuffer({
      ticketReference: 'TKT-TEST-999999',
      bookingReference: 'RB-TEST-111111',
      ticketStatus: 'ISSUED',
      passengerNames: ['Nadia Islam'],
      passengerCount: 1,
      trainName: 'Sonar Bangla Express',
      trainNumber: '788',
      originStation: 'Dhaka',
      destinationStation: 'Chattogram',
      journeyDate: '2026-12-15',
      departureTime: null,
      coachName: 'KHA',
      seatNumbers: ['KHA-12'],
      totalAmount: null,
      currency: 'BDT',
      paymentStatus: 'PAID',
      issuedAt: new Date('2026-12-03T12:00:00Z'),
      verificationUrl: 'http://localhost:3000/ticket/verify/TKT-TEST-999999?token=tok123',
    });
    assert.ok(buf.length > 1000);
    assert.equal(buf.subarray(0, 4).toString(), '%PDF');
  });

  it('13. public verification returns minimal safe data without PII', async () => {
    mock.method(TicketModel, 'findOne', () => ({
      populate: async () => makeTicketDoc(),
    }));

    const res = await fetch(
      `${baseUrl}/api/v1/tickets/verify/TKT-ABCD-123456?token=${'a'.repeat(64)}`
    );
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      data: Record<string, unknown>;
    };
    assert.equal(body.data.valid, true);
    assert.equal(body.data.ticketReference, 'TKT-ABCD-123456');
    assert.equal(body.data.userId, undefined);
    assert.equal(body.data.passengers, undefined);
    assert.equal(body.data.paymentTransaction, undefined);
    assert.match(String(body.data.disclaimer), /RailBook BD booking verification/i);
  });

  it('14. public verification handles cancelled and refunded tickets accurately', async () => {
    for (const ticketStatus of ['CANCELLED', 'REFUNDED']) {
      mock.method(TicketModel, 'findOne', () => ({
        populate: async () => makeTicketDoc({ ticketStatus }),
      }));
      const res = await fetch(`${baseUrl}/api/v1/tickets/verify/TKT-ABCD-123456`);
      assert.equal(res.status, 200);
      const body = (await res.json()) as {
        data: { valid: boolean; ticketStatus: string };
      };
      assert.equal(body.data.valid, false);
      assert.equal(body.data.ticketStatus, ticketStatus);
      mock.restoreAll();
    }
  });

  it('15. public verification rejects invalid token cleanly', async () => {
    mock.method(TicketModel, 'findOne', () => ({
      populate: async () => makeTicketDoc(),
    }));

    const res = await fetch(
      `${baseUrl}/api/v1/tickets/verify/TKT-ABCD-123456?token=${'b'.repeat(64)}`
    );
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      data: { found: boolean; valid: boolean; ticketStatus: string };
    };
    assert.equal(body.data.found, false);
    assert.equal(body.data.valid, false);
    assert.equal(body.data.ticketStatus, 'INVALID');
  });

  it('16. prevents duplicate email notifications by idempotencyKey', async () => {
    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 1,
      configurable: true,
    });
    try {
      let sendCalls = 0;
      mock.method(NotificationOutboxModel, 'findOne', async () => ({
        status: 'SENT',
        toObject: () => ({ status: 'SENT', idempotencyKey: 'k1' }),
      }));
      mock.method(emailService, 'sendTemplatedEmail', async () => {
        sendCalls += 1;
        return { delivered: true };
      });

      const result = await notificationService.sendReliableNotification({
        userId: 'user-1',
        notificationType: 'TICKET_ISSUED',
        recipient: 'user1@example.com',
        idempotencyKey: 'k1',
        templateData: { passengerName: 'Tariq', ticketReference: 'TKT-ABCD-123456' },
      });

      assert.equal(result.status, 'ALREADY_SENT');
      assert.equal(sendCalls, 0);
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', {
        value: 0,
        configurable: true,
      });
    }
  });

  it('17. records FAILED outbox entry without throwing when email delivery fails', async () => {
    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 1,
      configurable: true,
    });
    try {
      const savedDoc = {
        status: 'PENDING',
        attempts: 0,
        lastAttemptAt: null as Date | null,
        sentAt: null as Date | null,
        failureReason: null as string | null,
        save: async () => undefined,
        toObject: function () {
          return { status: this.status, failureReason: this.failureReason };
        },
      };
      mock.method(NotificationOutboxModel, 'findOne', async () => null);
      mock.method(NotificationOutboxModel, 'create', async () => savedDoc);
      mock.method(emailService, 'sendTemplatedEmail', async () => ({
        delivered: false,
        reason: 'SMTP_ERROR',
        errorMessage: 'Connection refused',
      }));

      const res = await notificationService.sendReliableNotification({
        userId: 'user-1',
        notificationType: 'PAYMENT_VERIFIED',
        recipient: 'user1@example.com',
        idempotencyKey: 'k-fail-1',
        templateData: { passengerName: 'Tariq', transactionId: 'TXN-1' },
      });

      assert.equal(res.status, 'FAILED');
      assert.equal(savedDoc.status, 'FAILED');
      assert.equal(savedDoc.failureReason, 'Connection refused');
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', {
        value: 0,
        configurable: true,
      });
    }
  });

  it('18. retries failed notifications safely', async () => {
    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 1,
      configurable: true,
    });
    try {
      const failedDoc = {
        recipient: 'user1@example.com',
        notificationType: 'TICKET_ISSUED',
        language: 'en',
        status: 'FAILED',
        attempts: 1,
        lastAttemptAt: null as Date | null,
        sentAt: null as Date | null,
        failureReason: 'Timeout',
        payloadSummary: { passengerName: 'Tariq', ticketReference: 'TKT-1' },
        save: async () => undefined,
      };

      mock.method(NotificationOutboxModel, 'find', () => ({
        sort: () => ({
          limit: async () => [failedDoc],
        }),
      }));
      mock.method(emailService, 'sendTemplatedEmail', async () => ({
        delivered: true,
      }));

      const out = await notificationService.retryFailedNotifications(10);
      assert.equal(out.retried, 1);
      assert.equal(out.sent, 1);
      assert.equal(failedDoc.status, 'SENT');
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', {
        value: 0,
        configurable: true,
      });
    }
  });

  it('19. renders EN and BN email templates with both HTML and plain text', () => {
    const en = renderNotificationEmail('TICKET_ISSUED', 'en', {
      passengerName: 'Tariq',
      ticketReference: 'TKT-1234',
      bookingReference: 'RB-1234',
      trainName: 'Suborno Express',
      journeyDate: '2026-12-10',
    });
    const bn = renderNotificationEmail('TICKET_ISSUED', 'bn', {
      passengerName: 'তারেক',
      ticketReference: 'TKT-1234',
      bookingReference: 'RB-1234',
      trainName: 'সুবর্ণ এক্সপ্রেস',
      journeyDate: '2026-12-10',
    });

    assert.ok(en.subject.includes('TKT-1234'));
    assert.ok(en.html.includes('TKT-1234'));
    assert.ok(en.text.includes('TKT-1234'));
    assert.ok(bn.subject.includes('TKT-1234'));
    assert.ok(bn.html.includes('সুবর্ণ এক্সপ্রেস'));
  });

  it('20. restricts GET /api/v1/admin/tickets to admin users and allows admin listing', async () => {
    mockUserSession('user-1', 'user');
    const forbidden = await fetch(`${baseUrl}/api/v1/admin/tickets`);
    assert.equal(forbidden.status, 403);

    mock.restoreAll();
    mockUserSession('admin-1', 'admin');
    mock.method(TicketModel, 'find', () => ({
      populate: () => ({
        sort: () => ({
          skip: () => ({
            limit: async () => [makeTicketDoc()],
          }),
        }),
      }),
    }));
    mock.method(TicketModel, 'countDocuments', async () => 1);

    const ok = await fetch(`${baseUrl}/api/v1/admin/tickets?ticketStatus=ISSUED`);
    assert.equal(ok.status, 200);
    const body = (await ok.json()) as {
      data: { tickets: Array<{ ticketReference: string }> };
    };
    assert.equal(body.data.tickets[0].ticketReference, 'TKT-ABCD-123456');
  });
});
