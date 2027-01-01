import express from 'express';
import { rateLimit } from '../middlewares/rateLimit.js';
import {
  checkUsername,
  login,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword
} from '../controllers/authController.js';
import { register, resendCode, verifyEmail } from '../controllers/signupController.js';

const router = express.Router();
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });
const signupLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 15 });
const codeLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });
const checkLimit = rateLimit({ windowMs: 60 * 1000, max: 40 });
const resetLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });

// POST /auth/register
router.post('/register', signupLimit, register);

// POST /auth/verify-email
router.post('/verify-email', codeLimit, verifyEmail);

// POST /auth/resend-code
router.post('/resend-code', signupLimit, resendCode);

// GET /auth/username/:username
router.get('/username/:username', checkLimit, checkUsername);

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
