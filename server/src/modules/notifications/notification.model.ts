import mongoose, { Schema, type Document, type Types } from 'mongoose';

export const NOTIFICATION_TYPES = [
  'BOOKING_CREATED',
  'PAYMENT_VERIFIED',
  'TICKET_ISSUED',
  'BOOKING_CANCELLED',
  'REFUND_UPDATED',
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const NOTIFICATION_STATUSES = [
  'PENDING',
  'SENT',
  'FAILED',
  'SKIPPED_NO_SMTP',
] as const;

export type NotificationStatus = (typeof NOTIFICATION_STATUSES)[number];

export interface INotificationOutbox {
  userId: string;
  booking?: Types.ObjectId | null;
  ticket?: Types.ObjectId | null;
  notificationType: NotificationType;
  recipient: string;
  language: 'en' | 'bn';
  status: NotificationStatus;
  attempts: number;
  lastAttemptAt: Date | null;
  sentAt: Date | null;
  failureReason: string | null;
  idempotencyKey: string;
  payloadSummary?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationOutboxDocument
  extends INotificationOutbox,
    Document {}

const notificationOutboxSchema = new Schema<NotificationOutboxDocument>(
  {
    userId: { type: String, required: true, trim: true },
    booking: { type: Schema.Types.ObjectId, ref: 'Booking', default: null },
    ticket: { type: Schema.Types.ObjectId, ref: 'Ticket', default: null },
    notificationType: {
      type: String,
      required: true,
      enum: NOTIFICATION_TYPES,
    },
    recipient: { type: String, required: true, trim: true },
    language: { type: String, enum: ['en', 'bn'], default: 'en' },
    status: {
      type: String,
      required: true,
      enum: NOTIFICATION_STATUSES,
      default: 'PENDING',
    },
    attempts: { type: Number, default: 0 },
    lastAttemptAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
    failureReason: { type: String, default: null },
    idempotencyKey: { type: String, required: true, trim: true },
    payloadSummary: { type: Schema.Types.Mixed, default: undefined },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

notificationOutboxSchema.index({ idempotencyKey: 1 }, { unique: true });
notificationOutboxSchema.index({ status: 1, attempts: 1 });
notificationOutboxSchema.index({ userId: 1, createdAt: -1 });

export const NotificationOutboxModel =
  (mongoose.models
    .NotificationOutbox as mongoose.Model<NotificationOutboxDocument>) ||
  mongoose.model<NotificationOutboxDocument>(
    'NotificationOutbox',
    notificationOutboxSchema
  );
