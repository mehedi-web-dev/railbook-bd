import { z } from 'zod';
import { COACH_CLASSES } from '../../constants/railway.js';
import {
  basePaginationQuerySchema,
  objectIdSchema,
} from '../../utils/validation.js';

const seatLayoutSchema = z
  .object({
    rows: z.number().int().min(1).max(40),
    columns: z.number().int().min(1).max(10),
    aisleAfterColumn: z.number().int().min(1).max(9).optional(),
  })
  .refine(
    (layout) =>
      layout.aisleAfterColumn === undefined ||
      layout.aisleAfterColumn < layout.columns,
    {
      message: 'aisleAfterColumn must be less than columns',
      path: ['aisleAfterColumn'],
    }
  );

export const createCoachSchema = z.object({
  body: z
    .object({
      train: objectIdSchema,
      coachCode: z
        .string()
        .trim()
        .min(1)
        .max(12)
        .transform((v) => v.toUpperCase()),
      coachClass: z.enum(COACH_CLASSES),
      totalSeats: z.number().int().min(1).max(120),
      seatLayout: seatLayoutSchema,
      isActive: z.boolean().optional().default(true),
    })
    .refine(
      (data) =>
        data.seatLayout.rows * data.seatLayout.columns >= data.totalSeats,
      {
        message: 'seatLayout capacity (rows * columns) must be >= totalSeats',
        path: ['totalSeats'],
      }
    ),
});

export const updateCoachSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      coachCode: z
        .string()
        .trim()
        .min(1)
        .max(12)
        .transform((v) => v.toUpperCase())
        .optional(),
      coachClass: z.enum(COACH_CLASSES).optional(),
      totalSeats: z.number().int().min(1).max(120).optional(),
      seatLayout: seatLayoutSchema.optional(),
      isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

export const getCoachesByTrainSchema = z.object({
  params: z.object({
    trainId: objectIdSchema,
  }),
  query: basePaginationQuerySchema.omit({ search: true }),
});
