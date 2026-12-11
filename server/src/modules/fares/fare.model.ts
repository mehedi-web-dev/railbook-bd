import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  COACH_CLASSES,
  DATA_SOURCES,
  TRAIN_TYPES,
  type CoachClass,
  type DataSource,
  type TrainType,
} from '../../constants/railway.js';

export const FARE_STATUSES = [
  'DRAFT',
  'PENDING_REVIEW',
  'VERIFIED',
  'REJECTED',
  'EXPIRED',
] as const;

export type FareStatus = (typeof FARE_STATUSES)[number];

export interface IFareHistoryEntry {
  action: string;
  actorId: string;
  actorEmail?: string;
  note?: string;
  previousStatus?: FareStatus;
  newStatus: FareStatus;
  timestamp: Date;
}

export interface IFare {
  originStation: Types.ObjectId;
  destinationStation: Types.ObjectId;
  train: Types.ObjectId | null;
  trainType: TrainType | null;
  coachClass: CoachClass;
  baseFare: number;
  vat: number;
  serviceCharge: number;
  totalFare: number;
  currency: 'BDT';
  effectiveFrom: Date;
  effectiveUntil: Date | null;
  sourceDocumentTitle: string;
  sourceUrl: string;
  sourcePublicationDate: string | null;
  retrievedDate: string;
  verificationStatus: FareStatus;
  dataSource: DataSource;
  version: number;
  previousVersionId: Types.ObjectId | null;
  createdBy: string;
  submittedBy: string | null;
  submittedAt: Date | null;
  reviewedBy: string | null;
  verifiedAt: Date | null;
  rejectionReason: string | null;
  history: IFareHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

export interface FareDocument extends IFare, Document {}

const fareHistorySchema = new Schema<IFareHistoryEntry>(
  {
    action: { type: String, required: true, trim: true },
    actorId: { type: String, required: true, trim: true },
    actorEmail: { type: String, required: false, trim: true },
    note: { type: String, required: false, trim: true, maxlength: 500 },
    previousStatus: { type: String, enum: FARE_STATUSES, required: false },
    newStatus: { type: String, enum: FARE_STATUSES, required: true },
    timestamp: { type: Date, required: true, default: Date.now },
  },
  { _id: false }
);

const fareSchema = new Schema<FareDocument>(
  {
    originStation: {
      type: Schema.Types.ObjectId,
      ref: 'Station',
      required: true,
    },
    destinationStation: {
      type: Schema.Types.ObjectId,
      ref: 'Station',
      required: true,
    },
    train: {
      type: Schema.Types.ObjectId,
      ref: 'Train',
      default: null,
    },
    trainType: {
      type: String,
      enum: TRAIN_TYPES,
      default: null,
    },
    coachClass: {
      type: String,
      enum: COACH_CLASSES,
      required: true,
    },
    baseFare: { type: Number, required: true, min: 1 },
    vat: { type: Number, required: true, min: 0, default: 0 },
    serviceCharge: { type: Number, required: true, min: 0, default: 0 },
    totalFare: { type: Number, required: true, min: 1 },
    currency: { type: String, enum: ['BDT'], default: 'BDT', required: true },
    effectiveFrom: { type: Date, required: true },
    effectiveUntil: { type: Date, default: null },
    sourceDocumentTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    sourceUrl: { type: String, required: true, trim: true, maxlength: 500 },
    sourcePublicationDate: { type: String, default: null, trim: true },
    retrievedDate: { type: String, required: true, trim: true },
    verificationStatus: {
      type: String,
      enum: FARE_STATUSES,
      default: 'DRAFT',
      required: true,
    },
    dataSource: {
      type: String,
      enum: DATA_SOURCES,
      default: 'official_verified',
      required: true,
    },
    version: { type: Number, required: true, min: 1, default: 1 },
    previousVersionId: {
      type: Schema.Types.ObjectId,
      ref: 'Fare',
      default: null,
    },
    createdBy: { type: String, required: true, trim: true },
    submittedBy: { type: String, default: null, trim: true },
    submittedAt: { type: Date, default: null },
    reviewedBy: { type: String, default: null, trim: true },
    verifiedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: null, trim: true, maxlength: 500 },
    history: { type: [fareHistorySchema], default: [] },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

fareSchema.index({
  originStation: 1,
  destinationStation: 1,
  coachClass: 1,
  verificationStatus: 1,
  effectiveFrom: 1,
});
fareSchema.index({ train: 1, verificationStatus: 1 });
fareSchema.index({ verificationStatus: 1, createdAt: -1 });

export const FareModel = mongoose.model<FareDocument>('Fare', fareSchema);
