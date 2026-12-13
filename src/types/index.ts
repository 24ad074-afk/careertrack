export type JobType = 'Internship' | 'Full-time' | 'Part-time';
export type WorkMode = 'Remote' | 'Hybrid' | 'On-site';
export type ApplicationStatus =
  | 'Wishlist'
  | 'Applied'
  | 'Assessment'
  | 'Interview'
  | 'Offer'
  | 'Rejected';

export type InterviewStatus = 'Scheduled' | 'Completed' | 'Rescheduled' | 'Cancelled';
export type ReminderType = 'Interview' | 'Follow-up' | 'Deadline' | 'General';

export interface ResumeInfo {
  fileName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  targetRole?: string;
  location?: string;
  resume?: ResumeInfo | null;
  createdAt: string;
  accountSummary?: {
    totalApplications: number;
    totalInterviews: number;
    totalReminders: number;
  };
}

export interface Application {
  _id: string;
  userId: string;
  companyName: string;
  jobRole: string;
  jobType: JobType;
  location: string;
  workMode: WorkMode;
  applicationDate: string;
  jobDescription: string;
  jobUrl: string;
  salary: string;
  status: ApplicationStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Interview {
  _id: string;
  userId: string;
  applicationId: string;
  companyName?: string;
  jobRole?: string;
  interviewDate: string;
  interviewTime: string;
  interviewRound: string;
  interviewerName: string;
  preparationNotes: string;
  status: InterviewStatus;
  createdAt: string;
}

export interface Reminder {
  _id: string;
  userId: string;
  title: string;
  description: string;
  reminderDate: string;
  reminderType: ReminderType;
  isCompleted: boolean;
  createdAt: string;
}

export interface DashboardResponse {
  stats: {
    totalApplications: number;
    appliedCount: number;
    interviewsScheduledCount: number;
    offersCount: number;
    rejectedCount: number;
    pendingCount: number;
    pendingRemindersCount: number;
  };
  statusDistribution: Array<{ status: ApplicationStatus; count: number }>;
  monthlyActivity: Array<{ month: string; applications: number }>;
  recentApplications: Application[];
  upcomingInterviews: Interview[];
}

export interface AnalyticsResponse {
  totalApplications: number;
  applicationsReachedInterview: number;
  offersCount: number;
  rejectedCount: number;
  interviewConversionRate: number;
  offerConversionRate: number;
  rejectionPercentage: number;
  monthlyTrends: Array<{ month: string; applied: number; interviews: number; offers: number }>;
  companyStats: Array<{
    companyName: string;
    total: number;
    interviews: number;
    offers: number;
    latestStatus: string;
  }>;
  jobTypeDistribution: Array<{ name: string; count: number; percentage: number }>;
  statusDistribution: Array<{ status: ApplicationStatus; count: number; percentage: number }>;
  workModeDistribution: Array<{ mode: WorkMode; count: number; percentage: number }>;
}
