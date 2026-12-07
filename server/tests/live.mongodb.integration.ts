import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it, mock } from 'node:test';
import mongoose from 'mongoose';
import 'dotenv/config';

const rawUri = process.env.MONGODB_URI;
if (!rawUri) {
  throw new Error('MONGODB_URI is not configured in server/.env');
}

// Redirect connection to an isolated dedicated test database on the Atlas cluster
function withDatabaseName(uri: string, dbName: string): string {
  const schemeEnd = uri.indexOf('://');
  const slashIdx = uri.indexOf('/', schemeEnd + 3);
  const queryIdx = uri.indexOf('?', schemeEnd + 3);
  if (slashIdx === -1) {
    return queryIdx === -1
      ? `${uri}/${dbName}`
      : `${uri.slice(0, queryIdx)}/${dbName}${uri.slice(queryIdx)}`;
  }
  const endOfDb = queryIdx === -1 ? uri.length : queryIdx;
  return `${uri.slice(0, slashIdx + 1)}${dbName}${uri.slice(endOfDb)}`;
}
const testMongoUri = withDatabaseName(rawUri, 'railbook_bd_phase12_test');

Object.assign(process.env, {
  NODE_ENV: 'test',
  MONGODB_URI: testMongoUri,
  CLIENT_URL: process.env.CLIENT_URL ?? 'http://localhost:3000',
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL ?? 'http://localhost:5000',
  BETTER_AUTH_SECRET:
    process.env.BETTER_AUTH_SECRET ??
    'railbook-bd-test-secret-minimum-32-characters-long',
});

const { default: app } = await import('../src/app.js');
const { auth } = await import('../src/config/auth.js');
const { StationModel } = await import('../src/modules/stations/station.model.js');
const { TrainModel } = await import('../src/modules/trains/train.model.js');
const { RouteModel } = await import('../src/modules/routes/route.model.js');
const { ScheduleModel } = await import(
  '../src/modules/schedules/schedule.model.js'
);
const { CoachModel } = await import('../src/modules/coaches/coach.model.js');
const { SeatModel } = await import('../src/modules/seats/seat.model.js');
const { BookingModel } = await import('../src/modules/bookings/booking.model.js');
const { SeatReservationModel } = await import(
  '../src/modules/seat-reservations/seatReservation.model.js'
);
const { PaymentTransactionModel } = await import(
  '../src/modules/payment/payment.model.js'
);
const { TicketModel } = await import('../src/modules/tickets/ticket.model.js');
const { ticketService } = await import('../src/modules/tickets/ticket.service.js');
const { NotificationOutboxModel } = await import(
  '../src/modules/notifications/notification.model.js'
);
const { AuditLogModel } = await import(
  '../src/modules/audit-logs/auditLog.model.js'
);

let server: Server;
let baseUrl = '';
const metrics: Array<{ name: string; durationMs: number; status: number }> = [];

async function timedFetch(name: string, input: string, init?: RequestInit) {
  const start = performance.now();
  const res = await fetch(input, init);
  const durationMs = Number((performance.now() - start).toFixed(2));
  metrics.push({ name, durationMs, status: res.status });
  return res;
}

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

