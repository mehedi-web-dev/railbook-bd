import mongoose, { Schema, type Document, type Types } from 'mongoose';
import { COACH_CLASSES, type CoachClass } from '../../constants/railway.js';

export interface SeatLayout {
  rows: number;
  columns: number;
  aisleAfterColumn?: number;
}

export interface ICoach {
  train: Types.ObjectId;
  coachCode: string;
  coachClass: CoachClass;
  totalSeats: number;
  seatLayout: SeatLayout;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CoachDocument extends ICoach, Document {}

const seatLayoutSchema = new Schema<SeatLayout>(
  {
    rows: { type: Number, required: true, min: 1, max: 40 },
    columns: { type: Number, required: true, min: 1, max: 10 },
    aisleAfterColumn: { type: Number, required: false, min: 1, max: 9 },
  },
  { _id: false }
);

const coachSchema = new Schema<CoachDocument>(
  {
    train: {
      type: Schema.Types.ObjectId,
      ref: 'Train',
      required: true,
    },
    coachCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 1,
      maxlength: 12,
    },
    coachClass: {
      type: String,
      required: true,
      enum: COACH_CLASSES,
    },
    totalSeats: {
      type: Number,
      required: true,
      min: 1,
      max: 120,
    },
    seatLayout: {
      type: seatLayoutSchema,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

coachSchema.index({ train: 1, coachCode: 1 }, { unique: true });
coachSchema.index({ train: 1, isActive: 1 });

export const CoachModel =
  (mongoose.models.Coach as mongoose.Model<CoachDocument>) ||
  mongoose.model<CoachDocument>('Coach', coachSchema);
