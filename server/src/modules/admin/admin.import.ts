import { z } from 'zod';
import {
  COACH_CLASSES,
  DATA_SOURCES,
  OPERATING_DAYS,
  TIME_24H_REGEX,
  TRAIN_TYPES,
} from '../../constants/railway.js';
import { ApiError } from '../../utils/ApiError.js';
import { auditLogService } from '../audit-logs/auditLog.service.js';
import { RouteModel } from '../routes/route.model.js';
import { ScheduleModel } from '../schedules/schedule.model.js';
import { StationModel } from '../stations/station.model.js';
import { TrainModel } from '../trains/train.model.js';

const provenanceSchema = z.object({
  sourceName: z.string().trim().min(2).max(150),
  sourceReference: z.string().trim().min(2).max(500),
  verificationDate: z.string().trim().min(4).max(40),
  verifiedBy: z.string().trim().min(2).max(120),
  effectiveDate: z.string().trim().min(4).max(40),
  dataStatus: z.enum(DATA_SOURCES),
});

const importStationSchema = z.object({
  code: z.string().trim().min(2).max(10).toUpperCase(),
  name: z.string().trim().min(2).max(120),
  nameBn: z.string().trim().min(1).max(120),
  division: z.string().trim().min(2).max(80),
  district: z.string().trim().min(2).max(80),
  address: z.string().trim().min(2).max(200),
});

const importTrainSchema = z.object({
  trainNumber: z.string().trim().min(1).max(20),
  name: z.string().trim().min(2).max(120),
  nameBn: z.string().trim().min(1).max(120),
  trainType: z.enum(TRAIN_TYPES),
  coachClasses: z.array(z.enum(COACH_CLASSES)).min(1),
  operatingDays: z.array(z.enum(OPERATING_DAYS)).min(1),
});

const importRouteSchema = z.object({
  routeCode: z.string().trim().min(2).max(40).toUpperCase(),
  trainNumber: z.string().trim().min(1).max(20),
  originCode: z.string().trim().min(2).max(10).toUpperCase(),
  destinationCode: z.string().trim().min(2).max(10).toUpperCase(),
  distance: z.coerce.number().positive(),
  estimatedDuration: z.coerce.number().int().positive(),
});

const importScheduleSchema = z.object({
  trainNumber: z.string().trim().min(1).max(20),
  routeCode: z.string().trim().min(2).max(40).toUpperCase(),
  departureCode: z.string().trim().min(2).max(10).toUpperCase(),
  arrivalCode: z.string().trim().min(2).max(10).toUpperCase(),
  departureTime: z.string().trim().regex(TIME_24H_REGEX, 'Expected HH:mm'),
  arrivalTime: z.string().trim().regex(TIME_24H_REGEX, 'Expected HH:mm'),
  journeyDuration: z.coerce.number().int().positive(),
  operatingDays: z.array(z.enum(OPERATING_DAYS)).min(1),
});

export const adminDataImportSchema = z.object({
  body: z.object({
    provenance: provenanceSchema,
    allowOverwrite: z.boolean().default(false),
    stations: z.array(importStationSchema).default([]),
    trains: z.array(importTrainSchema).default([]),
    routes: z.array(importRouteSchema).default([]),
    schedules: z.array(importScheduleSchema).default([]),
  }),
});

export type AdminDataImportInput = z.infer<typeof adminDataImportSchema>['body'];

export interface ImportPreviewReport {
  canApply: boolean;
  requiresOverwriteApproval: boolean;
  errors: string[];
  duplicates: {
    stationCodes: string[];
    trainNumbers: string[];
    routeCodes: string[];
  };
  summary: {
    stations: number;
    trains: number;
    routes: number;
    schedules: number;
  };
}

