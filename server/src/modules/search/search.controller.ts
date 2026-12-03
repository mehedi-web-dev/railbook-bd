import type { Request, Response } from 'express';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { searchService } from './search.service.js';

export const searchController = {
  searchTrains: asyncHandler(async (req: Request, res: Response) => {
    const result = await searchService.searchTrains({
      from: String(req.query.from),
      to: String(req.query.to),
      date: String(req.query.date),
      passengers: req.query.passengers
        ? Number(req.query.passengers)
        : undefined,
      trainType: req.query.trainType as never,
      coachClass: req.query.coachClass as never,
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
      sortBy: req.query.sortBy as never,
      sortOrder: req.query.sortOrder as never,
    });

    res
      .status(200)
      .json(new ApiResponse('Train search completed successfully', result));
  }),
};
