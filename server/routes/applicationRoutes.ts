import { Router } from 'express';
import { body } from 'express-validator';
import {
  createApplication,
  deleteApplication,
  getApplicationById,
  getApplications,
  updateApplication,
} from '../controllers/applicationController.ts';
import { requireAuth } from '../middleware/auth.ts';
import { asyncHandler } from '../middleware/errorHandler.ts';
import { handleValidationErrors } from '../utils/validators.ts';
import { APPLICATION_STATUSES, JOB_TYPES, WORK_MODES } from '../models/Application.ts';

const router = Router();

router.use(requireAuth);

router.post(
  '/',
  [
    body('companyName')
      .isString()
      .trim()
      .isLength({ min: 1, max: 120 })
      .withMessage('Company name is required'),
    body('jobRole')
      .isString()
      .trim()
      .isLength({ min: 1, max: 120 })
      .withMessage('Job role is required'),
    body('jobType').optional().isIn(JOB_TYPES).withMessage('Invalid job type'),
    body('workMode').optional().isIn(WORK_MODES).withMessage('Invalid work mode'),
    body('status').optional().isIn(APPLICATION_STATUSES).withMessage('Invalid application status'),
    body('applicationDate')
      .isString()
      .trim()
      .notEmpty()
      .withMessage('Application date is required'),
    handleValidationErrors,
  ],
  asyncHandler(createApplication)
);

router.get('/', asyncHandler(getApplications));
router.get('/:id', asyncHandler(getApplicationById));
router.put(
  '/:id',
  [
    body('companyName').optional().isString().trim().isLength({ min: 1, max: 120 }),
    body('jobRole').optional().isString().trim().isLength({ min: 1, max: 120 }),
    body('jobType').optional().isIn(JOB_TYPES),
    body('workMode').optional().isIn(WORK_MODES),
    body('status').optional().isIn(APPLICATION_STATUSES),
    handleValidationErrors,
  ],
  asyncHandler(updateApplication)
);
router.delete('/:id', asyncHandler(deleteApplication));

export default router;
