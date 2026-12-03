import type { SeatPosition, SeatType } from '../../constants/railway.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
import { CoachModel } from '../coaches/coach.model.js';
import { SeatReservationModel } from '../seat-reservations/seatReservation.model.js';
import { SeatModel } from './seat.model.js';

const ALLOWED_SORT_FIELDS = ['seatNumber', 'seatType', 'seatPosition', 'createdAt'] as const;

export interface BulkSeatItemInput {
  seatNumber: string;
  seatType: SeatType;
  seatPosition: SeatPosition;
  isActive?: boolean;
}

export interface BulkCreateSeatsInput {
  coach: string;
  train?: string;
  seats: BulkSeatItemInput[];
}

export type UpdateSeatInput = Partial<BulkSeatItemInput>;

export interface ListSeatsQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  isActive?: boolean;
}

export const seatService = {
  async bulkCreate(input: BulkCreateSeatsInput) {
    const coach = await CoachModel.findById(input.coach).lean();
    if (!coach) {
      throw new ApiError(400, 'Referenced coach does not exist');
    }

    if (input.train && String(coach.train) !== String(input.train)) {
      throw new ApiError(
        400,
        'Specified train does not match the referenced coach'
      );
    }

    const normalizedSeats = input.seats.map((s) => ({
      ...s,
      seatNumber: s.seatNumber.trim().toUpperCase(),
    }));

    // Check duplicates within request payload
    const seen = new Set<string>();
    for (const s of normalizedSeats) {
      if (seen.has(s.seatNumber)) {
        throw new ApiError(
          400,
          `Duplicate seatNumber in request: ${s.seatNumber}`
        );
      }
      seen.add(s.seatNumber);
    }

    // Check capacity
    const existingCount = await SeatModel.countDocuments({ coach: input.coach });
    if (existingCount + normalizedSeats.length > coach.totalSeats) {
      throw new ApiError(
        400,
        `Adding ${normalizedSeats.length} seats exceeds coach capacity (${coach.totalSeats})`
      );
    }

    // Check duplicates against existing DB seats
    const existingDuplicates = await SeatModel.find({
      coach: input.coach,
      seatNumber: { $in: [...seen] },
    })
      .select('seatNumber')
      .lean();

    if (existingDuplicates.length > 0) {
      const dupNumbers = existingDuplicates.map((d) => d.seatNumber).join(', ');
      throw new ApiError(
        409,
        `Duplicate seat numbers already exist in this coach: ${dupNumbers}`
      );
    }

    const docs = normalizedSeats.map((s) => ({
      coach: coach._id,
      train: coach.train,
      seatNumber: s.seatNumber,
      seatType: s.seatType,
      seatPosition: s.seatPosition,
      isActive: s.isActive ?? true,
    }));

    const created = await SeatModel.insertMany(docs);
    return created.map((doc) => doc.toObject());
  },

  async listByCoach(coachId: string, query: ListSeatsQuery) {
    const coachExists = await CoachModel.exists({ _id: coachId });
    if (!coachExists) {
      throw new ApiError(404, 'Coach not found');
    }

    const { page, limit, skip, sortBy, sortOrder } = parsePagination(
      query,
      ALLOWED_SORT_FIELDS,
      'seatNumber'
    );

    const filter: Record<string, unknown> = {
      coach: coachId,
      isActive: query.isActive ?? true,
    };

    const [items, total] = await Promise.all([
      SeatModel.find(filter)
        .sort({ [sortBy]: sortOrder, _id: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      SeatModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async update(id: string, input: UpdateSeatInput) {
    const current = await SeatModel.findById(id).lean();
    if (!current) {
      throw new ApiError(404, 'Seat not found');
    }

    const activeReservation = await SeatReservationModel.exists({
      seat: id,
      $or: [
        { status: 'BOOKED' },
        { status: 'HELD', expiresAt: { $gt: new Date() } },
      ],
    });

    if (activeReservation) {
      throw new ApiError(
        409,
        'Cannot modify or deactivate a seat that is currently held or booked'
      );
    }

    if (input.seatNumber) {
      const normalized = input.seatNumber.trim().toUpperCase();
      const duplicate = await SeatModel.findOne({
        coach: current.coach,
        seatNumber: normalized,
        _id: { $ne: id },
      }).lean();

      if (duplicate) {
        throw new ApiError(
          409,
          `Seat ${normalized} already exists in this coach`
        );
      }
      input.seatNumber = normalized;
    }

    const updated = await SeatModel.findByIdAndUpdate(id, input, {
      new: true,
      runValidators: true,
    }).lean();

    return updated;
  },

  async remove(id: string) {
    const activeReservation = await SeatReservationModel.exists({
      seat: id,
      $or: [
        { status: 'BOOKED' },
        { status: 'HELD', expiresAt: { $gt: new Date() } },
      ],
    });

    if (activeReservation) {
      throw new ApiError(
        409,
        'Cannot delete a seat that is currently held or booked'
      );
    }

    const deleted = await SeatModel.findByIdAndDelete(id).lean();
    if (!deleted) {
      throw new ApiError(404, 'Seat not found');
    }
    return deleted;
  },
};
