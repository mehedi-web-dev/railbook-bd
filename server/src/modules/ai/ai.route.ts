import { fromNodeHeaders } from 'better-auth/node';
import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';
import { auth } from '../../config/auth.js';
import { createRateLimiter } from '../../middlewares/security.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { aiController } from './ai.controller.js';
import { aiChatSchema } from './ai.validation.js';

async function optionalAuthenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const sessionData = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (sessionData?.session && sessionData?.user && !sessionData.user.banned) {
      const expiresAt = new Date(sessionData.session.expiresAt);
      if (!Number.isNaN(expiresAt.getTime()) && expiresAt > new Date()) {
        req.user = sessionData.user;
        req.session = sessionData.session;
      }
    }
  } catch {
    // Public AI queries proceed without session; personal tools enforce req.user?.id
  }
  next();
}

const aiRateLimiter = createRateLimiter({
  maxRequests: 20,
  windowMs: 60_000,
  message: 'Too many AI chat requests. Please wait a minute and try again.',
});

const router = Router();

router.post(
  '/chat',
  aiRateLimiter,
  optionalAuthenticate,
  validate(aiChatSchema),
  aiController.chat
);

export default router;
