import type { Types } from 'mongoose';
import type { CoachClass, TrainType } from '../../constants/railway.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  getDhakaDayBounds,
  getDhakaOperatingDay,
  isOvernightSchedule,
} from '../../utils/date.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
import { CoachModel } from '../coaches/coach.model.js';
import { RouteModel } from '../routes/route.model.js';
import { ScheduleModel } from '../schedules/schedule.model.js';
import { StationModel } from '../stations/station.model.js';
import type { ITrain } from '../trains/train.model.js';

export interface SearchTrainsParams {
  from: string;
  to: string;
  date: string;
  passengers?: number;
  trainType?: TrainType;
  coachClass?: CoachClass;
  page?: number;
  limit?: number;
  sortBy?: 'departureTime' | 'arrivalTime' | 'journeyDuration';
  sortOrder?: 'asc' | 'desc';
}

interface PopulatedRoute {
  _id: Types.ObjectId;
  routeCode: string;
  distance: number;
  estimatedDuration: number;
  originStation: Types.ObjectId;
  destinationStation: Types.ObjectId;
  intermediateStations: { station: Types.ObjectId; sequence: number }[];
}

export function routeMatchesSequence(
  route: {
    originStation: unknown;
    destinationStation: unknown;
    intermediateStations?: { station: unknown; sequence: number }[];
  },
  fromId: string,
  toId: string
): boolean {
  const orderedIntermediates = [...(route.intermediateStations ?? [])].sort(
    (a, b) => a.sequence - b.sequence
  );
  const sequence = [
    String(route.originStation),
    ...orderedIntermediates.map((item) => String(item.station)),
    String(route.destinationStation),
  ];

  const fromIndex = sequence.indexOf(fromId);
  const toIndex = sequence.indexOf(toId);
  return fromIndex !== -1 && toIndex !== -1 && fromIndex < toIndex;
}

const ALLOWED_SORT_FIELDS = [
  'departureTime',
  'arrivalTime',
  'journeyDuration',
] as const;

