import type { Response } from 'express';
import { dataStore, isValidObjectId } from '../services/dataStore.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { ApiError } from '../middleware/errorHandler.ts';
import { REMINDER_TYPES, type ReminderType } from '../models/Reminder.ts';
import { sanitizePlainString } from '../utils/validators.ts';

const isValidDateTimeString = (value: string): boolean => {
  if (!value) return false;
  const parsed = new Date(value);
  return !Number.isNaN(parsed.getTime());
};

export const createReminder = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');

  const body = req.body as Record<string, unknown>;
  const title = sanitizePlainString(body.title, 140);
  const description = sanitizePlainString(body.description, 1000);
  const reminderDate = sanitizePlainString(body.reminderDate, 50);
  const reminderType = (REMINDER_TYPES.includes(body.reminderType as ReminderType)
    ? body.reminderType
    : 'Follow-up') as ReminderType;

  if (!isValidDateTimeString(reminderDate)) {
    throw new ApiError(400, 'Please provide a valid reminder date and time');
  }

  const created = await dataStore.createReminder({
    userId: req.user.id,
    title,
    description,
    reminderDate,
    reminderType,
    isCompleted: false,
  });

  res.status(201).json({
    success: true,
    message: 'Reminder created successfully',
    reminder: created,
  });
};

export const getReminders = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');

  const reminders = await dataStore.findRemindersByUser(req.user.id);
  res.status(200).json({
    success: true,
    count: reminders.length,
    reminders,
  });
};

export const updateReminder = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid reminder ID');
  }

  const existing = await dataStore.findReminderById(id, req.user.id);
  if (!existing) {
    throw new ApiError(404, 'Reminder not found');
  }

  const body = req.body as Record<string, unknown>;
  const updates: Record<string, unknown> = {};

  if (typeof body.title === 'string') {
    const cleanTitle = sanitizePlainString(body.title, 140);
    if (!cleanTitle) throw new ApiError(400, 'Reminder title cannot be empty');
    updates.title = cleanTitle;
  }
  if (typeof body.description === 'string') {
    updates.description = sanitizePlainString(body.description, 1000);
  }
  if (typeof body.reminderDate === 'string') {
    const cleanDate = sanitizePlainString(body.reminderDate, 50);
    if (!isValidDateTimeString(cleanDate)) {
      throw new ApiError(400, 'Please provide a valid reminder date and time');
    }
    updates.reminderDate = cleanDate;
  }
  if (REMINDER_TYPES.includes(body.reminderType as ReminderType)) {
    updates.reminderType = body.reminderType;
  }
  if (typeof body.isCompleted === 'boolean') {
    updates.isCompleted = body.isCompleted;
  }

  const updated = await dataStore.updateReminder(id, req.user.id, updates);

  res.status(200).json({
    success: true,
    message: 'Reminder updated successfully',
    reminder: updated,
  });
};

export const deleteReminder = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid reminder ID');
  }

  const deleted = await dataStore.deleteReminder(id, req.user.id);
  if (!deleted) {
    throw new ApiError(404, 'Reminder not found');
  }

  res.status(200).json({
    success: true,
    message: 'Reminder deleted successfully',
  });
};
