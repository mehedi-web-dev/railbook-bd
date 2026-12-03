import { z } from 'zod';
import {
  basePaginationQuerySchema,
  objectIdSchema,
} from '../../utils/validation.js';

const coordinatesSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const createStationSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120),
    nameBn: z.string().trim().min(2).max(120),
    code: z
      .string()
      .trim()
      .min(2)
      .max(12)
      .transform((v) => v.toUpperCase()),
    division: z.string().trim().min(2).max(80),
    district: z.string().trim().min(2).max(80),
    address: z.string().trim().min(2).max(250),
    coordinates: coordinatesSchema.optional(),
    isActive: z.boolean().optional().default(true),
  }),
});

export const updateStationSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      name: z.string().trim().min(2).max(120).optional(),
      nameBn: z.string().trim().min(2).max(120).optional(),
      code: z
        .string()
        .trim()
        .min(2)
        .max(12)
        .transform((v) => v.toUpperCase())
        .optional(),
      division: z.string().trim().min(2).max(80).optional(),
      district: z.string().trim().min(2).max(80).optional(),
      address: z.string().trim().min(2).max(250).optional(),
      coordinates: coordinatesSchema.optional(),
      isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

export const listStationsSchema = z.object({
  query: basePaginationQuerySchema.extend({
    division: z.string().trim().max(80).optional(),
  }),
});

export const searchStationsSchema = z.object({
  query: z.object({
    q: z.string().trim().min(1, 'Search query is required').max(100),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
});
