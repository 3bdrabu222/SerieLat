import jwt from 'jsonwebtoken';
import { RefreshToken } from '../models/RefreshToken.js';
import { publicUser } from './accountService.js';

export const createAccessToken = (user) =>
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

/** Signs the user in on this device: sets the session cookie and returns what the browser needs. */
export const startSession = async (res, user) => {
  const refreshToken = createRefreshToken(user);
  await RefreshToken.create({
    user: user._id,
    token: refreshToken,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  });
  setRefreshCookie(res, refreshToken);
  return { accessToken: createAccessToken(user), user: publicUser(user) };
};
