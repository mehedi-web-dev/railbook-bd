import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/validation.js';
import { scheduleController } from './schedule.controller.js';
import {
  createScheduleSchema,
  listSchedulesSchema,
  updateScheduleSchema,
} from './schedule.validation.js';

const router = Router();

// Public routes
router.get('/', validate(listSchedulesSchema), scheduleController.list);
router.get('/:id', validate(idParamSchema), scheduleController.getById);

// Admin routes
router.post(
  '/',
  authenticate,
  authorizeAdmin,
  validate(createScheduleSchema),
  scheduleController.create
);
router.patch(
  '/:id',
  authenticate,
  authorizeAdmin,
  validate(updateScheduleSchema),
  scheduleController.update
);
router.delete(
  '/:id',
  authenticate,
  authorizeAdmin,
  validate(idParamSchema),
  scheduleController.remove
);

export default router;