describe('Phase 12 — Live MongoDB Atlas Integration, E2E & Concurrency Suite', () => {
  let originStationId = '';
  let destStationId = '';
  let trainId = '';
  let routeId = '';
  let scheduleId = '';
  let coachId = '';
  let seat1Id = '';
  let seat2Id = '';
  let bookingId = '';
  const journeyDate = '2026-12-20';

  before(async () => {
    await mongoose.connect(testMongoUri, {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 10_000,
      socketTimeoutMS: 45_000,
      maxPoolSize: 20,
      minPoolSize: 2,
    });

    // Ensure clean isolated test database and sync all Mongoose indexes
    await mongoose.connection.db?.dropDatabase();
    await Promise.all([
      StationModel.syncIndexes(),
      TrainModel.syncIndexes(),
      RouteModel.syncIndexes(),
      ScheduleModel.syncIndexes(),
      CoachModel.syncIndexes(),
      SeatModel.syncIndexes(),
      BookingModel.syncIndexes(),
      SeatReservationModel.syncIndexes(),
      PaymentTransactionModel.syncIndexes(),
      TicketModel.syncIndexes(),
      NotificationOutboxModel.syncIndexes(),
      AuditLogModel.syncIndexes(),
    ]);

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
    mock.restoreAll();
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.db?.dropDatabase();
      await mongoose.connection.close();
    }
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    console.log('\n📊 Phase 12 Live Integration Latency Summary:');
    console.table(metrics);
  });

  it('1. verifies MongoDB Atlas replica set connectivity, transactions, and health readiness', async () => {
    assert.ok(mongoose.connection.db);
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    assert.ok(hello.setName, 'Expected Atlas replica set name for transactions');

    const res = await timedFetch(
      'GET /api/v1/health/ready',
      `${baseUrl}/api/v1/health/ready`
    );
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      data: { status: string; database: string };
    };
    assert.equal(body.data.status, 'ready');
    assert.equal(body.data.database, 'connected');
  });

  it('2. seeds test railway data and verifies unique index constraints', async () => {
    const [origin, dest] = await StationModel.create([
      {
        name: 'Dhaka Test',
        nameBn: 'ঢাকা টেস্ট',
        code: 'DAT',
        division: 'Dhaka',
        district: 'Dhaka',
        address: 'Kamalapur',
        isActive: true,
      },
      {
        name: 'Chattogram Test',
        nameBn: 'চট্টগ্রাম টেস্ট',
        code: 'CGT',
        division: 'Chattogram',
        district: 'Chattogram',
        address: 'Station Road',
        isActive: true,
      },
    ]);
    originStationId = String(origin._id);
    destStationId = String(dest._id);

    // Verify duplicate station code is rejected by MongoDB unique index
    await assert.rejects(
      () =>
        StationModel.create({
          name: 'Dup',
          nameBn: 'ডুপ',
          code: 'DAT',
          division: 'Dhaka',
          district: 'Dhaka',
          address: 'Test',
        }),
      (err: { code?: number }) => err.code === 11000
    );

    const train = await TrainModel.create({
      name: 'Phase12 Express',
      nameBn: 'ফেজ১২ এক্সপ্রেস',
      trainNumber: 'P12-701',
      trainType: 'Intercity',
      coachClasses: ['Snigdha'],
      operatingDays: [
        'Sunday',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
      ],
      isActive: true,
      dataSource: 'demo',
    });
    trainId = String(train._id);

    const route = await RouteModel.create({
      train: train._id,
      routeCode: 'DAT-CGT',
      originStation: origin._id,
      destinationStation: dest._id,
      distance: 320,
      estimatedDuration: 300,
      isActive: true,
    });
    routeId = String(route._id);

    const schedule = await ScheduleModel.create({
      train: train._id,
      route: route._id,
      departureStation: origin._id,
      arrivalStation: dest._id,
      departureTime: '08:00',
      arrivalTime: '13:00',
      journeyDuration: 300,
      operatingDays: [
        'Sunday',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
      ],
      effectiveFrom: new Date('2026-01-01'),
      isActive: true,
      dataSource: 'demo',
    });
    scheduleId = String(schedule._id);

    const coach = await CoachModel.create({
      train: train._id,
      coachCode: 'KA',
      coachClass: 'Snigdha',
      totalSeats: 2,
      seatLayout: { rows: 1, columns: 2 },
      isActive: true,
    });
    coachId = String(coach._id);

    const [s1, s2] = await SeatModel.create([
      {
        coach: coach._id,
        train: train._id,
        seatNumber: 'KA-1',
        seatType: 'Window',
        seatPosition: 'Window',
        isActive: true,
      },
      {
        coach: coach._id,
        train: train._id,
        seatNumber: 'KA-2',
        seatType: 'Aisle',
        seatPosition: 'Aisle',
        isActive: true,
      },
    ]);
    seat1Id = String(s1._id);
    seat2Id = String(s2._id);

    assert.ok(routeId);
  });

  it('3. executes passenger search, seat availability, booking creation, and concurrent seat lock race', async () => {
    const stationsRes = await timedFetch(
      'GET /api/v1/stations',
      `${baseUrl}/api/v1/stations`
    );
    assert.equal(stationsRes.status, 200);

    const searchRes = await timedFetch(
      'GET /api/v1/search/trains',
      `${baseUrl}/api/v1/search/trains?from=${originStationId}&to=${destStationId}&date=${journeyDate}`
    );
    assert.equal(searchRes.status, 200);

    const availRes = await timedFetch(
      'GET /api/v1/bookings/seat-availability',
      `${baseUrl}/api/v1/bookings/seat-availability?scheduleId=${scheduleId}&journeyDate=${journeyDate}&coachId=${coachId}`
    );
    assert.equal(availRes.status, 200);

    // 5-way concurrent booking race for the same seat KA-1
    mockSession('passenger-race', 'user');
    const makePayload = (seatId: string) =>
      JSON.stringify({
        scheduleId,
        coachId,
        journeyDate,
        selectedSeats: [seatId],
        passengers: [
          {
            fullName: 'Test Passenger',
            age: 28,
            gender: 'Male',
            idType: 'NID',
            idNumber: '1234567890',
            seatId,
          },
        ],
      });

    const raceResults = await Promise.all(
      Array.from({ length: 5 }, (_, idx) =>
        timedFetch(
          idx === 0 ? 'POST /api/v1/bookings (race)' : 'POST /api/v1/bookings (race-dup)',
          `${baseUrl}/api/v1/bookings`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: makePayload(seat1Id),
          }
        )
      )
    );

    const successes = raceResults.filter((r) => r.status === 201);
    const conflicts = raceResults.filter((r) => r.status === 409);
    assert.equal(successes.length, 1, 'Exactly one concurrent booking must win');
    assert.equal(conflicts.length, 4, 'All losing concurrent attempts must return 409');

    const winBody = (await successes[0].json()) as {
      data: { _id: string; bookingStatus: string; fareBreakdown: { fareStatus: string } };
    };
    bookingId = winBody.data._id;
    assert.equal(winBody.data.bookingStatus, 'PENDING_PAYMENT');
    assert.equal(winBody.data.fareBreakdown.fareStatus, 'UNAVAILABLE');
  });

  it('4. blocks payment initiation when verified fare is unavailable, and verifies ticket lifecycle on confirmed booking', async () => {
    mockSession('passenger-race', 'user');

    // Payment initiation must be blocked for unverified fare
    const payRes = await timedFetch(
      'POST /api/v1/payments/initiate (blocked)',
      `${baseUrl}/api/v1/payments/initiate`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId }),
      }
    );
    assert.equal(payRes.status, 400);

    // Ticket issuance must be rejected while booking is PENDING_PAYMENT
    await assert.rejects(
      () => ticketService.issueTicketForConfirmedBooking(bookingId),
      /confirmed and paid/i
    );

    // Simulate verified confirmed + paid state in isolated test DB to verify Ticket + PDF + QR + Outbox indexes
    await BookingModel.findByIdAndUpdate(bookingId, {
      bookingStatus: 'CONFIRMED',
      paymentStatus: 'PAID',
      totalAmount: 650,
      'fareBreakdown.fareStatus': 'VERIFIED',
    });
    await SeatReservationModel.updateMany(
      { booking: bookingId },
      { $set: { status: 'BOOKED' } }
    );
    await PaymentTransactionModel.create({
      booking: bookingId,
      userId: 'passenger-race',
      transactionId: 'TXN-P12-0001',
      gateway: 'SSLCOMMERZ',
      amount: 650,
      currency: 'BDT',
      paymentStatus: 'PAID',
      validationStatus: 'VALIDATED',
      latePayment: false,
      completedAt: new Date(),
    });

    const ticket1 = await ticketService.issueTicketForConfirmedBooking(bookingId);
    const ticket2 = await ticketService.issueTicketForConfirmedBooking(bookingId);
    assert.equal(String(ticket1._id), String(ticket2._id), 'Ticket issuance must be idempotent');

    const myTicketsRes = await timedFetch(
      'GET /api/v1/tickets/my',
      `${baseUrl}/api/v1/tickets/my`
    );
    assert.equal(myTicketsRes.status, 200);

    const pdfRes = await timedFetch(
      'GET /api/v1/tickets/:ref/pdf',
      `${baseUrl}/api/v1/tickets/${ticket1.ticketReference}/pdf`
    );
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get('content-type'), 'application/pdf');

    // Cross-user PDF access must return 403
    mock.restoreAll();
    mockSession('other-user', 'user');
    const forbiddenPdf = await fetch(
      `${baseUrl}/api/v1/tickets/${ticket1.ticketReference}/pdf`
    );
    assert.equal(forbiddenPdf.status, 403);

    // Public verification must return valid=true without PII
    const verifyRes = await timedFetch(
      'GET /api/v1/tickets/verify/:ref',
      `${baseUrl}/api/v1/tickets/verify/${ticket1.ticketReference}?token=${ticket1.verificationToken}`
    );
    assert.equal(verifyRes.status, 200);
    const verifyBody = (await verifyRes.json()) as {
      data: { valid: boolean; userId?: unknown; disclaimer: string };
    };
    assert.equal(verifyBody.data.valid, true);
    assert.equal(verifyBody.data.userId, undefined);
    assert.match(verifyBody.data.disclaimer, /RailBook BD booking verification/i);

    // NotificationOutbox unique idempotencyKey constraint
    await NotificationOutboxModel.create({
      userId: 'passenger-race',
      notificationType: 'TICKET_ISSUED',
      recipient: 'test@example.com',
      language: 'en',
      status: 'SKIPPED_NO_SMTP',
      idempotencyKey: 'p12-unique-key',
    });
    await assert.rejects(
      () =>
        NotificationOutboxModel.create({
          userId: 'passenger-race',
          notificationType: 'TICKET_ISSUED',
          recipient: 'test@example.com',
          language: 'en',
          status: 'SKIPPED_NO_SMTP',
          idempotencyKey: 'p12-unique-key',
        }),
      (err: { code?: number }) => err.code === 11000
    );

    assert.ok(trainId && seat2Id);
  });

  it('5. executes admin E2E flows and enforces RBAC against non-admin users', async () => {
    mockSession('normal-user', 'user');
    const denied = await fetch(`${baseUrl}/api/v1/admin/tickets`);
    assert.equal(denied.status, 403);

    mock.restoreAll();
    mockSession('admin-1', 'admin');

    const adminTickets = await timedFetch(
      'GET /api/v1/admin/tickets',
      `${baseUrl}/api/v1/admin/tickets`
    );
    assert.equal(adminTickets.status, 200);

    const importPreview = await timedFetch(
      'POST /api/v1/admin/import/preview',
      `${baseUrl}/api/v1/admin/import/preview`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provenance: {
            sourceName: 'Phase 12 Test Source',
            sourceReference: 'REF-12',
            verificationDate: '2026-12-03',
            verifiedBy: 'admin-1',
            effectiveDate: '2026-12-10',
            dataStatus: 'demo',
          },
          allowOverwrite: false,
          stations: [
            {
              code: 'SYT',
              name: 'Sylhet Test',
              nameBn: 'সিলেট টেস্ট',
              division: 'Sylhet',
              district: 'Sylhet',
              address: 'Sylhet Station',
            },
          ],
          trains: [],
          routes: [],
          schedules: [],
        }),
      }
    );
    assert.equal(importPreview.status, 200);

    const importApply = await timedFetch(
      'POST /api/v1/admin/import/apply',
      `${baseUrl}/api/v1/admin/import/apply`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provenance: {
            sourceName: 'Phase 12 Test Source',
            sourceReference: 'REF-12',
            verificationDate: '2026-12-03',
            verifiedBy: 'admin-1',
            effectiveDate: '2026-12-10',
            dataStatus: 'demo',
          },
          allowOverwrite: false,
          stations: [
            {
              code: 'SYT',
              name: 'Sylhet Test',
              nameBn: 'সিলেট টেস্ট',
              division: 'Sylhet',
              district: 'Sylhet',
              address: 'Sylhet Station',
            },
          ],
          trains: [],
          routes: [],
          schedules: [],
        }),
      }
    );
    assert.equal(importApply.status, 200);

    const auditLogs = await AuditLogModel.find({
      targetEntity: 'RailwayDataImport',
    }).lean();
    assert.equal(auditLogs.length, 1);
  });
});
