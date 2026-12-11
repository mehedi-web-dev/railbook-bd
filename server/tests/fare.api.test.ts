import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, beforeEach, describe, it, mock } from 'node:test';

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
const { auditLogService } = await import(
  '../src/modules/audit-logs/auditLog.service.js'
);
const { BookingModel } = await import('../src/modules/bookings/booking.model.js');
const { FareModel } = await import('../src/modules/fares/fare.model.js');
const { fareService } = await import('../src/modules/fares/fare.service.js');
const { paymentService } = await import('../src/modules/payment/payment.service.js');
const { SeatReservationModel } = await import(
  '../src/modules/seat-reservations/seatReservation.model.js'
);
const { StationModel } = await import('../src/modules/stations/station.model.js');

const OID_1 = '65f1a1a1a1a1a1a1a1a1a101';
const OID_2 = '65f1a1a1a1a1a1a1a1a1a102';
const OID_FARE = '65f1a1a1a1a1a1a1a1a1a103';

let server: Server;
let baseUrl = '';

function mockSession(userId: string, role: 'user' | 'admin') {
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
      name: `Test ${userId}`,
      role,
      banned: false,
    },
  }));
}

describe('Phase 19 — Admin Fare Management & Verification Workflow Tests', () => {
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

  it('1. rejects unauthorized/non-admin access on /api/v1/admin/fares', async () => {
    mock.method(auth.api, 'getSession', async () => null);
    const unauth = await fetch(`${baseUrl}/api/v1/admin/fares`);
    assert.equal(unauth.status, 401);

    mock.restoreAll();
    mockSession('user-1', 'user');
    const forbidden = await fetch(`${baseUrl}/api/v1/admin/fares`);
    assert.equal(forbidden.status, 403);
  });

  it('2. validates invalid fare values, missing source evidence, and invalid effective dates (400)', async () => {
    mockSession('admin-1', 'admin');
    const badRes = await fetch(`${baseUrl}/api/v1/admin/fares`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        originStation: OID_1,
        destinationStation: OID_2,
        coachClass: 'Snigdha',
        baseFare: -50,
        effectiveFrom: '2026-12-20',
        effectiveUntil: '2026-12-10',
        sourceDocumentTitle: 'x',
        sourceUrl: 'not-a-url',
        retrievedDate: '2026-12-11',
      }),
    });
    assert.equal(badRes.status, 400);
  });

  it('3. creates DRAFT fare with server-side totalFare, duplicate check, and AuditLog', async () => {
    mockSession('admin-1', 'admin');
    let auditCalled = false;
    mock.method(StationModel, 'findById', (id: string) => ({
      select: () => ({
        lean: async () => ({ _id: id }),
      }),
    }));
    mock.method(FareModel, 'findOne', () => ({
      lean: async () => null,
    }));
    mock.method(FareModel, 'create', async (doc: Record<string, unknown>) => ({
      _id: OID_FARE,
      ...doc,
    }));
    mock.method(FareModel, 'findById', () => ({
      populate: () => ({
        lean: async () => ({
          _id: OID_FARE,
          totalFare: 675,
          verificationStatus: 'DRAFT',
        }),
      }),
    }));
    mock.method(auditLogService, 'record', async () => {
      auditCalled = true;
    });

    const res = await fetch(`${baseUrl}/api/v1/admin/fares`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        originStation: OID_1,
        destinationStation: OID_2,
        coachClass: 'Snigdha',
        baseFare: 600,
        vat: 60,
        serviceCharge: 15,
        effectiveFrom: '2026-12-15',
        sourceDocumentTitle: 'Eastern Zone Official Fare Chart',
        sourceUrl: 'https://railway.gov.bd/site/view/files/test',
        retrievedDate: '2026-12-11',
      }),
    });

    assert.equal(res.status, 201);
    const body = (await res.json()) as {
      data: { totalFare: number; verificationStatus: string };
    };
    assert.equal(body.data.totalFare, 675);
    assert.equal(body.data.verificationStatus, 'DRAFT');
    assert.equal(auditCalled, true);
  });

  it('4. detects duplicate fare record and returns 409', async () => {
    mock.method(StationModel, 'findById', (id: string) => ({
      select: () => ({
        lean: async () => ({ _id: id }),
      }),
    }));
    mock.method(FareModel, 'findOne', () => ({
      lean: async () => ({ _id: OID_FARE }),
    }));

    await assert.rejects(
      () =>
        fareService.createDraft(
          {
            originStation: OID_1,
            destinationStation: OID_2,
            coachClass: 'Snigdha',
            baseFare: 500,
            effectiveFrom: new Date('2026-12-15'),
            sourceDocumentTitle: 'Official Chart',
            sourceUrl: 'https://railway.gov.bd/',
            retrievedDate: '2026-12-11',
          },
          'admin-1'
        ),
      /already exists/i
    );
  });

  it('5. blocks self-approval and demo fare verification, allows second admin approval & rejection', async () => {
    const fareDoc = {
      _id: OID_FARE,
      verificationStatus: 'PENDING_REVIEW' as string,
      dataSource: 'official_verified',
      submittedBy: 'admin-1',
      createdBy: 'admin-1',
      effectiveUntil: null as Date | null,
      reviewedBy: null as string | null,
      verifiedAt: null as Date | null,
      rejectionReason: null as string | null,
      history: [] as unknown[],
      save: async () => undefined,
    };

    mock.method(FareModel, 'findById', (id: string) => {
      if (id === OID_FARE) {
        const ret = Object.assign(fareDoc, {
          populate: () => ({ lean: async () => fareDoc }),
        });
        return ret;
      }
      return null;
    });
    mock.method(auditLogService, 'record', async () => undefined);

    // Self-approval blocked (403)
    await assert.rejects(
      () => fareService.approve(OID_FARE, 'admin-1', 'a1@railbook.bd'),
      /Self-approval is not permitted/i
    );

    // Demo fare cannot be marked VERIFIED
    fareDoc.dataSource = 'demo';
    await assert.rejects(
      () => fareService.approve(OID_FARE, 'admin-2', 'a2@railbook.bd'),
      /Demo fares cannot be marked VERIFIED/i
    );

    // Second admin approves official_verified fare
    fareDoc.dataSource = 'official_verified';
    const approved = await fareService.approve(
      OID_FARE,
      'admin-2',
      'a2@railbook.bd'
    );
    assert.equal(approved.verificationStatus, 'VERIFIED');
    assert.equal(approved.reviewedBy, 'admin-2');

    // Rejection stores reason
    fareDoc.verificationStatus = 'PENDING_REVIEW';
    const rejected = await fareService.reject(
      OID_FARE,
      'Source URL unreachable',
      'admin-2',
      'a2@railbook.bd'
    );
    assert.equal(rejected.verificationStatus, 'REJECTED');
    assert.equal(rejected.rejectionReason, 'Source URL unreachable');
  });

  it('6. blocks payment initiation when referenced fare is expired or no longer VERIFIED', async () => {
    const future = new Date(Date.now() + 600_000);
    const past = new Date(Date.now() - 60_000);

    mock.method(BookingModel, 'findById', () => ({
      lean: async () => ({
        _id: OID_1,
        userId: 'user-1',
        bookingStatus: 'PENDING_PAYMENT',
        paymentStatus: 'UNPAID',
        expiresAt: future,
        selectedSeats: ['s1'],
        totalAmount: 500,
        fareBreakdown: {
          fareStatus: 'VERIFIED',
          fareId: OID_FARE,
          effectiveUntil: past,
        },
      }),
    }));
    mock.method(SeatReservationModel, 'countDocuments', async () => 1);

    await assert.rejects(
      () =>
        paymentService.initiatePayment({
          bookingId: OID_1,
          userId: 'user-1',
          userEmail: 'u1@example.com',
          userName: 'User 1',
        }),
      /PAYMENT_BLOCKED.*expired/i
    );
  });
});
