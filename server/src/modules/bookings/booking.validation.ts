import { z } from 'zod';
import { isPastDhakaDate, isValidCalendarDate } from '../../utils/date.js';
import {
  basePaginationQuerySchema,
  objectIdSchema,
} from '../../utils/validation.js';

const passengerInputSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  age: z.coerce.number().int().min(1).max(120),
  gender: z.enum(['Male', 'Female', 'Other']),
  idType: z.enum(['NID', 'BirthCertificate', 'Passport']),
  idNumber: z.string().trim().min(4).max(40),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[\d\s-]{8,16}$/, 'Invalid phone number')
    .optional()
    .or(z.literal('')),
  seatId: objectIdSchema,
});

export const seatAvailabilityQuerySchema = z.object({
  query: z.object({
    scheduleId: objectIdSchema,
    journeyDate: z
      .string()
      .trim()
      .refine(isValidCalendarDate, 'Invalid YYYY-MM-DD journeyDate')
      .refine(
        (val) => !isPastDhakaDate(val),
        'Journey date cannot be in the past (Asia/Dhaka)'
      ),
    coachId: objectIdSchema,
  }),
});

export const createBookingSchema = z.object({
  body: z
    .object({
      scheduleId: objectIdSchema,
      coachId: objectIdSchema,
      journeyDate: z
        .string()
        .trim()
        .refine(isValidCalendarDate, 'Invalid YYYY-MM-DD journeyDate')
        .refine(
          (val) => !isPastDhakaDate(val),
          'Journey date cannot be in the past (Asia/Dhaka)'
        ),
      selectedSeats: z.array(objectIdSchema).min(1).max(4),
      passengers: z.array(passengerInputSchema).min(1).max(4),
    })
    .refine(
      (data) =>
        new Set(data.selectedSeats).size === data.selectedSeats.length,
      {
        message: 'Duplicate seats cannot be selected',
        path: ['selectedSeats'],
      }
    )
    .refine(
      (data) => data.passengers.length === data.selectedSeats.length,
      {
        message: 'Each selected seat must have exactly one passenger',
        path: ['passengers'],
      }
    )
    .refine(
      (data) => {
        const selectedSet = new Set(data.selectedSeats);
        const passengerSeats = new Set(data.passengers.map((p) => p.seatId));
        return (
          passengerSeats.size === selectedSet.size &&
          [...passengerSeats].every((id) => selectedSet.has(id))
        );
      },
      {
        message: 'Passenger seatIds must match selectedSeats',
        path: ['passengers'],
      }
    ),
});

export const listMyBookingsSchema = z.object({
  query: basePaginationQuerySchema.omit({ search: true, isActive: true }),
});
