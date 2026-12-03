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
const { StationModel } = await import(
  '../src/modules/stations/station.model.js'
);
const { RouteModel } = await import('../src/modules/routes/route.model.js');
const { ScheduleModel } = await import(
  '../src/modules/schedules/schedule.model.js'
);
const { CoachModel } = await import('../src/modules/coaches/coach.model.js');
const { routeMatchesSequence, searchService } = await import(
  '../src/modules/search/search.service.js'
);
const { getDhakaOperatingDay, getTodayDhakaDateString } = await import(
  '../src/utils/date.js'
);

const ST_DA = '65f1a1a1a1a1a1a1a1a1a101';
const ST_CGP = '65f1a1a1a1a1a1a1a1a1a102';
const ST_COM = '65f1a1a1a1a1a1a1a1a1a103';
const TR_787 = '65f1a1a1a1a1a1a1a1a1a201';
const TR_814 = '65f1a1a1a1a1a1a1a1a1a202';
const RT_1 = '65f1a1a1a1a1a1a1a1a1a301';
const RT_2 = '65f1a1a1a1a1a1a1a1a1a302';

// Future date guaranteed >= today in Asia/Dhaka
const FUTURE_DATE = '2027-06-15'; // Tuesday
const FUTURE_DAY = getDhakaOperatingDay(FUTURE_DATE);

let server: Server;
let baseUrl = '';

function stubQueryChain(result: unknown) {
  const chain = {
    select: () => chain,
    populate: () => chain,
    lean: async () => result,
  };
  return chain;
}

