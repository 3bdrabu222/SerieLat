/**
 * Small in-memory limiter for endpoints that cost quota (AI, email).
 * The client address comes from X-Forwarded-For because Render sits in front;
 * it can be spoofed, so this stops accidents and casual abuse, not attackers.
 */
export const rateLimit = ({ windowMs, max }) => {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    const key = String(req.headers['x-forwarded-for'] || req.ip).split(',')[0].trim();
    const entry = hits.get(key);
    if (!entry || entry.reset < now) {
      hits.set(key, { count: 1, reset: now + windowMs });
      return next();
    }
    if (++entry.count > max) {
      return res.status(429).json({ message: 'Too many requests. Please wait a moment and try again.' });
    }
    next();
  };
};
