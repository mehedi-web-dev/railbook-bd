import mongoose, { Schema, type Document } from 'mongoose';

export interface StationCoordinates {
  lat: number;
  lng: number;
}

export interface IStation {
  name: string;
  nameBn: string;
  code: string;
  division: string;
  district: string;
  address: string;
  coordinates?: StationCoordinates;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface StationDocument extends IStation, Document {}

const coordinatesSchema = new Schema<StationCoordinates>(
  {
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
  },
  { _id: false }
);

const stationSchema = new Schema<StationDocument>(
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
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 2,
      maxlength: 12,
    },
    division: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    district: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
    },
    coordinates: {
      type: coordinatesSchema,
      required: false,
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

stationSchema.index({ code: 1 }, { unique: true });
stationSchema.index({ name: 1, nameBn: 1 });
stationSchema.index({ isActive: 1, division: 1 });

export const StationModel =
  (mongoose.models.Station as mongoose.Model<StationDocument>) ||
  mongoose.model<StationDocument>('Station', stationSchema);
