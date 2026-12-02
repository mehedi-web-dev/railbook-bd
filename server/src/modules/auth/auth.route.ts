import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../../middlewares/auth.middleware.js';
import { ApiResponse } from '../../utils/ApiResponse.js';

const router = Router();

router.get('/me', authenticate, (req, res) => {
  res.status(200).json(
    new ApiResponse('Authenticated user profile', {
      user: req.user,
    })
  );
});

router.get('/admin-check', authenticate, authorizeAdmin, (req, res) => {
  res.status(200).json(
    new ApiResponse('Admin authorization verified', {
      userId: req.user?.id,
      role: req.user?.role,
    })
  );
});

export default router;
