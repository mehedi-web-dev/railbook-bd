import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { getDatabaseStatus } from '../../config/db.js';
import { env } from '../../config/env.js';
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

export const checkReadiness = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const dbStatus = getDatabaseStatus();
    const dbConnected = Boolean(dbStatus.connected && mongoose.connection.db);

    if (dbConnected && mongoose.connection.db) {
      await mongoose.connection.db.admin().ping();
    }

    const smtpConfigured = Boolean(
      env.SMTP_HOST && env.SMTP_USER && (env.SMTP_PASSWORD || env.SMTP_PASS)
    );
    const sslcommerzConfigured = Boolean(
      env.SSLCOMMERZ_STORE_ID && env.SSLCOMMERZ_STORE_PASSWORD
    );

    const payload = {
      status: dbConnected ? 'ready' : 'degraded',
      environment: env.NODE_ENV,
      database: dbStatus.state,
      services: {
        smtpConfigured,
        sslcommerzMode: env.SSLCOMMERZ_MODE,
        sslcommerzConfigured,
      },
    };

    if (!dbConnected) {
      res.status(503).json({
        success: false,
        message: 'Service is not ready: database unavailable',
        data: payload,
      });
      return;
    }

    res
      .status(200)
      .json(new ApiResponse('Service readiness verified', payload));
  }
);
