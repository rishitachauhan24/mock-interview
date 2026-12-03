import mongoose from 'mongoose';

async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error('MONGODB_URI is missing from backend/.env');
  }

  await mongoose.connect(mongoUri);
  console.log('MongoDB connected');
}

export default connectDB;