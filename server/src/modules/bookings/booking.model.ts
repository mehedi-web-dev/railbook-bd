import mongoose, { Schema, type Document, type Types } from 'mongoose';
import { COACH_CLASSES, type CoachClass } from '../../constants/railway.js';

export const BOOKING_STATUSES = [
  'PENDING_PAYMENT',
  'CONFIRMED',
  'EXPIRED',
  'CANCELLED',
  'FAILED',
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const PAYMENT_STATUSES = [
  'UNPAID',
  'PAID',
  'FAILED',
  'REFUNDED',
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface IBookingPassenger {
  fullName: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  idType: 'NID' | 'BirthCertificate' | 'Passport';
  idNumber: string;
  phone?: string;
  seatId: Types.ObjectId;
  seatNumber: string;
}

export interface IFareBreakdown {
  baseFare: number | null;
  vat: number | null;
  serviceCharge: number | null;
  fareStatus: 'UNAVAILABLE' | 'VERIFIED';
  fareId?: Types.ObjectId | null;
  fareVersion?: number | null;
  sourceDocumentTitle?: string | null;
  sourceUrl?: string | null;
  verifiedAt?: Date | null;
  effectiveUntil?: Date | null;
}

export interface IBooking {
  bookingReference: string;
  userId: string;
  train: Types.ObjectId;
  route: Types.ObjectId;
  schedule: Types.ObjectId;
  coach: Types.ObjectId;
  journeyDate: string;
  departureStation: Types.ObjectId;
  arrivalStation: Types.ObjectId;
  selectedSeats: Types.ObjectId[];
  passengers: IBookingPassenger[];
  passengerCount: number;
  coachClass: CoachClass;
  fareBreakdown: IFareBreakdown;
  totalAmount: number | null;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  reconciliationStatus?: 'NONE' | 'LATE_PAYMENT_NEEDS_REFUND';
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingDocument extends IBooking, Document {}

const passengerSchema = new Schema<IBookingPassenger>(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    age: { type: Number, required: true, min: 1, max: 120 },
    gender: {
      type: String,
      required: true,
      enum: ['Male', 'Female', 'Other'],
    },
    idType: {
      type: String,
      required: true,
      enum: ['NID', 'BirthCertificate', 'Passport'],
    },
    idNumber: { type: String, required: true, trim: true, maxlength: 40 },
    phone: { type: String, required: false, trim: true, maxlength: 20 },
    seatId: { type: Schema.Types.ObjectId, ref: 'Seat', required: true },
    seatNumber: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const fareBreakdownSchema = new Schema<IFareBreakdown>(
  {
    baseFare: { type: Number, default: null },
    vat: { type: Number, default: null },
    serviceCharge: { type: Number, default: null },
    fareStatus: {
      type: String,
      enum: ['UNAVAILABLE', 'VERIFIED'],
      default: 'UNAVAILABLE',
    },
    fareId: { type: Schema.Types.ObjectId, ref: 'Fare', default: null },
    fareVersion: { type: Number, default: null },
    sourceDocumentTitle: { type: String, default: null },
    sourceUrl: { type: String, default: null },
    verifiedAt: { type: Date, default: null },
    effectiveUntil: { type: Date, default: null },
  },
  { _id: false }
);

const bookingSchema = new Schema<BookingDocument>(
  {
    bookingReference: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    userId: {
      type: String,
      required: true,
      trim: true,
    },
    train: { type: Schema.Types.ObjectId, ref: 'Train', required: true },
    route: { type: Schema.Types.ObjectId, ref: 'Route', required: true },
    schedule: { type: Schema.Types.ObjectId, ref: 'Schedule', required: true },
    coach: { type: Schema.Types.ObjectId, ref: 'Coach', required: true },
    journeyDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    departureStation: {
      type: Schema.Types.ObjectId,
      ref: 'Station',
      required: true,
    },
    arrivalStation: {
      type: Schema.Types.ObjectId,
      ref: 'Station',
      required: true,
    },
    selectedSeats: {
      type: [Schema.Types.ObjectId],
      ref: 'Seat',
      required: true,
    },
    passengers: {
      type: [passengerSchema],
      required: true,
    },
    passengerCount: {
      type: Number,
      required: true,
      min: 1,
      max: 4,
    },
    coachClass: {
      type: String,
      required: true,
      enum: COACH_CLASSES,
    },
    fareBreakdown: {
      type: fareBreakdownSchema,
      required: true,
    },
    totalAmount: {
      type: Number,
      default: null,
    },
    bookingStatus: {
      type: String,
      required: true,
      enum: BOOKING_STATUSES,
      default: 'PENDING_PAYMENT',
    },
    paymentStatus: {
      type: String,
      required: true,
      enum: PAYMENT_STATUSES,
      default: 'UNPAID',
    },
    reconciliationStatus: {
      type: String,
      enum: ['NONE', 'LATE_PAYMENT_NEEDS_REFUND'],
      default: 'NONE',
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

bookingSchema.index({ bookingReference: 1 }, { unique: true });
bookingSchema.index({ userId: 1, createdAt: -1 });
bookingSchema.index({ bookingStatus: 1, expiresAt: 1 });

export const BookingModel =
  (mongoose.models.Booking as mongoose.Model<BookingDocument>) ||
  mongoose.model<BookingDocument>('Booking', bookingSchema);
