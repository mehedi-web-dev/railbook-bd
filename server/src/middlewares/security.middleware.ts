import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

function hasUnsafeOperatorKey(value: unknown, depth = 0): boolean {
  if (depth > 8 || value === null || typeof value !== 'object') {
    return false;
  }
  if (Array.isArray(value)) {
    return value.some((item) => hasUnsafeOperatorKey(item, depth + 1));
  }
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    if (key.startsWith('$') || key.includes('[$') || key.includes('\0')) {
      return true;
    }
    if (hasUnsafeOperatorKey(nested, depth + 1)) {
      return true;
    }
  }
  return false;
}

function stripUnsafeKeysInPlace(value: unknown, depth = 0): void {
  if (depth > 8 || value === null || typeof value !== 'object') {
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      stripUnsafeKeysInPlace(item, depth + 1);
    }
    return;
  }
  const obj = value as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.') || key.includes('\0')) {
      delete obj[key];
    } else {
      stripUnsafeKeysInPlace(obj[key], depth + 1);
    }
  }
}

/**
 * Express 5-safe NoSQL injection defense:
 * - Rejects `$`-prefixed keys or null bytes in `req.query` / `req.params`
 * - Strips `$`-prefixed or dotted keys from `req.body` in place
 */
export function nosqlSanitize(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (hasUnsafeOperatorKey(req.query) || hasUnsafeOperatorKey(req.params)) {
    next(new ApiError(400, 'Invalid query parameter'));
    return;
  }
  if (req.body && typeof req.body === 'object') {
    stripUnsafeKeysInPlace(req.body);
  }
  next();
}

/**
 * Structured JSON request logger with correlation ID and query token redaction.
 */
export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const incomingId = req.headers['x-request-id'];
  const requestId =
    typeof incomingId === 'string' && incomingId.trim().length > 0
      ? incomingId.trim().slice(0, 64)
      : crypto.randomUUID();

  res.setHeader('X-Request-Id', requestId);
  const startNs = process.hrtime.bigint();

  res.on('finish', () => {
    if (env.NODE_ENV === 'test') return;
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
    const safePath = req.originalUrl.split('?')[0];
    const severity =
      res.statusCode >= 500 ? 'ERROR' : res.statusCode >= 400 ? 'WARN' : 'INFO';

    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        severity,
        requestId,
        method: req.method,
        path: safePath,
        statusCode: res.statusCode,
        durationMs: Number(durationMs.toFixed(2)),
      })
    );
  });

  next();
}

export function createRateLimiter(options: {
  maxRequests: number;
  windowMs: number;
  message: string;
}) {
  const buckets = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, _res: Response, next: NextFunction): void => {
    const key = `${req.ip ?? 'unknown'}:${req.baseUrl}`;
    const now = Date.now();
    const bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }

    if (bucket.count >= options.maxRequests) {
      next(new ApiError(429, options.message));
      return;
    }

    bucket.count += 1;
    next();
  };
}
