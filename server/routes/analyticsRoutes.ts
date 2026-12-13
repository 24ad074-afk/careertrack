import { Router } from 'express';
import {
  getApplicationAnalytics,
  getDashboardStats,
} from '../controllers/analyticsController.ts';
import { requireAuth } from '../middleware/auth.ts';
import { asyncHandler } from '../middleware/errorHandler.ts';

const router = Router();

router.use(requireAuth);

router.get('/dashboard', asyncHandler(getDashboardStats));
router.get('/applications', asyncHandler(getApplicationAnalytics));

export default router;
