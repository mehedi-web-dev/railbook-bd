import type { Request, Response } from 'express';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { auditLogService } from '../audit-logs/auditLog.service.js';
import { stationService } from './station.service.js';

export const stationController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const station = await stationService.create(req.body);
    if (req.user?.id) {
      await auditLogService.record({
        adminUserId: req.user.id,
        adminEmail: req.user.email,
        action: 'CREATE',
        targetEntity: 'Station',
        targetId: String(station._id),
        newState: { code: station.code, name: station.name },
      });
    }
    res
      .status(201)
      .json(new ApiResponse('Station created successfully', station));
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const result = await stationService.list(req.query);
    res
      .status(200)
      .json(new ApiResponse('Stations retrieved successfully', result));
  }),

  search: asyncHandler(async (req: Request, res: Response) => {
    const q = String(req.query.q ?? '');
    const limit = Number(req.query.limit ?? 10);
    const stations = await stationService.search(q, limit);
    res
      .status(200)
      .json(new ApiResponse('Station search results', stations));
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const station = await stationService.getById(String(req.params.id));
    res
      .status(200)
      .json(new ApiResponse('Station retrieved successfully', station));
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const station = await stationService.update(String(req.params.id), req.body);
    if (req.user?.id) {
      await auditLogService.record({
        adminUserId: req.user.id,
        adminEmail: req.user.email,
        action: 'UPDATE',
        targetEntity: 'Station',
        targetId: String(req.params.id),
        newState: req.body as Record<string, unknown>,
      });
    }
    res
      .status(200)
      .json(new ApiResponse('Station updated successfully', station));
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await stationService.remove(String(req.params.id));
    if (req.user?.id) {
      await auditLogService.record({
        adminUserId: req.user.id,
        adminEmail: req.user.email,
        action: 'DELETE',
        targetEntity: 'Station',
        targetId: String(req.params.id),
      });
    }
    res
      .status(200)
      .json(new ApiResponse('Station deleted successfully', { deleted: true }));
  }),
};
