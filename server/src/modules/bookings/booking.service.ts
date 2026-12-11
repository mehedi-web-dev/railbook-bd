import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { ApiError } from '../../utils/ApiError.js';
import {
  getDhakaDayBounds,
  getDhakaOperatingDay,
} from '../../utils/date.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
import { CoachModel } from '../coaches/coach.model.js';
import { fareService } from '../fares/fare.service.js';
import { notificationService } from '../notifications/notification.service.js';
import { ScheduleModel } from '../schedules/schedule.model.js';
import { SeatReservationModel } from '../seat-reservations/seatReservation.model.js';
import { SeatModel } from '../seats/seat.model.js';
import { ticketService } from '../tickets/ticket.service.js';
import { TrainModel } from '../trains/train.model.js';
import { BookingModel } from './booking.model.js';

export function getSeatHoldDurationMs(): number {
  const raw = Number(process.env.SEAT_HOLD_MINUTES ?? 10);
  const minutes = Number.isFinite(raw) && raw >= 1 && raw <= 60 ? raw : 10;
  return minutes * 60 * 1000;
}

function generateBookingReference(): string {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  const ts = Date.now().toString(36).toUpperCase().slice(-4);
  return `RB-${ts}-${rand}`;
}

export interface PassengerInput {
  fullName: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  idType: 'NID' | 'BirthCertificate' | 'Passport';
  idNumber: string;
  phone?: string;
  seatId: string;
}

export interface CreateBookingInput {
  userId: string;
  scheduleId: string;
  coachId: string;
  journeyDate: string;
  selectedSeats: string[];
  passengers: PassengerInput[];
}

