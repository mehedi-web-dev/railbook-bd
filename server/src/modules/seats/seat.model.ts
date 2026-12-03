import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  SEAT_POSITIONS,
  SEAT_TYPES,
  type SeatPosition,
  type SeatType,
} from '../../constants/railway.js';

export interface ISeat {
  coach: Types.ObjectId;
  train: Types.ObjectId;
  seatNumber: string;
  seatType: SeatType;
  seatPosition: SeatPosition;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SeatDocument extends ISeat, Document {}

const seatSchema = new Schema<SeatDocument>(
  {
    coach: {
      type: Schema.Types.ObjectId,
      ref: 'Coach',
      required: true,
    },
    train: {
      type: Schema.Types.ObjectId,
      ref: 'Train',
      required: true,
    },
    seatNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 1,
      maxlength: 16,
    },
    seatType: {
      type: String,
      required: true,
      enum: SEAT_TYPES,
    },
    seatPosition: {
      type: String,
      required: true,
      enum: SEAT_POSITIONS,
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

seatSchema.index({ coach: 1, seatNumber: 1 }, { unique: true });
seatSchema.index({ coach: 1, isActive: 1 });

export const SeatModel =
  (mongoose.models.Seat as mongoose.Model<SeatDocument>) ||
  mongoose.model<SeatDocument>('Seat', seatSchema);
