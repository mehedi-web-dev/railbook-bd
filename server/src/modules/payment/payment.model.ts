import mongoose, { Schema, type Document, type Types } from 'mongoose';

export const TRANSACTION_STATUSES = [
  'INITIATED',
  'PENDING',
  'PAID',
  'FAILED',
  'CANCELLED',
  'REFUND_REQUIRED',
] as const;

export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export const VALIDATION_STATUSES = [
  'UNVALIDATED',
  'VALIDATED',
  'VALIDATION_FAILED',
] as const;

export type ValidationStatus = (typeof VALIDATION_STATUSES)[number];

export interface SanitizedGatewayResponse {
  status?: string;
  tranDate?: string;
  cardType?: string;
  cardIssuer?: string;
  bankTranId?: string;
}

export interface IPaymentTransaction {
  booking: Types.ObjectId;
  userId: string;
  transactionId: string;
  gateway: 'SSLCOMMERZ';
  gatewayTransactionId: string | null;
  amount: number;
  currency: 'BDT';
  paymentMethod: string | null;
  paymentStatus: TransactionStatus;
  validationStatus: ValidationStatus;
  latePayment: boolean;
  gatewayResponse?: SanitizedGatewayResponse;
  initiatedAt: Date;
  completedAt: Date | null;
  failedAt: Date | null;
  failureReason: string | null;
  idempotencyKey?: string;
  reconciliationDecision?:
    | 'PENDING'
    | 'MANUAL_REFUND_INITIATED'
    | 'MANUAL_REFUND_COMPLETED'
    | 'RESOLVED_NO_REFUND';
  reconciliationNote?: string | null;
  reconciledBy?: string | null;
  reconciledAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentTransactionDocument
  extends IPaymentTransaction,
    Document {}

const sanitizedGatewayResponseSchema = new Schema<SanitizedGatewayResponse>(
  {
    status: { type: String },
    tranDate: { type: String },
    cardType: { type: String },
    cardIssuer: { type: String },
    bankTranId: { type: String },
  },
  { _id: false }
);

const paymentTransactionSchema = new Schema<PaymentTransactionDocument>(
  {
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
    transactionId: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    gateway: {
      type: String,
      required: true,
      enum: ['SSLCOMMERZ'],
      default: 'SSLCOMMERZ',
    },
    gatewayTransactionId: {
      type: String,
      default: null,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      required: true,
      enum: ['BDT'],
      default: 'BDT',
    },
    paymentMethod: {
      type: String,
      default: null,
    },
    paymentStatus: {
      type: String,
      required: true,
      enum: TRANSACTION_STATUSES,
      default: 'INITIATED',
    },
    validationStatus: {
      type: String,
      required: true,
      enum: VALIDATION_STATUSES,
      default: 'UNVALIDATED',
    },
    latePayment: {
      type: Boolean,
      default: false,
    },
    gatewayResponse: {
      type: sanitizedGatewayResponseSchema,
      required: false,
    },
    initiatedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
    completedAt: {
      type: Date,
      default: null,
    },
    failedAt: {
      type: Date,
      default: null,
    },
    failureReason: {
      type: String,
      default: null,
    },
    idempotencyKey: {
      type: String,
      required: false,
      trim: true,
    },
    reconciliationDecision: {
      type: String,
      enum: [
        'PENDING',
        'MANUAL_REFUND_INITIATED',
        'MANUAL_REFUND_COMPLETED',
        'RESOLVED_NO_REFUND',
      ],
      default: 'PENDING',
    },
    reconciliationNote: {
      type: String,
      default: null,
    },
    reconciledBy: {
      type: String,
      default: null,
    },
    reconciledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

paymentTransactionSchema.index({ transactionId: 1 }, { unique: true });
paymentTransactionSchema.index({ userId: 1, createdAt: -1 });
paymentTransactionSchema.index(
  { idempotencyKey: 1 },
  { unique: true, sparse: true }
);
// Prevent duplicate successful payments for the same booking
paymentTransactionSchema.index(
  { booking: 1 },
  {
    unique: true,
    partialFilterExpression: {
      paymentStatus: { $in: ['PAID', 'REFUND_REQUIRED'] },
    },
  }
);

export const PaymentTransactionModel =
  (mongoose.models
    .PaymentTransaction as mongoose.Model<PaymentTransactionDocument>) ||
  mongoose.model<PaymentTransactionDocument>(
    'PaymentTransaction',
    paymentTransactionSchema
  );
