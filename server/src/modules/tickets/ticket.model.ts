import mongoose, { Schema, type Document, type Types } from 'mongoose';

export const TICKET_STATUSES = [
  'ISSUED',
  'CANCELLED',
  'REFUND_PENDING',
  'REFUNDED',
] as const;

export type TicketStatus = (typeof TICKET_STATUSES)[number];

export interface ITicket {
  ticketReference: string;
  booking: Types.ObjectId;
  userId: string;
  paymentTransaction: Types.ObjectId;
  ticketStatus: TicketStatus;
  issuedAt: Date;
  issuedBy: string;
  verificationToken: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TicketDocument extends ITicket, Document {}

const ticketSchema = new Schema<TicketDocument>(
  {
    ticketReference: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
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
    paymentTransaction: {
      type: Schema.Types.ObjectId,
      ref: 'PaymentTransaction',
      required: true,
    },
    ticketStatus: {
      type: String,
      required: true,
      enum: TICKET_STATUSES,
      default: 'ISSUED',
    },
    issuedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    issuedBy: {
      type: String,
      required: true,
      default: 'SYSTEM_PAYMENT_VALIDATION',
    },
    verificationToken: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

ticketSchema.index({ ticketReference: 1 }, { unique: true });
ticketSchema.index({ booking: 1 }, { unique: true });
ticketSchema.index({ verificationToken: 1 }, { unique: true });
ticketSchema.index({ userId: 1, issuedAt: -1 });

export const TicketModel =
  (mongoose.models.Ticket as mongoose.Model<TicketDocument>) ||
  mongoose.model<TicketDocument>('Ticket', ticketSchema);
