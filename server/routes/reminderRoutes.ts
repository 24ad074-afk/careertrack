import { Router } from 'express';
import { body } from 'express-validator';
import {
  createReminder,
  deleteReminder,
  getReminders,
  updateReminder,
} from '../controllers/reminderController.ts';
import { requireAuth } from '../middleware/auth.ts';
import { asyncHandler } from '../middleware/errorHandler.ts';
import { handleValidationErrors } from '../utils/validators.ts';
import { REMINDER_TYPES } from '../models/Reminder.ts';

const router = Router();

router.use(requireAuth);

router.post(
  '/',
  [
    body('title')
      .isString()
      .trim()
      .isLength({ min: 1, max: 140 })
      .withMessage('Reminder title is required'),
    body('reminderDate')
      .isString()
      .trim()
      .notEmpty()
      .withMessage('Reminder date and time is required'),
    body('reminderType').optional().isIn(REMINDER_TYPES).withMessage('Invalid reminder type'),
    handleValidationErrors,
  ],
  asyncHandler(createReminder)
);

router.get('/', asyncHandler(getReminders));
router.put(
  '/:id',
  [
    body('reminderType').optional().isIn(REMINDER_TYPES),
    body('isCompleted').optional().isBoolean(),
    handleValidationErrors,
  ],
  asyncHandler(updateReminder)
);
router.delete('/:id', asyncHandler(deleteReminder));

export default router;
