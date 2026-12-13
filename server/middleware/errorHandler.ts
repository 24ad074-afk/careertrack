import type { NextFunction, Request, Response } from 'express';

export class ApiError extends Error {
  statusCode: number;
  errors?: Array<{ field?: string; message: string }>;

  constructor(
    statusCode: number,
    message: string,
    errors?: Array<{ field?: string; message: string }>
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
    return;
  }

  if (err && typeof err === 'object' && 'name' in err) {
    const namedErr = err as { name: string; message?: string; code?: number };
    if (namedErr.name === 'ValidationError') {
      res.status(400).json({
        success: false,
        message: namedErr.message || 'Validation error',
      });
      return;
    }
    if (namedErr.name === 'CastError') {
      res.status(400).json({
        success: false,
        message: 'Invalid record identifier',
      });
      return;
    }
    if (namedErr.code === 11000) {
      res.status(409).json({
        success: false,
        message: 'A record with that value already exists',
      });
      return;
    }
    if (namedErr.name === 'MulterError') {
      res.status(400).json({
        success: false,
        message: namedErr.message || 'File upload failed',
      });
      return;
    }
  }

  console.error('Unhandled API Error:', err);
  res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred',
  });
};
