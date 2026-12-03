import { z } from 'zod';
import {
  basePaginationQuerySchema,
  objectIdSchema,
} from '../../utils/validation.js';

const intermediateStationInputSchema = z.object({
  station: objectIdSchema,
  sequence: z.number().int().min(1),
  distanceFromOriginKm: z.number().min(0).optional(),
});

export const createRouteSchema = z.object({
  body: z
    .object({
      train: objectIdSchema,
      originStation: objectIdSchema,
      destinationStation: objectIdSchema,
      intermediateStations: z
        .array(intermediateStationInputSchema)
        .optional()
        .default([]),
      distance: z.number().positive(),
      estimatedDuration: z.number().int().positive(),
      routeCode: z
        .string()
        .trim()
        .min(2)
        .max(30)
        .transform((v) => v.toUpperCase()),
      isActive: z.boolean().optional().default(true),
    })
    .refine((data) => data.originStation !== data.destinationStation, {
      message: 'Origin station and destination station cannot be the same',
      path: ['destinationStation'],
    }),
});

export const updateRouteSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      train: objectIdSchema.optional(),
      originStation: objectIdSchema.optional(),
      destinationStation: objectIdSchema.optional(),
      intermediateStations: z.array(intermediateStationInputSchema).optional(),
      distance: z.number().positive().optional(),
      estimatedDuration: z.number().int().positive().optional(),
      routeCode: z
        .string()
        .trim()
        .min(2)
        .max(30)
        .transform((v) => v.toUpperCase())
        .optional(),
      isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

export const listRoutesSchema = z.object({
  query: basePaginationQuerySchema.extend({
    train: objectIdSchema.optional(),
    originStation: objectIdSchema.optional(),
    destinationStation: objectIdSchema.optional(),
  }),
});
