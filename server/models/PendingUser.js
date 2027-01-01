import mongoose from 'mongoose';

/**
 * A sign-up waiting for its email code. The account itself is only created once
 * the code is right, so nobody can hold an address or username they don't own.
 * Each sign-up has its own secret id, kept by the browser that started it: a code
 * only completes that sign-up, never someone else's for the same address.
 */
const pendingUserSchema = new mongoose.Schema({
  _id: String,
  name: { type: String, required: true },
  username: { type: String, required: true },
  email: { type: String, required: true, index: true },
  password: { type: String, required: true },
  codeHash: { type: String, required: true },
  codeExpires: { type: Date, required: true },
  attempts: { type: Number, default: 0 },
  sends: { type: Number, default: 1 },
  lastSentAt: { type: Date, default: Date.now },
  // Removed by the database after an hour
  createdAt: { type: Date, default: Date.now, expires: 3600 }
});

export const PendingUser = mongoose.model('PendingUser', pendingUserSchema);
