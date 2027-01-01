import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { PasswordResetToken } from '../models/PasswordResetToken.js';
import { duplicateProblem, normalizeUsername, publicUser, usernameProblem } from '../services/accountService.js';
import { loginGuard } from '../middlewares/loginGuard.js';
import { sendPasswordResetEmail } from '../services/emailService.js';

// Helper functions
const createAccessToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: '15m'
  });

const createRefreshToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: '7d'
  });

const setRefreshCookie = (res, token) => {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });
};

// Register new user
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const username = normalizeUsername(req.body.username);

    // Validation
    if (![name, email, password].every(v => typeof v === 'string' && v.trim())) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Check if user exists
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const problem = await usernameProblem(username);
    if (problem) {
      return res.status(400).json({ message: problem });
    }

    // Hash password
    const hashed = await bcrypt.hash(password, 10);

    // Sign-up always creates a normal user. Admins are made with scripts/createAdmin.js
    const user = await User.create({
      name,
      username,
      email,
      password: hashed,
      role: 'user',
      isVerified: true // Auto-verify users upon registration
    });

    res.status(201).json({
      message: 'Registration successful! You can now log in.',
      email: user.email
    });
  } catch (err) {
    const duplicate = duplicateProblem(err);
    if (duplicate) return res.status(400).json({ message: duplicate });
    console.error('Register error:', err);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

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

    // Generate tokens
    const accessToken = createAccessToken(user);
    const refreshToken = createRefreshToken(user);

    // Store refresh token in DB
    await RefreshToken.create({
      user: user._id,
      token: refreshToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    // Set refresh token cookie
    setRefreshCookie(res, refreshToken);

    res.json({
      message: 'Login successful',
      accessToken,
      user: publicUser(user)
    });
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

    // Update user password
    await User.findByIdAndUpdate(resetToken.user, { password: hashed });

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

// Verify email with 4-digit code
export const verifyEmail = async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({ message: 'Email and verification code required' });
    }

    // Find user with verification code
    const user = await User.findOne({ email }).select('+verificationCode +verificationCodeExpires');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if already verified
    if (user.isVerified) {
      return res.status(400).json({ message: 'Email already verified' });
    }

    // Check if code exists
    if (!user.verificationCode || !user.verificationCodeExpires) {
      return res.status(400).json({ message: 'No verification code found. Please request a new one.' });
    }

    // Check if code expired
    if (new Date() > user.verificationCodeExpires) {
      return res.status(400).json({ message: 'Verification code expired. Please request a new one.' });
    }

    // Verify code
    const isValidCode = await bcrypt.compare(code, user.verificationCode);
    if (!isValidCode) {
      return res.status(400).json({ message: 'Invalid verification code' });
    }

    // Update user
    user.isVerified = true;
    user.verificationCode = undefined;
    user.verificationCodeExpires = undefined;
    await user.save();

    res.json({ 
      message: 'Email verified successfully! You can now log in.',
      verified: true
    });
  } catch (err) {
    console.error('Verify email error:', err);
    res.status(500).json({ message: 'Server error during verification' });
  }
};

// Resend verification code
export const resendVerificationCode = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email required' });
    }

    // Find user
    const user = await User.findOne({ email });
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if already verified
    if (user.isVerified) {
      return res.status(400).json({ message: 'Email already verified' });
    }

    // Generate new code
    const verificationCode = generateVerificationCode();
    const hashedCode = await bcrypt.hash(verificationCode, 10);

    // Update user
    user.verificationCode = hashedCode;
    user.verificationCodeExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await user.save();

    // Send email
    try {
      await sendVerificationEmail(email, verificationCode, user.name);
    } catch (emailError) {
      console.error('Email sending failed:', emailError);
      return res.status(500).json({ 
        message: 'Failed to send verification email. Please try again.' 
      });
    }

    res.json({ 
      message: 'Verification code sent! Please check your email.',
      email: user.email
    });
  } catch (err) {
    console.error('Resend code error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
