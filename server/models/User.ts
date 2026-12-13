import mongoose from 'mongoose';

export interface ResumeData {
  fileName: string;
  mimeType: string;
  size: number;
  base64Data: string;
  uploadedAt: string;
}

export interface IUser {
  _id: string;
  name: string;
  email: string;
  password: string;
  targetRole?: string;
  location?: string;
  resume?: ResumeData | null;
  createdAt: Date | string;
}

const resumeSchema = new mongoose.Schema(
  {
    fileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    base64Data: { type: String, required: true },
    uploadedAt: { type: String, required: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
    },
    targetRole: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    resume: {
      type: resumeSchema,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
