import { User } from '../models/User.js';

/** Names that could be mistaken for the site or its staff. */
const RESERVED = new Set([
  'admin', 'administrator', 'root', 'system', 'owner', 'moderator', 'mod', 'staff', 'team', 'support', 'help', 'security',
  'serielat', 'serielat_ai', 'official', 'api', 'login', 'register', 'settings', 'profile', 'user', 'guest', 'null', 'undefined',
]);

/** Ahmed and ahmed are the same name, so only the lower-case form is ever stored. */
export const normalizeUsername = value => (typeof value === 'string' ? value.trim().toLowerCase() : '');

/**
 * Says what is wrong with a username, or null when it can be used.
 * There is no "@" in one, so it can never be taken for an email at sign-in.
 */
export async function usernameProblem(username, ownerId) {
  if (!/^[a-z0-9_]{3,20}$/.test(username)) return 'Use 3 to 20 English letters, numbers or _';
  if (RESERVED.has(username)) return 'This username is reserved';
  const taken = await User.findOne({ username });
  return taken && String(taken._id) !== String(ownerId) ? 'This username is taken' : null;
}

/** Two people picked the same value at the same moment; the database let only one through. */
export const duplicateProblem = err => {
  if (err?.code !== 11000) return null;
  return err.keyPattern?.username ? 'This username is taken' : 'Email already registered';
};

/** The only account fields the browser gets about its own user. */
export const publicUser = user => ({
  id: user._id,
  name: user.name,
  username: user.username,
  email: user.email,
  role: user.role,
});
