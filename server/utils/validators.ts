import type { NextFunction, Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { ApiError } from '../middleware/errorHandler.ts';

export const handleValidationErrors = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((e) => ({
      field: 'path' in e ? String(e.path) : undefined,
      message: String(e.msg),
    }));
    throw new ApiError(400, errors[0]?.message || 'Validation failed', errors);
  }
  next();
};

export const isSafeHttpUrl = (value: string): boolean => {
  if (!value || !value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const sanitizePlainString = (value: unknown, maxLen = 5000): string => {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
};
