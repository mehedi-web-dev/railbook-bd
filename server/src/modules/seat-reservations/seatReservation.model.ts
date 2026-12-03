import mongoose, { Schema, type Document, type Types } from 'mongoose';

export const RESERVATION_STATUSES = [
  'HELD',
  'BOOKED',
  'EXPIRED',
  'CANCELLED',
] as const;

export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export interface ISeatReservation {
  schedule: Types.ObjectId;
  journeyDate: string; // YYYY-MM-DD (Asia/Dhaka)
  train: Types.ObjectId;
  coach: Types.ObjectId;
  seat: Types.ObjectId;
  booking: Types.ObjectId;
  userId: string;
  status: ReservationStatus;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface SeatReservationDocument extends ISeatReservation, Document {}

const seatReservationSchema = new Schema<SeatReservationDocument>(
  {
    schedule: {
      type: Schema.Types.ObjectId,
      ref: 'Schedule',
      required: true,
    },
    journeyDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    train: {
      type: Schema.Types.ObjectId,
      ref: 'Train',
      required: true,
    },
    coach: {
      type: Schema.Types.ObjectId,
      ref: 'Coach',
      required: true,
    },
    seat: {
      type: Schema.Types.ObjectId,
      ref: 'Seat',
      required: true,
    },
    booking: {
      type: Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
    },
    userId: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      required: true,
      enum: RESERVATION_STATUSES,
      default: 'HELD',
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Guarantees at most one active (HELD or BOOKED) reservation per schedule + date + seat
seatReservationSchema.index(
  { schedule: 1, journeyDate: 1, seat: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['HELD', 'BOOKED'] } },
  }
);
seatReservationSchema.index({ booking: 1 });
seatReservationSchema.index({ schedule: 1, journeyDate: 1, coach: 1, status: 1 });
seatReservationSchema.index({ userId: 1, status: 1 });

export const SeatReservationModel =
  (mongoose.models.SeatReservation as mongoose.Model<SeatReservationDocument>) ||
  mongoose.model<SeatReservationDocument>(
    'SeatReservation',
    seatReservationSchema
  );
