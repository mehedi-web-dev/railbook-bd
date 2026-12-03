import { z } from 'zod';
import { AUDIT_ACTIONS } from '../audit-logs/auditLog.model.js';
import { BOOKING_STATUSES, PAYMENT_STATUSES } from '../bookings/booking.model.js';
import { TRANSACTION_STATUSES } from '../payment/payment.model.js';
import { basePaginationQuerySchema } from '../../utils/validation.js';

export const adminBookingsQuerySchema = z.object({
  query: basePaginationQuerySchema.omit({ isActive: true }).extend({
    bookingStatus: z.enum(BOOKING_STATUSES).optional(),
    paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
    journeyDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  }),
});

export const adminPaymentsQuerySchema = z.object({
  query: basePaginationQuerySchema.omit({ isActive: true }).extend({
    paymentStatus: z.enum(TRANSACTION_STATUSES).optional(),
    gateway: z.enum(['SSLCOMMERZ']).optional(),
  }),
});

export const reconcilePaymentSchema = z.object({
  params: z.object({
    transactionId: z.string().trim().min(4).max(80),
  }),
  body: z.object({
    decision: z.enum([
      'MANUAL_REFUND_INITIATED',
      'MANUAL_REFUND_COMPLETED',
      'RESOLVED_NO_REFUND',
    ]),
    note: z.string().trim().min(3).max(500),
  }),
});

export const adminUsersQuerySchema = z.object({
  query: basePaginationQuerySchema.omit({ isActive: true }),
});

export const adminAuditLogsQuerySchema = z.object({
  query: basePaginationQuerySchema.omit({ search: true, isActive: true }).extend({
    targetEntity: z.string().trim().max(60).optional(),
    action: z.enum(AUDIT_ACTIONS).optional(),
  }),
});
