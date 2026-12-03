import type { Request, Response } from 'express';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { seatService } from './seat.service.js';

export const seatController = {
  bulkCreate: asyncHandler(async (req: Request, res: Response) => {
    const seats = await seatService.bulkCreate(req.body);
    res.status(201).json(
      new ApiResponse('Seats created successfully', {
        count: seats.length,
        seats,
      })
    );
  }),

  listByCoach: asyncHandler(async (req: Request, res: Response) => {
    const result = await seatService.listByCoach(
      String(req.params.coachId),
      req.query
    );
    res
      .status(200)
      .json(new ApiResponse('Seats retrieved successfully', result));
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const seat = await seatService.update(String(req.params.id), req.body);
    res.status(200).json(new ApiResponse('Seat updated successfully', seat));
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await seatService.remove(String(req.params.id));
    res
      .status(200)
      .json(new ApiResponse('Seat deleted successfully', { deleted: true }));
  }),
};