export const adminImportService = {
  async preview(input: AdminDataImportInput): Promise<ImportPreviewReport> {
    const errors: string[] = [];
    const dupStations = new Set<string>();
    const dupTrains = new Set<string>();
    const dupRoutes = new Set<string>();

    // 1. Check intra-payload duplicates
    const seenStationCodes = new Set<string>();
    for (const s of input.stations) {
      if (seenStationCodes.has(s.code)) {
        errors.push(`Duplicate station code in import payload: ${s.code}`);
      }
      seenStationCodes.add(s.code);
    }

    const seenTrainNumbers = new Set<string>();
    for (const t of input.trains) {
      if (seenTrainNumbers.has(t.trainNumber)) {
        errors.push(`Duplicate train number in import payload: ${t.trainNumber}`);
      }
      seenTrainNumbers.add(t.trainNumber);
    }

    const seenRouteCodes = new Set<string>();
    for (const r of input.routes) {
      if (seenRouteCodes.has(r.routeCode)) {
        errors.push(`Duplicate route code in import payload: ${r.routeCode}`);
      }
      if (r.originCode === r.destinationCode) {
        errors.push(`Route ${r.routeCode} has identical origin and destination`);
      }
      seenRouteCodes.add(r.routeCode);
    }

    // 2. Check existing DB records
    const [existingStations, existingTrains, existingRoutes] = await Promise.all([
      StationModel.find({}, 'code').lean(),
      TrainModel.find({}, 'trainNumber').lean(),
      RouteModel.find({}, 'routeCode').lean(),
    ]);

    const existingStationSet = new Set(existingStations.map((s) => s.code));
    const existingTrainSet = new Set(existingTrains.map((t) => t.trainNumber));
    const existingRouteSet = new Set(existingRoutes.map((r) => r.routeCode));

    for (const s of input.stations) {
      if (existingStationSet.has(s.code)) dupStations.add(s.code);
    }
    for (const t of input.trains) {
      if (existingTrainSet.has(t.trainNumber)) dupTrains.add(t.trainNumber);
    }
    for (const r of input.routes) {
      if (existingRouteSet.has(r.routeCode)) dupRoutes.add(r.routeCode);
    }

    const allStationCodes = new Set([
      ...existingStationSet,
      ...seenStationCodes,
    ]);
    const allTrainNumbers = new Set([
      ...existingTrainSet,
      ...seenTrainNumbers,
    ]);
    const allRouteCodes = new Set([...existingRouteSet, ...seenRouteCodes]);

    for (const r of input.routes) {
      if (!allStationCodes.has(r.originCode)) {
        errors.push(`Route ${r.routeCode} references unknown origin station ${r.originCode}`);
      }
      if (!allStationCodes.has(r.destinationCode)) {
        errors.push(`Route ${r.routeCode} references unknown destination station ${r.destinationCode}`);
      }
    }

    for (const sch of input.schedules) {
      if (!allTrainNumbers.has(sch.trainNumber)) {
        errors.push(`Schedule references unknown trainNumber ${sch.trainNumber}`);
      }
      if (!allRouteCodes.has(sch.routeCode)) {
        errors.push(`Schedule references unknown routeCode ${sch.routeCode}`);
      }
      if (!allStationCodes.has(sch.departureCode)) {
        errors.push(`Schedule references unknown departure station ${sch.departureCode}`);
      }
      if (!allStationCodes.has(sch.arrivalCode)) {
        errors.push(`Schedule references unknown arrival station ${sch.arrivalCode}`);
      }
      if (sch.departureCode === sch.arrivalCode) {
        errors.push(`Schedule for train ${sch.trainNumber} has identical departure and arrival stations`);
      }
    }

    const hasDuplicates =
      dupStations.size > 0 || dupTrains.size > 0 || dupRoutes.size > 0;

    return {
      canApply: errors.length === 0 && (!hasDuplicates || input.allowOverwrite),
      requiresOverwriteApproval: hasDuplicates && !input.allowOverwrite,
      errors,
      duplicates: {
        stationCodes: Array.from(dupStations),
        trainNumbers: Array.from(dupTrains),
        routeCodes: Array.from(dupRoutes),
      },
      summary: {
        stations: input.stations.length,
        trains: input.trains.length,
        routes: input.routes.length,
        schedules: input.schedules.length,
      },
    };
  },

  async apply(
    input: AdminDataImportInput,
    adminUserId: string,
    adminEmail?: string
  ) {
    const preview = await this.preview(input);
    if (preview.errors.length > 0) {
      throw new ApiError(400, 'Import validation failed', preview.errors);
    }
    if (preview.requiresOverwriteApproval) {
      throw new ApiError(
        409,
        'Duplicate records detected. Set allowOverwrite=true to update existing records.',
        [preview.duplicates]
      );
    }

    const verifiedAt = new Date(input.provenance.verificationDate);
    const effectiveFrom = new Date(input.provenance.effectiveDate);
    const safeVerifiedAt = Number.isNaN(verifiedAt.getTime())
      ? new Date()
      : verifiedAt;
    const safeEffectiveFrom = Number.isNaN(effectiveFrom.getTime())
      ? new Date()
      : effectiveFrom;

    for (const s of input.stations) {
      await StationModel.findOneAndUpdate(
        { code: s.code },
        { $set: { ...s, isActive: true } },
        { upsert: true, new: true }
      );
    }

    for (const t of input.trains) {
      await TrainModel.findOneAndUpdate(
        { trainNumber: t.trainNumber },
        {
          $set: {
            ...t,
            dataSource: input.provenance.dataStatus,
            lastVerifiedAt: safeVerifiedAt,
            isActive: true,
          },
        },
        { upsert: true, new: true }
      );
    }

    const [stationMap, trainMap] = await Promise.all([
      StationModel.find({}, '_id code')
        .lean()
        .then((list) => new Map(list.map((s) => [s.code, s._id]))),
      TrainModel.find({}, '_id trainNumber')
        .lean()
        .then((list) => new Map(list.map((t) => [t.trainNumber, t._id]))),
    ]);

    for (const r of input.routes) {
      const train = trainMap.get(r.trainNumber);
      const originStation = stationMap.get(r.originCode);
      const destinationStation = stationMap.get(r.destinationCode);
      if (!train || !originStation || !destinationStation) continue;
      await RouteModel.findOneAndUpdate(
        { routeCode: r.routeCode },
        {
          $set: {
            train,
            routeCode: r.routeCode,
            originStation,
            destinationStation,
            distance: r.distance,
            estimatedDuration: r.estimatedDuration,
            isActive: true,
          },
        },
        { upsert: true, new: true }
      );
    }

    const routeMap = await RouteModel.find({}, '_id routeCode')
      .lean()
      .then((list) => new Map(list.map((r) => [r.routeCode, r._id])));

    for (const sch of input.schedules) {
      const train = trainMap.get(sch.trainNumber);
      const route = routeMap.get(sch.routeCode);
      const departureStation = stationMap.get(sch.departureCode);
      const arrivalStation = stationMap.get(sch.arrivalCode);
      if (!train || !route || !departureStation || !arrivalStation) continue;

      await ScheduleModel.findOneAndUpdate(
        { train, route, departureStation, arrivalStation },
        {
          $set: {
            train,
            route,
            departureStation,
            arrivalStation,
            departureTime: sch.departureTime,
            arrivalTime: sch.arrivalTime,
            journeyDuration: sch.journeyDuration,
            operatingDays: sch.operatingDays,
            effectiveFrom: safeEffectiveFrom,
            dataSource: input.provenance.dataStatus,
            lastVerifiedAt: safeVerifiedAt,
            isActive: true,
          },
        },
        { upsert: true, new: true }
      );
    }

    await auditLogService.record({
      adminUserId,
      adminEmail,
      action: input.allowOverwrite ? 'UPDATE' : 'CREATE',
      targetEntity: 'RailwayDataImport',
      targetId: input.provenance.sourceName,
      newState: {
        provenance: input.provenance,
        summary: preview.summary,
      },
    });

    return {
      applied: true,
      summary: preview.summary,
      provenance: input.provenance,
    };
  },
};
