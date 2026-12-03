import mongoose from 'mongoose';
import {
  buildPaginationMeta,
  parsePagination,
} from '../../utils/pagination.js';
import { AuditLogModel, type AuditAction } from './auditLog.model.js';

const SENSITIVE_KEYS = new Set([
  'password',
  'store_passwd',
  'storePassword',
  'secret',
  'token',
  'BETTER_AUTH_SECRET',
]);

function sanitizeRecord(
  obj?: Record<string, unknown> | null
): Record<string, unknown> | null {
  if (!obj) return null;
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (!SENSITIVE_KEYS.has(key)) {
      clean[key] = val;
    }
  }
  return clean;
}

export interface RecordAuditInput {
  adminUserId: string;
  adminEmail?: string;
  action: AuditAction;
  targetEntity: string;
  targetId: string;
  previousState?: Record<string, unknown> | null;
  newState?: Record<string, unknown> | null;
  metadata?: Record<string, unknown>;
}

export const auditLogService = {
  async record(input: RecordAuditInput): Promise<void> {
    if (mongoose.connection.readyState !== 1) {
      return;
    }
    await AuditLogModel.create({
      adminUserId: input.adminUserId,
      adminEmail: input.adminEmail,
      action: input.action,
      targetEntity: input.targetEntity,
      targetId: input.targetId,
      previousState: sanitizeRecord(input.previousState),
      newState: sanitizeRecord(input.newState),
      metadata: input.metadata ? sanitizeRecord(input.metadata) ?? undefined : undefined,
    });
  },

  async list(query: {
    page?: number;
    limit?: number;
    targetEntity?: string;
    action?: AuditAction;
  }) {
    const { page, limit, skip } = parsePagination(
      query,
      ['createdAt'],
      'createdAt'
    );

    const filter: Record<string, unknown> = {};
    if (query.targetEntity) filter.targetEntity = query.targetEntity;
    if (query.action) filter.action = query.action;

    const [items, total] = await Promise.all([
      AuditLogModel.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AuditLogModel.countDocuments(filter),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },
};
