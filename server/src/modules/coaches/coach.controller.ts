import type { Request, Response } from 'express';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { auditLogService } from '../audit-logs/auditLog.service.js';
import { coachService } from './coach.service.js';

export const coachController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const coach = await coachService.create(req.body);
    if (req.user?.id) {
      await auditLogService.record({
        adminUserId: req.user.id,
        adminEmail: req.user.email,
        action: 'CREATE',
        targetEntity: 'Coach',
        targetId: String(coach._id),
        newState: { coachCode: coach.coachCode, coachClass: coach.coachClass },
      });
    }
    res.status(201).json(new ApiResponse('Coach created successfully', coach));
  }),

  listByTrain: asyncHandler(async (req: Request, res: Response) => {
    const result = await coachService.listByTrain(
      String(req.params.trainId),
      req.query
    );
    res
      .status(200)
      .json(new ApiResponse('Coaches retrieved successfully', result));
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const coach = await coachService.update(String(req.params.id), req.body);
    if (req.user?.id) {
      await auditLogService.record({
        adminUserId: req.user.id,
        adminEmail: req.user.email,
        action: 'UPDATE',
        targetEntity: 'Coach',
        targetId: String(req.params.id),
        newState: req.body as Record<string, unknown>,
      });
    }
    res.status(200).json(new ApiResponse('Coach updated successfully', coach));
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await coachService.remove(String(req.params.id));
    if (req.user?.id) {
      await auditLogService.record({
        adminUserId: req.user.id,
        adminEmail: req.user.email,
        action: 'DELETE',
        targetEntity: 'Coach',
        targetId: String(req.params.id),
      });
    }
    res
      .status(200)
      .json(new ApiResponse('Coach deleted successfully', { deleted: true }));
  }),
};
