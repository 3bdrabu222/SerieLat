import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { PendingUser } from '../models/PendingUser.js';
import { duplicateProblem, normalizeUsername, usernameProblem } from '../services/accountService.js';
import { emailReady, sendVerificationEmail } from '../services/emailService.js';
import { startSession } from '../services/sessionService.js';

const CODE_MS = 10 * 60 * 1000;
const RESEND_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_SENDS = 5; // per address per hour

const hashCode = (id, code) => crypto.createHash('sha256').update(`${id}:${code}`).digest('hex');
const isId = (id) => typeof id === 'string' && id.length === 36;

const freshCode = (id) => {
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  return {
    code,
    fields: { codeHash: hashCode(id, code), codeExpires: new Date(Date.now() + CODE_MS), attempts: 0, lastSentAt: new Date() }
  };
};

/** Keeps the site from being used to flood an inbox or burn the daily email quota. */
async function sendProblem(email) {
  const recent = await PendingUser.find({ email });
  if (recent.some((p) => Date.now() - p.lastSentAt < RESEND_MS)) return 'Please wait a minute before asking for another code';
  if (recent.reduce((sum, p) => sum + p.sends, 0) >= MAX_SENDS) return 'Too many codes were sent to this email. Try again in an hour.';
  return null;
}

const SEND_FAILED = "We couldn't send the code. Please try again later.";

// Start a sign-up: checks the details and emails a code
export const register = async (req, res) => {
  try {
    const { password, lang } = req.body;
    if (![req.body.name, req.body.email, password].every((v) => typeof v === 'string' && v.trim())) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    const name = req.body.name.trim();
    const email = req.body.email.trim().toLowerCase();
    const username = normalizeUsername(req.body.username);

    if (name.length > 60) return res.status(400).json({ message: 'Name must be 1 to 60 characters' });
    if (email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
      return res.status(400).json({ message: 'Enter a valid email address' });
    }
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
    if (await User.findOne({ email })) return res.status(400).json({ message: 'Email already registered' });

    const problem = await usernameProblem(username);
    if (problem) return res.status(400).json({ message: problem });

    // Sign-up always creates a normal user. Admins are made with scripts/createAdmin.js
    const details = { name, username, email, password: await bcrypt.hash(password, 10) };

    // Until email is set up, people can still join
    if (!emailReady()) {
      console.warn('Sign-up without email verification: GMAIL_RELAY_URL or GMAIL_RELAY_SECRET is not set');
      await User.create({ ...details, role: 'user', isVerified: false });
      return res.status(201).json({ message: 'Registration successful! You can now log in.' });
    }

    const wait = await sendProblem(email);
    if (wait) return res.status(429).json({ message: wait });

    const id = crypto.randomUUID();
    const { code, fields } = freshCode(id);
    await PendingUser.create({ _id: id, ...details, ...fields });
    try {
      await sendVerificationEmail(email, code, lang);
    } catch (err) {
      console.error('Verification email failed:', err.message);
      await PendingUser.deleteOne({ _id: id });
      return res.status(502).json({ message: SEND_FAILED });
    }
    res.status(202).json({ pendingId: id });
  } catch (err) {
    const duplicate = duplicateProblem(err);
    if (duplicate) return res.status(400).json({ message: duplicate });
    console.error('Register error:', err);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

// Finish a sign-up: the right code creates the account and signs in
export const verifyEmail = async (req, res) => {
  try {
    const { pendingId, code } = req.body;
    if (!isId(pendingId) || typeof code !== 'string' || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ message: 'Enter the 6-digit code' });
    }

    // Counted before the code is compared, so many guesses at once don't get around the limit
    const pending = await PendingUser.findOneAndUpdate(
      { _id: pendingId, attempts: { $lt: MAX_ATTEMPTS }, codeExpires: { $gt: new Date() } },
      { $inc: { attempts: 1 } }
    );
    if (!pending) return res.status(400).json({ message: 'This code no longer works. Ask for a new one.' });
    if (pending.codeHash !== hashCode(pendingId, code)) return res.status(400).json({ message: 'Wrong code' });

    const user = await User.create({
      name: pending.name,
      username: pending.username,
      email: pending.email,
      password: pending.password,
      role: 'user',
      isVerified: true
    });
    await PendingUser.deleteMany({ email: pending.email });
    res.status(201).json(await startSession(res, user));
  } catch (err) {
    // Someone else took the name or address while the code was on its way
    const duplicate = duplicateProblem(err);
    if (duplicate) return res.status(409).json({ message: duplicate });
    console.error('Verify email error:', err);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

// Send a new code for the same sign-up; the old one stops working
export const resendCode = async (req, res) => {
  try {
    const { pendingId, lang } = req.body;
    const pending = isId(pendingId) ? await PendingUser.findOne({ _id: pendingId }) : null;
    if (!pending) return res.status(400).json({ message: 'This sign-up has expired. Please start again.' });

    const wait = await sendProblem(pending.email);
    if (wait) return res.status(429).json({ message: wait });

    const { code, fields } = freshCode(pendingId);
    await PendingUser.updateOne({ _id: pendingId }, { $set: fields, $inc: { sends: 1 } });
    try {
      await sendVerificationEmail(pending.email, code, lang);
    } catch (err) {
      console.error('Verification email failed:', err.message);
      return res.status(502).json({ message: SEND_FAILED });
    }
    res.json({ message: 'Code sent' });
  } catch (err) {
    console.error('Resend code error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
