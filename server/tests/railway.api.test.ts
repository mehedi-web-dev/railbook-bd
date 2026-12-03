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
const { ApiError } = await import('../src/utils/ApiError.js');
const { stationService } = await import(
  '../src/modules/stations/station.service.js'
);
const { trainService } = await import('../src/modules/trains/train.service.js');
const { routeService } = await import('../src/modules/routes/route.service.js');
const { scheduleService } = await import(
  '../src/modules/schedules/schedule.service.js'
);
const { coachService } = await import(
  '../src/modules/coaches/coach.service.js'
);
const { seatService } = await import('../src/modules/seats/seat.service.js');

const OID_1 = '65f1a1a1a1a1a1a1a1a1a101';
const OID_2 = '65f1a1a1a1a1a1a1a1a1a102';
const OID_3 = '65f1a1a1a1a1a1a1a1a1a103';
const OID_4 = '65f1a1a1a1a1a1a1a1a1a104';
const OID_5 = '65f1a1a1a1a1a1a1a1a1a105';
const OID_6 = '65f1a1a1a1a1a1a1a1a1a106';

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
      emailVerified: false,
      role: 'user',
      banned: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  }));
}

describe('RailBook BD — Phase 05 Railway Models & REST API Tests', () => {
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

  // 1. Create station
  it('1. creates a station when authenticated as admin (201)', async () => {
    mockAdminSession();
    mock.method(stationService, 'create', async (input: unknown) => {
      const data = input as Record<string, unknown>;
      return {
        _id: OID_1,
        ...data,
        code: String(data.code ?? '').toUpperCase(),
      };
    });

    const res = await fetch(`${baseUrl}/api/v1/stations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Dhaka (Kamalapur)',
        nameBn: 'ঢাকা (কমলাপুর)',
        code: 'da',
        division: 'Dhaka',
        district: 'Dhaka',
        address: 'Kamalapur, Dhaka 1000',
      }),
    });
    const body = (await res.json()) as {
      success: boolean;
      data: { code: string };
    };
    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.code, 'DA');
  });

  // 2. Duplicate station code rejection
  it('2. rejects duplicate station code with 409', async () => {
    mockAdminSession();
    mock.method(stationService, 'create', async () => {
      throw new ApiError(409, 'Station with code DA already exists');
    });

    const res = await fetch(`${baseUrl}/api/v1/stations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Dhaka',
        nameBn: 'ঢাকা',
        code: 'DA',
        division: 'Dhaka',
        district: 'Dhaka',
        address: 'Kamalapur',
      }),
    });
    assert.equal(res.status, 409);
  });

  // 3. Get station list
  it('3. retrieves paginated station list publicly (200)', async () => {
    mock.method(stationService, 'list', async () => ({
      items: [{ _id: OID_1, name: 'Dhaka', code: 'DA' }],
      pagination: {
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    }));

    const res = await fetch(`${baseUrl}/api/v1/stations?page=1&limit=10`);
    const body = (await res.json()) as {
      success: boolean;
      data: { items: unknown[]; pagination: { total: number } };
    };
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.items.length, 1);
    assert.equal(body.data.pagination.total, 1);
  });

  // 4. Station search
  it('4. searches stations safely by query string (200)', async () => {
    mock.method(stationService, 'search', async (q: string) => [
      { _id: OID_1, name: `Matched ${q}`, code: 'DA' },
    ]);

    const res = await fetch(`${baseUrl}/api/v1/stations/search?q=Dhaka`);
    const body = (await res.json()) as {
      success: boolean;
      data: { code: string }[];
    };
    assert.equal(res.status, 200);
    assert.equal(body.data[0].code, 'DA');
  });

  // 5. Create train
  it('5. creates a train with valid classes and operating days (201)', async () => {
    mockAdminSession();
    mock.method(trainService, 'create', async (input: unknown) => ({
      _id: OID_2,
      ...(input as Record<string, unknown>),
    }));

    const res = await fetch(`${baseUrl}/api/v1/trains`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Suborno Express',
        nameBn: 'সুবর্ণ এক্সপ্রেস',
        trainNumber: '701',
        trainType: 'Intercity',
        coachClasses: ['Snigdha', 'S_Chair'],
        operatingDays: ['Saturday', 'Sunday'],
        dataSource: 'demo',
      }),
    });
    assert.equal(res.status, 201);
  });

  // 6. Duplicate train number rejection
  it('6. rejects duplicate train number with 409', async () => {
    mockAdminSession();
    mock.method(trainService, 'create', async () => {
      throw new ApiError(409, 'Train with number 701 already exists');
    });

    const res = await fetch(`${baseUrl}/api/v1/trains`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Suborno Express',
        nameBn: 'সুবর্ণ এক্সপ্রেস',
        trainNumber: '701',
        trainType: 'Intercity',
        coachClasses: ['Snigdha'],
        operatingDays: ['Saturday'],
      }),
    });
    assert.equal(res.status, 409);
  });

  // 7. Create route
  it('7. creates a route with valid train and station ObjectIds (201)', async () => {
    mockAdminSession();
    mock.method(routeService, 'create', async (input: unknown) => ({
      _id: OID_3,
      ...(input as Record<string, unknown>),
    }));

    const res = await fetch(`${baseUrl}/api/v1/routes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        train: OID_2,
        originStation: OID_1,
        destinationStation: OID_4,
        intermediateStations: [{ station: OID_5, sequence: 1 }],
        distance: 321,
        estimatedDuration: 295,
        routeCode: 'DA-CGP-701',
      }),
    });
    assert.equal(res.status, 201);
  });

  // 8. Invalid station reference rejection
  it('8. rejects route creation with invalid or identical station references (400)', async () => {
    mockAdminSession();

    const sameStationRes = await fetch(`${baseUrl}/api/v1/routes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        train: OID_2,
        originStation: OID_1,
        destinationStation: OID_1,
        distance: 100,
        estimatedDuration: 90,
        routeCode: 'SAME-ST',
      }),
    });
    assert.equal(sameStationRes.status, 400);

    mock.method(routeService, 'create', async () => {
      throw new ApiError(400, 'One or more referenced stations do not exist');
    });

    const missingRefRes = await fetch(`${baseUrl}/api/v1/routes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        train: OID_2,
        originStation: OID_1,
        destinationStation: OID_4,
        distance: 100,
        estimatedDuration: 90,
        routeCode: 'MISSING-REF',
      }),
    });
    assert.equal(missingRefRes.status, 400);
  });

  // 9. Create schedule (including overnight support)
  it('9. creates an overnight schedule with valid 24h times and date range (201)', async () => {
    mockAdminSession();
    mock.method(scheduleService, 'create', async (input: unknown) => ({
      _id: OID_4,
      ...(input as Record<string, unknown>),
    }));

    const res = await fetch(`${baseUrl}/api/v1/schedules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        train: OID_2,
        route: OID_3,
        departureStation: OID_1,
        arrivalStation: OID_5,
        departureTime: '22:30',
        arrivalTime: '07:00',
        journeyDuration: 510,
        operatingDays: ['Saturday', 'Sunday'],
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        dataSource: 'demo',
      }),
    });
    assert.equal(res.status, 201);
  });

  // 10. Invalid schedule rejection
  it('10. rejects invalid schedule time format or date range (400)', async () => {
    mockAdminSession();

    const badTimeRes = await fetch(`${baseUrl}/api/v1/schedules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        train: OID_2,
        route: OID_3,
        departureStation: OID_1,
        arrivalStation: OID_5,
        departureTime: '25:99',
        arrivalTime: '07:00',
        journeyDuration: 510,
        operatingDays: ['Saturday'],
        effectiveFrom: '2026-01-01',
      }),
    });
    assert.equal(badTimeRes.status, 400);

    const badRangeRes = await fetch(`${baseUrl}/api/v1/schedules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        train: OID_2,
        route: OID_3,
        departureStation: OID_1,
        arrivalStation: OID_5,
        departureTime: '22:30',
        arrivalTime: '07:00',
        journeyDuration: 510,
        operatingDays: ['Saturday'],
        effectiveFrom: '2026-06-01',
        effectiveUntil: '2026-01-01',
      }),
    });
    assert.equal(badRangeRes.status, 400);
  });

  // 11. Create coach
  it('11. creates a coach with valid seatLayout capacity (201)', async () => {
    mockAdminSession();
    mock.method(coachService, 'create', async (input: unknown) => ({
      _id: OID_5,
      ...(input as Record<string, unknown>),
    }));

    const res = await fetch(`${baseUrl}/api/v1/coaches`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        train: OID_2,
        coachCode: 'KA',
        coachClass: 'Snigdha',
        totalSeats: 40,
        seatLayout: { rows: 10, columns: 4, aisleAfterColumn: 2 },
      }),
    });
    assert.equal(res.status, 201);
  });

  // 12. Duplicate coach code rejection
  it('12. rejects duplicate coach code per train with 409', async () => {
    mockAdminSession();
    mock.method(coachService, 'create', async () => {
      throw new ApiError(409, 'Coach KA already exists on this train');
    });

    const res = await fetch(`${baseUrl}/api/v1/coaches`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        train: OID_2,
        coachCode: 'KA',
        coachClass: 'Snigdha',
        totalSeats: 40,
        seatLayout: { rows: 10, columns: 4, aisleAfterColumn: 2 },
      }),
    });
    assert.equal(res.status, 409);
  });

  // 13. Create seats (bulk)
  it('13. bulk creates seats for a coach (201)', async () => {
    mockAdminSession();
    mock.method(seatService, 'bulkCreate', async () => [
      { _id: OID_6, seatNumber: 'A1', seatType: 'Window', seatPosition: 'Window' },
      { _id: OID_1, seatNumber: 'A2', seatType: 'Aisle', seatPosition: 'Aisle' },
    ]);

    const res = await fetch(`${baseUrl}/api/v1/seats/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        coach: OID_5,
        seats: [
          { seatNumber: 'A1', seatType: 'Window', seatPosition: 'Window' },
          { seatNumber: 'A2', seatType: 'Aisle', seatPosition: 'Aisle' },
        ],
      }),
    });
    const body = (await res.json()) as { data: { count: number } };
    assert.equal(res.status, 201);
    assert.equal(body.data.count, 2);
  });

  // 14. Duplicate seat rejection
  it('14. rejects duplicate seat number in a coach with 409', async () => {
    mockAdminSession();
    mock.method(seatService, 'bulkCreate', async () => {
      throw new ApiError(
        409,
        'Duplicate seat numbers already exist in this coach: A1'
      );
    });

    const res = await fetch(`${baseUrl}/api/v1/seats/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        coach: OID_5,
        seats: [
          { seatNumber: 'A1', seatType: 'Window', seatPosition: 'Window' },
        ],
      }),
    });
    assert.equal(res.status, 409);
  });

  // 15. Pagination
  it('15. enforces pagination parameters and rejects limit > 100 (400)', async () => {
    const badRes = await fetch(`${baseUrl}/api/v1/trains?page=1&limit=500`);
    assert.equal(badRes.status, 400);

    mock.method(trainService, 'list', async (q: Record<string, unknown>) => ({
      items: [],
      pagination: {
        total: 0,
        page: Number(q.page ?? 1),
        limit: Number(q.limit ?? 10),
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    }));

    const okRes = await fetch(`${baseUrl}/api/v1/trains?page=2&limit=5`);
    const body = (await okRes.json()) as {
      data: { pagination: { page: number; limit: number } };
    };
    assert.equal(okRes.status, 200);
    assert.equal(body.data.pagination.page, 2);
    assert.equal(body.data.pagination.limit, 5);
  });

  // 16. Invalid ObjectId handling
  it('16. rejects invalid MongoDB ObjectId parameters with 400', async () => {
    const res = await fetch(`${baseUrl}/api/v1/stations/not-a-valid-id`);
    assert.equal(res.status, 400);
  });

  // 17. Unauthenticated admin request rejection
  it('17. rejects unauthenticated admin CRUD requests with 401', async () => {
    mock.method(auth.api, 'getSession', async () => null);

    const res = await fetch(`${baseUrl}/api/v1/stations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test',
        nameBn: 'টেস্ট',
        code: 'TST',
        division: 'Dhaka',
        district: 'Dhaka',
        address: 'Dhaka',
      }),
    });
    assert.equal(res.status, 401);
  });

  // 18. Normal user admin access rejection
  it('18. rejects normal user on admin CRUD endpoints even with spoofed header (403)', async () => {
    mockUserSession();

    const res = await fetch(`${baseUrl}/api/v1/trains`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': 'admin',
      },
      body: JSON.stringify({
        name: 'Test',
        nameBn: 'টেস্ট',
        trainNumber: '999',
        trainType: 'Express',
        coachClasses: ['Shovon'],
        operatingDays: ['Friday'],
      }),
    });
    assert.equal(res.status, 403);
  });

  // 19. Admin CRUD access (PATCH & DELETE)
  it('19. allows admin to update and delete railway records (200)', async () => {
    mockAdminSession();
    mock.method(stationService, 'update', async (_id: string, input: unknown) => ({
      _id: OID_1,
      ...(input as Record<string, unknown>),
    }));
    mock.method(stationService, 'remove', async () => ({ _id: OID_1 }));

    const patchRes = await fetch(`${baseUrl}/api/v1/stations/${OID_1}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Dhaka Updated' }),
    });
    assert.equal(patchRes.status, 200);

    const delRes = await fetch(`${baseUrl}/api/v1/stations/${OID_1}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);
  });

  // 20. Public read access for coaches & seats
  it('20. allows public read access to coaches by train and seats by coach (200)', async () => {
    mock.method(coachService, 'listByTrain', async () => ({
      items: [{ _id: OID_5, coachCode: 'KA' }],
      pagination: {
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    }));
    mock.method(seatService, 'listByCoach', async () => ({
      items: [{ _id: OID_6, seatNumber: 'A1' }],
      pagination: {
        total: 1,
        page: 1,
        limit: 50,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    }));

    const coachRes = await fetch(`${baseUrl}/api/v1/coaches/train/${OID_2}`);
    const seatRes = await fetch(`${baseUrl}/api/v1/seats/coach/${OID_5}`);
    assert.equal(coachRes.status, 200);
    assert.equal(seatRes.status, 200);
  });
});
