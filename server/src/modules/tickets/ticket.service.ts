import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
import { BookingModel } from '../bookings/booking.model.js';
import { PaymentTransactionModel } from '../payment/payment.model.js';
import { SeatReservationModel } from '../seat-reservations/seatReservation.model.js';
import { TicketModel, type TicketStatus } from './ticket.model.js';
import { generateTicketPdfBuffer, type TicketPdfData } from './ticket.pdf.js';

export const PUBLIC_TICKET_DISCLAIMER =
  'RailBook BD booking verification. This is not an official Bangladesh Railway verification unless an authorized railway integration is established.';

const generateTicketReference = (): string => {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  const ts = Date.now().toString(36).toUpperCase().slice(-4);
  return `TKT-${ts}-${rand}`;
};

interface PopulatedStation {
  name?: string;
  code?: string;
}

interface PopulatedTrain {
  name?: string;
  trainNumber?: string;
}

interface PopulatedSchedule {
  departureTime?: string;
  arrivalTime?: string;
}

interface PopulatedCoach {
  coachName?: string;
  coachClass?: string;
}

interface PopulatedBooking {
  _id: unknown;
  bookingReference?: string;
  userId?: string;
  journeyDate?: string;
  passengerCount?: number;
  passengers?: Array<{
    fullName?: string;
    seatNumber?: string;
  }>;
  coachClass?: string;
  totalAmount?: number | null;
  bookingStatus?: string;
  paymentStatus?: string;
  train?: PopulatedTrain | null;
  departureStation?: PopulatedStation | null;
  arrivalStation?: PopulatedStation | null;
  schedule?: PopulatedSchedule | null;
  coach?: PopulatedCoach | null;
}

interface PopulatedPayment {
  transactionId?: string;
  amount?: number;
  currency?: string;
  paymentStatus?: string;
  validationStatus?: string;
  completedAt?: Date | null;
}

const TICKET_POPULATE_PATHS = [
  {
    path: 'booking',
    populate: [
      { path: 'train', select: 'name trainNumber' },
      { path: 'departureStation', select: 'name code' },
      { path: 'arrivalStation', select: 'name code' },
      { path: 'schedule', select: 'departureTime arrivalTime' },
      { path: 'coach', select: 'coachName coachClass' },
    ],
  },
  {
    path: 'paymentTransaction',
    select:
      'transactionId amount currency paymentStatus validationStatus completedAt',
  },
];

const formatTicketDto = (doc: {
  _id: unknown;
  ticketReference: string;
  ticketStatus: TicketStatus;
  issuedAt: Date;
  issuedBy: string;
  verificationToken?: string;
  userId: string;
  booking?: unknown;
  paymentTransaction?: unknown;
}) => {
  const booking = (doc.booking ?? null) as PopulatedBooking | null;
  const payment = (doc.paymentTransaction ?? null) as PopulatedPayment | null;

  return {
    id: String(doc._id),
    ticketReference: doc.ticketReference,
    ticketStatus: doc.ticketStatus,
    issuedAt: doc.issuedAt,
    issuedBy: doc.issuedBy,
    userId: doc.userId,
    verificationUrl: doc.verificationToken
      ? `${env.CLIENT_URL}/ticket/verify/${doc.ticketReference}?token=${doc.verificationToken}`
      : `${env.CLIENT_URL}/ticket/verify/${doc.ticketReference}`,
    booking: booking
      ? {
          id: String(booking._id),
          bookingReference: booking.bookingReference ?? 'Unavailable',
          journeyDate: booking.journeyDate ?? 'Unavailable',
          bookingStatus: booking.bookingStatus ?? 'Unavailable',
          paymentStatus: booking.paymentStatus ?? 'Unavailable',
          passengerCount: booking.passengerCount ?? 0,
          passengers: (booking.passengers ?? []).map((p) => ({
            fullName: p.fullName ?? 'Passenger',
            seatNumber: p.seatNumber ?? 'Unavailable',
          })),
          coachClass: booking.coachClass ?? 'Unavailable',
          totalAmount: booking.totalAmount ?? null,
          train: booking.train
            ? {
                name: booking.train.name ?? 'Unavailable',
                trainNumber: booking.train.trainNumber ?? '',
              }
            : null,
          originStation: booking.departureStation
            ? {
                name: booking.departureStation.name ?? 'Unavailable',
                code: booking.departureStation.code ?? '',
              }
            : null,
          destinationStation: booking.arrivalStation
            ? {
                name: booking.arrivalStation.name ?? 'Unavailable',
                code: booking.arrivalStation.code ?? '',
              }
            : null,
          departureTime: booking.schedule?.departureTime ?? null,
          coachName: booking.coach?.coachName ?? 'Unavailable',
        }
      : null,
    payment: payment
      ? {
          transactionId: payment.transactionId ?? 'Unavailable',
          amount: payment.amount ?? null,
          currency: payment.currency ?? 'BDT',
          paymentStatus: payment.paymentStatus ?? 'Unavailable',
          validationStatus: payment.validationStatus ?? 'Unavailable',
          completedAt: payment.completedAt ?? null,
        }
      : null,
  };
};

