import { Router } from 'express';
import { validate } from '../../middlewares/validate.middleware.js';
import { searchController } from './search.controller.js';
import { searchTrainsQuerySchema } from './search.validation.js';

const router = Router();

router.get(
  '/trains',
  validate(searchTrainsQuerySchema),
  searchController.searchTrains
);

export default router;
