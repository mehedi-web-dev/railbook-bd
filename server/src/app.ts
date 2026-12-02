import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { corsOptions } from './config/cors.js';
import { env } from './config/env.js';
import { errorHandler } from './middlewares/error.middleware.js';
import { notFoundHandler } from './middlewares/notFound.middleware.js';
import healthRouter from './modules/health/health.route.js';

const app = express();

// Security & CORS middlewares
app.use(helmet());
app.use(cors(corsOptions));

// Request logging
app.use(morgan(env.LOG_LEVEL));

// Body parsers with size limits
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: true, limit: '16kb' }));

// API v1 routes
app.use('/api/v1/health', healthRouter);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
