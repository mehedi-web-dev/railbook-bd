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
const { validateEnv } = await import('../src/config/env.js');
const { createRateLimiter, nosqlSanitize } = await import(
  '../src/middlewares/security.middleware.js'
);
const { StationModel } = await import('../src/modules/stations/station.model.js');
const { TrainModel } = await import('../src/modules/trains/train.model.js');
const { RouteModel } = await import('../src/modules/routes/route.model.js');
const { renderNotificationEmail } = await import(
  '../src/modules/notifications/email.templates.js'
);

let server: Server;
let baseUrl = '';

function mockSession(userId = 'user-1', role = 'user') {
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

describe('Phase 11 — Security Hardening, Env Validation & Import Audit Tests', () => {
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

  it('1. rejects localhost URLs and missing SSLCommerz credentials in production env validation', () => {
    const res = validateEnv({
      NODE_ENV: 'production',
      CLIENT_URL: 'http://localhost:3000',
      BETTER_AUTH_URL: 'http://localhost:5000',
      BETTER_AUTH_SECRET: 'a'.repeat(32),
      MONGODB_URI: 'mongodb+srv://cluster.example.com/db',
      SSLCOMMERZ_MODE: 'production',
    });

    assert.equal(res.success, false);
    if (!res.success) {
      const fields = res.error.issues.map((i) => i.path.join('.'));
      assert.ok(fields.includes('CLIENT_URL'));
      assert.ok(fields.includes('BETTER_AUTH_URL'));
      assert.ok(fields.includes('SSLCOMMERZ_STORE_ID'));
      assert.ok(fields.includes('SSLCOMMERZ_STORE_PASSWORD'));
    }
  });

  it('2. accepts valid production env configuration', () => {
    const res = validateEnv({
      NODE_ENV: 'production',
      CLIENT_URL: 'https://railbook.example.com',
      BETTER_AUTH_URL: 'https://api.railbook.example.com',
      BETTER_AUTH_SECRET: 'a'.repeat(32),
      MONGODB_URI: 'mongodb+srv://cluster.example.com/db',
      SSLCOMMERZ_MODE: 'sandbox',
    });
    assert.equal(res.success, true);
  });

  it('3. attaches X-Request-Id header and returns safe readiness status without secrets', async () => {
    const res = await fetch(`${baseUrl}/api/v1/health/ready`);
    assert.ok(res.headers.get('x-request-id'));
    assert.equal(res.status, 503); // DB is not connected in mocked test runner
    const body = (await res.json()) as {
      data: {
        status: string;
        services: Record<string, unknown>;
      };
    };
    assert.equal(body.data.status, 'degraded');
    assert.equal('SSLCOMMERZ_STORE_PASSWORD' in body.data.services, false);
    assert.equal('MONGODB_URI' in body.data, false);
  });

  it('4. blocks NoSQL operator injection in query parameters with 400', async () => {
    const res = await fetch(`${baseUrl}/api/v1/stations?code[$ne]=DA`);
    assert.equal(res.status, 400);
    const body = (await res.json()) as { success: boolean; message: string };
    assert.equal(body.success, false);
    assert.match(body.message, /Invalid query parameter/i);
  });

  it('5. strips $-prefixed and dotted keys from req.body in nosqlSanitize', () => {
    const req = {
      query: {},
      params: {},
      body: {
        name: 'Dhaka',
        $where: 'malicious()',
        'nested.field': 'bad',
        nested: { $gt: '', ok: 1 },
      },
    } as never;

    let nextErr: unknown;
    nosqlSanitize(req, {} as never, (err?: unknown) => {
      nextErr = err;
    });

    assert.equal(nextErr, undefined);
    const body = (req as { body: Record<string, unknown> }).body;
    assert.equal(body.name, 'Dhaka');
    assert.equal('$where' in body, false);
    assert.equal('nested.field' in body, false);
    assert.deepEqual(body.nested, { ok: 1 });
  });

  it('6. enforces rate limiting cleanly when request threshold is exceeded', () => {
    const limiter = createRateLimiter({
      maxRequests: 2,
      windowMs: 60_000,
      message: 'Rate limit hit',
    });

    const req = { ip: '10.0.0.1', baseUrl: '/api/v1' } as never;
    const errors: unknown[] = [];

    limiter(req, {} as never, (e?: unknown) => errors.push(e));
    limiter(req, {} as never, (e?: unknown) => errors.push(e));
    limiter(req, {} as never, (e?: unknown) => errors.push(e));

    assert.equal(errors[0], undefined);
    assert.equal(errors[1], undefined);
    assert.ok(errors[2] instanceof Error);
    assert.match((errors[2] as Error).message, /Rate limit hit/);
  });

  it('7. restricts admin data import endpoints to authenticated admin users', async () => {
    mock.method(auth.api, 'getSession', async () => null);
    const unauth = await fetch(`${baseUrl}/api/v1/admin/import/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(unauth.status, 401);

    mock.restoreAll();
    mockSession('user-1', 'user');
    const nonAdmin = await fetch(`${baseUrl}/api/v1/admin/import/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(nonAdmin.status, 403);
  });

  it('8. admin import preview detects duplicate station codes and prevents silent overwrite on apply', async () => {
    mockSession('admin-1', 'admin');
    mock.method(StationModel, 'find', () => ({
      lean: async () => [{ code: 'DA' }],
    }));
    mock.method(TrainModel, 'find', () => ({
      lean: async () => [],
    }));
    mock.method(RouteModel, 'find', () => ({
      lean: async () => [],
    }));

    const payload = {
      provenance: {
        sourceName: 'Bangladesh Railway Circular',
        sourceReference: 'BR-2026-01',
        verificationDate: '2026-12-01',
        verifiedBy: 'admin-1',
        effectiveDate: '2026-12-10',
        dataStatus: 'official_verified',
      },
      allowOverwrite: false,
      stations: [
        {
          code: 'DA',
          name: 'Dhaka',
          nameBn: 'ঢাকা',
          division: 'Dhaka',
          district: 'Dhaka',
          address: 'Kamalapur',
        },
      ],
      trains: [],
      routes: [],
      schedules: [],
    };

    const previewRes = await fetch(`${baseUrl}/api/v1/admin/import/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    assert.equal(previewRes.status, 200);
    const previewBody = (await previewRes.json()) as {
      data: {
        canApply: boolean;
        requiresOverwriteApproval: boolean;
        duplicates: { stationCodes: string[] };
      };
    };
    assert.equal(previewBody.data.canApply, false);
    assert.equal(previewBody.data.requiresOverwriteApproval, true);
    assert.deepEqual(previewBody.data.duplicates.stationCodes, ['DA']);

    const applyRes = await fetch(`${baseUrl}/api/v1/admin/import/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    assert.equal(applyRes.status, 409);
  });

  it('9. never leaks stack traces in unhandled 404/error JSON responses', async () => {
    const res = await fetch(`${baseUrl}/api/v1/does-not-exist`);
    assert.equal(res.status, 404);
    const body = (await res.json()) as Record<string, unknown>;
    assert.equal('stack' in body, false);
    assert.equal(body.success, false);
  });

  it('10. escapes HTML special characters in notification email templates', () => {
    const rendered = renderNotificationEmail('BOOKING_CREATED', 'en', {
      passengerName: '<script>alert("xss")</script>',
      bookingReference: 'RB-1',
      journeyDate: '2026-12-20',
    });
    assert.equal(rendered.html.includes('<script>'), false);
    assert.ok(rendered.html.includes('&lt;script&gt;'));
  });
});
