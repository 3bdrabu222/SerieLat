import crypto from 'crypto';
import { User } from '../models/User.js';
import { collectNews, sendNews, shiftDay, siteUrl, today } from '../services/alertService.js';
import { emailReady, sendConfirmAlertsEmail } from '../services/emailService.js';

const ASK_AGAIN_MS = 10 * 60 * 1000;
const view = user => ({
  episodes: Boolean(user.alerts?.episodes),
  movies: Boolean(user.alerts?.movies),
  genres: [...(user.alerts?.genres || [])],
  confirmed: Boolean(user.isVerified)
});

const failed = (res, what, err) => {
  console.error(`${what} error:`, err);
  res.status(500).json({ message: 'Server error' });
};

export const getAlerts = (req, res) => res.json({ alerts: view(req.user), available: emailReady() });

export const saveAlerts = async (req, res) => {
  try {
    if (!emailReady()) return res.status(503).json({ message: 'Email alerts are not available right now' });
    const { episodes, movies, genres, lang } = req.body;
    if (typeof episodes !== 'boolean' || typeof movies !== 'boolean' || !Array.isArray(genres) || genres.length > 30 || !genres.every(g => Number.isInteger(g) && g > 0 && g < 1e6)) {
      return res.status(400).json({ message: 'Invalid alert settings' });
    }
    if (movies && !genres.length) return res.status(400).json({ message: 'Choose at least one genre' });

    const before = req.user.alerts || {};
    const set = {
      'alerts.episodes': episodes, 'alerts.movies': movies, 'alerts.genres': [...new Set(genres)], 'alerts.lang': lang === 'ar' ? 'ar' : 'en',
      'alerts.key': before.key || crypto.randomBytes(24).toString('hex')
    };
    // Start from now, without a pile of older episodes
    if (episodes && !before.episodes) set['alerts.since'] = today();

    // Accounts from before sign-up codes never proved that the address is theirs
    const ask = (episodes || movies) && !req.user.isVerified && !(before.askedAt > Date.now() - ASK_AGAIN_MS);
    if (ask) set['alerts.askedAt'] = new Date();
    const user = await User.findByIdAndUpdate(req.user._id, { $set: set }, { new: true });
    if (ask) {
      try {
        await sendConfirmAlertsEmail(user.email, `${siteUrl()}/alerts/${user.alerts.key}?confirm=1`, user.alerts.lang);
      } catch (err) {
        console.error('Confirm email failed:', err.message);
        await User.updateOne({ _id: user._id }, { $unset: { 'alerts.askedAt': 1 } });
        return res.status(502).json({ message: 'Could not send the email. Please try again in a few minutes.' });
      }
    }
    res.json({ alerts: view(user) });
  } catch (err) {
    failed(res, 'Save alerts', err);
  }
};

/** An example with the last month's news, so people can see what they signed up for. */
export const sendSample = async (req, res) => {
  try {
    const day = today();
    const { alerts } = req.user;
    if (!req.user.isVerified) return res.status(400).json({ message: 'Confirm your email first' });
    if (!alerts?.key || !(alerts.episodes || alerts.movies)) return res.status(400).json({ message: 'Turn on an alert first' });
    const claimed = await User.findOneAndUpdate({ _id: req.user._id, 'alerts.sampledOn': { $ne: day } }, { $set: { 'alerts.sampledOn': day } });
    if (!claimed) return res.status(429).json({ message: 'You can get one example a day' });
    try {
      const news = await collectNews(req.user, { episodesFrom: alerts.episodes ? shiftDay(day, -30) : null, moviesFrom: alerts.movies ? shiftDay(day, -7) : null, to: day });
      if (!news.shows.length && !news.movies.length) {
        await User.updateOne({ _id: req.user._id }, { $unset: { 'alerts.sampledOn': 1 } });
        return res.status(400).json({ message: 'None of your shows had a new episode in the last month' });
      }
      await sendNews(req.user, news);
    } catch (err) {
      console.error('Sample email failed:', err.message);
      await User.updateOne({ _id: req.user._id }, { $unset: { 'alerts.sampledOn': 1 } });
      return res.status(502).json({ message: 'Could not send the email. Please try again in a few minutes.' });
    }
    res.json({ message: 'Sent' });
  } catch (err) {
    failed(res, 'Sample alert', err);
  }
};

/** From the links in the emails. They work without signing in, as only the inbox's owner has the key. */
export const useAlertLink = async (req, res) => {
  try {
    const { key, action } = req.body;
    if (typeof key !== 'string' || !/^[a-f0-9]{48}$/.test(key) || !['stop', 'confirm'].includes(action)) {
      return res.status(400).json({ message: 'This link is not valid' });
    }
    const change = action === 'stop' ? { 'alerts.episodes': false, 'alerts.movies': false } : { isVerified: true };
    const user = await User.findOneAndUpdate({ 'alerts.key': key }, { $set: change });
    if (!user) return res.status(400).json({ message: 'This link is not valid' });
    res.json({ message: 'Done' });
  } catch (err) {
    failed(res, 'Alert link', err);
  }
};
