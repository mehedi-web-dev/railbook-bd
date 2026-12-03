import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/validation.js';
import { bookingController } from './booking.controller.js';
import {
  createBookingSchema,
  listMyBookingsSchema,
  seatAvailabilityQuerySchema,
} from './booking.validation.js';

const router = Router();

// Public seat status map for a specific schedule + journeyDate + coach
router.get(
  '/seat-availability',
  validate(seatAvailabilityQuerySchema),
  bookingController.getSeatAvailability
);

// Authenticated passenger booking routes
router.post(
  '/',
  authenticate,
  validate(createBookingSchema),
  bookingController.createBooking
);
router.get(
  '/my',
  authenticate,
  validate(listMyBookingsSchema),
  bookingController.listMyBookings
);
router.get(
  '/:id',
  authenticate,
  validate(idParamSchema),
  bookingController.getMyBookingById
);
router.post(
  '/:id/cancel',
  authenticate,
  validate(idParamSchema),
  bookingController.cancelMyBooking
);

export default router;
