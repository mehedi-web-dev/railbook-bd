import { z } from 'zod';
import {
  basePaginationQuerySchema,
  objectIdSchema,
} from '../../utils/validation.js';

export const initiatePaymentSchema = z.object({
  body: z.object({
    bookingId: objectIdSchema,
    idempotencyKey: z.string().trim().min(4).max(80).optional(),
  }),
});

export const sslcommerzCallbackSchema = z.object({
  body: z.object({
    tran_id: z.string().trim().min(1, 'tran_id is required'),
    val_id: z.string().trim().optional(),
    status: z.string().trim().optional(),
    amount: z.union([z.string(), z.number()]).optional(),
    currency: z.string().trim().optional(),
    store_id: z.string().trim().optional(),
    error: z.string().trim().optional(),
  }),
});

export const transactionIdParamSchema = z.object({
  params: z.object({
    transactionId: z.string().trim().min(4).max(80),
  }),
});

export const listPaymentsSchema = z.object({
  query: basePaginationQuerySchema.omit({ search: true, isActive: true }),
});