describe('RailBook BD — Phase 06 Train Search API Tests', () => {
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

  // 1. Valid train search + 17. Demo data identification + 18. No fake fare or availability
  it('1, 17, 18. performs valid train search, identifies demo data, and returns no fake fare or live availability', async () => {
    mock.method(StationModel, 'findById', (id: string) =>
      stubQueryChain(
        id === ST_DA
          ? { _id: ST_DA, name: 'Dhaka', nameBn: 'ঢাকা', code: 'DA', isActive: true }
          : {
              _id: ST_CGP,
              name: 'Chattogram',
              nameBn: 'চট্টগ্রাম',
              code: 'CGP',
              isActive: true,
            }
      )
    );

    mock.method(RouteModel, 'find', () =>
      stubQueryChain([
        {
          _id: RT_1,
          routeCode: 'DA-CGP-787',
          distance: 321,
          estimatedDuration: 295,
          originStation: ST_DA,
          destinationStation: ST_CGP,
          intermediateStations: [{ station: ST_COM, sequence: 1 }],
        },
      ])
    );

    mock.method(ScheduleModel, 'find', () =>
      stubQueryChain([
        {
          _id: '65f1a1a1a1a1a1a1a1a1a401',
          train: {
            _id: TR_787,
            name: 'Sonar Bangla Express',
            nameBn: 'সোনার বাংলা এক্সপ্রেস',
            trainNumber: '787',
            trainType: 'Intercity',
            coachClasses: ['Snigdha', 'S_Chair'],
            operatingDays: [FUTURE_DAY],
            isActive: true,
            dataSource: 'demo',
            lastVerifiedAt: null,
          },
          route: {
            _id: RT_1,
            routeCode: 'DA-CGP-787',
            distance: 321,
            estimatedDuration: 295,
          },
          departureTime: '07:00',
          arrivalTime: '11:55',
          journeyDuration: 295,
          operatingDays: [FUTURE_DAY],
          dataSource: 'demo',
          lastVerifiedAt: null,
        },
      ])
    );

    mock.method(CoachModel, 'aggregate', async () => [
      { _id: TR_787, coachCount: 1, totalSeats: 8 },
    ]);

    const res = await fetch(
      `${baseUrl}/api/v1/search/trains?from=${ST_DA}&to=${ST_CGP}&date=${FUTURE_DATE}&passengers=2`
    );
    const body = (await res.json()) as {
      success: boolean;
      data: {
        items: {
          dataSource: string;
          scheduleVerified: boolean;
          fare: null | number;
          fareStatus: string;
          availabilityStatus: string;
        }[];
        searchMeta: { timezone: string; operatingDay: string };
      };
    };

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.items.length, 1);
    assert.equal(body.data.items[0].dataSource, 'demo');
    assert.equal(body.data.items[0].scheduleVerified, false);
    assert.equal(body.data.items[0].fare, null);
    assert.equal(body.data.items[0].fareStatus, 'UNAVAILABLE');
    assert.equal(
      body.data.items[0].availabilityStatus,
      'CONFIRM_DURING_BOOKING'
    );
    assert.equal(body.data.searchMeta.timezone, 'Asia/Dhaka');
    assert.equal(body.data.searchMeta.operatingDay, FUTURE_DAY);
  });

  // 2. Invalid origin station
  it('2. rejects invalid origin station ObjectId (400) and missing origin station (404)', async () => {
    const badIdRes = await fetch(
      `${baseUrl}/api/v1/search/trains?from=bad-id&to=${ST_CGP}&date=${FUTURE_DATE}`
    );
    assert.equal(badIdRes.status, 400);

    mock.method(StationModel, 'findById', () => stubQueryChain(null));
    const missingRes = await fetch(
      `${baseUrl}/api/v1/search/trains?from=${ST_DA}&to=${ST_CGP}&date=${FUTURE_DATE}`
    );
    assert.equal(missingRes.status, 404);
  });

  // 3. Invalid destination station
  it('3. rejects missing destination station with 404', async () => {
    mock.method(StationModel, 'findById', (id: string) =>
      stubQueryChain(
        id === ST_DA ? { _id: ST_DA, name: 'Dhaka', isActive: true } : null
      )
    );
    const res = await fetch(
      `${baseUrl}/api/v1/search/trains?from=${ST_DA}&to=${ST_CGP}&date=${FUTURE_DATE}`
    );
    assert.equal(res.status, 404);
  });

  // 4. Same origin and destination rejection
  it('4. rejects identical origin and destination stations with 400', async () => {
    const res = await fetch(
      `${baseUrl}/api/v1/search/trains?from=${ST_DA}&to=${ST_DA}&date=${FUTURE_DATE}`
    );
    assert.equal(res.status, 400);
  });

  // 5. Inactive station rejection
  it('5. rejects inactive origin or destination station with 400', async () => {
    mock.method(StationModel, 'findById', (id: string) =>
      stubQueryChain(
        id === ST_DA
          ? { _id: ST_DA, name: 'Dhaka', isActive: false }
          : { _id: ST_CGP, name: 'Chattogram', isActive: true }
      )
    );
    const res = await fetch(
      `${baseUrl}/api/v1/search/trains?from=${ST_DA}&to=${ST_CGP}&date=${FUTURE_DATE}`
    );
    assert.equal(res.status, 400);
  });

  // 6. Inactive train rejection
  it('6. excludes inactive trains from search results', async () => {
    mock.method(StationModel, 'findById', () =>
      stubQueryChain({ _id: ST_DA, name: 'Station', nameBn: 'স্টেশন', code: 'ST', isActive: true })
    );
    mock.method(RouteModel, 'find', () =>
      stubQueryChain([
        {
          _id: RT_1,
          originStation: ST_DA,
          destinationStation: ST_CGP,
          intermediateStations: [],
        },
      ])
    );
    mock.method(ScheduleModel, 'find', () =>
      stubQueryChain([
        {
          _id: '65f1a1a1a1a1a1a1a1a1a402',
          train: {
            _id: TR_787,
            name: 'Inactive Train',
            isActive: false,
            coachClasses: ['Shovon'],
          },
          departureTime: '08:00',
          arrivalTime: '12:00',
          journeyDuration: 240,
          operatingDays: [FUTURE_DAY],
        },
      ])
    );

    const result = await searchService.searchTrains({
      from: ST_DA,
      to: ST_CGP,
      date: FUTURE_DATE,
    });
    assert.equal(result.items.length, 0);
  });

  // 7. Invalid journey date
  it('7. rejects invalid calendar date formats such as 2027-02-30 with 400', async () => {
    const res = await fetch(
      `${baseUrl}/api/v1/search/trains?from=${ST_DA}&to=${ST_CGP}&date=2027-02-30`
    );
    assert.equal(res.status, 400);
  });

  // 8. Past date rejection
  it('8. rejects past journey dates in Asia/Dhaka with 400', async () => {
    const today = getTodayDhakaDateString();
    assert.ok(today >= '2026-01-01');
    const res = await fetch(
      `${baseUrl}/api/v1/search/trains?from=${ST_DA}&to=${ST_CGP}&date=2020-01-01`
    );
    assert.equal(res.status, 400);
  });

  // 9. Operating day matching & 10. Effective date range matching
  it('9, 10. passes operatingDay and Asia/Dhaka effective date bounds to ScheduleModel.find', async () => {
    mock.method(StationModel, 'findById', () =>
      stubQueryChain({ _id: ST_DA, name: 'St', nameBn: 'স্ট', code: 'ST', isActive: true })
    );
    mock.method(RouteModel, 'find', () =>
      stubQueryChain([
        {
          _id: RT_1,
          originStation: ST_DA,
          destinationStation: ST_CGP,
          intermediateStations: [],
        },
      ])
    );

    let capturedFilter: Record<string, unknown> = {};
    mock.method(ScheduleModel, 'find', (filter: Record<string, unknown>) => {
      capturedFilter = filter;
      return stubQueryChain([]);
    });

    await searchService.searchTrains({
      from: ST_DA,
      to: ST_CGP,
      date: FUTURE_DATE,
    });

    assert.equal(capturedFilter.operatingDays, FUTURE_DAY);
    assert.equal(capturedFilter.isActive, true);
    assert.ok(capturedFilter.effectiveFrom);
    assert.ok(capturedFilter.$or);
  });

  // 11. Route sequence validation & 12. Intermediate station search
  it('11, 12. validates route sequence direction and intermediate station ordering', () => {
    const route = {
      originStation: ST_DA,
      destinationStation: ST_CGP,
      intermediateStations: [{ station: ST_COM, sequence: 1 }],
    };

    assert.equal(routeMatchesSequence(route, ST_DA, ST_CGP), true);
    assert.equal(routeMatchesSequence(route, ST_DA, ST_COM), true);
    assert.equal(routeMatchesSequence(route, ST_COM, ST_CGP), true);
    // Reverse direction must NOT match
    assert.equal(routeMatchesSequence(route, ST_CGP, ST_DA), false);
    assert.equal(routeMatchesSequence(route, ST_CGP, ST_COM), false);
  });

  // 13. Overnight journey + 15. Pagination + 16. Sorting
  it('13, 15, 16. flags overnight journeys, sorts by journeyDuration, and paginates', async () => {
    mock.method(StationModel, 'findById', () =>
      stubQueryChain({ _id: ST_DA, name: 'St', nameBn: 'স্ট', code: 'ST', isActive: true })
    );
    mock.method(RouteModel, 'find', () =>
      stubQueryChain([
        {
          _id: RT_1,
          originStation: ST_DA,
          destinationStation: ST_CGP,
          intermediateStations: [],
        },
        {
          _id: RT_2,
          originStation: ST_DA,
          destinationStation: ST_CGP,
          intermediateStations: [],
        },
      ])
    );

    mock.method(ScheduleModel, 'find', () =>
      stubQueryChain([
        {
          _id: 's1',
          train: {
            _id: TR_814,
            name: 'Night Express',
            nameBn: 'নাইট এক্সপ্রেস',
            trainNumber: '814',
            trainType: 'Intercity',
            coachClasses: ['AC_B'],
            operatingDays: [FUTURE_DAY],
            isActive: true,
            dataSource: 'demo',
            lastVerifiedAt: null,
          },
          route: { _id: RT_2, routeCode: 'R2', distance: 400, estimatedDuration: 510 },
          departureTime: '22:30',
          arrivalTime: '07:00',
          journeyDuration: 510,
          operatingDays: [FUTURE_DAY],
          dataSource: 'demo',
          lastVerifiedAt: null,
        },
        {
          _id: 's2',
          train: {
            _id: TR_787,
            name: 'Day Express',
            nameBn: 'ডে এক্সপ্রেস',
            trainNumber: '787',
            trainType: 'Intercity',
            coachClasses: ['Snigdha'],
            operatingDays: [FUTURE_DAY],
            isActive: true,
            dataSource: 'demo',
            lastVerifiedAt: null,
          },
          route: { _id: RT_1, routeCode: 'R1', distance: 321, estimatedDuration: 295 },
          departureTime: '07:00',
          arrivalTime: '11:55',
          journeyDuration: 295,
          operatingDays: [FUTURE_DAY],
          dataSource: 'demo',
          lastVerifiedAt: null,
        },
      ])
    );

    mock.method(CoachModel, 'aggregate', async () => []);

    const res = await fetch(
      `${baseUrl}/api/v1/search/trains?from=${ST_DA}&to=${ST_CGP}&date=${FUTURE_DATE}&sortBy=journeyDuration&sortOrder=asc&page=1&limit=1`
    );
    const body = (await res.json()) as {
      data: {
        items: { train: { trainNumber: string }; isOvernight: boolean }[];
        pagination: { total: number; totalPages: number; hasNextPage: boolean };
      };
    };

    assert.equal(res.status, 200);
    assert.equal(body.data.pagination.total, 2);
    assert.equal(body.data.pagination.totalPages, 2);
    assert.equal(body.data.pagination.hasNextPage, true);
    assert.equal(body.data.items.length, 1);
    assert.equal(body.data.items[0].train.trainNumber, '787');
    assert.equal(body.data.items[0].isOvernight, false);

    // Check page 2 is overnight train
    const page2Res = await fetch(
      `${baseUrl}/api/v1/search/trains?from=${ST_DA}&to=${ST_CGP}&date=${FUTURE_DATE}&sortBy=journeyDuration&sortOrder=asc&page=2&limit=1`
    );
    const page2Body = (await page2Res.json()) as {
      data: { items: { train: { trainNumber: string }; isOvernight: boolean }[] };
    };
    assert.equal(page2Body.data.items[0].train.trainNumber, '814');
    assert.equal(page2Body.data.items[0].isOvernight, true);
  });

  // 14. Missing schedule information handling (does not fabricate timings for unscheduled intermediate pairs)
  it('14. returns empty items when route matches but no schedule exists for exact station pair', async () => {
    mock.method(StationModel, 'findById', () =>
      stubQueryChain({ _id: ST_DA, name: 'St', nameBn: 'স্ট', code: 'ST', isActive: true })
    );
    mock.method(RouteModel, 'find', () =>
      stubQueryChain([
        {
          _id: RT_1,
          originStation: ST_DA,
          destinationStation: ST_CGP,
          intermediateStations: [{ station: ST_COM, sequence: 1 }],
        },
      ])
    );
    // No schedule exists for DA -> COM directly
    mock.method(ScheduleModel, 'find', () => stubQueryChain([]));

    const result = await searchService.searchTrains({
      from: ST_DA,
      to: ST_COM,
      date: FUTURE_DATE,
    });
    assert.equal(result.items.length, 0);
  });
});
