import { ShowProgress } from '../models/ShowProgress.js';

const MAX_SHOWS = 1000;
const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const text = (value, max) => (typeof value === 'string' ? value.slice(0, max) : null);

/** Keeps only the expected fields, or null when the entry makes no sense. */
function clean(raw) {
  if (!raw || !whole(raw.id, 1, 1e9) || !whole(raw.updatedAt, 1, 1e14)) return null;
  if (raw.removed) return { showId: raw.id, version: raw.updatedAt, removed: true, show: null };

  const watched = {};
  for (const [season, episodes] of Object.entries(raw.watched || {}).slice(0, 200)) {
    if (/^\d{1,4}$/.test(season) && Array.isArray(episodes)) watched[season] = [...new Set(episodes.filter(e => whole(e, 1, 5000)))].sort((a, b) => a - b);
  }
  const last = raw.lastAired;
  const show = {
    title: text(raw.title, 300) || '',
    poster: text(raw.poster, 100),
    backdrop: text(raw.backdrop, 100),
    seasons: (Array.isArray(raw.seasons) ? raw.seasons : []).slice(0, 200)
      .filter(s => whole(s?.number, 1, 9999) && whole(s?.count, 1, 5000)).map(s => ({ number: s.number, count: s.count })),
    lastAired: whole(last?.season, 0, 9999) && whole(last?.episode, 0, 5000) ? { season: last.season, episode: last.episode } : null,
    runtime: whole(raw.runtime, 0, 1000) ? raw.runtime : 45,
    watched
  };
  return { showId: raw.id, version: raw.updatedAt, removed: false, show };
}

export const getProgress = async (req, res) => {
  try {
    const rows = await ShowProgress.find({ user: req.user._id });
    res.json({
      shows: rows.map(r => (r.removed ? { id: r.showId, updatedAt: r.version, removed: true } : { ...r.show, id: r.showId, updatedAt: r.version }))
    });
  } catch (err) {
    console.error('Get progress error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

export const saveProgress = async (req, res) => {
  try {
    const shows = Array.isArray(req.body.shows) ? req.body.shows.slice(0, 50).map(clean).filter(Boolean) : [];
    if (!shows.length) return res.status(400).json({ message: 'Nothing to save' });
    if (await ShowProgress.countDocuments({ user: req.user._id }) + shows.length > MAX_SHOWS + 50) {
      return res.status(400).json({ message: 'Too many shows' });
    }
    await ShowProgress.bulkWrite(shows.map(({ showId, ...fields }) => ({
      updateOne: { filter: { user: req.user._id, showId }, update: { $set: fields }, upsert: true }
    })));
    res.json({ saved: shows.length });
  } catch (err) {
    console.error('Save progress error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
