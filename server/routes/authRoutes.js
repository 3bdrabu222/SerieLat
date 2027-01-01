import express from 'express';
import { rateLimit } from '../middlewares/rateLimit.js';
import {
  register,
  login,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword
} from '../controllers/authController.js';

const router = express.Router();
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });
const resetLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });

// POST /auth/register
router.post('/register', loginLimit, register);

// POST /auth/login
router.post('/login', loginLimit, login);

// POST /auth/refresh-token
router.post('/refresh-token', refreshToken);

// POST /auth/logout
router.post('/logout', logout);

// POST /auth/forgot-password
router.post('/forgot-password', resetLimit, forgotPassword);

// POST /auth/reset-password/:token
router.post('/reset-password/:token', resetLimit, resetPassword);

export default router;
