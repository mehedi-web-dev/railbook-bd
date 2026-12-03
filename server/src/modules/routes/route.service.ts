import { ApiError } from '../../utils/ApiError.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from '../../utils/pagination.js';
import { StationModel } from '../stations/station.model.js';
import { TrainModel } from '../trains/train.model.js';
import { RouteModel } from './route.model.js';

const ALLOWED_SORT_FIELDS = ['routeCode', 'distance', 'estimatedDuration', 'createdAt'] as const;

export interface IntermediateStationInput {
  station: string;
  sequence: number;
  distanceFromOriginKm?: number;
}

export interface CreateRouteInput {
  train: string;
  originStation: string;
  destinationStation: string;
  intermediateStations?: IntermediateStationInput[];
  distance: number;
  estimatedDuration: number;
  routeCode: string;
  isActive?: boolean;
}

export type UpdateRouteInput = Partial<CreateRouteInput>;

export interface ListRoutesQuery {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  isActive?: boolean;
  train?: string;
  originStation?: string;
  destinationStation?: string;
}

async function verifyRouteReferences(params: {
  train?: string;
  originStation?: string;
  destinationStation?: string;
  intermediateStations?: IntermediateStationInput[];
}) {
  if (params.train) {
    const trainExists = await TrainModel.exists({ _id: params.train });
    if (!trainExists) {
      throw new ApiError(400, 'Referenced train does not exist');
    }
  }

  const stationIdsToCheck = new Set<string>();
  if (params.originStation) stationIdsToCheck.add(params.originStation);
  if (params.destinationStation) stationIdsToCheck.add(params.destinationStation);

  if (params.intermediateStations) {
    const seenSequences = new Set<number>();
    for (const item of params.intermediateStations) {
      if (seenSequences.has(item.sequence)) {
        throw new ApiError(
          400,
          `Duplicate intermediate station sequence: ${item.sequence}`
        );
      }
      seenSequences.add(item.sequence);
      stationIdsToCheck.add(item.station);
    }
  }

  if (stationIdsToCheck.size > 0) {
    const ids = [...stationIdsToCheck];
    const foundCount = await StationModel.countDocuments({
      _id: { $in: ids },
    });
    if (foundCount !== ids.length) {
      throw new ApiError(400, 'One or more referenced stations do not exist');
    }
  }
}

export const routeService = {
  async create(input: CreateRouteInput) {
    if (input.originStation === input.destinationStation) {
      throw new ApiError(
        400,
        'Origin station and destination station cannot be the same'
      );
    }

    const normalizedCode = input.routeCode.trim().toUpperCase();
    const existing = await RouteModel.findOne({
      routeCode: normalizedCode,
    }).lean();
    if (existing) {
      throw new ApiError(
        409,
        `Route with code ${normalizedCode} already exists`
      );
    }

    await verifyRouteReferences(input);

    const sortedIntermediates = [...(input.intermediateStations ?? [])].sort(
      (a, b) => a.sequence - b.sequence
    );

    const route = await RouteModel.create({
      ...input,
      routeCode: normalizedCode,
      intermediateStations: sortedIntermediates,
    });

    return route.toObject();
  },

  async list(query: ListRoutesQuery) {
    const { page, limit, skip, sortBy, sortOrder } = parsePagination(
      query,
      ALLOWED_SORT_FIELDS,
      'routeCode'
    );

    const filter: Record<string, unknown> = {
      isActive: query.isActive ?? true,
    };

    if (query.train) filter.train = query.train;
    if (query.originStation) filter.originStation = query.originStation;
    if (query.destinationStation) {
      filter.destinationStation = query.destinationStation;
    }

    if (query.search) {
      filter.routeCode = new RegExp(escapeRegex(query.search), 'i');
    }

    const [items, total] = await Promise.all([
      RouteModel.find(filter)
        .populate('train', 'name nameBn trainNumber trainType')
        .populate('originStation', 'name nameBn code')
        .populate('destinationStation', 'name nameBn code')
        .populate('intermediateStations.station', 'name nameBn code')
        .sort({ [sortBy]: sortOrder, _id: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      RouteModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async getById(id: string) {
    const route = await RouteModel.findById(id)
      .populate('train', 'name nameBn trainNumber trainType coachClasses')
      .populate('originStation', 'name nameBn code division district')
      .populate('destinationStation', 'name nameBn code division district')
      .populate('intermediateStations.station', 'name nameBn code')
      .lean();

    if (!route) {
      throw new ApiError(404, 'Route not found');
    }

    return route;
  },

  async update(id: string, input: UpdateRouteInput) {
    const current = await RouteModel.findById(id).lean();
    if (!current) {
      throw new ApiError(404, 'Route not found');
    }

    const nextOrigin = input.originStation ?? String(current.originStation);
    const nextDest =
      input.destinationStation ?? String(current.destinationStation);

    if (nextOrigin === nextDest) {
      throw new ApiError(
        400,
        'Origin station and destination station cannot be the same'
      );
    }

    if (input.routeCode) {
      const normalizedCode = input.routeCode.trim().toUpperCase();
      const duplicate = await RouteModel.findOne({
        routeCode: normalizedCode,
        _id: { $ne: id },
      }).lean();
      if (duplicate) {
        throw new ApiError(
          409,
          `Route with code ${normalizedCode} already exists`
        );
      }
      input.routeCode = normalizedCode;
    }

    await verifyRouteReferences(input);

    const payload: UpdateRouteInput = {
      ...input,
      ...(input.intermediateStations
        ? {
            intermediateStations: [...input.intermediateStations].sort(
              (a, b) => a.sequence - b.sequence
            ),
          }
        : {}),
    };

    const updated = await RouteModel.findByIdAndUpdate(id, payload, {
      new: true,
      runValidators: true,
    }).lean();

    return updated;
  },

  async remove(id: string) {
    const deleted = await RouteModel.findByIdAndDelete(id).lean();
    if (!deleted) {
      throw new ApiError(404, 'Route not found');
    }
    return deleted;
  },
};
