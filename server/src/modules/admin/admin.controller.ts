import type { Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { auditLogService } from '../audit-logs/auditLog.service.js';
import { adminImportService } from './admin.import.js';
import { adminService } from './admin.service.js';

export const adminController = {
  getOverview: asyncHandler(async (_req: Request, res: Response) => {
    const data = await adminService.getOverview();
    res
      .status(200)
      .json(new ApiResponse('Admin overview retrieved successfully', data));
  }),

  getReports: asyncHandler(async (_req: Request, res: Response) => {
    const data = await adminService.getReports();
    res
      .status(200)
      .json(new ApiResponse('Admin analytics retrieved successfully', data));
  }),

  listBookings: asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.listBookings(req.query);
    res
      .status(200)
      .json(new ApiResponse('Admin bookings retrieved successfully', data));
  }),

  listPayments: asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.listPayments(req.query);
    res
      .status(200)
      .json(new ApiResponse('Admin payments retrieved successfully', data));
  }),

  listReconciliationQueue: asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.listReconciliationQueue(req.query);
    res
      .status(200)
      .json(
        new ApiResponse('Reconciliation queue retrieved successfully', data)
      );
  }),

  recordReconciliation: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) {
      throw new ApiError(401, 'Authentication required');
    }
    const updated = await adminService.recordReconciliation({
      transactionId: String(req.params.transactionId),
      decision: req.body.decision,
      note: req.body.note,
      adminUserId: req.user.id,
      adminEmail: req.user.email,
    });
    res
      .status(200)
      .json(new ApiResponse('Reconciliation decision recorded', updated));
  }),

  listUsers: asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.listUsers(req.query);
    res
      .status(200)
      .json(new ApiResponse('Admin users retrieved successfully', data));
  }),

  getUserDetails: asyncHandler(async (req: Request, res: Response) => {
    const data = await adminService.getUserDetails(String(req.params.userId));
    res
      .status(200)
      .json(new ApiResponse('User details retrieved successfully', data));
  }),

  listAuditLogs: asyncHandler(async (req: Request, res: Response) => {
    const data = await auditLogService.list(req.query);
    res
      .status(200)
      .json(new ApiResponse('Audit logs retrieved successfully', data));
  }),

  previewDataImport: asyncHandler(async (req: Request, res: Response) => {
    const report = await adminImportService.preview(req.body);
    res
      .status(200)
      .json(new ApiResponse('Import preview generated successfully', report));
  }),

  applyDataImport: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) {
      throw new ApiError(401, 'Authentication required');
    }
    const result = await adminImportService.apply(
      req.body,
      req.user.id,
      req.user.email
    );
    res
      .status(200)
      .json(new ApiResponse('Railway data import applied successfully', result));
  }),
};
