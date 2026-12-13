import { Router } from 'express';
import { body } from 'express-validator';
import multer from 'multer';
import {
  changePassword,
  deleteResume,
  downloadResume,
  getProfile,
  updateProfile,
  uploadResume,
} from '../controllers/profileController.ts';
import { requireAuth } from '../middleware/auth.ts';
import { asyncHandler } from '../middleware/errorHandler.ts';
import { handleValidationErrors } from '../utils/validators.ts';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB max
  },
});

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(getProfile));

router.put(
  '/',
  [
    body('name')
      .optional()
      .isString()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters'),
    body('email')
      .optional()
      .isString()
      .trim()
      .isEmail()
      .withMessage('Please provide a valid email address'),
    handleValidationErrors,
  ],
  asyncHandler(updateProfile)
);

router.post('/resume', upload.single('resume'), asyncHandler(uploadResume));
router.get('/resume/download', asyncHandler(downloadResume));
router.delete('/resume', asyncHandler(deleteResume));

router.put(
  '/change-password',
  [
    body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isString()
      .isLength({ min: 6, max: 128 })
      .withMessage('New password must be at least 6 characters'),
    handleValidationErrors,
  ],
  asyncHandler(changePassword)
);

export default router;
