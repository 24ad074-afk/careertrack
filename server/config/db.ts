import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';

let useMongo = false;

export const isMongoConnected = (): boolean => useMongo;

export const getDataFilePath = (): string => {
  const dataDir = path.resolve(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  return path.join(dataDir, 'careertrack.json');
};

export const connectDB = async (): Promise<void> => {
  const mongoUri = (process.env.MONGODB_URI || '').trim();

  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
      });
      useMongo = true;
      console.log('Connected to MongoDB via Mongoose');
      return;
    } catch (error) {
      console.warn(
        'MongoDB connection failed; falling back to local persistent JSON store:',
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  useMongo = false;
  const filePath = getDataFilePath();
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(
      filePath,
      JSON.stringify(
        {
          users: [],
          applications: [],
          interviews: [],
          reminders: [],
        },
        null,
        2
      ),
      'utf-8'
    );
  }
  console.log('Using local persistent JSON data store at', filePath);
};
