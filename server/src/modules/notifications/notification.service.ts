import mongoose from 'mongoose';
import { getMongoDb } from '../../config/db.js';
import { env } from '../../config/env.js';
import { emailService } from '../../services/email.service.js';
import {
  renderNotificationEmail,
  type EmailTemplateData,
} from './email.templates.js';
import {
  NotificationOutboxModel,
  type NotificationType,
} from './notification.model.js';

export interface SendNotificationInput {
  userId: string;
  bookingId?: string;
  ticketId?: string;
  notificationType: NotificationType;
  recipient: string;
  language?: 'en' | 'bn';
  idempotencyKey: string;
  templateData: EmailTemplateData;
}

export const notificationService = {
  async sendReliableNotification(input: SendNotificationInput) {
    if (mongoose.connection.readyState !== 1) {
      return { status: 'SKIPPED_DB_DISCONNECTED' as const };
    }

    const lang = input.language ?? 'en';
    const existing = await NotificationOutboxModel.findOne({
      idempotencyKey: input.idempotencyKey,
    });

    if (existing?.status === 'SENT') {
      return { status: 'ALREADY_SENT' as const, record: existing.toObject() };
    }

    const record =
      existing ??
      (await NotificationOutboxModel.create({
        userId: input.userId,
        booking: input.bookingId ?? null,
        ticket: input.ticketId ?? null,
        notificationType: input.notificationType,
        recipient: input.recipient,
        language: lang,
        status: 'PENDING',
        attempts: 0,
        idempotencyKey: input.idempotencyKey,
        payloadSummary: {
          bookingReference: input.templateData.bookingReference,
          ticketReference: input.templateData.ticketReference,
        },
      }));

    const rendered = renderNotificationEmail(
      input.notificationType,
      lang,
      input.templateData
    );

    const now = new Date();
    record.attempts += 1;
    record.lastAttemptAt = now;

    try {
      const result = await emailService.sendTemplatedEmail({
        to: input.recipient,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      });

      if (result.delivered) {
        record.status = 'SENT';
        record.sentAt = now;
        record.failureReason = null;
      } else if (result.reason === 'SMTP_NOT_CONFIGURED') {
        record.status = 'SKIPPED_NO_SMTP';
        record.failureReason = 'SMTP credentials are not configured';
      } else {
        record.status = 'FAILED';
        record.failureReason = result.errorMessage ?? 'Email delivery failed';
      }
    } catch (err) {
      record.status = 'FAILED';
      record.failureReason =
        err instanceof Error ? err.message : 'Unexpected email error';
    }

    await record.save();
    return { status: record.status, record: record.toObject() };
  },

  async retryFailedNotifications(limit = 20) {
    if (mongoose.connection.readyState !== 1) {
      return { retried: 0, sent: 0 };
    }

    const failedList = await NotificationOutboxModel.find({
      status: 'FAILED',
      attempts: { $lt: 3 },
    })
      .sort({ lastAttemptAt: 1 })
      .limit(limit);

    let sent = 0;
    for (const record of failedList) {
      const summary = (record.payloadSummary ?? {}) as Record<string, string>;
      const rendered = renderNotificationEmail(
        record.notificationType,
        record.language,
        {
          passengerName: summary.passengerName ?? 'Passenger',
          bookingReference: summary.bookingReference,
          ticketReference: summary.ticketReference,
        }
      );

      record.attempts += 1;
      record.lastAttemptAt = new Date();

      const result = await emailService.sendTemplatedEmail({
        to: record.recipient,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      });

      if (result.delivered) {
        record.status = 'SENT';
        record.sentAt = new Date();
        record.failureReason = null;
        sent += 1;
      } else {
        record.status =
          result.reason === 'SMTP_NOT_CONFIGURED' ? 'SKIPPED_NO_SMTP' : 'FAILED';
        record.failureReason = result.errorMessage ?? result.reason ?? null;
      }
      await record.save();
    }

    return { retried: failedList.length, sent };
  },

  async findUserContact(userId: string): Promise<{
    email: string | null;
    name?: string;
    language: 'en' | 'bn';
  }> {
    try {
      const db = getMongoDb();
      const user = await db.collection('user').findOne(
        { $or: [{ id: userId }, { _id: userId as never }] },
        { projection: { email: 1, name: 1, preferredLanguage: 1 } }
      );
      return {
        email: typeof user?.email === 'string' ? user.email : null,
        name: typeof user?.name === 'string' ? user.name : undefined,
        language: user?.preferredLanguage === 'bn' ? 'bn' : 'en',
      };
    } catch {
      return { email: null, language: 'en' };
    }
  },

  async safeDispatchForUser(params: {
    userId: string;
    bookingId?: string;
    ticketId?: string;
    notificationType: NotificationType;
    idempotencyKey: string;
    templateData: Omit<EmailTemplateData, 'passengerName'> & {
      passengerName?: string;
    };
  }): Promise<void> {
    try {
      const contact = await this.findUserContact(params.userId);
      if (!contact.email) return;

      await this.sendReliableNotification({
        userId: params.userId,
        bookingId: params.bookingId,
        ticketId: params.ticketId,
        notificationType: params.notificationType,
        recipient: contact.email,
        language: contact.language,
        idempotencyKey: params.idempotencyKey,
        templateData: {
          ...params.templateData,
          passengerName:
            params.templateData.passengerName || contact.name || 'Passenger',
          verificationUrl:
            params.templateData.verificationUrl ||
            (params.templateData.ticketReference
              ? `${env.CLIENT_URL}/ticket/verify/${params.templateData.ticketReference}`
              : undefined),
        },
      });
    } catch (error) {
      console.error(
        `[NotificationService] Failed to dispatch ${params.notificationType}:`,
        error instanceof Error ? error.message : error
      );
    }
  },
};
