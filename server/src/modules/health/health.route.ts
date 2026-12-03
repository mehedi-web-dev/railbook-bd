import { Router } from 'express';
import {
  checkDatabaseHealth,
  checkHealth,
  checkReadiness,
} from './health.controller.js';

const router = Router();

router.get('/', checkHealth);
router.get('/database', checkDatabaseHealth);
router.get('/ready', checkReadiness);

export default router;
