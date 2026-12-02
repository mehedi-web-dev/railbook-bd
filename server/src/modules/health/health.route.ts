import { Router } from 'express';
import {
  checkDatabaseHealth,
  checkHealth,
} from './health.controller.js';

const router = Router();

router.get('/', checkHealth);
router.get('/database', checkDatabaseHealth);

export default router;
