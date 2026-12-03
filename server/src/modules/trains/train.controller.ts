import type { Request, Response } from 'express';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { auditLogService } from '../audit-logs/auditLog.service.js';
import { trainService } from './train.service.js';

export const trainController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const train = await trainService.create(req.body);
    if (req.user?.id) {
      await auditLogService.record({
        adminUserId: req.user.id,
        adminEmail: req.user.email,
        action: 'CREATE',
        targetEntity: 'Train',
        targetId: String(train._id),
        newState: { trainNumber: train.trainNumber, name: train.name },
      });
    }
    res.status(201).json(new ApiResponse('Train created successfully', train));
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const result = await trainService.list(req.query);
    res
      .status(200)
      .json(new ApiResponse('Trains retrieved successfully', result));
  }),

  search: asyncHandler(async (req: Request, res: Response) => {
    const q = String(req.query.q ?? '');
    const limit = Number(req.query.limit ?? 10);
    const trains = await trainService.search(q, limit);
    res.status(200).json(new ApiResponse('Train search results', trains));
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const train = await trainService.getById(String(req.params.id));
    res
      .status(200)
      .json(new ApiResponse('Train retrieved successfully', train));
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const train = await trainService.update(String(req.params.id), req.body);
    if (req.user?.id) {
      await auditLogService.record({
        adminUserId: req.user.id,
        adminEmail: req.user.email,
        action: 'UPDATE',
        targetEntity: 'Train',
        targetId: String(req.params.id),
        newState: req.body as Record<string, unknown>,
      });
    }
    res.status(200).json(new ApiResponse('Train updated successfully', train));
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await trainService.remove(String(req.params.id));
    if (req.user?.id) {
      await auditLogService.record({
        adminUserId: req.user.id,
        adminEmail: req.user.email,
        action: 'DELETE',
        targetEntity: 'Train',
        targetId: String(req.params.id),
      });
    }
    res
      .status(200)
      .json(new ApiResponse('Train deleted successfully', { deleted: true }));
  }),
};
