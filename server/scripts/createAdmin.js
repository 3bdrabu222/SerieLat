import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { User } from '../models/User.js';

dotenv.config();

// Creates an admin, or makes an existing account one and sets its password.
// Credentials come from the environment so none are ever stored in the code:
//   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=... npm run create-admin
const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = 'Admin' } = process.env;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 10) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 10 characters) first.');
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGO_URI);
  await User.findOneAndUpdate(
    { email: ADMIN_EMAIL.trim().toLowerCase() },
    {
      $set: { role: 'admin', password: await bcrypt.hash(ADMIN_PASSWORD, 10) },
      $setOnInsert: { name: ADMIN_NAME, isVerified: true }
    },
    { upsert: true }
  );
  console.log('Admin ready:', ADMIN_EMAIL);
  process.exit(0);
} catch (err) {
  console.error('Could not create the admin:', err.message);
  process.exit(1);
}
