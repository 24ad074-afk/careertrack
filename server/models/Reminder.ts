import mongoose from 'mongoose';

export type ReminderType = 'Interview' | 'Follow-up' | 'Deadline' | 'General';
export const REMINDER_TYPES: ReminderType[] = [
  'Interview',
  'Follow-up',
  'Deadline',
  'General',
];

export interface IReminder {
  _id: string;
  userId: string;
  title: string;
  description: string;
  reminderDate: string;
  reminderType: ReminderType;
  isCompleted: boolean;
  createdAt: Date | string;
}

const reminderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Reminder title is required'],
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    reminderDate: {
      type: String,
      required: [true, 'Reminder date and time is required'],
    },
    reminderType: {
      type: String,
      enum: REMINDER_TYPES,
      default: 'Follow-up',
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const ReminderModel =
  mongoose.models.Reminder || mongoose.model('Reminder', reminderSchema);
