import { toNodeHandler } from 'better-auth/node';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { auth } from './config/auth.js';
import { corsOptions } from './config/cors.js';
import { env } from './config/env.js';
import { errorHandler } from './middlewares/error.middleware.js';
import { notFoundHandler } from './middlewares/notFound.middleware.js';
import {
  createRateLimiter,
  nosqlSanitize,
  requestLogger,
} from './middlewares/security.middleware.js';
import adminRouter from './modules/admin/admin.route.js';
import aiRouter from './modules/ai/ai.route.js';
import authAccessRouter from './modules/auth/auth.route.js';
import bookingRouter from './modules/bookings/booking.route.js';
import coachRouter from './modules/coaches/coach.route.js';
import fareRouter from './modules/fares/fare.route.js';
import healthRouter from './modules/health/health.route.js';
import paymentRouter from './modules/payment/payment.route.js';
import routeRouter from './modules/routes/route.route.js';
import scheduleRouter from './modules/schedules/schedule.route.js';
import searchRouter from './modules/search/search.route.js';
import seatRouter from './modules/seats/seat.route.js';
import stationRouter from './modules/stations/station.route.js';
import ticketRouter from './modules/tickets/ticket.route.js';
import trainRouter from './modules/trains/train.route.js';

const app = express();

if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Security & CORS middlewares (must run before Better Auth handler)
app.use(
  helmet({
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);
app.use(cors(corsOptions));

// Structured request logging with request ID & token redaction
app.use(requestLogger);
if (env.NODE_ENV === 'development') {
  app.use(morgan(env.LOG_LEVEL));
}

// Mount Better Auth BEFORE express.json() using Express 5 wildcard syntax
app.all('/api/auth/*splat', toNodeHandler(auth));

// Body parsers with size limits + NoSQL operator sanitization
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: true, limit: '16kb' }));
app.use(nosqlSanitize);

const apiRateLimiter = createRateLimiter({
  maxRequests: 300,
  windowMs: 60_000,
  message: 'Too many API requests. Please try again shortly.',
});

// API v1 routes
app.use('/api/v1', apiRateLimiter);
app.use('/api/v1/health', healthRouter);
app.use('/api/v1/auth', authAccessRouter);
app.use('/api/v1/stations', stationRouter);
app.use('/api/v1/trains', trainRouter);
app.use('/api/v1/routes', routeRouter);
app.use('/api/v1/schedules', scheduleRouter);
app.use('/api/v1/search', searchRouter);
app.use('/api/v1/coaches', coachRouter);
app.use('/api/v1/seats', seatRouter);
app.use('/api/v1/bookings', bookingRouter);
app.use('/api/v1/payments', paymentRouter);
app.use('/api/v1/tickets', ticketRouter);
app.use('/api/v1/admin/fares', fareRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/ai', aiRouter);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
