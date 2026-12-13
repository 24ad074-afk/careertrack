import type { Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { dataStore } from '../services/dataStore.ts';
import {
  signAuthToken,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { ApiError } from '../middleware/errorHandler.ts';

const sanitizeUserResponse = (user: {
  _id: string;
  name: string;
  email: string;
  targetRole?: string;
  location?: string;
  resume?: {
    fileName: string;
    mimeType: string;
    size: number;
    uploadedAt: string;
  } | null;
  createdAt: Date | string;
}) => ({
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
});

export const register = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  const { name, email, password, confirmPassword } = req.body as {
    name: string;
    email: string;
    password: string;
    confirmPassword?: string;
  };

  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new ApiError(400, 'Passwords do not match');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await dataStore.findUserByEmail(normalizedEmail);
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const salt = await bcrypt.genSalt(12);
  const hashedPassword = await bcrypt.hash(password, salt);

  const user = await dataStore.createUser({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    targetRole: '',
    location: '',
    resume: null,
  });

  const token = signAuthToken({
    id: user._id,
    email: user.email,
    name: user.name,
  });

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    token,
    user: sanitizeUserResponse(user),
  });
};

export const login = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  const { email, password } = req.body as {
    email: string;
    password: string;
  };

  const normalizedEmail = email.trim().toLowerCase();
  const user = await dataStore.findUserByEmail(normalizedEmail);
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = signAuthToken({
    id: user._id,
    email: user.email,
    name: user.name,
  });

  res.status(200).json({
    success: true,
    message: 'Signed in successfully',
    token,
    user: sanitizeUserResponse(user),
  });
};

