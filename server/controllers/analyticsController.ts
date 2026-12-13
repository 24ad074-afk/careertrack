import type { Response } from 'express';
import { dataStore } from '../services/dataStore.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { ApiError } from '../middleware/errorHandler.ts';
import { APPLICATION_STATUSES, JOB_TYPES, WORK_MODES } from '../models/Application.ts';

const formatMonthKey = (dateStr: string): string => {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

const formatMonthLabel = (key: string): string => {
  if (key === 'Unknown') return 'Unknown';
  const [y, m] = key.split('-');
  const dt = new Date(Number(y), Number(m) - 1, 1);
  return dt.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
};

export const getDashboardStats = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');

  const [applications, interviews, reminders] = await Promise.all([
    dataStore.findApplicationsByUser(req.user.id),
    dataStore.findInterviewsByUser(req.user.id),
    dataStore.findRemindersByUser(req.user.id),
  ]);

  const totalApplications = applications.length;
  const appliedCount = applications.filter((a) => a.status === 'Applied').length;
  const interviewsScheduledCount = interviews.filter(
    (i) => i.status === 'Scheduled' || i.status === 'Rescheduled'
  ).length;
  const offersCount = applications.filter((a) => a.status === 'Offer').length;
  const rejectedCount = applications.filter((a) => a.status === 'Rejected').length;
  const pendingCount = applications.filter(
    (a) => a.status === 'Wishlist' || a.status === 'Applied' || a.status === 'Assessment'
  ).length;

  const statusDistribution = APPLICATION_STATUSES.map((status) => ({
    status,
    count: applications.filter((a) => a.status === status).length,
  }));

  const monthCounts = new Map<string, number>();
  for (const app of applications) {
    const key = formatMonthKey(app.applicationDate);
    if (key !== 'Unknown') {
      monthCounts.set(key, (monthCounts.get(key) || 0) + 1);
    }
  }

  const sortedMonthKeys = Array.from(monthCounts.keys()).sort();
  const monthlyActivity = sortedMonthKeys.map((key) => ({
    month: formatMonthLabel(key),
    applications: monthCounts.get(key) || 0,
  }));

  const recentApplications = applications.slice(0, 5);

  const todayIso = new Date().toISOString().split('T')[0];
  const upcomingInterviews = interviews
    .filter(
      (i) =>
        (i.status === 'Scheduled' || i.status === 'Rescheduled') &&
        i.interviewDate >= todayIso
    )
    .slice(0, 5);

  const pendingRemindersCount = reminders.filter((r) => !r.isCompleted).length;

  res.status(200).json({
    success: true,
    stats: {
      totalApplications,
      appliedCount,
      interviewsScheduledCount,
      offersCount,
      rejectedCount,
      pendingCount,
      pendingRemindersCount,
    },
    statusDistribution,
    monthlyActivity,
    recentApplications,
    upcomingInterviews,
  });
};

export const getApplicationAnalytics = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  if (!req.user) throw new ApiError(401, 'Authentication required');

  const [applications, interviews] = await Promise.all([
    dataStore.findApplicationsByUser(req.user.id),
    dataStore.findInterviewsByUser(req.user.id),
  ]);

  const totalApplications = applications.length;
  const interviewedAppIds = new Set(interviews.map((i) => i.applicationId));

  const applicationsReachedInterview = applications.filter(
    (a) =>
      a.status === 'Interview' ||
      a.status === 'Offer' ||
      interviewedAppIds.has(a._id)
  ).length;

  const offersCount = applications.filter((a) => a.status === 'Offer').length;
  const rejectedCount = applications.filter((a) => a.status === 'Rejected').length;

  const interviewConversionRate =
    totalApplications > 0
      ? Number(((applicationsReachedInterview / totalApplications) * 100).toFixed(1))
      : 0;

  const offerConversionRate =
    totalApplications > 0
      ? Number(((offersCount / totalApplications) * 100).toFixed(1))
      : 0;

  const rejectionPercentage =
    totalApplications > 0
      ? Number(((rejectedCount / totalApplications) * 100).toFixed(1))
      : 0;

  const monthMap = new Map<
    string,
    { applied: number; interviews: number; offers: number }
  >();
  for (const app of applications) {
    const key = formatMonthKey(app.applicationDate);
    if (key === 'Unknown') continue;
    const entry = monthMap.get(key) || { applied: 0, interviews: 0, offers: 0 };
    entry.applied += 1;
    if (app.status === 'Interview' || app.status === 'Offer' || interviewedAppIds.has(app._id)) {
      entry.interviews += 1;
    }
    if (app.status === 'Offer') {
      entry.offers += 1;
    }
    monthMap.set(key, entry);
  }

  const monthlyTrends = Array.from(monthMap.keys())
    .sort()
    .map((key) => ({
      month: formatMonthLabel(key),
      ...monthMap.get(key)!,
    }));

  const companyMap = new Map<
    string,
    { companyName: string; total: number; interviews: number; offers: number; latestStatus: string }
  >();
  for (const app of applications) {
    const key = app.companyName.trim();
    const existing = companyMap.get(key) || {
      companyName: key,
      total: 0,
      interviews: 0,
      offers: 0,
      latestStatus: app.status,
    };
    existing.total += 1;
    if (app.status === 'Interview' || app.status === 'Offer' || interviewedAppIds.has(app._id)) {
      existing.interviews += 1;
    }
    if (app.status === 'Offer') {
      existing.offers += 1;
    }
    companyMap.set(key, existing);
  }

  const companyStats = Array.from(companyMap.values()).sort((a, b) => b.total - a.total);

  const jobTypeDistribution = JOB_TYPES.map((type) => {
    const count = applications.filter((a) => a.jobType === type).length;
    return {
      name: type,
      count,
      percentage:
        totalApplications > 0
          ? Number(((count / totalApplications) * 100).toFixed(1))
          : 0,
    };
  });

  const statusDistribution = APPLICATION_STATUSES.map((status) => {
    const count = applications.filter((a) => a.status === status).length;
    return {
      status,
      count,
      percentage:
        totalApplications > 0
          ? Number(((count / totalApplications) * 100).toFixed(1))
          : 0,
    };
  });

  const workModeDistribution = WORK_MODES.map((mode) => {
    const count = applications.filter((a) => a.workMode === mode).length;
    return {
      mode,
      count,
      percentage:
        totalApplications > 0
          ? Number(((count / totalApplications) * 100).toFixed(1))
          : 0,
    };
  });

  res.status(200).json({
    success: true,
    analytics: {
      totalApplications,
      applicationsReachedInterview,
      offersCount,
      rejectedCount,
      interviewConversionRate,
      offerConversionRate,
      rejectionPercentage,
      monthlyTrends,
      companyStats,
      jobTypeDistribution,
      statusDistribution,
      workModeDistribution,
    },
  });
};
