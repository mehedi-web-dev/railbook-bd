import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { getDatabaseStatus } from '../../config/db.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

export const checkHealth = (_req: Request, res: Response): void => {
  res
    .status(200)
    .json(
      new ApiResponse('RailBook BD API is running', { status: 'healthy' })
    );
};

export const checkDatabaseHealth = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const dbStatus = getDatabaseStatus();

    if (!dbStatus.connected || !mongoose.connection.db) {
      res.status(503).json({
        success: false,
        message: 'Database connection is unavailable',
        errors: [
          {
            status: 'unhealthy',
            database: dbStatus.state,
          },
        ],
      });
      return;
    }

    await mongoose.connection.db.admin().ping();

    res.status(200).json(
      new ApiResponse('Database connection is healthy', {
        status: 'healthy',
        database: dbStatus.state,
      })
    );
  }
);
