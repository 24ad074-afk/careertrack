import { Router } from 'express';
import { body } from 'express-validator';
import {
  createInterview,
  deleteInterview,
  getInterviews,
  updateInterview,
} from '../controllers/interviewController.ts';
import { requireAuth } from '../middleware/auth.ts';
import { asyncHandler } from '../middleware/errorHandler.ts';
import { handleValidationErrors } from '../utils/validators.ts';
import { INTERVIEW_STATUSES } from '../models/Interview.ts';

const router = Router();

router.use(requireAuth);

router.post(
  '/',
  [
    body('applicationId').isString().trim().notEmpty().withMessage('Application is required'),
    body('interviewDate').isString().trim().notEmpty().withMessage('Interview date is required'),
    body('interviewTime').isString().trim().notEmpty().withMessage('Interview time is required'),
    body('interviewRound')
      .isString()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Interview round is required'),
    body('status').optional().isIn(INTERVIEW_STATUSES).withMessage('Invalid interview status'),
    handleValidationErrors,
  ],
  asyncHandler(createInterview)
);

router.get('/', asyncHandler(getInterviews));
router.put(
  '/:id',
  [
    body('status').optional().isIn(INTERVIEW_STATUSES),
    handleValidationErrors,
  ],
  asyncHandler(updateInterview)
);
router.delete('/:id', asyncHandler(deleteInterview));

export default router;
