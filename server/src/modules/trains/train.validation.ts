import { z } from 'zod';
import {
  COACH_CLASSES,
  DATA_SOURCES,
  OPERATING_DAYS,
  TRAIN_TYPES,
} from '../../constants/railway.js';
import {
  basePaginationQuerySchema,
  objectIdSchema,
} from '../../utils/validation.js';

export const createTrainSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120),
    nameBn: z.string().trim().min(2).max(120),
    trainNumber: z
      .string()
      .trim()
      .min(1)
      .max(20)
      .transform((v) => v.toUpperCase()),
    trainType: z.enum(TRAIN_TYPES),
    description: z.string().trim().max(500).optional(),
    coachClasses: z.array(z.enum(COACH_CLASSES)).min(1),
    operatingDays: z.array(z.enum(OPERATING_DAYS)).min(1),
    isActive: z.boolean().optional().default(true),
    dataSource: z.enum(DATA_SOURCES).optional().default('demo'),
    lastVerifiedAt: z.coerce.date().nullable().optional().default(null),
  }),
});

export const updateTrainSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      name: z.string().trim().min(2).max(120).optional(),
      nameBn: z.string().trim().min(2).max(120).optional(),
      trainNumber: z
        .string()
        .trim()
        .min(1)
        .max(20)
        .transform((v) => v.toUpperCase())
        .optional(),
      trainType: z.enum(TRAIN_TYPES).optional(),
      description: z.string().trim().max(500).optional(),
      coachClasses: z.array(z.enum(COACH_CLASSES)).min(1).optional(),
      operatingDays: z.array(z.enum(OPERATING_DAYS)).min(1).optional(),
      isActive: z.boolean().optional(),
      dataSource: z.enum(DATA_SOURCES).optional(),
      lastVerifiedAt: z.coerce.date().nullable().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

export const listTrainsSchema = z.object({
  query: basePaginationQuerySchema.extend({
    trainType: z.enum(TRAIN_TYPES).optional(),
    coachClass: z.enum(COACH_CLASSES).optional(),
    dataSource: z.enum(DATA_SOURCES).optional(),
  }),
});

export const searchTrainsSchema = z.object({
  query: z.object({
    q: z.string().trim().min(1, 'Search query is required').max(100),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
});
