import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/validation.js';
import { routeController } from './route.controller.js';
import {
  createRouteSchema,
  listRoutesSchema,
  updateRouteSchema,
} from './route.validation.js';

const router = Router();

// Public routes
router.get('/', validate(listRoutesSchema), routeController.list);
router.get('/:id', validate(idParamSchema), routeController.getById);

// Admin routes
router.post(
  '/',
  authenticate,
  authorizeAdmin,
  validate(createRouteSchema),
  routeController.create
);
router.patch(
  '/:id',
  authenticate,
  authorizeAdmin,
  validate(updateRouteSchema),
  routeController.update
);
router.delete(
  '/:id',
  authenticate,
  authorizeAdmin,
  validate(idParamSchema),
  routeController.remove
);

export default router;
