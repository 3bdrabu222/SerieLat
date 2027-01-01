import { PageView, Visit } from '../models/Visit.js';
import { shiftDay, today } from '../services/alertService.js';

const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|whatsapp|curl|python|monitor/i;
// Only the site's own kinds of address, so nobody can fill the list with made-up ones
const PAGES = /^\/$|^\/(movie|series|person|actor|genre|year)\/\d{1,9}$|^\/movies\/(genres|years)\/\d{1,6}$|^\/(genres|years|discover)\/(movies|tv)$|^\/lists\/[a-z0-9-]{1,60}$|^\/[a-z0-9-]{2,30}$/;
const ONLINE_MS = 5 * 60 * 1000;

const SOURCES = [
  ['google', /(^|\.)google\./], ['bing', /(^|\.)bing\.com$/], ['duckduckgo', /(^|\.)duckduckgo\.com$/], ['yandex', /(^|\.)yandex\./],
  ['x', /^(t\.co|x\.com|(www\.)?twitter\.com)$/], ['facebook', /(^|\.)facebook\.com$/], ['instagram', /(^|\.)instagram\.com$/],
  ['whatsapp', /(^|\.)whatsapp\.com$/], ['telegram', /(^|\.)(telegram\.org|t\.me)$/], ['youtube', /(^|\.)youtube\.com$/],
  ['tiktok', /(^|\.)tiktok\.com$/], ['snapchat', /(^|\.)snapchat\.com$/], ['linkedin', /(^|\.)(linkedin\.com|lnkd\.in)$/], ['github', /(^|\.)github\.com$/],
];

export function sourceOf(host) {
  if (typeof host !== 'string' || !host || host === new URL(process.env.CLIENT_URL || 'http://localhost:5173').host) return 'direct';
  return SOURCES.find(([, pattern]) => pattern.test(host.toLowerCase()))?.[0] || 'other';
}

/** Two requests can create the same day's row at once; the second then finds it there. */
async function upsert(Model, filter, update) {
  try {
    return await Model.updateOne(filter, update, { upsert: true });
  } catch (err) {
    if (err?.code !== 11000) throw err;
    return Model.updateOne(filter, update);
  }
}

export const countVisit = async (req, res) => {
  const { visitor, path, from } = req.body || {};
  if (typeof visitor !== 'string' || !/^[0-9a-f]{32}$/.test(visitor)) return res.status(400).json({ message: 'Invalid visit' });
  res.status(204).end();
  if (BOTS.test(req.headers['user-agent'] || 'bot')) return;

  try {
    const day = today();
    const page = typeof path === 'string' && PAGES.test(path) ? path : null;
    const result = await upsert(Visit, { day, visitor }, {
      $set: { last: new Date() },
      $inc: { views: page ? 1 : 0 },
      $setOnInsert: { source: sourceOf(from) },
    });
    if (result.upsertedCount && !(await Visit.exists({ visitor, day: { $lt: day } }))) {
      await Visit.updateOne({ day, visitor }, { $set: { firstDay: true } });
    }
    if (page) await upsert(PageView, { day, path: page }, { $inc: { views: 1 } });
  } catch (err) {
    console.error('Visit not counted:', err.message);
  }
};

const unique = async from => (await Visit.aggregate([{ $match: { day: { $gte: from } } }, { $group: { _id: '$visitor' } }, { $count: 'n' }]))[0]?.n || 0;

export const getVisits = async (req, res) => {
  try {
    const day = today();
    const monthAgo = shiftDay(day, -29);
    const weekAgo = shiftDay(day, -6);
    const [online, rows, week, month, total, first, sources, pages] = await Promise.all([
      Visit.distinct('visitor', { last: { $gte: new Date(Date.now() - ONLINE_MS) } }),
      Visit.aggregate([
        { $match: { day: { $gte: monthAgo } } },
        { $group: { _id: '$day', visitors: { $sum: 1 }, views: { $sum: '$views' }, fresh: { $sum: { $cond: ['$firstDay', 1, 0] } } } },
      ]),
      unique(weekAgo),
      unique(monthAgo),
      Visit.countDocuments({ firstDay: true }),
      Visit.findOne({}).sort({ day: 1 }),
      Visit.aggregate([{ $match: { day: { $gte: monthAgo } } }, { $group: { _id: '$source', visits: { $sum: 1 } } }, { $sort: { visits: -1, _id: 1 } }, { $limit: 8 }]),
      PageView.aggregate([{ $match: { day: { $gte: weekAgo } } }, { $group: { _id: '$path', views: { $sum: '$views' } } }, { $sort: { views: -1, _id: 1 } }, { $limit: 8 }]),
    ]);
    const byDay = new Map(rows.map(r => [r._id, r]));
    const days = Array.from({ length: 30 }, (_, i) => shiftDay(monthAgo, i))
      .map(d => ({ day: d, visitors: byDay.get(d)?.visitors || 0, views: byDay.get(d)?.views || 0, fresh: byDay.get(d)?.fresh || 0 }));
    res.json({
      online: online.length, week, month, total, days, since: first?.day || null,
      sources: sources.map(s => ({ name: s._id, visits: s.visits })),
      pages: pages.map(p => ({ path: p._id, views: p.views })),
    });
  } catch (err) {
    console.error('Visit numbers error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
