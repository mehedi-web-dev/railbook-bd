import { fromNodeHeaders } from 'better-auth/node';
import type { NextFunction, Request, Response } from 'express';
import { auth, type AuthSession } from '../config/auth.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthSession['user'];
    session?: AuthSession['session'];
  }
}

export const authenticate = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const sessionData = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!sessionData?.session || !sessionData?.user) {
      throw new ApiError(401, 'Authentication required');
    }

    const expiresAt = new Date(sessionData.session.expiresAt);
    if (Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date()) {
      throw new ApiError(401, 'Session has expired');
    }

    if (sessionData.user.banned) {
      throw new ApiError(403, 'Account is suspended');
    }

    req.user = sessionData.user;
    req.session = sessionData.session;
    next();
  }
);

export const authorizeAdmin = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    next(new ApiError(401, 'Authentication required'));
    return;
  }

  // Always verify role server-side from the Better Auth session user
  const roles = (req.user.role ?? '')
    .split(',')
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);

  if (!roles.includes('admin')) {
    next(new ApiError(403, 'Admin access required'));
    return;
  }

  next();
};
