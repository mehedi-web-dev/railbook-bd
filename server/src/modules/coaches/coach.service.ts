import type { CoachClass } from '../../constants/railway.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
import { TrainModel } from '../trains/train.model.js';
import { CoachModel, type SeatLayout } from './coach.model.js';

const ALLOWED_SORT_FIELDS = ['coachCode', 'coachClass', 'totalSeats', 'createdAt'] as const;

export interface CreateCoachInput {
  train: string;
  coachCode: string;
  coachClass: CoachClass;
  totalSeats: number;
  seatLayout: SeatLayout;
  isActive?: boolean;
}

export type UpdateCoachInput = Partial<Omit<CreateCoachInput, 'train'>>;

export interface ListCoachesQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  isActive?: boolean;
}

export const coachService = {
  async create(input: CreateCoachInput) {
    const train = await TrainModel.findById(input.train).lean();
    if (!train) {
      throw new ApiError(400, 'Referenced train does not exist');
    }

    if (!train.coachClasses.includes(input.coachClass)) {
      throw new ApiError(
        400,
        `Coach class ${input.coachClass} is not supported by train ${train.trainNumber}`
      );
    }

    const normalizedCode = input.coachCode.trim().toUpperCase();
    const duplicate = await CoachModel.findOne({
      train: input.train,
      coachCode: normalizedCode,
    }).lean();

    if (duplicate) {
      throw new ApiError(
        409,
        `Coach ${normalizedCode} already exists on this train`
      );
    }

    const coach = await CoachModel.create({
      ...input,
      coachCode: normalizedCode,
    });

    return coach.toObject();
  },

  async listByTrain(trainId: string, query: ListCoachesQuery) {
    const trainExists = await TrainModel.exists({ _id: trainId });
    if (!trainExists) {
      throw new ApiError(404, 'Train not found');
    }

    const { page, limit, skip, sortBy, sortOrder } = parsePagination(
      query,
      ALLOWED_SORT_FIELDS,
      'coachCode'
    );

    const filter: Record<string, unknown> = {
      train: trainId,
      isActive: query.isActive ?? true,
    };

    const [items, total] = await Promise.all([
      CoachModel.find(filter)
        .sort({ [sortBy]: sortOrder, _id: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      CoachModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async update(id: string, input: UpdateCoachInput) {
    const current = await CoachModel.findById(id).lean();
    if (!current) {
      throw new ApiError(404, 'Coach not found');
    }

    if (input.coachClass) {
      const train = await TrainModel.findById(current.train).lean();
      if (!train || !train.coachClasses.includes(input.coachClass)) {
        throw new ApiError(
          400,
          `Coach class ${input.coachClass} is not supported by the train`
        );
      }
    }

    const nextTotalSeats = input.totalSeats ?? current.totalSeats;
    const nextLayout = input.seatLayout ?? current.seatLayout;
    if (nextLayout.rows * nextLayout.columns < nextTotalSeats) {
      throw new ApiError(
        400,
        'seatLayout capacity (rows * columns) must be >= totalSeats'
      );
    }

    if (input.coachCode) {
      const normalizedCode = input.coachCode.trim().toUpperCase();
      const duplicate = await CoachModel.findOne({
        train: current.train,
        coachCode: normalizedCode,
        _id: { $ne: id },
      }).lean();
      if (duplicate) {
        throw new ApiError(
          409,
          `Coach ${normalizedCode} already exists on this train`
        );
      }
      input.coachCode = normalizedCode;
    }

    const updated = await CoachModel.findByIdAndUpdate(id, input, {
      new: true,
      runValidators: true,
    }).lean();

    return updated;
  },

  async remove(id: string) {
    const deleted = await CoachModel.findByIdAndDelete(id).lean();
    if (!deleted) {
      throw new ApiError(404, 'Coach not found');
    }
    return deleted;
  },
};
