import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/validation.js';
import { seatController } from './seat.controller.js';
import {
  bulkCreateSeatsSchema,
  getSeatsByCoachSchema,
  updateSeatSchema,
} from './seat.validation.js';

const router = Router();

// Public routes
router.get(
  '/coach/:coachId',
  validate(getSeatsByCoachSchema),
  seatController.listByCoach
);

// Admin routes
router.post(
  '/bulk',
  authenticate,
  authorizeAdmin,
  validate(bulkCreateSeatsSchema),
  seatController.bulkCreate
);
router.patch(
  '/:id',
  authenticate,
  authorizeAdmin,
  validate(updateSeatSchema),
  seatController.update
);
router.delete(
  '/:id',
  authenticate,
  authorizeAdmin,
  validate(idParamSchema),
  seatController.remove
);

export default router;
