import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { ApiError } from '../../utils/ApiError.js';
import { ticketController } from './ticket.controller.js';
import {
  listMyTicketsSchema,
  ticketReferenceParamSchema,
  verifyTicketPublicSchema,
} from './ticket.validation.js';

const verifyRateBuckets = new Map<
  string,
  { count: number; resetAt: number }
>();

function verifyRateLimit(maxRequests = 40, windowMs = 60_000) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const key = `${req.ip ?? 'unknown'}:ticket-verify`;
    const now = Date.now();
    const bucket = verifyRateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      verifyRateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      next(
        new ApiError(
          429,
          'Too many verification requests. Please try again shortly.'
        )
      );
      return;
    }
    bucket.count += 1;
    next();
  };
}

const router = Router();

// Public ticket verification endpoint (rate-limited, zero PII)
router.get(
  '/verify/:ticketReference',
  verifyRateLimit(40, 60_000),
  validate(verifyTicketPublicSchema),
  ticketController.verifyPublic
);

// Authenticated passenger ticket endpoints
router.get(
  '/my',
  authenticate,
  validate(listMyTicketsSchema),
  ticketController.listMyTickets
);

router.get(
  '/:ticketReference/pdf',
  authenticate,
  validate(ticketReferenceParamSchema),
  ticketController.downloadTicketPdf
);

router.get(
  '/:ticketReference',
  authenticate,
  validate(ticketReferenceParamSchema),
  ticketController.getMyTicket
);

export default router;
