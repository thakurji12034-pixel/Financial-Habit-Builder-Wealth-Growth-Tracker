import mongoose from 'mongoose';

export async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not configured in environment variables');
  }
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });
  return conn;
}