export const bookingService = {
  /**
   * Returns static seat inventory merged with active non-expired reservation status.
   */
  async getSeatAvailability(params: {
    scheduleId: string;
    journeyDate: string;
    coachId: string;
  }) {
    const [schedule, coach, seats] = await Promise.all([
      ScheduleModel.findById(params.scheduleId).lean(),
      CoachModel.findById(params.coachId).lean(),
      SeatModel.find({ coach: params.coachId, isActive: true })
        .sort({ seatNumber: 1 })
        .lean(),
    ]);

    if (!schedule || !schedule.isActive) {
      throw new ApiError(404, 'Active schedule not found');
    }
    if (!coach || !coach.isActive) {
      throw new ApiError(404, 'Active coach not found');
    }
    if (String(coach.train) !== String(schedule.train)) {
      throw new ApiError(
        400,
        'Coach does not belong to the selected schedule train'
      );
    }

    const now = new Date();
    const activeReservations = await SeatReservationModel.find({
      schedule: params.scheduleId,
      journeyDate: params.journeyDate,
      coach: params.coachId,
      $or: [
        { status: 'BOOKED' },
        { status: 'HELD', expiresAt: { $gt: now } },
      ],
    })
      .select('seat status expiresAt')
      .lean();

    const reservationMap = new Map(
      activeReservations.map((r) => [String(r.seat), r])
    );

    const seatsWithStatus = seats.map((seat) => {
      const resv = reservationMap.get(String(seat._id));
      return {
        _id: seat._id,
        seatNumber: seat.seatNumber,
        seatType: seat.seatType,
        seatPosition: seat.seatPosition,
        status: resv ? resv.status : ('AVAILABLE' as const),
        expiresAt: resv?.status === 'HELD' ? resv.expiresAt : null,
      };
    });

    return {
      scheduleId: schedule._id,
      journeyDate: params.journeyDate,
      coach: {
        _id: coach._id,
        coachCode: coach.coachCode,
        coachClass: coach.coachClass,
        totalSeats: coach.totalSeats,
        seatLayout: coach.seatLayout,
      },
      seats: seatsWithStatus,
    };
  },

  /**
   * Atomically locks selected seats and creates a PENDING_PAYMENT booking inside a MongoDB transaction.
   */
  async createBooking(input: CreateBookingInput) {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + getSeatHoldDurationMs());

    // 1. Validate schedule, train, coach, and seats
    const schedule = await ScheduleModel.findById(input.scheduleId).lean();
    if (!schedule || !schedule.isActive) {
      throw new ApiError(404, 'Active schedule not found');
    }

    const operatingDay = getDhakaOperatingDay(input.journeyDate);
    const { start: dayStart, end: dayEnd } = getDhakaDayBounds(
      input.journeyDate
    );

    if (!schedule.operatingDays.includes(operatingDay)) {
      throw new ApiError(
        400,
        `Selected schedule does not operate on ${operatingDay}`
      );
    }
    if (
      schedule.effectiveFrom > dayEnd ||
      (schedule.effectiveUntil && schedule.effectiveUntil < dayStart)
    ) {
      throw new ApiError(
        400,
        'Selected schedule is not effective for this journey date'
      );
    }

    const [train, coach, seatDocs] = await Promise.all([
      TrainModel.findById(schedule.train).lean(),
      CoachModel.findById(input.coachId).lean(),
      SeatModel.find({
        _id: { $in: input.selectedSeats },
        coach: input.coachId,
        isActive: true,
      }).lean(),
    ]);

    if (!train || !train.isActive) {
      throw new ApiError(400, 'Referenced train is inactive or missing');
    }
    if (!coach || !coach.isActive || String(coach.train) !== String(train._id)) {
      throw new ApiError(400, 'Coach does not belong to this train');
    }
    if (seatDocs.length !== input.selectedSeats.length) {
      throw new ApiError(
        400,
        'One or more selected seats do not exist or are inactive in this coach'
      );
    }

    const seatById = new Map(seatDocs.map((s) => [String(s._id), s]));
    const bookingPassengers = input.passengers.map((p) => {
      const seatDoc = seatById.get(p.seatId);
      if (!seatDoc) {
        throw new ApiError(400, 'Invalid seat reference in passenger list');
      }
      return {
        fullName: p.fullName.trim(),
        age: p.age,
        gender: p.gender,
        idType: p.idType,
        idNumber: p.idNumber.trim(),
        ...(p.phone?.trim() ? { phone: p.phone.trim() } : {}),
        seatId: seatDoc._id,
        seatNumber: seatDoc.seatNumber,
      };
    });

    const session = await mongoose.startSession();
    try {
      let createdBookingId: mongoose.Types.ObjectId | null = null;

      await session.withTransaction(async () => {
        // Expire any stale HELD reservations for these seats before attempting lock
        const staleHeld = await SeatReservationModel.find({
          schedule: schedule._id,
          journeyDate: input.journeyDate,
          seat: { $in: input.selectedSeats },
          status: 'HELD',
          expiresAt: { $lte: now },
        })
          .select('_id booking')
          .session(session);

        if (staleHeld.length > 0) {
          const staleIds = staleHeld.map((r) => r._id);
          const staleBookingIds = [...new Set(staleHeld.map((r) => r.booking))];

          await SeatReservationModel.updateMany(
            { _id: { $in: staleIds } },
            { $set: { status: 'EXPIRED' } },
            { session }
          );

          await BookingModel.updateMany(
            {
              _id: { $in: staleBookingIds },
              bookingStatus: 'PENDING_PAYMENT',
            },
            { $set: { bookingStatus: 'EXPIRED' } },
            { session }
          );
        }

        const verifiedFare = await fareService
          .findActiveVerifiedFare({
            originStation: schedule.departureStation,
            destinationStation: schedule.arrivalStation,
            trainId: train._id,
            trainType: train.trainType,
            coachClass: coach.coachClass,
          })
          .catch(() => null);

        const count = bookingPassengers.length;
        const fareBreakdown = verifiedFare
          ? {
              baseFare: verifiedFare.baseFare * count,
              vat: verifiedFare.vat * count,
              serviceCharge: verifiedFare.serviceCharge * count,
              fareStatus: 'VERIFIED' as const,
              fareId: verifiedFare._id,
              fareVersion: verifiedFare.version,
              sourceDocumentTitle: verifiedFare.sourceDocumentTitle,
              sourceUrl: verifiedFare.sourceUrl,
              verifiedAt: verifiedFare.verifiedAt,
              effectiveUntil: verifiedFare.effectiveUntil,
            }
          : {
              baseFare: null,
              vat: null,
              serviceCharge: null,
              fareStatus: 'UNAVAILABLE' as const,
            };

        const totalAmount = verifiedFare ? verifiedFare.totalFare * count : null;

        const [bookingDoc] = await BookingModel.create(
          [
            {
              bookingReference: generateBookingReference(),
              userId: input.userId,
              train: train._id,
              route: schedule.route,
              schedule: schedule._id,
              coach: coach._id,
              journeyDate: input.journeyDate,
              departureStation: schedule.departureStation,
              arrivalStation: schedule.arrivalStation,
              selectedSeats: input.selectedSeats,
              passengers: bookingPassengers,
              passengerCount: count,
              coachClass: coach.coachClass,
              fareBreakdown,
              totalAmount,
              bookingStatus: 'PENDING_PAYMENT',
              paymentStatus: 'UNPAID',
              expiresAt,
            },
          ],
          { session }
        );

        createdBookingId = bookingDoc._id;

        const reservationDocs = input.selectedSeats.map((seatId) => ({
          schedule: schedule._id,
          journeyDate: input.journeyDate,
          train: train._id,
          coach: coach._id,
          seat: seatId,
          booking: bookingDoc._id,
          userId: input.userId,
          status: 'HELD' as const,
          expiresAt,
        }));

        // Atomic insert guarded by partial unique index on (schedule, journeyDate, seat)
        await SeatReservationModel.insertMany(reservationDocs, { session });
      });

      if (!createdBookingId) {
        throw new ApiError(500, 'Booking transaction did not complete');
      }

      const createdBooking = await this.getMyBookingById(
        String(createdBookingId),
        input.userId
      );

      const trainObj = createdBooking.train as { name?: string } | undefined;
      const depObj = createdBooking.departureStation as
        | { name?: string }
        | undefined;
      const arrObj = createdBooking.arrivalStation as
        | { name?: string }
        | undefined;

      await notificationService.safeDispatchForUser({
        userId: input.userId,
        bookingId: String(createdBookingId),
        notificationType: 'BOOKING_CREATED',
        idempotencyKey: `booking-created:${String(createdBookingId)}`,
        templateData: {
          bookingReference: createdBooking.bookingReference,
          trainName: trainObj?.name,
          originStation: depObj?.name,
          destinationStation: arrObj?.name,
          journeyDate: createdBooking.journeyDate,
          seatNumbers: (createdBooking.passengers ?? []).map(
            (p) => p.seatNumber
          ),
        },
      });

      return createdBooking;
    } catch (error) {
      if (
        error instanceof Error &&
        'code' in error &&
        (error as { code?: number }).code === 11000
      ) {
        throw new ApiError(
          409,
          'One or more selected seats are already held or booked for this journey'
        );
      }
      throw error;
    } finally {
      await session.endSession();
    }
  },

  async expireStaleForUser(userId: string) {
    const now = new Date();
    const expiredBookings = await BookingModel.find({
      userId,
      bookingStatus: 'PENDING_PAYMENT',
      expiresAt: { $lte: now },
    })
      .select('_id')
      .lean();

    if (expiredBookings.length > 0) {
      const ids = expiredBookings.map((b) => b._id);
      await Promise.all([
        BookingModel.updateMany(
          { _id: { $in: ids } },
          { $set: { bookingStatus: 'EXPIRED' } }
        ),
        SeatReservationModel.updateMany(
          { booking: { $in: ids }, status: 'HELD' },
          { $set: { status: 'EXPIRED' } }
        ),
      ]);
    }
  },

  async listMyBookings(
    userId: string,
    query: {
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    }
  ) {
    await this.expireStaleForUser(userId);

    const { page, limit, skip, sortBy, sortOrder } = parsePagination(
      query,
      ['createdAt', 'journeyDate', 'expiresAt'],
      'createdAt'
    );

    const [items, total] = await Promise.all([
      BookingModel.find({ userId })
        .populate('train', 'name nameBn trainNumber trainType')
        .populate('coach', 'coachCode coachClass')
        .populate('departureStation', 'name nameBn code')
        .populate('arrivalStation', 'name nameBn code')
        .sort({ [sortBy]: sortOrder, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      BookingModel.countDocuments({ userId }),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async getMyBookingById(bookingId: string, userId: string) {
    await this.expireStaleForUser(userId);

    const booking = await BookingModel.findById(bookingId)
      .populate('train', 'name nameBn trainNumber trainType')
      .populate('coach', 'coachCode coachClass')
      .populate('departureStation', 'name nameBn code')
      .populate('arrivalStation', 'name nameBn code')
      .populate('schedule', 'departureTime arrivalTime journeyDuration')
      .lean();

    if (!booking) {
      throw new ApiError(404, 'Booking not found');
    }
    if (booking.userId !== userId) {
      throw new ApiError(403, 'You do not have access to this booking');
    }
    return booking;
  },

  async cancelMyBooking(bookingId: string, userId: string) {
    await this.expireStaleForUser(userId);

    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const booking = await BookingModel.findById(bookingId).session(session);
        if (!booking) {
          throw new ApiError(404, 'Booking not found');
        }
        if (booking.userId !== userId) {
          throw new ApiError(403, 'You do not have access to this booking');
        }
        if (booking.bookingStatus !== 'PENDING_PAYMENT') {
          throw new ApiError(
            400,
            `Cannot cancel a booking with status ${booking.bookingStatus}`
          );
        }

        booking.bookingStatus = 'CANCELLED';
        await booking.save({ session });

        await SeatReservationModel.updateMany(
          { booking: booking._id, status: 'HELD' },
          { $set: { status: 'CANCELLED' } },
          { session }
        );
      });

      const cancelledBooking = await this.getMyBookingById(bookingId, userId);

      await ticketService
        .syncTicketStatusForBooking(bookingId, 'CANCELLED')
        .catch(() => null);

      await notificationService.safeDispatchForUser({
        userId,
        bookingId,
        notificationType: 'BOOKING_CANCELLED',
        idempotencyKey: `booking-cancelled:${bookingId}`,
        templateData: {
          bookingReference: cancelledBooking.bookingReference,
          journeyDate: cancelledBooking.journeyDate,
        },
      });

      return cancelledBooking;
    } finally {
      await session.endSession();
    }
  },
};
