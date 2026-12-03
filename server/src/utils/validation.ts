import { z } from 'zod';
import { OBJECT_ID_REGEX, TIME_24H_REGEX } from '../constants/railway.js';

export const objectIdSchema = z
  .string()
  .trim()
  .regex(OBJECT_ID_REGEX, 'Invalid MongoDB ObjectId');

export const time24hSchema = z
  .string()
  .trim()
  .regex(TIME_24H_REGEX, 'Time must be in 24-hour HH:mm format');

export const basePaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  sortBy: z.string().trim().max(50).optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  isActive: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
});

export const idParamSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
});
