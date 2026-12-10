import type { Request, Response } from 'express';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { aiService } from './ai.service.js';

export const aiController = {
  chat: asyncHandler(async (req: Request, res: Response) => {
    const result = await aiService.chat(req.body, {
      userId: req.user?.id,
    });
    res
      .status(200)
      .json(new ApiResponse('AI response generated successfully', result));
  }),
};
