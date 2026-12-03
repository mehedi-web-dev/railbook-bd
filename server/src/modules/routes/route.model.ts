import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IntermediateStation {
  station: Types.ObjectId;
  sequence: number;
  distanceFromOriginKm?: number;
}

export interface IRoute {
  train: Types.ObjectId;
  originStation: Types.ObjectId;
  destinationStation: Types.ObjectId;
  intermediateStations: IntermediateStation[];
  distance: number;
  estimatedDuration: number; // in minutes
  routeCode: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface RouteDocument extends IRoute, Document {}

const intermediateStationSchema = new Schema<IntermediateStation>(
  {
    station: {
      type: Schema.Types.ObjectId,
      ref: 'Station',
      required: true,
    },
    sequence: {
      type: Number,
      required: true,
      min: 1,
    },
    distanceFromOriginKm: {
      type: Number,
      required: false,
      min: 0,
    },
  },
  { _id: false }
);

const routeSchema = new Schema<RouteDocument>(
  {
    train: {
      type: Schema.Types.ObjectId,
      ref: 'Train',
      required: true,
    },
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
    intermediateStations: {
      type: [intermediateStationSchema],
      default: [],
    },
    distance: {
      type: Number,
      required: true,
      min: 1,
    },
    estimatedDuration: {
      type: Number,
      required: true,
      min: 1,
    },
    routeCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 2,
      maxlength: 30,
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

routeSchema.index({ routeCode: 1 }, { unique: true });
routeSchema.index({ train: 1, originStation: 1, destinationStation: 1 });
routeSchema.index({ originStation: 1, destinationStation: 1, isActive: 1 });

export const RouteModel =
  (mongoose.models.Route as mongoose.Model<RouteDocument>) ||
  mongoose.model<RouteDocument>('Route', routeSchema);