export const demoLogin = async (
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  const demoEmail = 'alex.rivera@careertrack.demo';
  let user = await dataStore.findUserByEmail(demoEmail);

  if (!user) {
    const randomPass = crypto.randomBytes(24).toString('hex');
    const hashedPassword = await bcrypt.hash(randomPass, 10);
    user = await dataStore.createUser({
      name: 'Alex Rivera',
      email: demoEmail,
      password: hashedPassword,
      targetRole: 'Software Engineer Intern',
      location: 'San Francisco, CA',
      resume: null,
    });
  }

  const existingApps = await dataStore.findApplicationsByUser(user._id);
  if (existingApps.length === 0) {
    const today = new Date();
    const daysAgo = (d: number): string => {
      const dt = new Date(today);
      dt.setDate(dt.getDate() - d);
      return dt.toISOString().split('T')[0];
    };
    const daysFromNow = (d: number): string => {
      const dt = new Date(today);
      dt.setDate(dt.getDate() + d);
      return dt.toISOString().split('T')[0];
    };

    const app1 = await dataStore.createApplication({
      userId: user._id,
      companyName: 'Stripe',
      jobRole: 'Software Engineering Intern',
      jobType: 'Internship',
      location: 'San Francisco, CA',
      workMode: 'Hybrid',
      applicationDate: daysAgo(18),
      jobDescription: 'Build resilient payments infrastructure and developer-facing APIs.',
      jobUrl: 'https://stripe.com/jobs',
      salary: '$58/hr',
      status: 'Interview',
      notes: 'Completed HackerRank assessment with all test cases passing.',
    });

    const app2 = await dataStore.createApplication({
      userId: user._id,
      companyName: 'Linear',
      jobRole: 'Product Engineering Intern',
      jobType: 'Internship',
      location: 'Remote (US)',
      workMode: 'Remote',
      applicationDate: daysAgo(24),
      jobDescription: 'Craft high-speed keyboard-first frontend workflows with React and TypeScript.',
      jobUrl: 'https://linear.app/careers',
      salary: '$55/hr',
      status: 'Offer',
      notes: 'Received verbal offer after final systems architecture interview.',
    });

    const app3 = await dataStore.createApplication({
      userId: user._id,
      companyName: 'Vercel',
      jobRole: 'Frontend Engineer Intern',
      jobType: 'Internship',
      location: 'Remote',
      workMode: 'Remote',
      applicationDate: daysAgo(9),
      jobDescription: 'Work on Next.js tooling, edge caching diagnostics, and developer dashboards.',
      jobUrl: 'https://vercel.com/careers',
      salary: '$52/hr',
      status: 'Assessment',
      notes: 'Take-home UI engineering prompt submitted on time.',
    });

    await dataStore.createApplication({
      userId: user._id,
      companyName: 'Datadog',
      jobRole: 'Backend Software Engineer',
      jobType: 'Full-time',
      location: 'New York, NY',
      workMode: 'On-site',
      applicationDate: daysAgo(35),
      jobDescription: 'High-throughput telemetry ingestion services in Go and Distributed Systems.',
      jobUrl: 'https://careers.datadoghq.com',
      salary: '$148,000/yr',
      status: 'Rejected',
      notes: 'Recruiter feedback: strong coding round, team prioritized 2+ yrs experience.',
    });

    await dataStore.createApplication({
      userId: user._id,
      companyName: 'Figma',
      jobRole: 'Software Engineer Intern',
      jobType: 'Internship',
      location: 'San Francisco, CA',
      workMode: 'Hybrid',
      applicationDate: daysAgo(4),
      jobDescription: 'Multiplayer canvas performance and real-time design tooling.',
      jobUrl: 'https://figma.com/careers',
      salary: '$60/hr',
      status: 'Applied',
      notes: 'Submitted with university referral from alumni network.',
    });

    await dataStore.createApplication({
      userId: user._id,
      companyName: 'Notion',
      jobRole: 'Full-Stack Engineering Intern',
      jobType: 'Internship',
      location: 'San Francisco, CA',
      workMode: 'Hybrid',
      applicationDate: daysAgo(2),
      jobDescription: 'Collaborative workspace editor and structured data blocks.',
      jobUrl: 'https://notion.so/careers',
      salary: '$56/hr',
      status: 'Wishlist',
      notes: 'Tailoring portfolio case study before submitting.',
    });

    await dataStore.createInterview({
      userId: user._id,
      applicationId: app1._id,
      interviewDate: daysFromNow(3),
      interviewTime: '14:00',
      interviewRound: 'Technical Pair Programming',
      interviewerName: 'Maya Lin (Staff Engineer)',
      preparationNotes: 'Review REST API idempotency keys, rate limiting, and TypeScript async patterns.',
      status: 'Scheduled',
    });

    await dataStore.createInterview({
      userId: user._id,
      applicationId: app3._id,
      interviewDate: daysFromNow(6),
      interviewTime: '11:30',
      interviewRound: 'Architecture Walkthrough',
      interviewerName: 'Jordan Patel (Engineering Manager)',
      preparationNotes: 'Walk through take-home React performance optimization decisions.',
      status: 'Scheduled',
    });

    await dataStore.createInterview({
      userId: user._id,
      applicationId: app2._id,
      interviewDate: daysAgo(5),
      interviewTime: '15:00',
      interviewRound: 'Final Executive Panel',
      interviewerName: 'Elena Vance (VP Engineering)',
      preparationNotes: 'Discussed state sync architecture and product craft.',
      status: 'Completed',
    });

    await dataStore.createReminder({
      userId: user._id,
      title: 'Prepare Stripe system design examples',
      description: 'Review idempotent webhook retry patterns ahead of Maya Lin pair programming round.',
      reminderDate: `${daysFromNow(2)}T18:00`,
      reminderType: 'Interview',
      isCompleted: false,
    });

    await dataStore.createReminder({
      userId: user._id,
      title: 'Follow up with Figma university recruiter',
      description: 'Send polite follow-up email referencing portfolio submission.',
      reminderDate: `${daysFromNow(4)}T10:00`,
      reminderType: 'Follow-up',
      isCompleted: false,
    });

    await dataStore.createReminder({
      userId: user._id,
      title: 'Linear offer decision deadline',
      description: 'Confirm start date and team matching preferences.',
      reminderDate: `${daysFromNow(9)}T17:00`,
      reminderType: 'Deadline',
      isCompleted: false,
    });
  }

  const token = signAuthToken({
    id: user._id,
    email: user.email,
    name: user.name,
  });

  res.status(200).json({
    success: true,
    message: 'Demo workspace ready',
    token,
    user: sanitizeUserResponse(user),
  });
};

export const getMe = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required');
  }
  const user = await dataStore.findUserById(req.user.id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  res.status(200).json({
    success: true,
    user: sanitizeUserResponse(user),
  });
};
