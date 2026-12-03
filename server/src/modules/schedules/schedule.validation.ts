import { z } from 'zod';
import { DATA_SOURCES, OPERATING_DAYS } from '../../constants/railway.js';
import {
  basePaginationQuerySchema,
  objectIdSchema,
  time24hSchema,
} from '../../utils/validation.js';

export const createScheduleSchema = z.object({
  body: z
    .object({
      train: objectIdSchema,
      route: objectIdSchema,
      departureStation: objectIdSchema,
      arrivalStation: objectIdSchema,
      departureTime: time24hSchema,
      arrivalTime: time24hSchema,
      journeyDuration: z.number().int().positive(),
      operatingDays: z.array(z.enum(OPERATING_DAYS)).min(1),
      effectiveFrom: z.coerce.date(),
      effectiveUntil: z.coerce.date().nullable().optional().default(null),
      isActive: z.boolean().optional().default(true),
      dataSource: z.enum(DATA_SOURCES).optional().default('demo'),
      lastVerifiedAt: z.coerce.date().nullable().optional().default(null),
    })
    .refine((data) => data.departureStation !== data.arrivalStation, {
      message: 'Departure and arrival stations cannot be the same',
      path: ['arrivalStation'],
    })
    .refine(
      (data) =>
        !data.effectiveUntil || data.effectiveUntil >= data.effectiveFrom,
      {
        message: 'effectiveUntil must be on or after effectiveFrom',
        path: ['effectiveUntil'],
      }
    ),
});

export const updateScheduleSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      train: objectIdSchema.optional(),
      route: objectIdSchema.optional(),
      departureStation: objectIdSchema.optional(),
      arrivalStation: objectIdSchema.optional(),
      departureTime: time24hSchema.optional(),
      arrivalTime: time24hSchema.optional(),
      journeyDuration: z.number().int().positive().optional(),
      operatingDays: z.array(z.enum(OPERATING_DAYS)).min(1).optional(),
      effectiveFrom: z.coerce.date().optional(),
      effectiveUntil: z.coerce.date().nullable().optional(),
      isActive: z.boolean().optional(),
      dataSource: z.enum(DATA_SOURCES).optional(),
      lastVerifiedAt: z.coerce.date().nullable().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

export const listSchedulesSchema = z.object({
  query: basePaginationQuerySchema.extend({
    train: objectIdSchema.optional(),
    route: objectIdSchema.optional(),
    departureStation: objectIdSchema.optional(),
    arrivalStation: objectIdSchema.optional(),
    day: z.enum(OPERATING_DAYS).optional(),
  }),
});
