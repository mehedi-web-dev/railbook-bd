import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination.js';
import { BookingModel } from '../bookings/booking.model.js';
import { FareModel } from '../fares/fare.model.js';
import { notificationService } from '../notifications/notification.service.js';
import { SeatReservationModel } from '../seat-reservations/seatReservation.model.js';
import { ticketService } from '../tickets/ticket.service.js';
import { PaymentTransactionModel } from './payment.model.js';
import { sslcommerzGateway } from './sslcommerz.gateway.js';

function generateTransactionId(): string {
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  const ts = Date.now().toString(36).toUpperCase();
  return `TXN-${ts}-${rand}`;
}

export interface InitiatePaymentInput {
  userId: string;
  userEmail: string;
  userName: string;
  bookingId: string;
  idempotencyKey?: string;
}

export interface SslCommerzCallbackPayload {
  tran_id: string;
  val_id?: string;
  status?: string;
  amount?: string | number;
  currency?: string;
  store_id?: string;
  error?: string;
}

export const paymentService = {
  async initiatePayment(input: InitiatePaymentInput) {
    const now = new Date();

    const booking = await BookingModel.findById(input.bookingId).lean();
    if (!booking) {
      throw new ApiError(404, 'Booking not found');
    }

    if (booking.userId !== input.userId) {
      throw new ApiError(403, 'You do not have access to this booking');
    }

    if (booking.bookingStatus !== 'PENDING_PAYMENT') {
      throw new ApiError(
        400,
        `Cannot initiate payment for booking with status ${booking.bookingStatus}`
      );
    }

    if (booking.paymentStatus !== 'UNPAID') {
      throw new ApiError(
        400,
        `Cannot initiate payment when paymentStatus is ${booking.paymentStatus}`
      );
    }

    if (booking.expiresAt <= now) {
      await Promise.all([
        BookingModel.updateOne(
          { _id: booking._id, bookingStatus: 'PENDING_PAYMENT' },
          { $set: { bookingStatus: 'EXPIRED' } }
        ),
        SeatReservationModel.updateMany(
          { booking: booking._id, status: 'HELD' },
          { $set: { status: 'EXPIRED' } }
        ),
      ]);
      throw new ApiError(400, 'Seat hold has expired for this booking');
    }

    const activeHeldCount = await SeatReservationModel.countDocuments({
      booking: booking._id,
      status: 'HELD',
      expiresAt: { $gt: now },
    });

    if (activeHeldCount !== booking.selectedSeats.length) {
      throw new ApiError(
        400,
        'Booking does not have active seat reservations'
      );
    }

    // Critical Business Rule: Never invent fares or initiate payment without verified fare
    if (
      booking.fareBreakdown?.fareStatus !== 'VERIFIED' ||
      typeof booking.totalAmount !== 'number' ||
      booking.totalAmount <= 0
    ) {
      throw new ApiError(
        400,
        'PAYMENT_BLOCKED: Verified fare configuration is unavailable.'
      );
    }

    if (
      booking.fareBreakdown.effectiveUntil &&
      new Date(booking.fareBreakdown.effectiveUntil) <= now
    ) {
      throw new ApiError(
        400,
        'PAYMENT_BLOCKED: Referenced fare has expired.'
      );
    }

    if (booking.fareBreakdown.fareId) {
      const fareRecord = await FareModel.findById(booking.fareBreakdown.fareId)
        .select('verificationStatus dataSource version totalFare effectiveUntil')
        .lean();
      if (
        !fareRecord ||
        fareRecord.verificationStatus !== 'VERIFIED' ||
        fareRecord.dataSource !== 'official_verified' ||
        (fareRecord.effectiveUntil && fareRecord.effectiveUntil <= now) ||
        (typeof booking.fareBreakdown.fareVersion === 'number' &&
          fareRecord.version !== booking.fareBreakdown.fareVersion) ||
        fareRecord.totalFare * booking.passengerCount !== booking.totalAmount
      ) {
        throw new ApiError(
          400,
          'PAYMENT_BLOCKED: Referenced fare is expired, modified, or no longer verified.'
        );
      }
    }

    const alreadyPaidTx = await PaymentTransactionModel.findOne({
      booking: booking._id,
      paymentStatus: { $in: ['PAID', 'REFUND_REQUIRED'] },
    })
      .select('transactionId')
      .lean();
    if (alreadyPaidTx) {
      throw new ApiError(
        409,
        'Payment has already been completed for this booking'
      );
    }

    if (!sslcommerzGateway.isConfigured()) {
      throw new ApiError(
        503,
        'PAYMENT_GATEWAY_NOT_CONFIGURED: SSLCommerz sandbox credentials are not configured.'
      );
    }

    // Idempotency check if key provided
    if (input.idempotencyKey) {
      const existingByKey = await PaymentTransactionModel.findOne({
        idempotencyKey: input.idempotencyKey,
        userId: input.userId,
      }).lean();
      if (existingByKey) {
        return {
          transactionId: existingByKey.transactionId,
          bookingReference: booking.bookingReference,
          amount: existingByKey.amount,
          currency: existingByKey.currency,
          paymentStatus: existingByKey.paymentStatus,
        };
      }
    }

    const transactionId = generateTransactionId();
    const tx = await PaymentTransactionModel.create({
      booking: booking._id,
      userId: input.userId,
      transactionId,
      gateway: 'SSLCOMMERZ',
      amount: booking.totalAmount,
      currency: 'BDT',
      paymentStatus: 'INITIATED',
      validationStatus: 'UNVALIDATED',
      initiatedAt: now,
      ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
    });

    try {
      const gatewayRes = await sslcommerzGateway.initiateCheckout({
        tran_id: transactionId,
        total_amount: booking.totalAmount,
        currency: 'BDT',
        success_url: env.SSLCOMMERZ_SUCCESS_URL,
        fail_url: env.SSLCOMMERZ_FAIL_URL,
        cancel_url: env.SSLCOMMERZ_CANCEL_URL,
        ipn_url: env.SSLCOMMERZ_IPN_URL,
        cus_name: input.userName || 'RailBook Passenger',
        cus_email: input.userEmail,
        cus_phone: booking.passengers[0]?.phone || '01700000000',
        cus_add1: 'Dhaka, Bangladesh',
        cus_city: 'Dhaka',
        cus_country: 'Bangladesh',
        shipping_method: 'NO',
        product_name: `RailBook BD Ticket (${booking.bookingReference})`,
        product_category: 'Railway Ticket',
        product_profile: 'general',
      });

      if (
        gatewayRes.status !== 'SUCCESS' ||
        !gatewayRes.GatewayPageURL
      ) {
        await PaymentTransactionModel.updateOne(
          { _id: tx._id },
          {
            $set: {
              paymentStatus: 'FAILED',
              failedAt: new Date(),
              failureReason:
                gatewayRes.failedreason || 'Gateway initiation failed',
            },
          }
        );
        throw new ApiError(
          502,
          gatewayRes.failedreason || 'Failed to initiate SSLCommerz checkout'
        );
      }

      await PaymentTransactionModel.updateOne(
        { _id: tx._id },
        {
          $set: {
            paymentStatus: 'PENDING',
            gatewayResponse: { status: gatewayRes.status },
          },
        }
      );

      return {
        transactionId,
        bookingReference: booking.bookingReference,
        checkoutUrl: gatewayRes.GatewayPageURL,
        amount: booking.totalAmount,
        currency: 'BDT' as const,
        paymentStatus: 'PENDING' as const,
      };
    } catch (err) {
      if (err instanceof ApiError) throw err;
      await PaymentTransactionModel.updateOne(
        { _id: tx._id },
        {
          $set: {
            paymentStatus: 'FAILED',
            failedAt: new Date(),
            failureReason: 'Gateway communication error',
          },
        }
      );
      throw new ApiError(502, 'Unable to reach SSLCommerz payment gateway');
    }
  },

  async processValidatedPayment(
    payload: SslCommerzCallbackPayload
  ): Promise<{
    outcome: 'CONFIRMED' | 'ALREADY_PROCESSED' | 'LATE_PAYMENT_NEEDS_REFUND';
    bookingId: string;
    transactionId: string;
  }> {
    const tx = await PaymentTransactionModel.findOne({
      transactionId: payload.tran_id.trim().toUpperCase(),
    });

    if (!tx) {
      throw new ApiError(404, 'Payment transaction not found');
    }

    // Idempotent return if already validated & paid/refund_required
    if (
      tx.validationStatus === 'VALIDATED' &&
      (tx.paymentStatus === 'PAID' || tx.paymentStatus === 'REFUND_REQUIRED')
    ) {
      return {
        outcome: 'ALREADY_PROCESSED',
        bookingId: String(tx.booking),
        transactionId: tx.transactionId,
      };
    }

    if (!payload.val_id) {
      throw new ApiError(400, 'Missing SSLCommerz val_id for validation');
    }

    // Verify store_id if included in callback
    if (
      payload.store_id &&
      env.SSLCOMMERZ_STORE_ID &&
      payload.store_id !== env.SSLCOMMERZ_STORE_ID
    ) {
      throw new ApiError(400, 'Invalid store identity in callback');
    }

    // Server-to-server validation with SSLCommerz
    const valRes = await sslcommerzGateway.validateTransaction(payload.val_id);

    if (valRes.status !== 'VALID' && valRes.status !== 'VALIDATED') {
      await PaymentTransactionModel.updateOne(
        { _id: tx._id },
        {
          $set: {
            paymentStatus: 'FAILED',
            validationStatus: 'VALIDATION_FAILED',
            failedAt: new Date(),
            failureReason: `Invalid gateway validation status: ${valRes.status}`,
          },
        }
      );
      throw new ApiError(400, 'Gateway transaction validation failed');
    }

    if (
      valRes.store_id &&
      env.SSLCOMMERZ_STORE_ID &&
      valRes.store_id !== env.SSLCOMMERZ_STORE_ID
    ) {
      throw new ApiError(400, 'Store identity mismatch during validation');
    }

    if (
      valRes.tran_id &&
      valRes.tran_id.toUpperCase() !== tx.transactionId.toUpperCase()
    ) {
      throw new ApiError(400, 'Transaction ID mismatch during validation');
    }

    const validatedAmount = Number(valRes.amount);
    if (
      !Number.isFinite(validatedAmount) ||
      Math.abs(validatedAmount - tx.amount) > 0.01
    ) {
      await PaymentTransactionModel.updateOne(
        { _id: tx._id },
        {
          $set: {
            paymentStatus: 'FAILED',
            validationStatus: 'VALIDATION_FAILED',
            failedAt: new Date(),
            failureReason: 'Validated amount mismatch',
          },
        }
      );
      throw new ApiError(400, 'Payment amount mismatch');
    }

    if (valRes.currency && valRes.currency !== tx.currency) {
      await PaymentTransactionModel.updateOne(
        { _id: tx._id },
        {
          $set: {
            paymentStatus: 'FAILED',
            validationStatus: 'VALIDATION_FAILED',
            failedAt: new Date(),
            failureReason: 'Validated currency mismatch',
          },
        }
      );
      throw new ApiError(400, 'Payment currency mismatch');
    }

    // Atomic update inside MongoDB transaction
    const session = await mongoose.startSession();
    try {
      let outcome:
        | 'CONFIRMED'
        | 'ALREADY_PROCESSED'
        | 'LATE_PAYMENT_NEEDS_REFUND' = 'CONFIRMED';

      await session.withTransaction(async () => {
        const freshTx = await PaymentTransactionModel.findById(tx._id).session(
          session
        );
        const booking = await BookingModel.findById(tx.booking).session(
          session
        );

        if (!freshTx || !booking) {
          throw new ApiError(404, 'Transaction or booking record missing');
        }

        // Prevent concurrent callback double-processing
        if (
          freshTx.validationStatus === 'VALIDATED' &&
          (freshTx.paymentStatus === 'PAID' ||
            freshTx.paymentStatus === 'REFUND_REQUIRED')
        ) {
          outcome = 'ALREADY_PROCESSED';
          return;
        }

        const now = new Date();
        const heldReservations = await SeatReservationModel.find({
          booking: booking._id,
          status: 'HELD',
          expiresAt: { $gt: now },
        }).session(session);

        const isHoldStillValid =
          booking.bookingStatus === 'PENDING_PAYMENT' &&
          booking.expiresAt > now &&
          heldReservations.length === booking.selectedSeats.length;

        freshTx.gatewayTransactionId = valRes.val_id ?? payload.val_id ?? null;
        freshTx.paymentMethod = valRes.card_type ?? null;
        freshTx.validationStatus = 'VALIDATED';
        freshTx.completedAt = now;
        freshTx.gatewayResponse = {
          status: valRes.status,
          tranDate: valRes.tran_date,
          cardType: valRes.card_type,
          cardIssuer: valRes.card_issuer,
          bankTranId: valRes.bank_tran_id,
        };

        if (isHoldStillValid) {
          freshTx.paymentStatus = 'PAID';
          freshTx.latePayment = false;
          await freshTx.save({ session });

          booking.bookingStatus = 'CONFIRMED';
          booking.paymentStatus = 'PAID';
          await booking.save({ session });

          await SeatReservationModel.updateMany(
            { booking: booking._id, status: 'HELD' },
            { $set: { status: 'BOOKED' } },
            { session }
          );
          outcome = 'CONFIRMED';
        } else {
          // Late payment after seat hold expiry: record payment, flag for manual refund/reconciliation
          freshTx.paymentStatus = 'REFUND_REQUIRED';
          freshTx.latePayment = true;
          await freshTx.save({ session });

          if (booking.bookingStatus === 'PENDING_PAYMENT') {
            booking.bookingStatus = 'EXPIRED';
          }
          booking.paymentStatus = 'PAID';
          booking.reconciliationStatus = 'LATE_PAYMENT_NEEDS_REFUND';
          await booking.save({ session });

          outcome = 'LATE_PAYMENT_NEEDS_REFUND';
        }
      });

      if (outcome === 'CONFIRMED') {
        try {
          const issuedTicket =
            await ticketService.issueTicketForConfirmedBooking(
              String(tx.booking),
              'SYSTEM'
            );

          type PostConfirmBookingSummary = {
            bookingReference?: string;
            journeyDate?: string;
            passengers?: Array<{ seatNumber?: string }>;
            train?: { name?: string };
            departureStation?: { name?: string };
            arrivalStation?: { name?: string };
          };

          const bookingDoc = await (async (): Promise<PostConfirmBookingSummary | null> => {
            try {
              return (await BookingModel.findById(tx.booking)
                .populate('train', 'name')
                .populate('departureStation', 'name')
                .populate('arrivalStation', 'name')
                .lean()) as PostConfirmBookingSummary | null;
            } catch {
              return null;
            }
          })();

          await notificationService.safeDispatchForUser({
            userId: tx.userId,
            bookingId: String(tx.booking),
            notificationType: 'PAYMENT_VERIFIED',
            idempotencyKey: `payment-verified:${tx.transactionId}`,
            templateData: {
              bookingReference:
                bookingDoc?.bookingReference ?? String(tx.booking),
              transactionId: tx.transactionId,
              amount: tx.amount,
              currency: tx.currency,
              journeyDate: bookingDoc?.journeyDate,
            },
          });

          if (issuedTicket) {
            await notificationService.safeDispatchForUser({
              userId: tx.userId,
              bookingId: String(tx.booking),
              ticketId: String(issuedTicket._id),
              notificationType: 'TICKET_ISSUED',
              idempotencyKey: `ticket-issued:${issuedTicket.ticketReference}`,
              templateData: {
                bookingReference:
                  bookingDoc?.bookingReference ?? String(tx.booking),
                ticketReference: issuedTicket.ticketReference,
                trainName: bookingDoc?.train?.name,
                originStation: bookingDoc?.departureStation?.name,
                destinationStation: bookingDoc?.arrivalStation?.name,
                journeyDate: bookingDoc?.journeyDate,
                seatNumbers: (bookingDoc?.passengers ?? [])
                  .map((p) => p.seatNumber)
                  .filter((s): s is string => Boolean(s)),
                amount: tx.amount,
                currency: tx.currency,
              },
            });
          }
        } catch (postConfirmErr) {
          console.error(
            '[PaymentService] Post-confirmation ticket/notification error:',
            postConfirmErr instanceof Error
              ? postConfirmErr.message
              : postConfirmErr
          );
        }
      } else if (outcome === 'LATE_PAYMENT_NEEDS_REFUND') {
        await notificationService.safeDispatchForUser({
          userId: tx.userId,
          bookingId: String(tx.booking),
          notificationType: 'REFUND_UPDATED',
          idempotencyKey: `late-payment-refund:${tx.transactionId}`,
          templateData: {
            bookingReference: String(tx.booking),
            transactionId: tx.transactionId,
            amount: tx.amount,
            currency: tx.currency,
            refundStatus: 'REFUND_REQUIRED',
          },
        });
      }

      return {
        outcome,
        bookingId: String(tx.booking),
        transactionId: tx.transactionId,
      };
    } finally {
      await session.endSession();
    }
  },

  async handleFailOrCancel(
    payload: SslCommerzCallbackPayload,
    targetStatus: 'FAILED' | 'CANCELLED'
  ) {
    const tx = await PaymentTransactionModel.findOne({
      transactionId: payload.tran_id.trim().toUpperCase(),
    });
    if (!tx) {
      throw new ApiError(404, 'Payment transaction not found');
    }

    // Never downgrade an already verified/paid transaction
    if (
      tx.paymentStatus === 'PAID' ||
      tx.paymentStatus === 'REFUND_REQUIRED'
    ) {
      return {
        bookingId: String(tx.booking),
        transactionId: tx.transactionId,
        paymentStatus: tx.paymentStatus,
      };
    }

    tx.paymentStatus = targetStatus;
    tx.failedAt = new Date();
    tx.failureReason =
      payload.error ||
      (targetStatus === 'CANCELLED'
        ? 'Cancelled by user at gateway'
        : 'Payment failed at gateway');
    await tx.save();

    return {
      bookingId: String(tx.booking),
      transactionId: tx.transactionId,
      paymentStatus: tx.paymentStatus,
    };
  },

  async listMyTransactions(
    userId: string,
    query: {
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    }
  ) {
    const { page, limit, skip, sortBy, sortOrder } = parsePagination(
      query,
      ['createdAt', 'amount', 'paymentStatus'],
      'createdAt'
    );

    const [items, total] = await Promise.all([
      PaymentTransactionModel.find({ userId })
        .select(
          'transactionId booking gateway amount currency paymentMethod paymentStatus validationStatus latePayment initiatedAt completedAt failedAt createdAt'
        )
        .populate('booking', 'bookingReference journeyDate bookingStatus')
        .sort({ [sortBy]: sortOrder, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      PaymentTransactionModel.countDocuments({ userId }),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async getMyTransactionStatus(transactionId: string, userId: string) {
    const tx = await PaymentTransactionModel.findOne({
      transactionId: transactionId.trim().toUpperCase(),
    })
      .select(
        'transactionId booking userId gateway amount currency paymentMethod paymentStatus validationStatus latePayment initiatedAt completedAt failedAt failureReason'
      )
      .populate('booking', 'bookingReference bookingStatus paymentStatus reconciliationStatus journeyDate')
      .lean();

    if (!tx) {
      throw new ApiError(404, 'Payment transaction not found');
    }
    if (tx.userId !== userId) {
      throw new ApiError(403, 'You do not have access to this transaction');
    }
    return tx;
  },
};
