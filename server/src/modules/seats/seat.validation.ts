import { z } from 'zod';
import { SEAT_POSITIONS, SEAT_TYPES } from '../../constants/railway.js';
import {
  basePaginationQuerySchema,
  objectIdSchema,
} from '../../utils/validation.js';

const seatItemSchema = z.object({
  seatNumber: z
    .string()
    .trim()
    .min(1)
    .max(16)
    .transform((v) => v.toUpperCase()),
  seatType: z.enum(SEAT_TYPES),
  seatPosition: z.enum(SEAT_POSITIONS),
  isActive: z.boolean().optional().default(true),
});

export const bulkCreateSeatsSchema = z.object({
  body: z.object({
    coach: objectIdSchema,
    train: objectIdSchema.optional(),
    seats: z.array(seatItemSchema).min(1).max(120),
  }),
});

export const updateSeatSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      seatNumber: z
        .string()
        .trim()
        .min(1)
        .max(16)
        .transform((v) => v.toUpperCase())
        .optional(),
      seatType: z.enum(SEAT_TYPES).optional(),
      seatPosition: z.enum(SEAT_POSITIONS).optional(),
      isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

export const getSeatsByCoachSchema = z.object({
  params: z.object({
    coachId: objectIdSchema,
  }),
  query: basePaginationQuerySchema.omit({ search: true }).extend({
    limit: z.coerce.number().int().min(1).max(100).default(50),
  }),
});
