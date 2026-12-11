import { z } from 'zod';
import {
  COACH_CLASSES,
  DATA_SOURCES,
  TRAIN_TYPES,
} from '../../constants/railway.js';
import { basePaginationQuerySchema, objectIdSchema } from '../../utils/validation.js';
import { FARE_STATUSES } from './fare.model.js';

const fareBaseSchema = z.object({
  originStation: objectIdSchema,
  destinationStation: objectIdSchema,
  train: objectIdSchema.nullable().optional(),
  trainType: z.enum(TRAIN_TYPES).nullable().optional(),
  coachClass: z.enum(COACH_CLASSES),
  baseFare: z.coerce.number().positive('Base fare must be greater than 0'),
  vat: z.coerce.number().min(0).default(0),
  serviceCharge: z.coerce.number().min(0).default(0),
  effectiveFrom: z.coerce.date(),
  effectiveUntil: z.coerce.date().nullable().optional(),
  sourceDocumentTitle: z
    .string()
    .trim()
    .min(3, 'Source document title is required')
    .max(200),
  sourceUrl: z.string().trim().url('Valid source URL is required').max(500),
  sourcePublicationDate: z.string().trim().max(40).nullable().optional(),
  retrievedDate: z.string().trim().min(4, 'Retrieved date is required').max(40),
  dataSource: z.enum(DATA_SOURCES).default('official_verified'),
});

export const createFareSchema = z.object({
  body: fareBaseSchema
    .refine((d) => d.originStation !== d.destinationStation, {
      message: 'Origin and destination stations cannot be the same',
      path: ['destinationStation'],
    })
    .refine(
      (d) => !d.effectiveUntil || d.effectiveUntil > d.effectiveFrom,
      {
        message: 'Effective end date must be after effective start date',
        path: ['effectiveUntil'],
      }
    ),
});

export const updateDraftFareSchema = z.object({
  params: z.object({ id: objectIdSchema }),
  body: fareBaseSchema
    .partial()
    .refine(
      (d) =>
        !d.originStation ||
        !d.destinationStation ||
        d.originStation !== d.destinationStation,
      {
        message: 'Origin and destination stations cannot be the same',
        path: ['destinationStation'],
      }
    )
    .refine(
      (d) =>
        !d.effectiveFrom ||
        !d.effectiveUntil ||
        d.effectiveUntil > d.effectiveFrom,
      {
        message: 'Effective end date must be after effective start date',
        path: ['effectiveUntil'],
      }
    ),
});

export const listFaresQuerySchema = z.object({
  query: basePaginationQuerySchema.extend({
    search: z.string().trim().max(100).optional(),
    verificationStatus: z.enum(FARE_STATUSES).optional(),
    coachClass: z.enum(COACH_CLASSES).optional(),
  }),
});

export const rejectFareSchema = z.object({
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    reason: z
      .string()
      .trim()
      .min(5, 'Rejection reason must be at least 5 characters')
      .max(500),
  }),
});
