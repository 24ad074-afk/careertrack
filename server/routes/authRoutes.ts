import { Router } from 'express';
import { body } from 'express-validator';
import { demoLogin, getMe, login, register } from '../controllers/authController.ts';
import { requireAuth } from '../middleware/auth.ts';
import { asyncHandler } from '../middleware/errorHandler.ts';
import { handleValidationErrors } from '../utils/validators.ts';

const router = Router();

router.post(
  '/register',
  [
    body('name')
      .isString()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Full name must be between 2 and 100 characters'),
    body('email').isString().trim().isEmail().withMessage('Please enter a valid email address'),
    body('password')
      .isString()
      .isLength({ min: 6, max: 128 })
      .withMessage('Password must be at least 6 characters'),
    body('confirmPassword').optional().isString(),
    handleValidationErrors,
  ],
  asyncHandler(register)
);

router.post(
  '/login',
  [
    body('email').isString().trim().isEmail().withMessage('Please enter a valid email address'),
    body('password').isString().notEmpty().withMessage('Password is required'),
    handleValidationErrors,
  ],
  asyncHandler(login)
);

router.post('/demo', asyncHandler(demoLogin));

router.get('/me', requireAuth, asyncHandler(getMe));

export default router;
