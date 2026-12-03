import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/validation.js';
import { trainController } from './train.controller.js';
import {
  createTrainSchema,
  listTrainsSchema,
  searchTrainsSchema,
  updateTrainSchema,
} from './train.validation.js';

const router = Router();

// Public routes (register /search before /:id)
router.get('/', validate(listTrainsSchema), trainController.list);
router.get('/search', validate(searchTrainsSchema), trainController.search);
router.get('/:id', validate(idParamSchema), trainController.getById);

// Admin routes
router.post(
  '/',
  authenticate,
  authorizeAdmin,
  validate(createTrainSchema),
  trainController.create
);
router.patch(
  '/:id',
  authenticate,
  authorizeAdmin,
  validate(updateTrainSchema),
  trainController.update
);
router.delete(
  '/:id',
  authenticate,
  authorizeAdmin,
  validate(idParamSchema),
  trainController.remove
);

export default router;
