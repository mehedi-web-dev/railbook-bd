import type { DataSource, OperatingDay } from '../../constants/railway.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
import { RouteModel } from '../routes/route.model.js';
import { StationModel } from '../stations/station.model.js';
import { TrainModel } from '../trains/train.model.js';
import { ScheduleModel } from './schedule.model.js';

const ALLOWED_SORT_FIELDS = [
  'departureTime',
  'journeyDuration',
  'effectiveFrom',
  'createdAt',
] as const;

export interface CreateScheduleInput {
  train: string;
  route: string;
  departureStation: string;
  arrivalStation: string;
  departureTime: string;
  arrivalTime: string;
  journeyDuration: number;
  operatingDays: OperatingDay[];
  effectiveFrom: Date;
  effectiveUntil?: Date | null;
  isActive?: boolean;
  dataSource?: DataSource;
  lastVerifiedAt?: Date | null;
}

export type UpdateScheduleInput = Partial<CreateScheduleInput>;

export interface ListSchedulesQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  isActive?: boolean;
  train?: string;
  route?: string;
  departureStation?: string;
  arrivalStation?: string;
  day?: OperatingDay;
}

async function verifyScheduleReferences(params: {
  train: string;
  route: string;
  departureStation: string;
  arrivalStation: string;
}) {
  const [train, route, stationCount] = await Promise.all([
    TrainModel.findById(params.train).lean(),
    RouteModel.findById(params.route).lean(),
    StationModel.countDocuments({
      _id: { $in: [params.departureStation, params.arrivalStation] },
    }),
  ]);

  if (!train) {
    throw new ApiError(400, 'Referenced train does not exist');
  }
  if (!route) {
    throw new ApiError(400, 'Referenced route does not exist');
  }
  if (String(route.train) !== String(params.train)) {
    throw new ApiError(
      400,
      'Referenced route does not belong to the specified train'
    );
  }
  if (stationCount !== 2) {
    throw new ApiError(
      400,
      'Departure or arrival station does not exist'
    );
  }
}

export const scheduleService = {
  async create(input: CreateScheduleInput) {
    if (input.departureStation === input.arrivalStation) {
      throw new ApiError(
        400,
        'Departure and arrival stations cannot be the same'
      );
    }

    if (
      input.effectiveUntil &&
      new Date(input.effectiveUntil) < new Date(input.effectiveFrom)
    ) {
      throw new ApiError(
        400,
        'effectiveUntil must be on or after effectiveFrom'
      );
    }

    await verifyScheduleReferences({
      train: input.train,
      route: input.route,
      departureStation: input.departureStation,
      arrivalStation: input.arrivalStation,
    });

    const duplicate = await ScheduleModel.findOne({
      train: input.train,
      route: input.route,
      departureTime: input.departureTime,
      effectiveFrom: input.effectiveFrom,
    }).lean();

    if (duplicate) {
      throw new ApiError(
        409,
        'A schedule with this train, route, departureTime, and effectiveFrom already exists'
      );
    }

    const schedule = await ScheduleModel.create({
      ...input,
      operatingDays: [...new Set(input.operatingDays)],
    });

    return schedule.toObject();
  },

  async list(query: ListSchedulesQuery) {
    const { page, limit, skip, sortBy, sortOrder } = parsePagination(
      query,
      ALLOWED_SORT_FIELDS,
      'departureTime'
    );

    const filter: Record<string, unknown> = {
      isActive: query.isActive ?? true,
    };

    if (query.train) filter.train = query.train;
    if (query.route) filter.route = query.route;
    if (query.departureStation) filter.departureStation = query.departureStation;
    if (query.arrivalStation) filter.arrivalStation = query.arrivalStation;
    if (query.day) filter.operatingDays = query.day;

    const [items, total] = await Promise.all([
      ScheduleModel.find(filter)
        .populate('train', 'name nameBn trainNumber trainType coachClasses')
        .populate('route', 'routeCode distance estimatedDuration')
        .populate('departureStation', 'name nameBn code')
        .populate('arrivalStation', 'name nameBn code')
        .sort({ [sortBy]: sortOrder, _id: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ScheduleModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async getById(id: string) {
    const schedule = await ScheduleModel.findById(id)
      .populate('train', 'name nameBn trainNumber trainType coachClasses')
      .populate('route', 'routeCode distance estimatedDuration')
      .populate('departureStation', 'name nameBn code')
      .populate('arrivalStation', 'name nameBn code')
      .lean();

    if (!schedule) {
      throw new ApiError(404, 'Schedule not found');
    }

    return schedule;
  },

  async update(id: string, input: UpdateScheduleInput) {
    const current = await ScheduleModel.findById(id).lean();
    if (!current) {
      throw new ApiError(404, 'Schedule not found');
    }

    const nextTrain = input.train ?? String(current.train);
    const nextRoute = input.route ?? String(current.route);
    const nextDep = input.departureStation ?? String(current.departureStation);
    const nextArr = input.arrivalStation ?? String(current.arrivalStation);
    const nextFrom = input.effectiveFrom ?? current.effectiveFrom;
    const nextUntil =
      input.effectiveUntil !== undefined
        ? input.effectiveUntil
        : current.effectiveUntil;

    if (nextDep === nextArr) {
      throw new ApiError(
        400,
        'Departure and arrival stations cannot be the same'
      );
    }

    if (nextUntil && new Date(nextUntil) < new Date(nextFrom)) {
      throw new ApiError(
        400,
        'effectiveUntil must be on or after effectiveFrom'
      );
    }

    await verifyScheduleReferences({
      train: nextTrain,
      route: nextRoute,
      departureStation: nextDep,
      arrivalStation: nextArr,
    });

    const payload: UpdateScheduleInput = {
      ...input,
      ...(input.operatingDays
        ? { operatingDays: [...new Set(input.operatingDays)] }
        : {}),
    };

    const updated = await ScheduleModel.findByIdAndUpdate(id, payload, {
      new: true,
      runValidators: true,
    }).lean();

    return updated;
  },

  async remove(id: string) {
    const deleted = await ScheduleModel.findByIdAndDelete(id).lean();
    if (!deleted) {
      throw new ApiError(404, 'Schedule not found');
    }
    return deleted;
  },
};
