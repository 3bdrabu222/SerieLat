import mongoose from 'mongoose';

const RETRY_MS = 15000;
let failed = false;

/**
 * Keeps trying instead of exiting. Exiting made the host restart the server
 * every 30 seconds, which also took down the parts that need no database.
 */
export const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 30000,
      socketTimeoutMS: 45000,
    });
    failed = false;
    console.log('✅ MongoDB connected successfully');
  } catch (err) {
    failed = true;
    console.error('❌ MongoDB connection error:', err.message);
    console.error('💡 Check in Atlas that the cluster is not paused and that Network Access allows this server');
    setTimeout(connectDB, RETRY_MS);
  }
};

export const dbReady = () => mongoose.connection.readyState === 1;

/** Answers at once when the database is down, rather than after a 10 second wait. */
export const requireDB = (req, res, next) => {
  const startingUp = mongoose.connection.readyState === 2 && !failed;
  if (dbReady() || startingUp) return next();
  res.status(503).json({ message: 'Accounts are temporarily unavailable. Please try again shortly.' });
};
