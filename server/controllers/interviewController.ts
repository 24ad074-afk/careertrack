import type { Response } from 'express';
import { dataStore, isValidObjectId } from '../services/dataStore.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { ApiError } from '../middleware/errorHandler.ts';
import { INTERVIEW_STATUSES, type InterviewStatus } from '../models/Interview.ts';
import { sanitizePlainString } from '../utils/validators.ts';

export const createInterview = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');

  const body = req.body as Record<string, unknown>;
  const applicationId = typeof body.applicationId === 'string' ? body.applicationId.trim() : '';
  if (!isValidObjectId(applicationId)) {
    throw new ApiError(400, 'Please select a valid job application');
  }

  const application = await dataStore.findApplicationById(applicationId, req.user.id);
  if (!application) {
    throw new ApiError(404, 'Referenced job application not found');
  }

  const interviewDate = sanitizePlainString(body.interviewDate, 40);
  const interviewTime = sanitizePlainString(body.interviewTime, 20);
  const interviewRound = sanitizePlainString(body.interviewRound, 100);
  const interviewerName = sanitizePlainString(body.interviewerName, 120);
  const preparationNotes = sanitizePlainString(body.preparationNotes, 3000);
  const status = (INTERVIEW_STATUSES.includes(body.status as InterviewStatus)
    ? body.status
    : 'Scheduled') as InterviewStatus;

  const created = await dataStore.createInterview({
    userId: req.user.id,
    applicationId,
    interviewDate,
    interviewTime,
    interviewRound,
    interviewerName,
    preparationNotes,
    status,
  });

  res.status(201).json({
    success: true,
    message: 'Interview scheduled successfully',
    interview: {
      ...created,
      companyName: application.companyName,
      jobRole: application.jobRole,
    },
  });
};

export const getInterviews = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');

  const interviews = await dataStore.findInterviewsByUser(req.user.id);
  res.status(200).json({
    success: true,
    count: interviews.length,
    interviews,
  });
};

export const updateInterview = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid interview ID');
  }

  const existing = await dataStore.findInterviewById(id, req.user.id);
  if (!existing) {
    throw new ApiError(404, 'Interview not found');
  }

  const body = req.body as Record<string, unknown>;
  const updates: Record<string, unknown> = {};

  if (typeof body.applicationId === 'string' && body.applicationId.trim()) {
    const appId = body.applicationId.trim();
    if (!isValidObjectId(appId)) {
      throw new ApiError(400, 'Invalid application ID');
    }
    const app = await dataStore.findApplicationById(appId, req.user.id);
    if (!app) {
      throw new ApiError(404, 'Referenced application not found');
    }
    updates.applicationId = appId;
  }

  if (typeof body.interviewDate === 'string') {
    updates.interviewDate = sanitizePlainString(body.interviewDate, 40);
  }
  if (typeof body.interviewTime === 'string') {
    updates.interviewTime = sanitizePlainString(body.interviewTime, 20);
  }
  if (typeof body.interviewRound === 'string') {
    updates.interviewRound = sanitizePlainString(body.interviewRound, 100);
  }
  if (typeof body.interviewerName === 'string') {
    updates.interviewerName = sanitizePlainString(body.interviewerName, 120);
  }
  if (typeof body.preparationNotes === 'string') {
    updates.preparationNotes = sanitizePlainString(body.preparationNotes, 3000);
  }
  if (INTERVIEW_STATUSES.includes(body.status as InterviewStatus)) {
    updates.status = body.status;
  }

  const updated = await dataStore.updateInterview(id, req.user.id, updates);
  const allApps = await dataStore.findApplicationsByUser(req.user.id);
  const app = allApps.find((a) => a._id === (updated?.applicationId || existing.applicationId));

  res.status(200).json({
    success: true,
    message: 'Interview updated successfully',
    interview: updated
      ? {
          ...updated,
          companyName: app?.companyName || 'Unknown Company',
          jobRole: app?.jobRole || 'Unknown Role',
        }
      : null,
  });
};

export const deleteInterview = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid interview ID');
  }

  const deleted = await dataStore.deleteInterview(id, req.user.id);
  if (!deleted) {
    throw new ApiError(404, 'Interview not found');
  }

  res.status(200).json({
    success: true,
    message: 'Interview deleted successfully',
  });
};
