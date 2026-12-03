import mongoose, { Schema, type Document } from 'mongoose';
import {
  COACH_CLASSES,
  DATA_SOURCES,
  OPERATING_DAYS,
  TRAIN_TYPES,
  type CoachClass,
  type DataSource,
  type OperatingDay,
  type TrainType,
} from '../../constants/railway.js';

export interface ITrain {
  name: string;
  nameBn: string;
  trainNumber: string;
  trainType: TrainType;
  description?: string;
  coachClasses: CoachClass[];
  operatingDays: OperatingDay[];
  isActive: boolean;
  dataSource: DataSource;
  lastVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface TrainDocument extends ITrain, Document {}

const trainSchema = new Schema<TrainDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    nameBn: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    trainNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 1,
      maxlength: 20,
    },
    trainType: {
      type: String,
      required: true,
      enum: TRAIN_TYPES,
    },
    description: {
      type: String,
      required: false,
      trim: true,
      maxlength: 500,
    },
    coachClasses: {
      type: [String],
      required: true,
      enum: COACH_CLASSES,
      validate: {
        validator: (arr: string[]) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one coach class is required',
      },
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

trainSchema.index({ trainNumber: 1 }, { unique: true });
trainSchema.index({ name: 1, nameBn: 1 });
trainSchema.index({ isActive: 1, trainType: 1 });

export const TrainModel =
  (mongoose.models.Train as mongoose.Model<TrainDocument>) ||
  mongoose.model<TrainDocument>('Train', trainSchema);
