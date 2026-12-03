import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  DATA_SOURCES,
  OPERATING_DAYS,
  TIME_24H_REGEX,
  type DataSource,
  type OperatingDay,
} from '../../constants/railway.js';

export interface ISchedule {
  train: Types.ObjectId;
  route: Types.ObjectId;
  departureStation: Types.ObjectId;
  arrivalStation: Types.ObjectId;
  departureTime: string; // 24h HH:mm
  arrivalTime: string; // 24h HH:mm (may be next day for overnight journeys)
  journeyDuration: number; // in minutes
  operatingDays: OperatingDay[];
  effectiveFrom: Date;
  effectiveUntil: Date | null;
  isActive: boolean;
  dataSource: DataSource;
  lastVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ScheduleDocument extends ISchedule, Document {}

const scheduleSchema = new Schema<ScheduleDocument>(
  {
    train: {
      type: Schema.Types.ObjectId,
      ref: 'Train',
      required: true,
    },
    route: {
      type: Schema.Types.ObjectId,
      ref: 'Route',
      required: true,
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
    departureTime: {
      type: String,
      required: true,
      trim: true,
      match: TIME_24H_REGEX,
    },
    arrivalTime: {
      type: String,
      required: true,
      trim: true,
      match: TIME_24H_REGEX,
    },
    journeyDuration: {
      type: Number,
      required: true,
      min: 1,
    },
    operatingDays: {
      type: [String],
      required: true,
      enum: OPERATING_DAYS,
      validate: {
        validator: (arr: string[]) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one operating day is required',
      },
    },
    effectiveFrom: {
      type: Date,
      required: true,
    },
    effectiveUntil: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    dataSource: {
      type: String,
      required: true,
      enum: DATA_SOURCES,
      default: 'demo',
    },
    lastVerifiedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

scheduleSchema.index(
  { train: 1, route: 1, departureTime: 1, effectiveFrom: 1 },
  { unique: true }
);
scheduleSchema.index({ departureStation: 1, arrivalStation: 1, isActive: 1 });
scheduleSchema.index({ effectiveFrom: 1, effectiveUntil: 1 });

export const ScheduleModel =
  (mongoose.models.Schedule as mongoose.Model<ScheduleDocument>) ||
  mongoose.model<ScheduleDocument>('Schedule', scheduleSchema);
