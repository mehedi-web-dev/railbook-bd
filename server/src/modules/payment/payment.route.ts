import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { ApiError } from '../../utils/ApiError.js';
import { paymentController } from './payment.controller.js';
import {
  initiatePaymentSchema,
  listPaymentsSchema,
  sslcommerzCallbackSchema,
  transactionIdParamSchema,
} from './payment.validation.js';

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function paymentRateLimit(maxRequests = 30, windowMs = 60_000) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const key = `${req.ip ?? 'unknown'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      next(new ApiError(429, 'Too many payment requests. Please slow down.'));
      return;
    }
    bucket.count += 1;
    next();
  };
}

const router = Router();

// Authenticated passenger payment APIs
router.post(
  '/initiate',
  paymentRateLimit(20, 60_000),
  authenticate,
  validate(initiatePaymentSchema),
  paymentController.initiate
);
router.get(
  '/my',
  authenticate,
  validate(listPaymentsSchema),
  paymentController.listMyTransactions
);
router.get(
  '/status/:transactionId',
  authenticate,
  validate(transactionIdParamSchema),
  paymentController.getMyTransactionStatus
);

// SSLCommerz server-to-server & browser callback endpoints
router.post(
  '/sslcommerz/success',
  paymentRateLimit(60, 60_000),
  validate(sslcommerzCallbackSchema),
  paymentController.sslcommerzSuccess
);
router.post(
  '/sslcommerz/fail',
  paymentRateLimit(60, 60_000),
  validate(sslcommerzCallbackSchema),
  paymentController.sslcommerzFail
);
router.post(
  '/sslcommerz/cancel',
  paymentRateLimit(60, 60_000),
  validate(sslcommerzCallbackSchema),
  paymentController.sslcommerzCancel
);
router.post(
  '/sslcommerz/ipn',
  paymentRateLimit(60, 60_000),
  validate(sslcommerzCallbackSchema),
  paymentController.sslcommerzIpn
);

export default router;
