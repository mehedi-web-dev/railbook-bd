import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  let message = 'Internal server error';
  let errors: unknown[] = [];

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation error';
    errors = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
  } else if (err instanceof Error) {
    if (err.message.includes('not allowed by CORS')) {
      statusCode = 403;
      message = err.message;
    } else if (err.name === 'SyntaxError' && 'body' in err) {
      statusCode = 400;
      message = 'Invalid JSON payload';
    } else if (env.NODE_ENV !== 'production') {
      message = err.message || message;
    }
  }

  if (env.NODE_ENV !== 'production' && err instanceof Error) {
    console.error('🔥 Error:', err.stack ?? err.message);
  } else if (statusCode >= 500) {
    console.error('🔥 Internal Server Error:', message);
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};
