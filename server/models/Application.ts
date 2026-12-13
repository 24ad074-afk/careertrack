import mongoose from 'mongoose';

export type JobType = 'Internship' | 'Full-time' | 'Part-time';
export type WorkMode = 'Remote' | 'Hybrid' | 'On-site';
export type ApplicationStatus =
  | 'Wishlist'
  | 'Applied'
  | 'Assessment'
  | 'Interview'
  | 'Offer'
  | 'Rejected';

export const JOB_TYPES: JobType[] = ['Internship', 'Full-time', 'Part-time'];
export const WORK_MODES: WorkMode[] = ['Remote', 'Hybrid', 'On-site'];
export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Wishlist',
  'Applied',
  'Assessment',
  'Interview',
  'Offer',
  'Rejected',
];

export interface IApplication {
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
  createdAt: Date | string;
  updatedAt: Date | string;
}

const applicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: 120,
    },
    jobRole: {
      type: String,
      required: [true, 'Job role is required'],
      trim: true,
      maxlength: 120,
    },
    jobType: {
      type: String,
      enum: JOB_TYPES,
      default: 'Internship',
    },
    location: {
      type: String,
      trim: true,
      default: 'Remote',
      maxlength: 120,
    },
    workMode: {
      type: String,
      enum: WORK_MODES,
      default: 'Remote',
    },
    applicationDate: {
      type: String,
      required: [true, 'Application date is required'],
    },
    jobDescription: {
      type: String,
      trim: true,
      default: '',
      maxlength: 5000,
    },
    jobUrl: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    salary: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'Applied',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 3000,
    },
  },
  {
    timestamps: true,
  }
);

export const ApplicationModel =
  mongoose.models.Application || mongoose.model('Application', applicationSchema);
