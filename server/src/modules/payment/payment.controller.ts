import type { Request, Response } from 'express';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { paymentService } from './payment.service.js';

function getPrimaryClientUrl(): string {
  return (
    env.CLIENT_URL.split(',')[0]?.trim().replace(/\/+$/, '') ||
    'http://localhost:3000'
  );
}

function wantsJson(req: Request): boolean {
  const accept = req.headers.accept ?? '';
  return accept.includes('application/json');
}

export const paymentController = {
  initiate: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) {
      throw new ApiError(401, 'Authentication required');
    }

    const result = await paymentService.initiatePayment({
      userId: req.user.id,
      userEmail: req.user.email,
      userName: req.user.name,
      bookingId: String(req.body.bookingId),
      idempotencyKey: req.body.idempotencyKey
        ? String(req.body.idempotencyKey)
        : undefined,
    });

    res
      .status(200)
      .json(new ApiResponse('Payment initiated successfully', result));
  }),

  sslcommerzSuccess: asyncHandler(async (req: Request, res: Response) => {
    const result = await paymentService.processValidatedPayment(req.body);

    if (wantsJson(req)) {
      res
        .status(200)
        .json(new ApiResponse('Payment validated successfully', result));
      return;
    }

    const clientUrl = getPrimaryClientUrl();
    const qs = new URLSearchParams({
      tranId: result.transactionId,
      bookingId: result.bookingId,
      outcome: result.outcome,
    });

    const targetPath =
      result.outcome === 'LATE_PAYMENT_NEEDS_REFUND'
        ? '/payment/pending'
        : '/payment/success';
    res.redirect(302, `${clientUrl}${targetPath}?${qs.toString()}`);
  }),

  sslcommerzFail: asyncHandler(async (req: Request, res: Response) => {
    const result = await paymentService.handleFailOrCancel(req.body, 'FAILED');

    if (wantsJson(req)) {
      res
        .status(200)
        .json(new ApiResponse('Payment failure recorded', result));
      return;
    }

    const clientUrl = getPrimaryClientUrl();
    const qs = new URLSearchParams({
      tranId: result.transactionId,
      bookingId: result.bookingId,
    });
    res.redirect(302, `${clientUrl}/payment/failed?${qs.toString()}`);
  }),

  sslcommerzCancel: asyncHandler(async (req: Request, res: Response) => {
    const result = await paymentService.handleFailOrCancel(
      req.body,
      'CANCELLED'
    );

    if (wantsJson(req)) {
      res
        .status(200)
        .json(new ApiResponse('Payment cancellation recorded', result));
      return;
    }

    const clientUrl = getPrimaryClientUrl();
    const qs = new URLSearchParams({
      tranId: result.transactionId,
      bookingId: result.bookingId,
    });
    res.redirect(302, `${clientUrl}/payment/cancelled?${qs.toString()}`);
  }),

  sslcommerzIpn: asyncHandler(async (req: Request, res: Response) => {
    const status = String(req.body.status ?? '').toUpperCase();
    if (status === 'FAILED') {
      const result = await paymentService.handleFailOrCancel(
        req.body,
        'FAILED'
      );
      res.status(200).json(new ApiResponse('IPN failure processed', result));
      return;
    }
    if (status === 'CANCELLED') {
      const result = await paymentService.handleFailOrCancel(
        req.body,
        'CANCELLED'
      );
      res
        .status(200)
        .json(new ApiResponse('IPN cancellation processed', result));
      return;
    }

    const result = await paymentService.processValidatedPayment(req.body);
    res.status(200).json(new ApiResponse('IPN processed successfully', result));
  }),

  listMyTransactions: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) {
      throw new ApiError(401, 'Authentication required');
    }
    const result = await paymentService.listMyTransactions(
      req.user.id,
      req.query
    );
    res
      .status(200)
      .json(new ApiResponse('Payment history retrieved successfully', result));
  }),

  getMyTransactionStatus: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) {
      throw new ApiError(401, 'Authentication required');
    }
    const tx = await paymentService.getMyTransactionStatus(
      String(req.params.transactionId),
      req.user.id
    );
    res
      .status(200)
      .json(new ApiResponse('Payment status retrieved successfully', tx));
  }),
};