export const searchService = {
  async searchTrains(params: SearchTrainsParams) {
    if (params.from === params.to) {
      throw new ApiError(
        400,
        'Origin and destination stations cannot be the same'
      );
    }

    const [fromStation, toStation] = await Promise.all([
      StationModel.findById(params.from).lean(),
      StationModel.findById(params.to).lean(),
    ]);

    if (!fromStation) {
      throw new ApiError(404, 'Origin station not found');
    }
    if (!toStation) {
      throw new ApiError(404, 'Destination station not found');
    }
    if (!fromStation.isActive) {
      throw new ApiError(400, 'Origin station is currently inactive');
    }
    if (!toStation.isActive) {
      throw new ApiError(400, 'Destination station is currently inactive');
    }

    const operatingDay = getDhakaOperatingDay(params.date);
    const { start: dayStart, end: dayEnd } = getDhakaDayBounds(params.date);
    const { page, limit, skip, sortBy, sortOrder } = parsePagination(
      {
        page: params.page,
        limit: params.limit,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder ?? 'asc',
      },
      ALLOWED_SORT_FIELDS,
      'departureTime'
    );

    // 1. Find active routes that include both stations in valid sequence
    const activeRoutes = (await RouteModel.find({
      isActive: true,
    })
      .select(
        'routeCode distance estimatedDuration originStation destinationStation intermediateStations'
      )
      .lean()) as unknown as PopulatedRoute[];

    const matchingRouteIds = activeRoutes
      .filter((route) => routeMatchesSequence(route, params.from, params.to))
      .map((route) => route._id);

    const searchMeta = {
      from: {
        _id: fromStation._id,
        name: fromStation.name,
        nameBn: fromStation.nameBn,
        code: fromStation.code,
      },
      to: {
        _id: toStation._id,
        name: toStation.name,
        nameBn: toStation.nameBn,
        code: toStation.code,
      },
      date: params.date,
      operatingDay,
      timezone: 'Asia/Dhaka',
      passengers: params.passengers ?? 1,
    };

    if (matchingRouteIds.length === 0) {
      return {
        items: [],
        pagination: buildPaginationMeta(0, page, limit),
        searchMeta,
      };
    }

    // 2. Match active schedules with exact departure/arrival stations (no fabricated timings)
    const matchingSchedules = await ScheduleModel.find({
      route: { $in: matchingRouteIds },
      departureStation: params.from,
      arrivalStation: params.to,
      isActive: true,
      operatingDays: operatingDay,
      effectiveFrom: { $lte: dayEnd },
      $or: [{ effectiveUntil: null }, { effectiveUntil: { $gte: dayStart } }],
    })
      .populate<{ train: (ITrain & { _id: Types.ObjectId }) | null }>(
        'train',
        'name nameBn trainNumber trainType coachClasses operatingDays isActive dataSource lastVerifiedAt'
      )
      .populate<{ route: PopulatedRoute | null }>(
        'route',
        'routeCode distance estimatedDuration'
      )
      .lean();

    // 3. Filter active trains & optional trainType / coachClass filters
    const filtered = matchingSchedules.filter((schedule) => {
      const train = schedule.train;
      if (!train || !train.isActive) return false;
      if (params.trainType && train.trainType !== params.trainType) {
        return false;
      }
      if (params.coachClass && !train.coachClasses.includes(params.coachClass)) {
        return false;
      }
      return true;
    });

    // 4. Stable sorting
    filtered.sort((a, b) => {
      const valA = a[sortBy as keyof typeof a];
      const valB = b[sortBy as keyof typeof b];
      if (typeof valA === 'number' && typeof valB === 'number') {
        return (valA - valB) * sortOrder;
      }
      return String(valA).localeCompare(String(valB)) * sortOrder;
    });

    const total = filtered.length;
    const paged = filtered.slice(skip, skip + limit);

    // 5. Aggregate coach & static seat inventory counts in one query (no N+1)
    const trainIds = [...new Set(paged.map((s) => s.train!._id))];
    const coachStats =
      trainIds.length > 0
        ? await CoachModel.aggregate<{
            _id: Types.ObjectId;
            coachCount: number;
            totalSeats: number;
          }>([
            { $match: { train: { $in: trainIds }, isActive: true } },
            {
              $group: {
                _id: '$train',
                coachCount: { $sum: 1 },
                totalSeats: { $sum: '$totalSeats' },
              },
            },
          ])
        : [];

    const coachSummaryMap = new Map(
      coachStats.map((stat) => [
        String(stat._id),
        { coachCount: stat.coachCount, totalSeats: stat.totalSeats },
      ])
    );

    const items = paged.map((schedule) => {
      const train = schedule.train!;
      const summary = coachSummaryMap.get(String(train._id)) ?? {
        coachCount: 0,
        totalSeats: 0,
      };
      return {
        scheduleId: schedule._id,
        train: {
          _id: train._id,
          name: train.name,
          nameBn: train.nameBn,
          trainNumber: train.trainNumber,
          trainType: train.trainType,
          coachClasses: train.coachClasses,
          operatingDays: train.operatingDays,
          dataSource: train.dataSource,
          lastVerifiedAt: train.lastVerifiedAt,
        },
        route: schedule.route
          ? {
              _id: schedule.route._id,
              routeCode: schedule.route.routeCode,
              distance: schedule.route.distance,
              estimatedDuration: schedule.route.estimatedDuration,
            }
          : null,
        originStation: searchMeta.from,
        destinationStation: searchMeta.to,
        departureTime: schedule.departureTime,
        arrivalTime: schedule.arrivalTime,
        journeyDuration: schedule.journeyDuration,
        isOvernight: isOvernightSchedule(
          schedule.departureTime,
          schedule.arrivalTime
        ),
        operatingDays: schedule.operatingDays,
        dataSource: schedule.dataSource,
        lastVerifiedAt: schedule.lastVerifiedAt,
        scheduleVerified: Boolean(schedule.lastVerifiedAt),
        fare: null,
        fareStatus: 'UNAVAILABLE' as const,
        availabilityStatus: 'CONFIRM_DURING_BOOKING' as const,
        coachSummary: summary,
      };
    });

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
      searchMeta,
    };
  },
};
