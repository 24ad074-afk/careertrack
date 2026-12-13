import type { Response } from 'express';
import bcrypt from 'bcryptjs';
import path from 'path';
import { dataStore } from '../services/dataStore.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { ApiError } from '../middleware/errorHandler.ts';
import { sanitizePlainString } from '../utils/validators.ts';

const ALLOWED_RESUME_EXTENSIONS = new Set(['.pdf', '.doc', '.docx', '.txt']);
const ALLOWED_RESUME_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

export const getProfile = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');

  const [user, applications, interviews, reminders] = await Promise.all([
    dataStore.findUserById(req.user.id),
    dataStore.findApplicationsByUser(req.user.id),
    dataStore.findInterviewsByUser(req.user.id),
    dataStore.findRemindersByUser(req.user.id),
  ]);

  if (!user) throw new ApiError(404, 'User not found');

  res.status(200).json({
    success: true,
    profile: {
      id: user._id,
      name: user.name,
      email: user.email,
      targetRole: user.targetRole || '',
      location: user.location || '',
      resume: user.resume
        ? {
            fileName: user.resume.fileName,
            mimeType: user.resume.mimeType,
            size: user.resume.size,
            uploadedAt: user.resume.uploadedAt,
          }
        : null,
      createdAt: user.createdAt,
      accountSummary: {
        totalApplications: applications.length,
        totalInterviews: interviews.length,
        totalReminders: reminders.length,
      },
    },
  });
};

export const updateProfile = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');

  const body = req.body as Record<string, unknown>;
  const name = sanitizePlainString(body.name, 100);
  const email = sanitizePlainString(body.email, 160).toLowerCase();
  const targetRole = sanitizePlainString(body.targetRole, 120);
  const location = sanitizePlainString(body.location, 120);

  const currentUser = await dataStore.findUserById(req.user.id);
  if (!currentUser) throw new ApiError(404, 'User not found');

  if (email && email !== currentUser.email.toLowerCase()) {
    const existingEmail = await dataStore.findUserByEmail(email);
    if (existingEmail && existingEmail._id !== req.user.id) {
      throw new ApiError(409, 'This email is already in use by another account');
    }
  }

  const updated = await dataStore.updateUser(req.user.id, {
    ...(name ? { name } : {}),
    ...(email ? { email } : {}),
    targetRole,
    location,
  });

  if (!updated) throw new ApiError(404, 'User not found');

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    user: {
      id: updated._id,
      name: updated.name,
      email: updated.email,
      targetRole: updated.targetRole || '',
      location: updated.location || '',
      resume: updated.resume
        ? {
            fileName: updated.resume.fileName,
            mimeType: updated.resume.mimeType,
            size: updated.resume.size,
            uploadedAt: updated.resume.uploadedAt,
          }
        : null,
      createdAt: updated.createdAt,
    },
  });
};

export const uploadResume = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');

  const file = req.file;
  if (!file) {
    throw new ApiError(400, 'Please select a resume file to upload');
  }

  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_RESUME_EXTENSIONS.has(ext) || !ALLOWED_RESUME_MIMES.has(file.mimetype)) {
    throw new ApiError(400, 'Resume must be a PDF, DOC, DOCX, or TXT file');
  }

  const safeBaseName = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');

  const resumePayload = {
    fileName: safeBaseName,
    mimeType: file.mimetype,
    size: file.size,
    base64Data: file.buffer.toString('base64'),
    uploadedAt: new Date().toISOString(),
  };

  const updated = await dataStore.updateUser(req.user.id, {
    resume: resumePayload,
  });

  if (!updated) throw new ApiError(404, 'User not found');

  res.status(200).json({
    success: true,
    message: 'Resume uploaded successfully',
    resume: {
      fileName: resumePayload.fileName,
      mimeType: resumePayload.mimeType,
      size: resumePayload.size,
      uploadedAt: resumePayload.uploadedAt,
    },
  });
};

export const downloadResume = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');

  const user = await dataStore.findUserById(req.user.id);
  if (!user || !user.resume) {
    throw new ApiError(404, 'No resume uploaded yet');
  }

  const buffer = Buffer.from(user.resume.base64Data, 'base64');
  res.setHeader('Content-Type', user.resume.mimeType || 'application/octet-stream');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${user.resume.fileName.replace(/"/g, '')}"`
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.send(buffer);
};

export const deleteResume = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');

  await dataStore.updateUser(req.user.id, { resume: null });
  res.status(200).json({
    success: true,
    message: 'Resume removed successfully',
  });
};

export const changePassword = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');

  const { currentPassword, newPassword, confirmNewPassword } = req.body as {
    currentPassword: string;
    newPassword: string;
    confirmNewPassword?: string;
  };

  if (confirmNewPassword !== undefined && newPassword !== confirmNewPassword) {
    throw new ApiError(400, 'New passwords do not match');
  }

  const user = await dataStore.findUserById(req.user.id);
  if (!user) throw new ApiError(404, 'User not found');

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  const salt = await bcrypt.genSalt(12);
  const hashedPassword = await bcrypt.hash(newPassword, salt);

  await dataStore.updateUser(req.user.id, { password: hashedPassword });

  res.status(200).json({
    success: true,
    message: 'Password updated successfully',
  });
};
