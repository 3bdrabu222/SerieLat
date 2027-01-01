const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;
const attempts = new Map();

/**
 * Limits password guessing per account, whatever address it comes from.
 * An attempt is counted before the password is checked, so sending many at
 * once does not get around it. A correct password clears the count.
 */
export const loginGuard = {
  allow(key) {
    const now = Date.now();
    if (attempts.size > 5000) for (const [k, v] of attempts) if (v.reset < now) attempts.delete(k);
    const entry = attempts.get(key);
    if (!entry || entry.reset < now) {
      attempts.set(key, { count: 1, reset: now + WINDOW_MS });
      return true;
    }
    return ++entry.count <= MAX_FAILURES;
  },
  clear: key => attempts.delete(key),
};
