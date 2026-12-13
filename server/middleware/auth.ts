import type { NextFunction, Request, Response } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { dataStore } from '../services/dataStore.ts';

const RUNTIME_JWT_SECRET = crypto.randomBytes(32).toString('hex');

export const getJwtSecret = (): string => {
  const configured = (process.env.JWT_SECRET || '').trim();
  return configured || RUNTIME_JWT_SECRET;
};

export interface AuthUserPayload {
  id: string;
  email: string;
  name: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUserPayload;
}

export const signAuthToken = (user: AuthUserPayload): string => {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
};

export const requireAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      res.status(401).json({ success: false, message: 'Invalid authentication token' });
      return;
    }

    const decoded = jwt.verify(token, getJwtSecret()) as AuthUserPayload;
    if (!decoded || typeof decoded.id !== 'string') {
      res.status(401).json({ success: false, message: 'Invalid token payload' });
      return;
    }

    const user = await dataStore.findUserById(decoded.id);
    if (!user) {
      res.status(401).json({ success: false, message: 'User account not found' });
      return;
    }

    req.user = {
      id: user._id,
      email: user.email,
      name: user.name,
    };
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Session expired or invalid token' });
  }
};
