import type { Response } from 'express';
import { dataStore, isValidObjectId } from '../services/dataStore.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { ApiError } from '../middleware/errorHandler.ts';
import {
  APPLICATION_STATUSES,
  JOB_TYPES,
  WORK_MODES,
  type ApplicationStatus,
  type JobType,
  type WorkMode,
} from '../models/Application.ts';
import { isSafeHttpUrl, sanitizePlainString } from '../utils/validators.ts';

export const createApplication = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');

  const body = req.body as Record<string, unknown>;
  const companyName = sanitizePlainString(body.companyName, 120);
  const jobRole = sanitizePlainString(body.jobRole, 120);
  const jobType = (JOB_TYPES.includes(body.jobType as JobType)
    ? body.jobType
    : 'Internship') as JobType;
  const location = sanitizePlainString(body.location, 120) || 'Remote';
  const workMode = (WORK_MODES.includes(body.workMode as WorkMode)
    ? body.workMode
    : 'Remote') as WorkMode;
  const applicationDate = sanitizePlainString(body.applicationDate, 40);
  const jobDescription = sanitizePlainString(body.jobDescription, 5000);
  const jobUrl = sanitizePlainString(body.jobUrl, 500);
  const salary = sanitizePlainString(body.salary, 100);
  const status = (APPLICATION_STATUSES.includes(body.status as ApplicationStatus)
    ? body.status
    : 'Applied') as ApplicationStatus;
  const notes = sanitizePlainString(body.notes, 3000);

  if (jobUrl && !isSafeHttpUrl(jobUrl)) {
    throw new ApiError(400, 'Job posting URL must start with http:// or https://');
  }

  const created = await dataStore.createApplication({
    userId: req.user.id,
    companyName,
    jobRole,
    jobType,
    location,
    workMode,
    applicationDate,
    jobDescription,
    jobUrl,
    salary,
    status,
    notes,
  });

  res.status(201).json({
    success: true,
    message: 'Application added successfully',
    application: created,
  });
};

export const getApplications = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');

  let applications = await dataStore.findApplicationsByUser(req.user.id);

  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const jobType = typeof req.query.jobType === 'string' ? req.query.jobType.trim() : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'newest';

  if (search) {
    applications = applications.filter(
      (app) =>
        app.companyName.toLowerCase().includes(search) ||
        app.jobRole.toLowerCase().includes(search) ||
        app.location.toLowerCase().includes(search)
    );
  }

  if (status && status !== 'All') {
    applications = applications.filter((app) => app.status === status);
  }

  if (jobType && jobType !== 'All') {
    applications = applications.filter((app) => app.jobType === jobType);
  }

  applications.sort((a, b) => {
    if (sort === 'oldest') {
      return new Date(a.applicationDate).getTime() - new Date(b.applicationDate).getTime();
    }
    if (sort === 'company') {
      return a.companyName.localeCompare(b.companyName);
    }
    return new Date(b.applicationDate).getTime() - new Date(a.applicationDate).getTime();
  });

  res.status(200).json({
    success: true,
    count: applications.length,
    applications,
  });
};

export const getApplicationById = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid application ID');
  }

  const application = await dataStore.findApplicationById(id, req.user.id);
  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  res.status(200).json({
    success: true,
    application,
  });
};

export const updateApplication = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid application ID');
  }

  const existing = await dataStore.findApplicationById(id, req.user.id);
  if (!existing) {
    throw new ApiError(404, 'Application not found');
  }

  const body = req.body as Record<string, unknown>;
  const updates: Record<string, unknown> = {};

  if (typeof body.companyName === 'string') {
    updates.companyName = sanitizePlainString(body.companyName, 120);
  }
  if (typeof body.jobRole === 'string') {
    updates.jobRole = sanitizePlainString(body.jobRole, 120);
  }
  if (JOB_TYPES.includes(body.jobType as JobType)) {
    updates.jobType = body.jobType;
  }
  if (typeof body.location === 'string') {
    updates.location = sanitizePlainString(body.location, 120);
  }
  if (WORK_MODES.includes(body.workMode as WorkMode)) {
    updates.workMode = body.workMode;
  }
  if (typeof body.applicationDate === 'string') {
    updates.applicationDate = sanitizePlainString(body.applicationDate, 40);
  }
  if (typeof body.jobDescription === 'string') {
    updates.jobDescription = sanitizePlainString(body.jobDescription, 5000);
  }
  if (typeof body.jobUrl === 'string') {
    const cleanUrl = sanitizePlainString(body.jobUrl, 500);
    if (cleanUrl && !isSafeHttpUrl(cleanUrl)) {
      throw new ApiError(400, 'Job posting URL must start with http:// or https://');
    }
    updates.jobUrl = cleanUrl;
  }
  if (typeof body.salary === 'string') {
    updates.salary = sanitizePlainString(body.salary, 100);
  }
  if (APPLICATION_STATUSES.includes(body.status as ApplicationStatus)) {
    updates.status = body.status;
  }
  if (typeof body.notes === 'string') {
    updates.notes = sanitizePlainString(body.notes, 3000);
  }

  const updated = await dataStore.updateApplication(id, req.user.id, updates);

  res.status(200).json({
    success: true,
    message: 'Application updated successfully',
    application: updated,
  });
};

export const deleteApplication = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid application ID');
  }

  const deleted = await dataStore.deleteApplication(id, req.user.id);
  if (!deleted) {
    throw new ApiError(404, 'Application not found');
  }

  res.status(200).json({
    success: true,
    message: 'Application deleted successfully',
  });
};