export const ticketService = {
  async issueTicketForConfirmedBooking(
    bookingId: string,
    issuedBy = 'SYSTEM'
  ) {
    const booking = await BookingModel.findById(bookingId);
    if (!booking) {
      throw new ApiError(404, 'Booking not found');
    }

    if (
      booking.bookingStatus !== 'CONFIRMED' ||
      booking.paymentStatus !== 'PAID' ||
      booking.reconciliationStatus === 'LATE_PAYMENT_NEEDS_REFUND'
    ) {
      throw new ApiError(
        409,
        'Ticket can only be issued for confirmed and paid bookings'
      );
    }

    const existing = await TicketModel.findOne({ booking: booking._id });
    if (existing) {
      return existing;
    }

    const paymentTx = await PaymentTransactionModel.findOne({
      booking: booking._id,
      paymentStatus: 'PAID',
      validationStatus: 'VALIDATED',
      latePayment: { $ne: true },
    });

    if (!paymentTx) {
      throw new ApiError(
        409,
        'Cannot issue ticket without a validated PAID payment transaction'
      );
    }

    const bookedReservations = await SeatReservationModel.find({
      booking: booking._id,
      status: 'BOOKED',
    });

    if (
      bookedReservations.length === 0 ||
      bookedReservations.length < (booking.selectedSeats?.length ?? 1)
    ) {
      throw new ApiError(
        409,
        'Cannot issue ticket without valid booked seat reservations'
      );
    }

    try {
      const created = await TicketModel.create({
        ticketReference: generateTicketReference(),
        booking: booking._id,
        userId: booking.userId,
        paymentTransaction: paymentTx._id,
        ticketStatus: 'ISSUED',
        issuedAt: new Date(),
        issuedBy,
        verificationToken: crypto.randomBytes(32).toString('hex'),
      });
      return created;
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: number }).code === 11000
      ) {
        const duplicate = await TicketModel.findOne({ booking: booking._id });
        if (duplicate) return duplicate;
      }
      throw error;
    }
  },

  async syncTicketStatusForBooking(bookingId: string, status: TicketStatus) {
    return TicketModel.findOneAndUpdate(
      { booking: bookingId },
      { ticketStatus: status },
      { new: true }
    );
  },

  async listMyTickets(
    userId: string,
    query: { page?: unknown; limit?: unknown; ticketStatus?: string }
  ) {
    const { page, limit, skip } = parsePagination(
      query as { page?: number | string; limit?: number | string },
      ['issuedAt', 'createdAt'],
      'issuedAt'
    );
    const filter: Record<string, unknown> = { userId };
    if (query.ticketStatus) {
      filter.ticketStatus = query.ticketStatus;
    }

    const [tickets, total] = await Promise.all([
      TicketModel.find(filter)
        .populate(TICKET_POPULATE_PATHS)
        .sort({ issuedAt: -1 })
        .skip(skip)
        .limit(limit),
      TicketModel.countDocuments(filter),
    ]);

    return {
      tickets: tickets.map((t) => formatTicketDto(t)),
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async getMyTicket(ticketReference: string, userId: string, isAdmin = false) {
    const normalizedRef = ticketReference.trim().toUpperCase();
    const ticket = await TicketModel.findOne({
      ticketReference: normalizedRef,
    }).populate(TICKET_POPULATE_PATHS);

    if (!ticket) {
      throw new ApiError(404, 'Ticket not found');
    }

    if (!isAdmin && ticket.userId !== userId) {
      throw new ApiError(403, 'You do not have access to this ticket');
    }

    return formatTicketDto(ticket);
  },

  async getTicketPdf(
    ticketReference: string,
    userId: string,
    isAdmin = false
  ): Promise<{ buffer: Buffer; filename: string }> {
    const ticket = await this.getMyTicket(ticketReference, userId, isAdmin);

    const booking = ticket.booking;
    const pdfData: TicketPdfData = {
      ticketReference: ticket.ticketReference,
      bookingReference: booking?.bookingReference ?? 'Unavailable',
      ticketStatus: ticket.ticketStatus,
      passengerNames: (booking?.passengers ?? []).map((p) => p.fullName),
      passengerCount: booking?.passengerCount ?? 0,
      trainName: booking?.train?.name ?? 'Unavailable',
      trainNumber: booking?.train?.trainNumber ?? '',
      originStation: booking?.originStation?.name ?? 'Unavailable',
      destinationStation: booking?.destinationStation?.name ?? 'Unavailable',
      journeyDate: booking?.journeyDate ?? 'Unavailable',
      departureTime: booking?.departureTime ?? null,
      coachName: booking?.coachName ?? 'Unavailable',
      seatNumbers: (booking?.passengers ?? []).map((p) => p.seatNumber),
      totalAmount: booking?.totalAmount ?? null,
      currency: ticket.payment?.currency ?? 'BDT',
      paymentStatus:
        booking?.paymentStatus ?? ticket.payment?.paymentStatus ?? 'Unavailable',
      issuedAt: new Date(ticket.issuedAt),
      verificationUrl: ticket.verificationUrl,
    };

    const buffer = await generateTicketPdfBuffer(pdfData);
    return {
      buffer,
      filename: `RailBook-Ticket-${ticket.ticketReference}.pdf`,
    };
  },

  async verifyTicketPublic(ticketReference: string, token?: string) {
    const normalizedRef = ticketReference.trim().toUpperCase();
    const ticket = await TicketModel.findOne({
      ticketReference: normalizedRef,
    }).populate({
      path: 'booking',
      select:
        'journeyDate bookingStatus train departureStation arrivalStation schedule',
      populate: [
        { path: 'train', select: 'name trainNumber' },
        { path: 'departureStation', select: 'name code' },
        { path: 'arrivalStation', select: 'name code' },
        { path: 'schedule', select: 'departureTime' },
      ],
    });

    if (!ticket) {
      return {
        found: false,
        valid: false,
        ticketReference: normalizedRef,
        ticketStatus: 'INVALID',
        bookingStatus: 'UNAVAILABLE',
        message: 'Ticket reference not found or invalid.',
        disclaimer: PUBLIC_TICKET_DISCLAIMER,
      };
    }

    if (token && token !== ticket.verificationToken) {
      return {
        found: false,
        valid: false,
        ticketReference: normalizedRef,
        ticketStatus: 'INVALID',
        bookingStatus: 'UNAVAILABLE',
        message: 'Verification token is invalid.',
        disclaimer: PUBLIC_TICKET_DISCLAIMER,
      };
    }

    const booking = (ticket.booking ?? null) as PopulatedBooking | null;
    const isValid =
      ticket.ticketStatus === 'ISSUED' &&
      booking?.bookingStatus === 'CONFIRMED';

    return {
      found: true,
      valid: isValid,
      ticketReference: ticket.ticketReference,
      ticketStatus: ticket.ticketStatus,
      bookingStatus: booking?.bookingStatus ?? 'UNAVAILABLE',
      journeyDate: booking?.journeyDate ?? null,
      departureTime: booking?.schedule?.departureTime ?? null,
      train: booking?.train
        ? {
            name: booking.train.name ?? 'Unavailable',
            trainNumber: booking.train.trainNumber ?? '',
          }
        : null,
      originStation: booking?.departureStation
        ? {
            name: booking.departureStation.name ?? 'Unavailable',
            code: booking.departureStation.code ?? '',
          }
        : null,
      destinationStation: booking?.arrivalStation
        ? {
            name: booking.arrivalStation.name ?? 'Unavailable',
            code: booking.arrivalStation.code ?? '',
          }
        : null,
      issuedAt: ticket.issuedAt,
      disclaimer: PUBLIC_TICKET_DISCLAIMER,
    };
  },

  async adminListTickets(query: {
    page?: unknown;
    limit?: unknown;
    search?: string;
    ticketStatus?: string;
  }) {
    const { page, limit, skip } = parsePagination(
      query as { page?: number | string; limit?: number | string },
      ['issuedAt', 'createdAt'],
      'issuedAt'
    );
    const filter: Record<string, unknown> = {};

    if (query.ticketStatus) {
      filter.ticketStatus = query.ticketStatus;
    }

    if (query.search) {
      const regex = new RegExp(
        query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );
      const matchingBookings = await BookingModel.find({
        bookingReference: regex,
      }).select('_id');
      const bookingIds = matchingBookings.map((b) => b._id);

      filter.$or = [
        { ticketReference: regex },
        { userId: regex },
        ...(bookingIds.length > 0 ? [{ booking: { $in: bookingIds } }] : []),
      ];
    }

    const [tickets, total] = await Promise.all([
      TicketModel.find(filter)
        .populate(TICKET_POPULATE_PATHS)
        .sort({ issuedAt: -1 })
        .skip(skip)
        .limit(limit),
      TicketModel.countDocuments(filter),
    ]);

    return {
      tickets: tickets.map((t) => formatTicketDto(t)),
      pagination: buildPaginationMeta(total, page, limit),
    };
  },
};
