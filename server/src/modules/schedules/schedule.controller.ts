import type { Request, Response } from 'express';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { auditLogService } from '../audit-logs/auditLog.service.js';
import { scheduleService } from './schedule.service.js';

export const scheduleController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const schedule = await scheduleService.create(req.body);
    if (req.user?.id) {
      await auditLogService.record({
        adminUserId: req.user.id,
        adminEmail: req.user.email,
        action: 'CREATE',
        targetEntity: 'Schedule',
        targetId: String(schedule._id),
        newState: { departureTime: schedule.departureTime, arrivalTime: schedule.arrivalTime },
      });
    }
    res
      .status(201)
      .json(new ApiResponse('Schedule created successfully', schedule));
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const result = await scheduleService.list(req.query);
    res
      .status(200)
      .json(new ApiResponse('Schedules retrieved successfully', result));
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const schedule = await scheduleService.getById(String(req.params.id));
    res
      .status(200)
      .json(new ApiResponse('Schedule retrieved successfully', schedule));
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const schedule = await scheduleService.update(
      String(req.params.id),
      req.body
    );
    if (req.user?.id) {
      await auditLogService.record({
        adminUserId: req.user.id,
        adminEmail: req.user.email,
        action: 'UPDATE',
        targetEntity: 'Schedule',
        targetId: String(req.params.id),
        newState: req.body as Record<string, unknown>,
      });
    }
    res
      .status(200)
      .json(new ApiResponse('Schedule updated successfully', schedule));
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await scheduleService.remove(String(req.params.id));
    if (req.user?.id) {
      await auditLogService.record({
        adminUserId: req.user.id,
        adminEmail: req.user.email,
        action: 'DELETE',
        targetEntity: 'Schedule',
        targetId: String(req.params.id),
      });
    }
    res
      .status(200)
      .json(new ApiResponse('Schedule deleted successfully', { deleted: true }));
  }),
};
