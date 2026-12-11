import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { idParamSchema } from '../../utils/validation.js';
import { fareController } from './fare.controller.js';
import {
  createFareSchema,
  listFaresQuerySchema,
  rejectFareSchema,
  updateDraftFareSchema,
} from './fare.validation.js';

const router = Router();

router.use(authenticate, authorizeAdmin);

router.get('/', validate(listFaresQuerySchema), fareController.list);
router.get('/:id', validate(idParamSchema), fareController.getById);
router.post('/', validate(createFareSchema), fareController.createDraft);
router.patch(
  '/:id',
  validate(updateDraftFareSchema),
  fareController.updateDraft
);
router.post(
  '/:id/new-version',
  validate(updateDraftFareSchema),
  fareController.createNewVersion
);
router.post(
  '/:id/submit',
  validate(idParamSchema),
  fareController.submitForReview
);
router.post('/:id/approve', validate(idParamSchema), fareController.approve);
router.post('/:id/reject', validate(rejectFareSchema), fareController.reject);
router.post('/:id/expire', validate(idParamSchema), fareController.expire);

export default router;
