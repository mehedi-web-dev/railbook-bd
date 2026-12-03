import type { Request, Response } from 'express';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { routeService } from './route.service.js';

export const routeController = {
  create: asyncHandler(async (req: Request, res: Response) => {
    const route = await routeService.create(req.body);
    res.status(201).json(new ApiResponse('Route created successfully', route));
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const result = await routeService.list(req.query);
    res
      .status(200)
      .json(new ApiResponse('Routes retrieved successfully', result));
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const route = await routeService.getById(String(req.params.id));
    res
      .status(200)
      .json(new ApiResponse('Route retrieved successfully', route));
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const route = await routeService.update(String(req.params.id), req.body);
    res.status(200).json(new ApiResponse('Route updated successfully', route));
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await routeService.remove(String(req.params.id));
    res
      .status(200)
      .json(new ApiResponse('Route deleted successfully', { deleted: true }));
  }),
};
