import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/validation.js';
import { stationController } from './station.controller.js';
import {
  createStationSchema,
  listStationsSchema,
  searchStationsSchema,
  updateStationSchema,
} from './station.validation.js';

const router = Router();

// Public routes (register /search before /:id)
router.get('/', validate(listStationsSchema), stationController.list);
router.get('/search', validate(searchStationsSchema), stationController.search);
router.get('/:id', validate(idParamSchema), stationController.getById);

// Admin routes
router.post(
  '/',
  authenticate,
  authorizeAdmin,
  validate(createStationSchema),
  stationController.create
);
router.patch(
  '/:id',
  authenticate,
  authorizeAdmin,
  validate(updateStationSchema),
  stationController.update
);
router.delete(
  '/:id',
  authenticate,
  authorizeAdmin,
  validate(idParamSchema),
  stationController.remove
);

export default router;
