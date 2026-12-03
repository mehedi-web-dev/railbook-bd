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
const { adminService } = await import('../src/modules/admin/admin.service.js');
const { auditLogService } = await import(
  '../src/modules/audit-logs/auditLog.service.js'
);
const { RouteModel } = await import('../src/modules/routes/route.model.js');
const { ScheduleModel } = await import(
  '../src/modules/schedules/schedule.model.js'
);
const { SeatReservationModel } = await import(
  '../src/modules/seat-reservations/seatReservation.model.js'
);
const { SeatModel } = await import('../src/modules/seats/seat.model.js');
const { PaymentTransactionModel } = await import(
  '../src/modules/payment/payment.model.js'
);

const OID_1 = '65f1a1a1a1a1a1a1a1a1a101';

let server: Server;
let baseUrl = '';

function mockAdminSession() {
  return mock.method(auth.api, 'getSession', async () => ({
    session: {
      id: 'sess-admin',
      userId: 'admin-1',
      token: 'tok-admin',
      expiresAt: new Date(Date.now() + 3_600_000),
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    user: {
      id: 'admin-1',
      email: 'admin@railbook.bd',
      name: 'RailBook Admin',
      emailVerified: true,
      role: 'admin',
      banned: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  }));
}

function mockUserSession() {
  return mock.method(auth.api, 'getSession', async () => ({
    session: {
      id: 'sess-user',
      userId: 'user-1',
      token: 'tok-user',
      expiresAt: new Date(Date.now() + 3_600_000),
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    user: {
      id: 'user-1',
      email: 'user@railbook.bd',
      name: 'Passenger',
      emailVerified: true,
      role: 'user',
      banned: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  }));
}

describe('RailBook BD — Phase 09 Admin Dashboard & Management API Tests', () => {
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

  it('1. rejects unauthenticated admin API requests with 401', async () => {
    mock.method(auth.api, 'getSession', async () => null);
    const res = await fetch(`${baseUrl}/api/v1/admin/overview`);
    assert.equal(res.status, 401);
  });

  it('2. rejects normal user on admin APIs with 403', async () => {
    mockUserSession();
    const res = await fetch(`${baseUrl}/api/v1/admin/overview`);
    assert.equal(res.status, 403);
  });

  it('3. allows admin user to fetch overview metrics (200)', async () => {
    mockAdminSession();
    mock.method(adminService, 'getOverview', async () => ({
      totalUsers: 5,
      totalStations: 7,
      totalActiveTrains: 6,
      totalRoutes: 6,
      totalSchedules: 6,
      totalBookings: 3,
      confirmedBookings: 1,
      pendingBookings: 1,
      cancelledBookings: 1,
      totalPayments: 2,
      successfulPayments: 1,
      failedPayments: 1,
      refundRequiredPayments: 0,
      verifiedRevenue: 695,
      currency: 'BDT',
    }));

    const res = await fetch(`${baseUrl}/api/v1/admin/overview`);
    const body = (await res.json()) as {
      success: boolean;
      data: { verifiedRevenue: number };
    };
    assert.equal(res.status, 200);
    assert.equal(body.data.verifiedRevenue, 695);
  });

  it('4. prevents deleting station referenced by existing routes or schedules (409)', async () => {
    mockAdminSession();
    mock.method(RouteModel, 'exists', async () => ({ _id: OID_1 }));
    mock.method(ScheduleModel, 'exists', async () => null);

    const res = await fetch(`${baseUrl}/api/v1/stations/${OID_1}`, {
      method: 'DELETE',
    });
    assert.equal(res.status, 409);
  });

  it('5. prevents modifying or deleting a seat currently held or booked (409)', async () => {
    mockAdminSession();
    mock.method(SeatModel, 'findById', () => ({
      lean: async () => ({ _id: OID_1, seatNumber: 'A1' }),
    }));
    mock.method(SeatReservationModel, 'exists', async () => ({ _id: 'r1' }));

    const patchRes = await fetch(`${baseUrl}/api/v1/seats/${OID_1}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: false }),
    });
    assert.equal(patchRes.status, 409);

    const delRes = await fetch(`${baseUrl}/api/v1/seats/${OID_1}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 409);
  });

  it('6. returns admin bookings and payments lists with filtering (200)', async () => {
    mockAdminSession();
    mock.method(adminService, 'listBookings', async () => ({
      items: [{ _id: OID_1, bookingReference: 'RB-100' }],
      pagination: {
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    }));
    mock.method(adminService, 'listPayments', async () => ({
      items: [{ _id: OID_1, transactionId: 'TXN-100' }],
      pagination: {
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    }));

    const bRes = await fetch(
      `${baseUrl}/api/v1/admin/bookings?bookingStatus=CONFIRMED`
    );
    const pRes = await fetch(
      `${baseUrl}/api/v1/admin/payments?paymentStatus=PAID`
    );
    assert.equal(bRes.status, 200);
    assert.equal(pRes.status, 200);
  });

  it('7. records reconciliation decision and creates audit log entry (200)', async () => {
    mockAdminSession();
    const txDoc = {
      _id: 'tx-1',
      transactionId: 'TXN-LATE-1',
      paymentStatus: 'REFUND_REQUIRED',
      latePayment: true,
      reconciliationDecision: 'PENDING',
      reconciliationNote: null as string | null,
      reconciledBy: null as string | null,
      reconciledAt: null as Date | null,
      save: mock.fn(async () => undefined),
      toObject: function () {
        return {
          transactionId: this.transactionId,
          reconciliationDecision: this.reconciliationDecision,
          reconciliationNote: this.reconciliationNote,
        };
      },
    };
    mock.method(PaymentTransactionModel, 'findOne', async () => txDoc);
    const auditSpy = mock.method(auditLogService, 'record', async () => undefined);

    const res = await fetch(
      `${baseUrl}/api/v1/admin/payment-reconciliation/TXN-LATE-1`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision: 'MANUAL_REFUND_INITIATED',
          note: 'Refund initiated via SSLCommerz merchant portal',
        }),
      }
    );

    assert.equal(res.status, 200);
    assert.equal(txDoc.reconciliationDecision, 'MANUAL_REFUND_INITIATED');
    assert.equal(auditSpy.mock.callCount(), 1);
  });

  it('8. returns user list without sensitive password/token fields and lists audit logs (200)', async () => {
    mockAdminSession();
    mock.method(adminService, 'listUsers', async () => ({
      items: [{ id: 'u1', name: 'Karim', email: 'karim@railbook.bd', role: 'user' }],
      pagination: {
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    }));
    mock.method(auditLogService, 'list', async () => ({
      items: [{ _id: 'log-1', action: 'CREATE', targetEntity: 'Station' }],
      pagination: {
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    }));

    const uRes = await fetch(`${baseUrl}/api/v1/admin/users`);
    const uBody = (await uRes.json()) as {
      data: { items: Record<string, unknown>[] };
    };
    assert.equal(uRes.status, 200);
    assert.equal(uBody.data.items[0].password, undefined);
    assert.equal(uBody.data.items[0].token, undefined);

    const aRes = await fetch(`${baseUrl}/api/v1/admin/audit-logs`);
    assert.equal(aRes.status, 200);
  });
});
