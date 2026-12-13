import type { ApplicationStatus, InterviewStatus, ReminderType } from '../types';

export const APPLICATION_STATUS_OPTIONS: ApplicationStatus[] = [
  'Wishlist',
  'Applied',
  'Assessment',
  'Interview',
  'Offer',
  'Rejected',
];

export const JOB_TYPE_OPTIONS = ['Internship', 'Full-time', 'Part-time'] as const;
export const WORK_MODE_OPTIONS = ['Remote', 'Hybrid', 'On-site'] as const;
export const INTERVIEW_STATUS_OPTIONS: InterviewStatus[] = [
  'Scheduled',
  'Completed',
  'Rescheduled',
  'Cancelled',
];
export const REMINDER_TYPE_OPTIONS: ReminderType[] = [
  'Interview',
  'Follow-up',
  'Deadline',
  'General',
];

export const formatDisplayDate = (dateStr: string): string => {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const formatDisplayDateTime = (dateStr: string): string => {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const formatTime12h = (timeStr: string): string => {
  if (!timeStr) return '—';
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
};

export const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const isSafeExternalUrl = (url: string): boolean => {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const getStatusTextColor = (status: ApplicationStatus): string => {
  switch (status) {
    case 'Offer':
      return 'text-emerald-700 font-semibold';
    case 'Interview':
      return 'text-blue-700 font-semibold';
    case 'Assessment':
      return 'text-violet-700 font-medium';
    case 'Applied':
      return 'text-slate-800 font-medium';
    case 'Wishlist':
      return 'text-amber-700 font-medium';
    case 'Rejected':
      return 'text-red-700 font-medium';
    default:
      return 'text-slate-700';
  }
};

export const getInterviewStatusTextColor = (status: InterviewStatus): string => {
  switch (status) {
    case 'Scheduled':
      return 'text-blue-700 font-semibold';
    case 'Completed':
      return 'text-emerald-700 font-semibold';
    case 'Rescheduled':
      return 'text-amber-700 font-medium';
    case 'Cancelled':
      return 'text-red-700 font-medium';
    default:
      return 'text-slate-700';
  }
};
