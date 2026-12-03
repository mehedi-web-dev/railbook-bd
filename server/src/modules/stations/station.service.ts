import { ApiError } from '../../utils/ApiError.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from '../../utils/pagination.js';
import { RouteModel } from '../routes/route.model.js';
import { ScheduleModel } from '../schedules/schedule.model.js';
import { StationModel, type IStation } from './station.model.js';

const ALLOWED_SORT_FIELDS = ['name', 'code', 'division', 'createdAt'] as const;

export interface CreateStationInput {
  name: string;
  nameBn: string;
  code: string;
  division: string;
  district: string;
  address: string;
  coordinates?: { lat: number; lng: number };
  isActive?: boolean;
}

export type UpdateStationInput = Partial<CreateStationInput>;

export interface ListStationsQuery {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  isActive?: boolean;
  division?: string;
}

export const stationService = {
  async create(input: CreateStationInput) {
    const normalizedCode = input.code.trim().toUpperCase();
    const existing = await StationModel.findOne({ code: normalizedCode }).lean();
    if (existing) {
      throw new ApiError(409, `Station with code ${normalizedCode} already exists`);
    }

    const station = await StationModel.create({
      ...input,
      code: normalizedCode,
    });
    return station.toObject();
  },

  async list(query: ListStationsQuery) {
    const { page, limit, skip, sortBy, sortOrder } = parsePagination(
      query,
      ALLOWED_SORT_FIELDS,
      'name'
    );

    const filter: Record<string, unknown> = {
      isActive: query.isActive ?? true,
    };

    if (query.division) {
      filter.division = new RegExp(`^${escapeRegex(query.division)}$`, 'i');
    }

    if (query.search) {
      const safeRegex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [
        { name: safeRegex },
        { nameBn: safeRegex },
        { code: safeRegex },
        { district: safeRegex },
      ];
    }

    const [items, total] = await Promise.all([
      StationModel.find(filter)
        .sort({ [sortBy]: sortOrder, _id: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      StationModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async search(q: string, limit = 10) {
    const safeRegex = new RegExp(escapeRegex(q), 'i');
    return StationModel.find({
      isActive: true,
      $or: [
        { name: safeRegex },
        { nameBn: safeRegex },
        { code: safeRegex },
        { district: safeRegex },
        { division: safeRegex },
      ],
    })
      .sort({ name: 1 })
      .limit(Math.min(limit, 50))
      .lean();
  },

  async getById(id: string): Promise<IStation & { _id: unknown }> {
    const station = await StationModel.findById(id).lean();
    if (!station) {
      throw new ApiError(404, 'Station not found');
    }
    return station;
  },

  async update(id: string, input: UpdateStationInput) {
    if (input.code) {
      const normalizedCode = input.code.trim().toUpperCase();
      const duplicate = await StationModel.findOne({
        code: normalizedCode,
        _id: { $ne: id },
      }).lean();
      if (duplicate) {
        throw new ApiError(
          409,
          `Station with code ${normalizedCode} already exists`
        );
      }
      input.code = normalizedCode;
    }

    const updated = await StationModel.findByIdAndUpdate(id, input, {
      new: true,
      runValidators: true,
    }).lean();

    if (!updated) {
      throw new ApiError(404, 'Station not found');
    }

    return updated;
  },

  async remove(id: string) {
    const [routeRef, scheduleRef] = await Promise.all([
      RouteModel.exists({
        $or: [
          { originStation: id },
          { destinationStation: id },
          { 'intermediateStations.station': id },
        ],
      }),
      ScheduleModel.exists({
        $or: [{ departureStation: id }, { arrivalStation: id }],
      }),
    ]);

    if (routeRef || scheduleRef) {
      throw new ApiError(
        409,
        'Cannot delete station because it is referenced by existing routes or schedules'
      );
    }

    const deleted = await StationModel.findByIdAndDelete(id).lean();
    if (!deleted) {
      throw new ApiError(404, 'Station not found');
    }
    return deleted;
  },
};
