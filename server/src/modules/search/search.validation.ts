import { z } from 'zod';
import { COACH_CLASSES, TRAIN_TYPES } from '../../constants/railway.js';
import { isPastDhakaDate, isValidCalendarDate } from '../../utils/date.js';
import { objectIdSchema } from '../../utils/validation.js';

export const searchTrainsQuerySchema = z.object({
  query: z
    .object({
      from: objectIdSchema,
      to: objectIdSchema,
      date: z
        .string()
        .trim()
        .refine(isValidCalendarDate, 'Date must be a valid YYYY-MM-DD calendar date')
        .refine(
          (val) => !isPastDhakaDate(val),
          'Journey date cannot be in the past (Asia/Dhaka)'
        ),
      passengers: z.coerce.number().int().min(1).max(4).default(1),
      trainType: z.enum(TRAIN_TYPES).optional(),
      coachClass: z.enum(COACH_CLASSES).optional(),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      sortBy: z
        .enum(['departureTime', 'arrivalTime', 'journeyDuration'])
        .default('departureTime'),
      sortOrder: z.enum(['asc', 'desc']).default('asc'),
    })
    .refine((data) => data.from !== data.to, {
      message: 'Origin and destination stations cannot be the same',
      path: ['to'],
    }),
});
