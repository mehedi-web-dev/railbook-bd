import { getMongoDb } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from '../../utils/pagination.js';
import { auditLogService } from '../audit-logs/auditLog.service.js';
import { BookingModel } from '../bookings/booking.model.js';
import { notificationService } from '../notifications/notification.service.js';
import { PaymentTransactionModel } from '../payment/payment.model.js';
import { RouteModel } from '../routes/route.model.js';
import { ScheduleModel } from '../schedules/schedule.model.js';
import { SeatReservationModel } from '../seat-reservations/seatReservation.model.js';
import { StationModel } from '../stations/station.model.js';
import { ticketService } from '../tickets/ticket.service.js';
import { TrainModel } from '../trains/train.model.js';

export const adminService = {
  async getOverview() {
    const db = getMongoDb();
    const [
      totalUsers,
      totalStations,
      totalActiveTrains,
      totalRoutes,
      totalSchedules,
      totalBookings,
      confirmedBookings,
      pendingBookings,
      cancelledBookings,
      totalPayments,
      successfulPayments,
      failedPayments,
      refundRequiredPayments,
      revenueAgg,
    ] = await Promise.all([
      db.collection('user').countDocuments(),
      StationModel.countDocuments(),
      TrainModel.countDocuments({ isActive: true }),
      RouteModel.countDocuments(),
      ScheduleModel.countDocuments(),
      BookingModel.countDocuments(),
      BookingModel.countDocuments({ bookingStatus: 'CONFIRMED' }),
      BookingModel.countDocuments({ bookingStatus: 'PENDING_PAYMENT' }),
      BookingModel.countDocuments({ bookingStatus: 'CANCELLED' }),
      PaymentTransactionModel.countDocuments(),
      PaymentTransactionModel.countDocuments({
        paymentStatus: 'PAID',
        validationStatus: 'VALIDATED',
      }),
      PaymentTransactionModel.countDocuments({ paymentStatus: 'FAILED' }),
      PaymentTransactionModel.countDocuments({
        paymentStatus: 'REFUND_REQUIRED',
      }),
      PaymentTransactionModel.aggregate<{ total: number }>([
        {
          $match: {
            paymentStatus: 'PAID',
            validationStatus: 'VALIDATED',
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
    ]);

    return {
      totalUsers,
      totalStations,
      totalActiveTrains,
      totalRoutes,
      totalSchedules,
      totalBookings,
      confirmedBookings,
      pendingBookings,
      cancelledBookings,
      totalPayments,
      successfulPayments,
      failedPayments,
      refundRequiredPayments,
      verifiedRevenue: revenueAgg[0]?.total ?? 0,
      currency: 'BDT',
    };
  },

  async getReports() {
    const [
      bookingByStatus,
      paymentByStatus,
      dailyTrends,
      monthlyTrends,
      trainPopularity,
      routePopularity,
    ] = await Promise.all([
      BookingModel.aggregate<{ _id: string; count: number }>([
        { $group: { _id: '$bookingStatus', count: { $sum: 1 } } },
      ]),
      PaymentTransactionModel.aggregate<{
        _id: string;
        count: number;
        totalAmount: number;
      }>([
        {
          $group: {
            _id: '$paymentStatus',
            count: { $sum: 1 },
            totalAmount: { $sum: '$amount' },
          },
        },
      ]),
      BookingModel.aggregate<{ _id: string; count: number }>([
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$createdAt',
                timezone: 'Asia/Dhaka',
              },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 30 },
      ]),
      BookingModel.aggregate<{ _id: string; count: number }>([
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m',
                date: '$createdAt',
                timezone: 'Asia/Dhaka',
              },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 12 },
      ]),
      BookingModel.aggregate([
        { $group: { _id: '$train', bookings: { $sum: 1 } } },
        { $sort: { bookings: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'trains',
            localField: '_id',
            foreignField: '_id',
            as: 'trainInfo',
          },
        },
        { $unwind: { path: '$trainInfo', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            bookings: 1,
            name: '$trainInfo.name',
            trainNumber: '$trainInfo.trainNumber',
          },
        },
      ]),
      BookingModel.aggregate([
        { $group: { _id: '$route', bookings: { $sum: 1 } } },
        { $sort: { bookings: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'routes',
            localField: '_id',
            foreignField: '_id',
            as: 'routeInfo',
          },
        },
        { $unwind: { path: '$routeInfo', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            bookings: 1,
            routeCode: '$routeInfo.routeCode',
            distance: '$routeInfo.distance',
          },
        },
      ]),
    ]);

    const paymentMap = new Map(paymentByStatus.map((p) => [p._id, p]));
    const bookingMap = new Map(bookingByStatus.map((b) => [b._id, b.count]));

    return {
      bookingStats: {
        confirmed: bookingMap.get('CONFIRMED') ?? 0,
        pendingPayment: bookingMap.get('PENDING_PAYMENT') ?? 0,
        cancelled: bookingMap.get('CANCELLED') ?? 0,
        expired: bookingMap.get('EXPIRED') ?? 0,
        failed: bookingMap.get('FAILED') ?? 0,
      },
      paymentStats: {
        paid: paymentMap.get('PAID') ?? { count: 0, totalAmount: 0 },
        failed: paymentMap.get('FAILED') ?? { count: 0, totalAmount: 0 },
        refundRequired: paymentMap.get('REFUND_REQUIRED') ?? {
          count: 0,
          totalAmount: 0,
        },
        cancelled: paymentMap.get('CANCELLED') ?? { count: 0, totalAmount: 0 },
      },
      revenueStats: {
        confirmedRevenue: paymentMap.get('PAID')?.totalAmount ?? 0,
        refundRequiredAmount:
          paymentMap.get('REFUND_REQUIRED')?.totalAmount ?? 0,
        failedAmount: paymentMap.get('FAILED')?.totalAmount ?? 0,
        currency: 'BDT',
      },
      dailyTrends: dailyTrends.map((d) => ({ date: d._id, count: d.count })),
      monthlyTrends: monthlyTrends.map((m) => ({
        month: m._id,
        count: m.count,
      })),
      trainPopularity,
      routePopularity,
    };
  },

  async listBookings(query: {
    page?: number;
    limit?: number;
    search?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    bookingStatus?: string;
    paymentStatus?: string;
    journeyDate?: string;
  }) {
    const { page, limit, skip, sortBy, sortOrder } = parsePagination(
      query,
      ['createdAt', 'journeyDate', 'bookingStatus'],
      'createdAt'
    );

    const filter: Record<string, unknown> = {};
    if (query.bookingStatus) filter.bookingStatus = query.bookingStatus;
    if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
    if (query.journeyDate) filter.journeyDate = query.journeyDate;

    if (query.search) {
      const safeRegex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [{ bookingReference: safeRegex }, { userId: safeRegex }];
    }

    const [items, total] = await Promise.all([
      BookingModel.find(filter)
        .select(
          'bookingReference userId train coach departureStation arrivalStation journeyDate passengerCount coachClass bookingStatus paymentStatus reconciliationStatus totalAmount expiresAt createdAt passengers.seatNumber'
        )
        .populate('train', 'name nameBn trainNumber')
        .populate('coach', 'coachCode coachClass')
        .populate('departureStation', 'name code')
        .populate('arrivalStation', 'name code')
        .sort({ [sortBy]: sortOrder, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      BookingModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async listPayments(query: {
    page?: number;
    limit?: number;
    search?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    paymentStatus?: string;
    gateway?: string;
  }) {
    const { page, limit, skip, sortBy, sortOrder } = parsePagination(
      query,
      ['createdAt', 'amount', 'paymentStatus'],
      'createdAt'
    );

    const filter: Record<string, unknown> = {};
    if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
    if (query.gateway) filter.gateway = query.gateway;

    if (query.search) {
      const safeRegex = new RegExp(escapeRegex(query.search), 'i');
      const matchedBookings = await BookingModel.find({
        bookingReference: safeRegex,
      })
        .select('_id')
        .lean();
      filter.$or = [
        { transactionId: safeRegex },
        ...(matchedBookings.length > 0
          ? [{ booking: { $in: matchedBookings.map((b) => b._id) } }]
          : []),
      ];
    }

    const [items, total] = await Promise.all([
      PaymentTransactionModel.find(filter)
        .select(
          'transactionId booking userId gateway amount currency paymentMethod paymentStatus validationStatus latePayment reconciliationDecision reconciliationNote reconciledAt initiatedAt completedAt failedAt createdAt'
        )
        .populate('booking', 'bookingReference bookingStatus reconciliationStatus journeyDate')
        .sort({ [sortBy]: sortOrder, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      PaymentTransactionModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async listReconciliationQueue(query: { page?: number; limit?: number }) {
    const { page, limit, skip } = parsePagination(
      query,
      ['createdAt'],
      'createdAt'
    );

    const filter = {
      $or: [
        { paymentStatus: 'REFUND_REQUIRED' as const },
        { latePayment: true },
      ],
    };

    const [items, total] = await Promise.all([
      PaymentTransactionModel.find(filter)
        .select(
          'transactionId booking userId amount currency paymentStatus validationStatus latePayment reconciliationDecision reconciliationNote reconciledBy reconciledAt completedAt createdAt'
        )
        .populate('booking', 'bookingReference bookingStatus reconciliationStatus journeyDate')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      PaymentTransactionModel.countDocuments(filter),
    ]);

    const bookingIds = items
      .map((i) => i.booking?._id)
      .filter((id): id is NonNullable<typeof id> => Boolean(id));

    const reservations =
      bookingIds.length > 0
        ? await SeatReservationModel.find({ booking: { $in: bookingIds } })
            .select('booking status')
            .lean()
        : [];

    const resMap = new Map<string, string[]>();
    for (const r of reservations) {
      const k = String(r.booking);
      const list = resMap.get(k) ?? [];
      list.push(r.status);
      resMap.set(k, list);
    }

    const enriched = items.map((item) => ({
      ...item,
      originalSeatStatuses: item.booking
        ? resMap.get(String(item.booking._id)) ?? []
        : [],
    }));

    return {
      items: enriched,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async recordReconciliation(params: {
    transactionId: string;
    decision:
      | 'MANUAL_REFUND_INITIATED'
      | 'MANUAL_REFUND_COMPLETED'
      | 'RESOLVED_NO_REFUND';
    note: string;
    adminUserId: string;
    adminEmail?: string;
  }) {
    const tx = await PaymentTransactionModel.findOne({
      transactionId: params.transactionId.trim().toUpperCase(),
    });

    if (!tx) {
      throw new ApiError(404, 'Payment transaction not found');
    }

    if (tx.paymentStatus !== 'REFUND_REQUIRED' && !tx.latePayment) {
      throw new ApiError(
        400,
        'Only late or refund-required transactions can be reconciled here'
      );
    }

    const previousState = {
      reconciliationDecision: tx.reconciliationDecision,
      reconciliationNote: tx.reconciliationNote,
    };

    tx.reconciliationDecision = params.decision;
    tx.reconciliationNote = params.note;
    tx.reconciledBy = params.adminUserId;
    tx.reconciledAt = new Date();
    await tx.save();

    await auditLogService.record({
      adminUserId: params.adminUserId,
      adminEmail: params.adminEmail,
      action: 'RECONCILE',
      targetEntity: 'PaymentTransaction',
      targetId: tx.transactionId,
      previousState,
      newState: {
        reconciliationDecision: tx.reconciliationDecision,
        reconciliationNote: tx.reconciliationNote,
      },
    });

    if (params.decision === 'MANUAL_REFUND_INITIATED') {
      await ticketService
        .syncTicketStatusForBooking(String(tx.booking), 'REFUND_PENDING')
        .catch(() => null);
    } else if (params.decision === 'MANUAL_REFUND_COMPLETED') {
      await ticketService
        .syncTicketStatusForBooking(String(tx.booking), 'REFUNDED')
        .catch(() => null);
    }

    await notificationService.safeDispatchForUser({
      userId: tx.userId,
      bookingId: String(tx.booking),
      notificationType: 'REFUND_UPDATED',
      idempotencyKey: `refund-updated:${tx.transactionId}:${params.decision}`,
      templateData: {
        bookingReference: String(tx.booking),
        transactionId: tx.transactionId,
        amount: tx.amount,
        currency: tx.currency,
        refundStatus: params.decision,
      },
    });

    return tx.toObject();
  },

  async listUsers(query: {
    page?: number;
    limit?: number;
    search?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const db = getMongoDb();
    const { page, limit, skip } = parsePagination(
      query,
      ['createdAt', 'name', 'email'],
      'createdAt'
    );

    const filter: Record<string, unknown> = {};
    if (query.search) {
      const safeRegex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [{ name: safeRegex }, { email: safeRegex }];
    }

    const projection = {
      _id: 1,
      id: 1,
      name: 1,
      email: 1,
      role: 1,
      banned: 1,
      emailVerified: 1,
      phone: 1,
      preferredLanguage: 1,
      createdAt: 1,
    };

    const [items, total] = await Promise.all([
      db
        .collection('user')
        .find(filter, { projection })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      db.collection('user').countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async getUserDetails(userId: string) {
    const db = getMongoDb();
    const user = await db.collection('user').findOne(
      { $or: [{ id: userId }, { _id: userId as never }] },
      {
        projection: {
          _id: 1,
          id: 1,
          name: 1,
          email: 1,
          role: 1,
          banned: 1,
          emailVerified: 1,
          phone: 1,
          preferredLanguage: 1,
          createdAt: 1,
        },
      }
    );

    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    const effectiveUserId = String(user.id ?? user._id);

    const [bookings, payments] = await Promise.all([
      BookingModel.find({ userId: effectiveUserId })
        .select(
          'bookingReference journeyDate bookingStatus paymentStatus passengerCount totalAmount createdAt'
        )
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      PaymentTransactionModel.find({ userId: effectiveUserId })
        .select(
          'transactionId amount currency paymentStatus validationStatus createdAt'
        )
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
    ]);

    return {
      user,
      bookings,
      payments,
    };
  },
};
