import crypto from 'crypto';
import fs from 'fs';
import { getDataFilePath, isMongoConnected } from '../config/db.ts';
import { UserModel, type IUser } from '../models/User.ts';
import { ApplicationModel, type IApplication } from '../models/Application.ts';
import { InterviewModel, type IInterview } from '../models/Interview.ts';
import { ReminderModel, type IReminder } from '../models/Reminder.ts';

interface LocalDBSchema {
  users: IUser[];
  applications: IApplication[];
  interviews: IInterview[];
  reminders: IReminder[];
}

export const generateObjectId = (): string => {
  return crypto.randomBytes(12).toString('hex');
};

export const isValidObjectId = (id: unknown): id is string => {
  return typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id);
};

const readLocalDB = (): LocalDBSchema => {
  const filePath = getDataFilePath();
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<LocalDBSchema>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      applications: Array.isArray(parsed.applications) ? parsed.applications : [],
      interviews: Array.isArray(parsed.interviews) ? parsed.interviews : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
    };
  } catch {
    return { users: [], applications: [], interviews: [], reminders: [] };
  }
};

const writeLocalDB = (data: LocalDBSchema): void => {
  const filePath = getDataFilePath();
  const tempPath = `${filePath}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, filePath);
};

const normalizeDoc = <T extends { _id: unknown }>(doc: unknown): T => {
  const obj = doc && typeof (doc as { toObject?: () => unknown }).toObject === 'function'
    ? (doc as { toObject: () => Record<string, unknown> }).toObject()
    : (doc as Record<string, unknown>);
  return {
    ...obj,
    _id: String(obj._id),
    ...(obj.userId !== undefined ? { userId: String(obj.userId) } : {}),
    ...(obj.applicationId !== undefined ? { applicationId: String(obj.applicationId) } : {}),
  } as T;
};

export const dataStore = {
  // Users
  async findUserByEmail(email: string): Promise<IUser | null> {
    const normalizedEmail = email.trim().toLowerCase();
    if (isMongoConnected()) {
      const user = await UserModel.findOne({ email: normalizedEmail }).lean();
      return user ? normalizeDoc<IUser>(user) : null;
    }
    const db = readLocalDB();
    return db.users.find((u) => u.email.toLowerCase() === normalizedEmail) || null;
  },

  async findUserById(id: string): Promise<IUser | null> {
    if (!isValidObjectId(id)) return null;
    if (isMongoConnected()) {
      const user = await UserModel.findById(id).lean();
      return user ? normalizeDoc<IUser>(user) : null;
    }
    const db = readLocalDB();
    return db.users.find((u) => u._id === id) || null;
  },

  async createUser(payload: Omit<IUser, '_id' | 'createdAt'>): Promise<IUser> {
    if (isMongoConnected()) {
      const created = await UserModel.create(payload);
      return normalizeDoc<IUser>(created);
    }
    const db = readLocalDB();
    const newUser: IUser = {
      _id: generateObjectId(),
      name: payload.name,
      email: payload.email.toLowerCase(),
      password: payload.password,
      targetRole: payload.targetRole || '',
      location: payload.location || '',
      resume: payload.resume || null,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    writeLocalDB(db);
    return newUser;
  },

  async updateUser(id: string, updates: Partial<IUser>): Promise<IUser | null> {
    if (!isValidObjectId(id)) return null;
    if (isMongoConnected()) {
      const updated = await UserModel.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
      return updated ? normalizeDoc<IUser>(updated) : null;
    }
    const db = readLocalDB();
    const idx = db.users.findIndex((u) => u._id === id);
    if (idx === -1) return null;
    db.users[idx] = { ...db.users[idx], ...updates };
    writeLocalDB(db);
    return db.users[idx];
  },

  // Applications
  async findApplicationsByUser(userId: string): Promise<IApplication[]> {
    if (!isValidObjectId(userId)) return [];
    if (isMongoConnected()) {
      const docs = await ApplicationModel.find({ userId }).sort({ applicationDate: -1, createdAt: -1 }).lean();
      return docs.map((d) => normalizeDoc<IApplication>(d));
    }
    const db = readLocalDB();
    return db.applications
      .filter((a) => a.userId === userId)
      .sort((a, b) => new Date(b.applicationDate).getTime() - new Date(a.applicationDate).getTime());
  },

  async findApplicationById(id: string, userId: string): Promise<IApplication | null> {
    if (!isValidObjectId(id) || !isValidObjectId(userId)) return null;
    if (isMongoConnected()) {
      const doc = await ApplicationModel.findOne({ _id: id, userId }).lean();
      return doc ? normalizeDoc<IApplication>(doc) : null;
    }
    const db = readLocalDB();
    return db.applications.find((a) => a._id === id && a.userId === userId) || null;
  },

  async createApplication(
    payload: Omit<IApplication, '_id' | 'createdAt' | 'updatedAt'>
  ): Promise<IApplication> {
    if (isMongoConnected()) {
      const created = await ApplicationModel.create(payload);
      return normalizeDoc<IApplication>(created);
    }
    const db = readLocalDB();
    const now = new Date().toISOString();
    const newApp: IApplication = {
      ...payload,
      _id: generateObjectId(),
      createdAt: now,
      updatedAt: now,
    };
    db.applications.push(newApp);
    writeLocalDB(db);
    return newApp;
  },

  async updateApplication(
    id: string,
    userId: string,
    updates: Partial<IApplication>
  ): Promise<IApplication | null> {
    if (!isValidObjectId(id) || !isValidObjectId(userId)) return null;
    if (isMongoConnected()) {
      const updated = await ApplicationModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
      return updated ? normalizeDoc<IApplication>(updated) : null;
    }
    const db = readLocalDB();
    const idx = db.applications.findIndex((a) => a._id === id && a.userId === userId);
    if (idx === -1) return null;
    db.applications[idx] = {
      ...db.applications[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    writeLocalDB(db);
    return db.applications[idx];
  },

  async deleteApplication(id: string, userId: string): Promise<boolean> {
    if (!isValidObjectId(id) || !isValidObjectId(userId)) return false;
    if (isMongoConnected()) {
      const deleted = await ApplicationModel.findOneAndDelete({ _id: id, userId });
      if (!deleted) return false;
      await InterviewModel.deleteMany({ applicationId: id, userId });
      return true;
    }
    const db = readLocalDB();
    const initialLen = db.applications.length;
    db.applications = db.applications.filter((a) => !(a._id === id && a.userId === userId));
    if (db.applications.length === initialLen) return false;
    db.interviews = db.interviews.filter((i) => !(i.applicationId === id && i.userId === userId));
    writeLocalDB(db);
    return true;
  },

  // Interviews
  async findInterviewsByUser(userId: string): Promise<IInterview[]> {
    if (!isValidObjectId(userId)) return [];
    const apps = await this.findApplicationsByUser(userId);
    const appMap = new Map(apps.map((a) => [a._id, a]));

    if (isMongoConnected()) {
      const docs = await InterviewModel.find({ userId }).sort({ interviewDate: 1, interviewTime: 1 }).lean();
      return docs.map((d) => {
        const norm = normalizeDoc<IInterview>(d);
        const app = appMap.get(norm.applicationId);
        return {
          ...norm,
          companyName: app?.companyName || 'Unknown Company',
          jobRole: app?.jobRole || 'Unknown Role',
        };
      });
    }

    const db = readLocalDB();
    return db.interviews
      .filter((i) => i.userId === userId)
      .map((i) => {
        const app = appMap.get(i.applicationId);
        return {
          ...i,
          companyName: app?.companyName || 'Unknown Company',
          jobRole: app?.jobRole || 'Unknown Role',
        };
      })
      .sort((a, b) => {
        const dateA = `${a.interviewDate} ${a.interviewTime}`;
        const dateB = `${b.interviewDate} ${b.interviewTime}`;
        return dateA.localeCompare(dateB);
      });
  },

  async findInterviewById(id: string, userId: string): Promise<IInterview | null> {
    if (!isValidObjectId(id) || !isValidObjectId(userId)) return null;
    if (isMongoConnected()) {
      const doc = await InterviewModel.findOne({ _id: id, userId }).lean();
      return doc ? normalizeDoc<IInterview>(doc) : null;
    }
    const db = readLocalDB();
    return db.interviews.find((i) => i._id === id && i.userId === userId) || null;
  },

  async createInterview(payload: Omit<IInterview, '_id' | 'createdAt'>): Promise<IInterview> {
    if (isMongoConnected()) {
      const created = await InterviewModel.create(payload);
      return normalizeDoc<IInterview>(created);
    }
    const db = readLocalDB();
    const newInterview: IInterview = {
      ...payload,
      _id: generateObjectId(),
      createdAt: new Date().toISOString(),
    };
    db.interviews.push(newInterview);
    writeLocalDB(db);
    return newInterview;
  },

  async updateInterview(
    id: string,
    userId: string,
    updates: Partial<IInterview>
  ): Promise<IInterview | null> {
    if (!isValidObjectId(id) || !isValidObjectId(userId)) return null;
    if (isMongoConnected()) {
      const updated = await InterviewModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
      return updated ? normalizeDoc<IInterview>(updated) : null;
    }
    const db = readLocalDB();
    const idx = db.interviews.findIndex((i) => i._id === id && i.userId === userId);
    if (idx === -1) return null;
    db.interviews[idx] = { ...db.interviews[idx], ...updates };
    writeLocalDB(db);
    return db.interviews[idx];
  },

  async deleteInterview(id: string, userId: string): Promise<boolean> {
    if (!isValidObjectId(id) || !isValidObjectId(userId)) return false;
    if (isMongoConnected()) {
      const deleted = await InterviewModel.findOneAndDelete({ _id: id, userId });
      return Boolean(deleted);
    }
    const db = readLocalDB();
    const initialLen = db.interviews.length;
    db.interviews = db.interviews.filter((i) => !(i._id === id && i.userId === userId));
    if (db.interviews.length === initialLen) return false;
    writeLocalDB(db);
    return true;
  },

  // Reminders
  async findRemindersByUser(userId: string): Promise<IReminder[]> {
    if (!isValidObjectId(userId)) return [];
    if (isMongoConnected()) {
      const docs = await ReminderModel.find({ userId }).sort({ reminderDate: 1 }).lean();
      return docs.map((d) => normalizeDoc<IReminder>(d));
    }
    const db = readLocalDB();
    return db.reminders
      .filter((r) => r.userId === userId)
      .sort((a, b) => new Date(a.reminderDate).getTime() - new Date(b.reminderDate).getTime());
  },

  async findReminderById(id: string, userId: string): Promise<IReminder | null> {
    if (!isValidObjectId(id) || !isValidObjectId(userId)) return null;
    if (isMongoConnected()) {
      const doc = await ReminderModel.findOne({ _id: id, userId }).lean();
      return doc ? normalizeDoc<IReminder>(doc) : null;
    }
    const db = readLocalDB();
    return db.reminders.find((r) => r._id === id && r.userId === userId) || null;
  },

  async createReminder(payload: Omit<IReminder, '_id' | 'createdAt'>): Promise<IReminder> {
    if (isMongoConnected()) {
      const created = await ReminderModel.create(payload);
      return normalizeDoc<IReminder>(created);
    }
    const db = readLocalDB();
    const newReminder: IReminder = {
      ...payload,
      _id: generateObjectId(),
      createdAt: new Date().toISOString(),
    };
    db.reminders.push(newReminder);
    writeLocalDB(db);
    return newReminder;
  },

  async updateReminder(
    id: string,
    userId: string,
    updates: Partial<IReminder>
  ): Promise<IReminder | null> {
    if (!isValidObjectId(id) || !isValidObjectId(userId)) return null;
    if (isMongoConnected()) {
      const updated = await ReminderModel.findOneAndUpdate(
        { _id: id, userId },
        { $set: updates },
        { new: true, runValidators: true }
      ).lean();
      return updated ? normalizeDoc<IReminder>(updated) : null;
    }
    const db = readLocalDB();
    const idx = db.reminders.findIndex((r) => r._id === id && r.userId === userId);
    if (idx === -1) return null;
    db.reminders[idx] = { ...db.reminders[idx], ...updates };
    writeLocalDB(db);
    return db.reminders[idx];
  },

  async deleteReminder(id: string, userId: string): Promise<boolean> {
    if (!isValidObjectId(id) || !isValidObjectId(userId)) return false;
    if (isMongoConnected()) {
      const deleted = await ReminderModel.findOneAndDelete({ _id: id, userId });
      return Boolean(deleted);
    }
    const db = readLocalDB();
    const initialLen = db.reminders.length;
    db.reminders = db.reminders.filter((r) => !(r._id === id && r.userId === userId));
    if (db.reminders.length === initialLen) return false;
    writeLocalDB(db);
    return true;
  },
};
