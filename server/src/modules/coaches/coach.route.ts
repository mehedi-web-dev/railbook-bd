import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/validation.js';
import { coachController } from './coach.controller.js';
import {
  createCoachSchema,
  getCoachesByTrainSchema,
  updateCoachSchema,
} from './coach.validation.js';

const router = Router();

// Public routes
router.get(
  '/train/:trainId',
  validate(getCoachesByTrainSchema),
  coachController.listByTrain
);

// Admin routes
router.post(
  '/',
  authenticate,
  authorizeAdmin,
  validate(createCoachSchema),
  coachController.create
);
router.patch(
  '/:id',
  authenticate,
  authorizeAdmin,
  validate(updateCoachSchema),
  coachController.update
);
router.delete(
  '/:id',
  authenticate,
  authorizeAdmin,
  validate(idParamSchema),
  coachController.remove
);

export default router;
