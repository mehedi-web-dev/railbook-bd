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
const { bookingService } = await import(
  '../src/modules/bookings/booking.service.js'
);

const SCH_1 = '65f1a1a1a1a1a1a1a1a1a401';
const COACH_1 = '65f1a1a1a1a1a1a1a1a1a501';
const SEAT_1 = '65f1a1a1a1a1a1a1a1a1a601';
const BOOK_1 = '65f1a1a1a1a1a1a1a1a1a701';
const FUTURE_DATE = '2027-06-15';

let server: Server;
let baseUrl = '';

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
      emailVerified: false,
      role: 'user',
      banned: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  }));
}

describe('RailBook BD — Phase 07 Booking & Seat Reservation API Tests', () => {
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

  it('1. returns seat availability status map publicly (200)', async () => {
    mock.method(bookingService, 'getSeatAvailability', async () => ({
      scheduleId: SCH_1,
      journeyDate: FUTURE_DATE,
      coach: {
        _id: COACH_1,
        coachCode: 'KA',
        coachClass: 'Snigdha',
        totalSeats: 8,
        seatLayout: { rows: 2, columns: 4 },
      },
      seats: [
        {
          _id: SEAT_1,
          seatNumber: 'A1',
          seatType: 'Window',
          seatPosition: 'Window',
          status: 'AVAILABLE',
          expiresAt: null,
        },
      ],
    }));

    const res = await fetch(
      `${baseUrl}/api/v1/bookings/seat-availability?scheduleId=${SCH_1}&journeyDate=${FUTURE_DATE}&coachId=${COACH_1}`
    );
    const body = (await res.json()) as {
      success: boolean;
      data: { seats: { status: string }[] };
    };
    assert.equal(res.status, 200);
    assert.equal(body.data.seats[0].status, 'AVAILABLE');
  });

  it('2. rejects unauthenticated booking creation with 401', async () => {
    mock.method(auth.api, 'getSession', async () => null);
    const res = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scheduleId: SCH_1,
        coachId: COACH_1,
        journeyDate: FUTURE_DATE,
        selectedSeats: [SEAT_1],
        passengers: [
          {
            fullName: 'Karim Ahmed',
            age: 28,
            gender: 'Male',
            idType: 'NID',
            idNumber: '1234567890',
            seatId: SEAT_1,
          },
        ],
      }),
    });
    assert.equal(res.status, 401);
  });

  it('3. rejects past journey date or mismatched passenger count with 400', async () => {
    mockUserSession();
    const res = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scheduleId: SCH_1,
        coachId: COACH_1,
        journeyDate: '2020-01-01',
        selectedSeats: [SEAT_1],
        passengers: [],
      }),
    });
    assert.equal(res.status, 400);
  });

  it('4. creates a PENDING_PAYMENT booking and holds seats (201)', async () => {
    mockUserSession();
    mock.method(bookingService, 'createBooking', async () => ({
      _id: BOOK_1,
      bookingReference: 'RB-TEST-001',
      bookingStatus: 'PENDING_PAYMENT',
      paymentStatus: 'UNPAID',
      totalAmount: null,
      expiresAt: new Date(Date.now() + 600_000).toISOString(),
    }));

    const res = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scheduleId: SCH_1,
        coachId: COACH_1,
        journeyDate: FUTURE_DATE,
        selectedSeats: [SEAT_1],
        passengers: [
          {
            fullName: 'Karim Ahmed',
            age: 28,
            gender: 'Male',
            idType: 'NID',
            idNumber: '1234567890',
            seatId: SEAT_1,
          },
        ],
      }),
    });
    const body = (await res.json()) as {
      data: { bookingStatus: string; paymentStatus: string };
    };
    assert.equal(res.status, 201);
    assert.equal(body.data.bookingStatus, 'PENDING_PAYMENT');
    assert.equal(body.data.paymentStatus, 'UNPAID');
  });

  it('5. returns 409 Conflict when selected seat is already held or booked', async () => {
    mockUserSession();
    mock.method(bookingService, 'createBooking', async () => {
      throw new ApiError(
        409,
        'One or more selected seats are already held or booked for this journey'
      );
    });

    const res = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scheduleId: SCH_1,
        coachId: COACH_1,
        journeyDate: FUTURE_DATE,
        selectedSeats: [SEAT_1],
        passengers: [
          {
            fullName: 'Karim Ahmed',
            age: 28,
            gender: 'Male',
            idType: 'NID',
            idNumber: '1234567890',
            seatId: SEAT_1,
          },
        ],
      }),
    });
    assert.equal(res.status, 409);
  });

  it('6. lists authenticated user bookings and allows cancelling PENDING_PAYMENT hold (200)', async () => {
    mockUserSession();
    mock.method(bookingService, 'listMyBookings', async () => ({
      items: [{ _id: BOOK_1, bookingReference: 'RB-TEST-001' }],
      pagination: {
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    }));
    mock.method(bookingService, 'cancelMyBooking', async () => ({
      _id: BOOK_1,
      bookingStatus: 'CANCELLED',
    }));

    const listRes = await fetch(`${baseUrl}/api/v1/bookings/my`);
    assert.equal(listRes.status, 200);

    const cancelRes = await fetch(`${baseUrl}/api/v1/bookings/${BOOK_1}/cancel`, {
      method: 'POST',
    });
    const cancelBody = (await cancelRes.json()) as {
      data: { bookingStatus: string };
    };
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelBody.data.bookingStatus, 'CANCELLED');
  });
});
