import type { Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { bookingService } from './booking.service.js';

export const bookingController = {
  getSeatAvailability: asyncHandler(async (req: Request, res: Response) => {
    const data = await bookingService.getSeatAvailability({
      scheduleId: String(req.query.scheduleId),
      journeyDate: String(req.query.journeyDate),
      coachId: String(req.query.coachId),
    });
    res
      .status(200)
      .json(new ApiResponse('Seat availability retrieved successfully', data));
  }),

  createBooking: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) {
      throw new ApiError(401, 'Authentication required');
    }
    const booking = await bookingService.createBooking({
      userId: req.user.id,
      ...req.body,
    });
    res
      .status(201)
      .json(new ApiResponse('Booking created and seats held', booking));
  }),

  listMyBookings: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) {
      throw new ApiError(401, 'Authentication required');
    }
    const result = await bookingService.listMyBookings(req.user.id, req.query);
    res
      .status(200)
      .json(new ApiResponse('Bookings retrieved successfully', result));
  }),

  getMyBookingById: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) {
      throw new ApiError(401, 'Authentication required');
    }
    const booking = await bookingService.getMyBookingById(
      String(req.params.id),
      req.user.id
    );
    res
      .status(200)
      .json(new ApiResponse('Booking retrieved successfully', booking));
  }),

  cancelMyBooking: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) {
      throw new ApiError(401, 'Authentication required');
    }
    const booking = await bookingService.cancelMyBooking(
      String(req.params.id),
      req.user.id
    );
    res
      .status(200)
      .json(new ApiResponse('Booking cancelled and seats released', booking));
  }),
};
