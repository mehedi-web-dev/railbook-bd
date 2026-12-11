import type { CoachClass, DataSource, TrainType } from '../../constants/railway.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from '../../utils/pagination.js';
import { auditLogService } from '../audit-logs/auditLog.service.js';
import { StationModel } from '../stations/station.model.js';
import { TrainModel } from '../trains/train.model.js';
import { FareModel, type FareStatus } from './fare.model.js';

export interface CreateFareInput {
  originStation: string;
  destinationStation: string;
  train?: string | null;
  trainType?: TrainType | null;
  coachClass: CoachClass;
  baseFare: number;
  vat?: number;
  serviceCharge?: number;
  effectiveFrom: Date;
  effectiveUntil?: Date | null;
  sourceDocumentTitle: string;
  sourceUrl: string;
  sourcePublicationDate?: string | null;
  retrievedDate: string;
  dataSource?: DataSource;
}

const FARE_POPULATE = [
  { path: 'originStation', select: 'name nameBn code' },
  { path: 'destinationStation', select: 'name nameBn code' },
  { path: 'train', select: 'name nameBn trainNumber trainType' },
];

export const fareService = {
  async list(query: {
    page?: unknown;
    limit?: unknown;
    search?: string;
    verificationStatus?: FareStatus;
    coachClass?: CoachClass;
  }) {
    const { page, limit, skip } = parsePagination(
      query as { page?: number | string; limit?: number | string },
      ['createdAt', 'effectiveFrom', 'totalFare'],
      'createdAt'
    );

    const filter: Record<string, unknown> = {};
    if (query.verificationStatus) {
      filter.verificationStatus = query.verificationStatus;
    }
    if (query.coachClass) {
      filter.coachClass = query.coachClass;
    }
    if (query.search) {
      const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
      filter.$or = [{ sourceDocumentTitle: regex }, { sourceUrl: regex }];
    }

    const [items, total] = await Promise.all([
      FareModel.find(filter)
        .populate(FARE_POPULATE)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      FareModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async getById(id: string) {
    const fare = await FareModel.findById(id).populate(FARE_POPULATE).lean();
    if (!fare) {
      throw new ApiError(404, 'Fare record not found');
    }
    return fare;
  },

  async createDraft(
    input: CreateFareInput,
    adminUserId: string,
    adminEmail?: string
  ) {
    if (input.originStation === input.destinationStation) {
      throw new ApiError(400, 'Origin and destination stations cannot be the same');
    }

    const [origin, dest] = await Promise.all([
      StationModel.findById(input.originStation).select('_id').lean(),
      StationModel.findById(input.destinationStation).select('_id').lean(),
    ]);
    if (!origin || !dest) {
      throw new ApiError(400, 'Invalid origin or destination station reference');
    }

    if (input.train) {
      const train = await TrainModel.findById(input.train).select('_id').lean();
      if (!train) {
        throw new ApiError(400, 'Invalid train reference');
      }
    }

    const existingDuplicate = await FareModel.findOne({
      originStation: input.originStation,
      destinationStation: input.destinationStation,
      coachClass: input.coachClass,
      train: input.train ?? null,
      effectiveFrom: input.effectiveFrom,
      verificationStatus: { $in: ['DRAFT', 'PENDING_REVIEW', 'VERIFIED'] },
    }).lean();

    if (existingDuplicate) {
      throw new ApiError(
        409,
        'A fare record for this route, class, train, and effective date already exists'
      );
    }

    const vat = input.vat ?? 0;
    const serviceCharge = input.serviceCharge ?? 0;
    const totalFare = input.baseFare + vat + serviceCharge;

    const fare = await FareModel.create({
      originStation: input.originStation,
      destinationStation: input.destinationStation,
      train: input.train ?? null,
      trainType: input.trainType ?? null,
      coachClass: input.coachClass,
      baseFare: input.baseFare,
      vat,
      serviceCharge,
      totalFare,
      currency: 'BDT',
      effectiveFrom: input.effectiveFrom,
      effectiveUntil: input.effectiveUntil ?? null,
      sourceDocumentTitle: input.sourceDocumentTitle,
      sourceUrl: input.sourceUrl,
      sourcePublicationDate: input.sourcePublicationDate ?? null,
      retrievedDate: input.retrievedDate,
      verificationStatus: 'DRAFT',
      dataSource: input.dataSource ?? 'official_verified',
      version: 1,
      createdBy: adminUserId,
      history: [
        {
          action: 'CREATED',
          actorId: adminUserId,
          actorEmail: adminEmail,
          newStatus: 'DRAFT',
          timestamp: new Date(),
        },
      ],
    });

    await auditLogService.record({
      adminUserId,
      adminEmail,
      action: 'CREATE',
      targetEntity: 'Fare',
      targetId: String(fare._id),
      newState: {
        verificationStatus: 'DRAFT',
        totalFare,
        sourceDocumentTitle: fare.sourceDocumentTitle,
      },
    });

    return this.getById(String(fare._id));
  },

  async updateDraft(
    id: string,
    input: Partial<CreateFareInput>,
    adminUserId: string,
    adminEmail?: string
  ) {
    const fare = await FareModel.findById(id);
    if (!fare) {
      throw new ApiError(404, 'Fare record not found');
    }
    if (
      fare.verificationStatus !== 'DRAFT' &&
      fare.verificationStatus !== 'REJECTED'
    ) {
      throw new ApiError(
        400,
        `Cannot edit a fare with status ${fare.verificationStatus}; create a new version instead`
      );
    }

    const prevState = {
      baseFare: fare.baseFare,
      totalFare: fare.totalFare,
      verificationStatus: fare.verificationStatus,
    };

    Object.assign(fare, input);
    fare.totalFare = fare.baseFare + fare.vat + fare.serviceCharge;
    if (fare.verificationStatus === 'REJECTED') {
      fare.verificationStatus = 'DRAFT';
      fare.rejectionReason = null;
    }

    fare.history.push({
      action: 'UPDATED',
      actorId: adminUserId,
      actorEmail: adminEmail,
      previousStatus: prevState.verificationStatus,
      newStatus: fare.verificationStatus,
      timestamp: new Date(),
    });

    await fare.save();

    await auditLogService.record({
      adminUserId,
      adminEmail,
      action: 'UPDATE',
      targetEntity: 'Fare',
      targetId: String(fare._id),
      previousState: prevState,
      newState: {
        baseFare: fare.baseFare,
        totalFare: fare.totalFare,
        verificationStatus: fare.verificationStatus,
      },
    });

    return this.getById(String(fare._id));
  },

  async createNewVersion(
    id: string,
    input: Partial<CreateFareInput>,
    adminUserId: string,
    adminEmail?: string
  ) {
    const prev = await FareModel.findById(id).lean();
    if (!prev) {
      throw new ApiError(404, 'Previous fare record not found');
    }

    const baseFare = input.baseFare ?? prev.baseFare;
    const vat = input.vat ?? prev.vat;
    const serviceCharge = input.serviceCharge ?? prev.serviceCharge;
    const totalFare = baseFare + vat + serviceCharge;

    const nextFare = await FareModel.create({
      originStation: input.originStation ?? prev.originStation,
      destinationStation: input.destinationStation ?? prev.destinationStation,
      train: input.train !== undefined ? input.train : prev.train,
      trainType:
        input.trainType !== undefined ? input.trainType : prev.trainType,
      coachClass: input.coachClass ?? prev.coachClass,
      baseFare,
      vat,
      serviceCharge,
      totalFare,
      currency: 'BDT',
      effectiveFrom: input.effectiveFrom ?? prev.effectiveFrom,
      effectiveUntil:
        input.effectiveUntil !== undefined
          ? input.effectiveUntil
          : prev.effectiveUntil,
      sourceDocumentTitle:
        input.sourceDocumentTitle ?? prev.sourceDocumentTitle,
      sourceUrl: input.sourceUrl ?? prev.sourceUrl,
      sourcePublicationDate:
        input.sourcePublicationDate ?? prev.sourcePublicationDate,
      retrievedDate: input.retrievedDate ?? prev.retrievedDate,
      verificationStatus: 'DRAFT',
      dataSource: input.dataSource ?? prev.dataSource,
      version: prev.version + 1,
      previousVersionId: prev._id,
      createdBy: adminUserId,
      history: [
        {
          action: 'VERSION_CREATED',
          actorId: adminUserId,
          actorEmail: adminEmail,
          note: `Cloned from v${prev.version}`,
          newStatus: 'DRAFT',
          timestamp: new Date(),
        },
      ],
    });

    await auditLogService.record({
      adminUserId,
      adminEmail,
      action: 'CREATE',
      targetEntity: 'Fare',
      targetId: String(nextFare._id),
      newState: {
        version: nextFare.version,
        previousVersionId: String(prev._id),
        verificationStatus: 'DRAFT',
      },
    });

    return this.getById(String(nextFare._id));
  },

  async submitForReview(id: string, adminUserId: string, adminEmail?: string) {
    const fare = await FareModel.findById(id);
    if (!fare) {
      throw new ApiError(404, 'Fare record not found');
    }
    if (
      fare.verificationStatus !== 'DRAFT' &&
      fare.verificationStatus !== 'REJECTED'
    ) {
      throw new ApiError(
        400,
        `Cannot submit a fare with status ${fare.verificationStatus}`
      );
    }
    if (!fare.sourceDocumentTitle || !fare.sourceUrl || !fare.retrievedDate) {
      throw new ApiError(
        400,
        'Source evidence (title, URL, and retrievedDate) is required before review'
      );
    }

    const prevStatus = fare.verificationStatus;
    fare.verificationStatus = 'PENDING_REVIEW';
    fare.submittedBy = adminUserId;
    fare.submittedAt = new Date();
    fare.history.push({
      action: 'SUBMITTED_FOR_REVIEW',
      actorId: adminUserId,
      actorEmail: adminEmail,
      previousStatus: prevStatus,
      newStatus: 'PENDING_REVIEW',
      timestamp: new Date(),
    });
    await fare.save();

    await auditLogService.record({
      adminUserId,
      adminEmail,
      action: 'STATUS_CHANGE',
      targetEntity: 'Fare',
      targetId: String(fare._id),
      previousState: { verificationStatus: prevStatus },
      newState: { verificationStatus: 'PENDING_REVIEW' },
    });

    return this.getById(String(fare._id));
  },

  async approve(id: string, adminUserId: string, adminEmail?: string) {
    const fare = await FareModel.findById(id);
    if (!fare) {
      throw new ApiError(404, 'Fare record not found');
    }
    if (fare.verificationStatus !== 'PENDING_REVIEW') {
      throw new ApiError(
        400,
        `Only PENDING_REVIEW fares can be approved (current: ${fare.verificationStatus})`
      );
    }
    if (fare.dataSource === 'demo') {
      throw new ApiError(
        400,
        'Demo fares cannot be marked VERIFIED'
      );
    }
    if (
      fare.submittedBy === adminUserId ||
      (!fare.submittedBy && fare.createdBy === adminUserId)
    ) {
      throw new ApiError(
        403,
        'Self-approval is not permitted: a different administrator must approve this fare'
      );
    }
    if (fare.effectiveUntil && fare.effectiveUntil <= new Date()) {
      throw new ApiError(400, 'Cannot approve an already expired fare');
    }

    fare.verificationStatus = 'VERIFIED';
    fare.reviewedBy = adminUserId;
    fare.verifiedAt = new Date();
    fare.rejectionReason = null;
    fare.history.push({
      action: 'APPROVED',
      actorId: adminUserId,
      actorEmail: adminEmail,
      previousStatus: 'PENDING_REVIEW',
      newStatus: 'VERIFIED',
      timestamp: new Date(),
    });
    await fare.save();

    await auditLogService.record({
      adminUserId,
      adminEmail,
      action: 'STATUS_CHANGE',
      targetEntity: 'Fare',
      targetId: String(fare._id),
      previousState: { verificationStatus: 'PENDING_REVIEW' },
      newState: {
        verificationStatus: 'VERIFIED',
        verifiedAt: fare.verifiedAt,
      },
    });

    return this.getById(String(fare._id));
  },

  async reject(
    id: string,
    reason: string,
    adminUserId: string,
    adminEmail?: string
  ) {
    const fare = await FareModel.findById(id);
    if (!fare) {
      throw new ApiError(404, 'Fare record not found');
    }
    if (fare.verificationStatus !== 'PENDING_REVIEW') {
      throw new ApiError(
        400,
        `Only PENDING_REVIEW fares can be rejected (current: ${fare.verificationStatus})`
      );
    }

    fare.verificationStatus = 'REJECTED';
    fare.reviewedBy = adminUserId;
    fare.rejectionReason = reason;
    fare.history.push({
      action: 'REJECTED',
      actorId: adminUserId,
      actorEmail: adminEmail,
      note: reason,
      previousStatus: 'PENDING_REVIEW',
      newStatus: 'REJECTED',
      timestamp: new Date(),
    });
    await fare.save();

    await auditLogService.record({
      adminUserId,
      adminEmail,
      action: 'STATUS_CHANGE',
      targetEntity: 'Fare',
      targetId: String(fare._id),
      previousState: { verificationStatus: 'PENDING_REVIEW' },
      newState: { verificationStatus: 'REJECTED', rejectionReason: reason },
    });

    return this.getById(String(fare._id));
  },

  async expire(id: string, adminUserId: string, adminEmail?: string) {
    const fare = await FareModel.findById(id);
    if (!fare) {
      throw new ApiError(404, 'Fare record not found');
    }
    if (fare.verificationStatus !== 'VERIFIED') {
      throw new ApiError(400, 'Only VERIFIED fares can be marked EXPIRED');
    }

    fare.verificationStatus = 'EXPIRED';
    fare.history.push({
      action: 'EXPIRED',
      actorId: adminUserId,
      actorEmail: adminEmail,
      previousStatus: 'VERIFIED',
      newStatus: 'EXPIRED',
      timestamp: new Date(),
    });
    await fare.save();

    await auditLogService.record({
      adminUserId,
      adminEmail,
      action: 'STATUS_CHANGE',
      targetEntity: 'Fare',
      targetId: String(fare._id),
      previousState: { verificationStatus: 'VERIFIED' },
      newState: { verificationStatus: 'EXPIRED' },
    });

    return this.getById(String(fare._id));
  },

  async findActiveVerifiedFare(params: {
    originStation: unknown;
    destinationStation: unknown;
    trainId?: unknown;
    trainType?: TrainType;
    coachClass: CoachClass;
    asOfDate?: Date;
  }) {
    const now = params.asOfDate ?? new Date();
    const candidates = await FareModel.find({
      originStation: params.originStation as never,
      destinationStation: params.destinationStation as never,
      coachClass: params.coachClass,
      verificationStatus: 'VERIFIED',
      dataSource: 'official_verified',
      effectiveFrom: { $lte: now },
      $or: [{ effectiveUntil: null }, { effectiveUntil: { $gt: now } }],
    })
      .sort({ version: -1, verifiedAt: -1 })
      .lean();

    if (candidates.length === 0) return null;

    if (params.trainId) {
      const exactTrain = candidates.find(
        (f) => f.train && String(f.train) === String(params.trainId)
      );
      if (exactTrain) return exactTrain;
    }
    if (params.trainType) {
      const byType = candidates.find(
        (f) => !f.train && f.trainType === params.trainType
      );
      if (byType) return byType;
    }
    return candidates.find((f) => !f.train && !f.trainType) ?? candidates[0];
  },
};
