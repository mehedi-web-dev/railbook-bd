import mongoose, { Schema, type Document } from 'mongoose';

export const AUDIT_ACTIONS = [
  'CREATE',
  'UPDATE',
  'DELETE',
  'RECONCILE',
  'STATUS_CHANGE',
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export interface IAuditLog {
  adminUserId: string;
  adminEmail?: string;
  action: AuditAction;
  targetEntity: string;
  targetId: string;
  previousState?: Record<string, unknown> | null;
  newState?: Record<string, unknown> | null;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

export interface AuditLogDocument extends IAuditLog, Document {}

const auditLogSchema = new Schema<AuditLogDocument>(
  {
    adminUserId: { type: String, required: true, trim: true },
    adminEmail: { type: String, required: false, trim: true },
    action: { type: String, required: true, enum: AUDIT_ACTIONS },
    targetEntity: { type: String, required: true, trim: true },
    targetId: { type: String, required: true, trim: true },
    previousState: { type: Schema.Types.Mixed, default: null },
    newState: { type: Schema.Types.Mixed, default: null },
    metadata: { type: Schema.Types.Mixed, default: undefined },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ targetEntity: 1, targetId: 1 });
auditLogSchema.index({ adminUserId: 1, createdAt: -1 });

export const AuditLogModel =
  (mongoose.models.AuditLog as mongoose.Model<AuditLogDocument>) ||
  mongoose.model<AuditLogDocument>('AuditLog', auditLogSchema);
