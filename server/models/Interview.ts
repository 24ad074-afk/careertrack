import mongoose from 'mongoose';

export type InterviewStatus = 'Scheduled' | 'Completed' | 'Rescheduled' | 'Cancelled';
export const INTERVIEW_STATUSES: InterviewStatus[] = [
  'Scheduled',
  'Completed',
  'Rescheduled',
  'Cancelled',
];

export interface IInterview {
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
  createdAt: Date | string;
}

const interviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
    },
    interviewDate: {
      type: String,
      required: [true, 'Interview date is required'],
    },
    interviewTime: {
      type: String,
      required: [true, 'Interview time is required'],
    },
    interviewRound: {
      type: String,
      required: [true, 'Interview round is required'],
      trim: true,
      maxlength: 100,
    },
    interviewerName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    preparationNotes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 3000,
    },
    status: {
      type: String,
      enum: INTERVIEW_STATUSES,
      default: 'Scheduled',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const InterviewModel =
  mongoose.models.Interview || mongoose.model('Interview', interviewSchema);
