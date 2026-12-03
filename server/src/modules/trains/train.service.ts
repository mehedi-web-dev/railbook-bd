import type {
  CoachClass,
  DataSource,
  OperatingDay,
  TrainType,
} from '../../constants/railway.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from '../../utils/pagination.js';
import { TrainModel } from './train.model.js';

const ALLOWED_SORT_FIELDS = ['name', 'trainNumber', 'trainType', 'createdAt'] as const;

export interface CreateTrainInput {
  name: string;
  nameBn: string;
  trainNumber: string;
  trainType: TrainType;
  description?: string;
  coachClasses: CoachClass[];
  operatingDays: OperatingDay[];
  isActive?: boolean;
  dataSource?: DataSource;
  lastVerifiedAt?: Date | null;
}

export type UpdateTrainInput = Partial<CreateTrainInput>;

export interface ListTrainsQuery {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  isActive?: boolean;
  trainType?: TrainType;
  coachClass?: CoachClass;
  dataSource?: DataSource;
}

export const trainService = {
  async create(input: CreateTrainInput) {
    const normalizedNumber = input.trainNumber.trim().toUpperCase();
    const existing = await TrainModel.findOne({
      trainNumber: normalizedNumber,
    }).lean();
    if (existing) {
      throw new ApiError(
        409,
        `Train with number ${normalizedNumber} already exists`
      );
    }

    const train = await TrainModel.create({
      ...input,
      trainNumber: normalizedNumber,
      coachClasses: [...new Set(input.coachClasses)],
      operatingDays: [...new Set(input.operatingDays)],
    });
    return train.toObject();
  },

  async list(query: ListTrainsQuery) {
    const { page, limit, skip, sortBy, sortOrder } = parsePagination(
      query,
      ALLOWED_SORT_FIELDS,
      'trainNumber'
    );

    const filter: Record<string, unknown> = {
      isActive: query.isActive ?? true,
    };

    if (query.trainType) filter.trainType = query.trainType;
    if (query.coachClass) filter.coachClasses = query.coachClass;
    if (query.dataSource) filter.dataSource = query.dataSource;

    if (query.search) {
      const safeRegex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [
        { name: safeRegex },
        { nameBn: safeRegex },
        { trainNumber: safeRegex },
      ];
    }

    const [items, total] = await Promise.all([
      TrainModel.find(filter)
        .sort({ [sortBy]: sortOrder, _id: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      TrainModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async search(q: string, limit = 10) {
    const safeRegex = new RegExp(escapeRegex(q), 'i');
    return TrainModel.find({
      isActive: true,
      $or: [
        { name: safeRegex },
        { nameBn: safeRegex },
        { trainNumber: safeRegex },
      ],
    })
      .sort({ trainNumber: 1 })
      .limit(Math.min(limit, 50))
      .lean();
  },

  async getById(id: string) {
    const train = await TrainModel.findById(id).lean();
    if (!train) {
      throw new ApiError(404, 'Train not found');
    }
    return train;
  },

  async update(id: string, input: UpdateTrainInput) {
    if (input.trainNumber) {
      const normalizedNumber = input.trainNumber.trim().toUpperCase();
      const duplicate = await TrainModel.findOne({
        trainNumber: normalizedNumber,
        _id: { $ne: id },
      }).lean();
      if (duplicate) {
        throw new ApiError(
          409,
          `Train with number ${normalizedNumber} already exists`
        );
      }
      input.trainNumber = normalizedNumber;
    }

    const payload: UpdateTrainInput = {
      ...input,
      ...(input.coachClasses
        ? { coachClasses: [...new Set(input.coachClasses)] }
        : {}),
      ...(input.operatingDays
        ? { operatingDays: [...new Set(input.operatingDays)] }
        : {}),
    };

    const updated = await TrainModel.findByIdAndUpdate(id, payload, {
      new: true,
      runValidators: true,
    }).lean();

    if (!updated) {
      throw new ApiError(404, 'Train not found');
    }

    return updated;
  },

  async remove(id: string) {
    const deleted = await TrainModel.findByIdAndDelete(id).lean();
    if (!deleted) {
      throw new ApiError(404, 'Train not found');
    }
    return deleted;
  },
};
