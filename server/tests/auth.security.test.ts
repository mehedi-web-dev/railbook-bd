import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it, mock } from 'node:test';

// Provide safe test defaults before importing app/config modules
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

let server: Server;
let baseUrl = '';

describe('RailBook BD — Better Auth Security & Middleware Tests', () => {
  before(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address();
        if (address && typeof address === 'object') {
          baseUrl = `http://127.0.0.1:${address.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    mock.restoreAll();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  });

  it('returns 200 on GET /api/v1/health with CORS headers for trusted origin', async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { Origin: 'http://localhost:3000' },
    });
    const body = (await res.json()) as {
      success: boolean;
      message: string;
      data: { status: string };
    };

    assert.equal(res.status, 200);
    assert.equal(
      res.headers.get('access-control-allow-origin'),
      'http://localhost:3000'
    );
    assert.equal(res.headers.get('access-control-allow-credentials'), 'true');
    assert.equal(body.success, true);
    assert.equal(body.data.status, 'healthy');
  });

  it('blocks untrusted origins via CORS with 403', async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { Origin: 'http://evil.example.com' },
    });
    const body = (await res.json()) as { success: boolean; message: string };

    assert.equal(res.status, 403);
    assert.equal(body.success, false);
  });

  it('returns 503 on GET /api/v1/health/database when MongoDB is disconnected', async () => {
    const res = await fetch(`${baseUrl}/api/v1/health/database`);
    const body = (await res.json()) as { success: boolean };

    assert.equal(res.status, 503);
    assert.equal(body.success, false);
  });

  it('rejects unauthenticated requests to protected route /api/v1/auth/me with 401', async () => {
    const restore = mock.method(auth.api, 'getSession', async () => null);
    try {
      const res = await fetch(`${baseUrl}/api/v1/auth/me`);
      const body = (await res.json()) as { success: boolean; message: string };

      assert.equal(res.status, 401);
      assert.equal(body.success, false);
      assert.equal(body.message, 'Authentication required');
    } finally {
      restore.mock.restore();
    }
  });

  it('rejects expired sessions on protected routes with 401', async () => {
    const restore = mock.method(auth.api, 'getSession', async () => ({
      session: {
        id: 'sess-expired',
        userId: 'user-1',
        token: 'tok-expired',
        expiresAt: new Date(Date.now() - 60_000),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      user: {
        id: 'user-1',
        email: 'passenger@railbook.bd',
        name: 'Passenger',
        emailVerified: false,
        role: 'user',
        banned: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    }));

    try {
      const res = await fetch(`${baseUrl}/api/v1/auth/me`);
      const body = (await res.json()) as { success: boolean; message: string };

      assert.equal(res.status, 401);
      assert.equal(body.success, false);
      assert.equal(body.message, 'Session has expired');
    } finally {
      restore.mock.restore();
    }
  });

  it('allows authenticated normal user on /api/v1/auth/me but rejects on /api/v1/auth/admin-check (403)', async () => {
    const restore = mock.method(auth.api, 'getSession', async () => ({
      session: {
        id: 'sess-valid',
        userId: 'user-1',
        token: 'tok-valid',
        expiresAt: new Date(Date.now() + 3_600_000),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      user: {
        id: 'user-1',
        email: 'passenger@railbook.bd',
        name: 'Passenger',
        emailVerified: false,
        role: 'user',
        banned: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    }));

    try {
      const meRes = await fetch(`${baseUrl}/api/v1/auth/me`);
      assert.equal(meRes.status, 200);

      // Even if client sends spoofed role headers, server-side role check must reject
      const adminRes = await fetch(`${baseUrl}/api/v1/auth/admin-check`, {
        headers: { 'x-user-role': 'admin' },
      });
      const adminBody = (await adminRes.json()) as {
        success: boolean;
        message: string;
      };

      assert.equal(adminRes.status, 403);
      assert.equal(adminBody.success, false);
      assert.equal(adminBody.message, 'Admin access required');
    } finally {
      restore.mock.restore();
    }
  });

  it('allows authenticated admin user on /api/v1/auth/admin-check (200)', async () => {
    const restore = mock.method(auth.api, 'getSession', async () => ({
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
        name: 'Admin',
        emailVerified: true,
        role: 'admin',
        banned: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    }));

    try {
      const res = await fetch(`${baseUrl}/api/v1/auth/admin-check`);
      const body = (await res.json()) as {
        success: boolean;
        data: { role: string };
      };

      assert.equal(res.status, 200);
      assert.equal(body.success, true);
      assert.equal(body.data.role, 'admin');
    } finally {
      restore.mock.restore();
    }
  });

  it('rejects banned user accounts on protected routes with 403', async () => {
    const restore = mock.method(auth.api, 'getSession', async () => ({
      session: {
        id: 'sess-banned',
        userId: 'user-banned',
        token: 'tok-banned',
        expiresAt: new Date(Date.now() + 3_600_000),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      user: {
        id: 'user-banned',
        email: 'banned@railbook.bd',
        name: 'Banned User',
        emailVerified: false,
        role: 'user',
        banned: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    }));

    try {
      const res = await fetch(`${baseUrl}/api/v1/auth/me`);
      const body = (await res.json()) as { success: boolean; message: string };

      assert.equal(res.status, 403);
      assert.equal(body.success, false);
      assert.equal(body.message, 'Account is suspended');
    } finally {
      restore.mock.restore();
    }
  });

  it('rejects unknown routes with 404 JSON error response', async () => {
    const res = await fetch(`${baseUrl}/api/v1/nonexistent`);
    const body = (await res.json()) as {
      success: boolean;
      message: string;
      errors: unknown[];
    };

    assert.equal(res.status, 404);
    assert.equal(body.success, false);
    assert.ok(Array.isArray(body.errors));
  });

  it('configures HTTP-only cookies, rate limiting, and email/password auth', () => {
    const attrs = auth.options.advanced?.defaultCookieAttributes;
    assert.equal(attrs?.httpOnly, true);
    assert.equal(auth.options.basePath, '/api/auth');
    assert.equal(auth.options.emailAndPassword?.enabled, true);
    assert.equal(auth.options.rateLimit?.enabled, true);
    assert.ok(Array.isArray(auth.options.plugins));
    assert.equal(auth.options.plugins.length, 1);
  });
});
