import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { PasswordResetToken } from '../models/PasswordResetToken.js';
import { normalizeUsername, publicUser, usernameProblem } from '../services/accountService.js';
import { loginGuard } from '../middlewares/loginGuard.js';
import { emailReady, sendPasswordResetEmail } from '../services/emailService.js';
import { createAccessToken, startSession } from '../services/sessionService.js';

// Tells the sign-up and settings forms whether a username can be used
export const checkUsername = async (req, res) => {
  try {
    const problem = await usernameProblem(normalizeUsername(req.params.username));
    res.json({ available: !problem, message: problem || undefined });
  } catch (err) {
    console.error('Username check error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Compared against when there is no such account, so both cases take as long
const NO_ACCOUNT = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 10);

// Login user, by username or email
export const login = async (req, res) => {
  try {
    const { password } = req.body;
    const given = req.body.identifier ?? req.body.email;
    const identifier = typeof given === 'string' ? given.trim().toLowerCase() : '';

    if (!identifier || typeof password !== 'string' || !password) {
      return res.status(400).json({ message: 'Username or email and password required' });
    }

    const user = await User.findOne(identifier.includes('@') ? { email: identifier } : { username: identifier });

    // One count per account, whether its username or its email is used
    const guardKey = user ? String(user._id) : identifier.slice(0, 200);
    if (!loginGuard.allow(guardKey)) {
      return res.status(429).json({ message: 'Too many failed attempts. Try again in 15 minutes or reset your password.' });
    }

    const isMatch = await bcrypt.compare(password, user?.password || NO_ACCOUNT);
    if (!user || !isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    loginGuard.clear(guardKey);

    res.json({ message: 'Login successful', ...(await startSession(res, user)) });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error during login' });
  }
};

// Refresh access token
export const refreshToken = async (req, res) => {
  try {
    const { refreshToken: token } = req.cookies;

    if (!token) {
      return res.status(401).json({ message: 'No refresh token provided' });
    }

    // Verify refresh token
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);

    // Check if token exists in DB
    const storedToken = await RefreshToken.findOne({ token, user: decoded.id });
    if (!storedToken) {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    // Check if expired
    if (storedToken.expiresAt < new Date()) {
      await RefreshToken.deleteOne({ _id: storedToken._id });
      return res.status(401).json({ message: 'Refresh token expired' });
    }

    // Get user
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // Generate new access token
    const accessToken = createAccessToken(user);

    res.json({
      accessToken,
      user: publicUser(user)
    });
  } catch (err) {
    console.error('Refresh token error:', err);
    res.status(401).json({ message: 'Invalid or expired refresh token' });
  }
};

// Logout user
export const logout = async (req, res) => {
  try {
    const { refreshToken: token } = req.cookies;

    if (token) {
      // Remove refresh token from DB
      await RefreshToken.deleteOne({ token });
    }

    // Clear cookie
    res.clearCookie('refreshToken');

    res.json({ message: 'Logout successful' });
  } catch (err) {
    console.error('Logout error:', err);
    res.status(500).json({ message: 'Server error during logout' });
  }
};

// Forgot password
export const forgotPassword = async (req, res) => {
  try {
    const { email, lang } = req.body;

    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({ message: 'Email required' });
    }

    if (!emailReady()) {
      console.error('Password reset is off: GMAIL_RELAY_URL or GMAIL_RELAY_SECRET is not set');
      return res.status(503).json({ message: 'Password reset is unavailable right now. Please try again later.' });
    }

    // Same answer whether or not the account exists
    const done = () => res.json({ message: 'If email exists, reset link has been sent' });

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) return done();

    // One email every two minutes per account
    const recent = await PasswordResetToken.findOne({
      user: user._id,
      used: false,
      createdAt: { $gt: new Date(Date.now() - 2 * 60 * 1000) }
    });
    if (recent) return done();

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    // Only the newest link works
    await PasswordResetToken.deleteMany({ user: user._id });
    const stored = await PasswordResetToken.create({
      user: user._id,
      token: hashedToken,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000) // 1 hour
    });

    const siteUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');

    // Not awaited: waiting only for real accounts would reveal which emails exist
    sendPasswordResetEmail(user.email, `${siteUrl}/reset-password/${resetToken}`, user.name, lang)
      .catch(async (err) => {
        console.error('Password reset email failed:', err.message);
        await PasswordResetToken.deleteOne({ _id: stored._id }); // let the user try again at once
      })
      .catch((err) => console.error('Reset token cleanup failed:', err.message));

    done();
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Reset password
export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (typeof password !== 'string' || !password) {
      return res.status(400).json({ message: 'Password required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Hash the token from URL
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Find valid token
    const resetToken = await PasswordResetToken.findOne({
      token: hashedToken,
      used: false,
      expiresAt: { $gt: new Date() }
    });

    if (!resetToken) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    // Hash new password
    const hashed = await bcrypt.hash(password, 10);

    // Update user password. The link came by email, so the address is theirs too.
    await User.findByIdAndUpdate(resetToken.user, { password: hashed, isVerified: true });

    loginGuard.clear(String(resetToken.user));

    // Mark token as used
    resetToken.used = true;
    await resetToken.save();

    // Delete all refresh tokens for this user (force re-login)
    await RefreshToken.deleteMany({ user: resetToken.user });

    res.json({ message: 'Password reset successful' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
