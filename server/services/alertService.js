import { User } from '../models/User.js';
import { ShowProgress } from '../models/ShowProgress.js';
import { dbReady } from '../config/db.js';
import { emailReady, sendNewsEmail } from './emailService.js';

/** Gmail allows about 100 emails a day. The rest is kept for sign-up codes and password resets. */
const DAILY_LIMIT = 60;
const CHECK_EVERY = 15 * 60 * 1000;
// Evening in Riyadh, when people pick something to watch
const FROM_HOUR = 18;
const TO_HOUR = 23;
const THURSDAY = 4;

const riyadh = () => new Date(Date.now() + 3 * 3600 * 1000);
export const today = () => riyadh().toISOString().slice(0, 10);
export const shiftDay = (day, n) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);

/** Each run asks TMDB once per show, however many people follow it. */
export function newsSource() {
  const asked = new Map();
  return (path, params, lang) => {
    const query = new URLSearchParams({
      api_key: process.env.TMDB_API_KEY || 'be6a15cd5e66f9474ea44c6f4bdf41bd', language: lang === 'ar' ? 'ar-SA' : 'en-US', ...params
    });
    const url = `https://api.themoviedb.org/3${path}?${query}`;
    if (!asked.has(url)) {
      asked.set(url, fetch(url, { signal: AbortSignal.timeout(15000) }).then(async res => {
        if (res.status === 404) return null;
        if (!res.ok) throw new Error(`TMDB ${res.status}`);
        return res.json();
      }));
    }
    return asked.get(url);
  };
}

// An evening in the Americas is already the next day in Riyadh
const AMERICAS = new Set(['US', 'CA', 'MX', 'BR', 'AR', 'CO', 'CL', 'PE']);

/** Unwatched episodes of one show that came out after `from`, up to and including `to`. */
async function newEpisodes(tmdb, row, from, to, lang) {
  const show = await tmdb(`/tv/${row.showId}`, {}, lang);
  if (!show) return null;
  const late = (show.origin_country || []).some(c => AMERICAS.has(c)) ? -1 : 0;
  const [after, until] = [shiftDay(from, late), shiftDay(to, late)];
  const isNew = day => Boolean(day) && day > after && day <= until;

  // The latest episode can be past `until` while the one before it is not, so look at its season too
  const seasons = new Set([show.last_episode_to_air, show.next_episode_to_air].filter(e => e && e.season_number > 0 && e.air_date > after).map(e => e.season_number));
  const found = [];
  for (const number of seasons) {
    const season = await tmdb(`/tv/${row.showId}/season/${number}`, {}, lang);
    const seen = new Set(row.show?.watched?.[number] || []);
    // The tracker counts positions, because some shows number episodes across seasons
    const fresh = (season?.episodes || []).map((e, i) => ({ number: i + 1, day: e.air_date })).filter(e => isNew(e.day) && !seen.has(e.number));
    if (fresh.length) found.push({ season: number, first: fresh[0].number, last: fresh.at(-1).number });
  }
  const latest = found.sort((a, b) => b.season - a.season)[0];
  return latest ? { id: row.showId, title: show.name, poster: show.poster_path, ...latest } : null;
}

async function newMovies(tmdb, genres, from, to, lang) {
  // US dates, as they cover both cinemas and release at home; few titles have Saudi ones
  const data = await tmdb('/discover/movie', {
    with_genres: [...genres].sort((a, b) => a - b).join('|'), region: 'US', with_release_type: '2|3|4',
    'release_date.gte': shiftDay(from, 1), 'release_date.lte': to, sort_by: 'popularity.desc', include_adult: 'false'
  }, lang);
  return (data?.results || []).filter(m => m.poster_path).slice(0, 6)
    .map(m => ({ id: m.id, title: m.title, poster: m.poster_path, rating: m.vote_count > 20 ? m.vote_average.toFixed(1) : '' }));
}

/** What to tell this person: `null` as a start date leaves that part out. */
export async function collectNews(user, { episodesFrom, moviesFrom, to }, tmdb = newsSource()) {
  const { lang, genres = [] } = user.alerts;
  const shows = [];
  if (episodesFrom) {
    for (const row of await ShowProgress.find({ user: user._id, removed: false })) {
      const news = await newEpisodes(tmdb, row, episodesFrom, to, lang);
      if (news) shows.push(news);
    }
  }
  return { shows, movies: moviesFrom && genres.length ? await newMovies(tmdb, genres, moviesFrom, to, lang) : [] };
}

export const siteUrl = () => (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
export const sendNews = (user, news) =>
  sendNewsEmail(user.email, news, { lang: user.alerts.lang, site: siteUrl(), stopUrl: `${siteUrl()}/alerts/${user.alerts.key}` });

const later = (a, b) => (a && a > b ? a : b);

async function checkUser(user, day, tmdb) {
  const a = user.alerts;
  const oldest = shiftDay(day, -14);
  const moviesDue = a.movies && (!a.moviesSince || a.moviesSince <= shiftDay(day, -7) || (new Date(day).getUTCDay() === THURSDAY && a.moviesSince < day));
  const news = await collectNews(user, {
    episodesFrom: a.episodes ? later(a.since, oldest) : null,
    moviesFrom: moviesDue ? later(a.moviesSince || shiftDay(day, -7), oldest) : null,
    to: day
  }, tmdb);

  // Claimed before sending, so nobody gets the same email twice
  const claimed = await User.findOneAndUpdate({ _id: user._id, 'alerts.day': { $ne: day } }, { $set: { 'alerts.day': day } });
  if (!claimed) return false;

  const some = news.shows.length + news.movies.length > 0;
  // When this fails the dates below stay put, and tomorrow's email covers today as well
  if (some) await sendNews(user, news);
  await User.updateOne({ _id: user._id }, {
    $set: { 'alerts.since': day, ...(moviesDue && { 'alerts.moviesSince': day }), ...(some && { 'alerts.sentOn': day }) }
  });
  return some;
}

let running = false;

export async function runAlerts(now = riyadh()) {
  const hour = now.getUTCHours();
  if (running || !dbReady() || !emailReady() || hour < FROM_HOUR || hour >= TO_HOUR) return 0;
  running = true;
  let sent = 0;
  try {
    const day = now.toISOString().slice(0, 10);
    const room = DAILY_LIMIT - await User.countDocuments({ 'alerts.sentOn': day });
    // Whoever has waited longest goes first
    const users = await User.find({
      isVerified: true, $or: [{ 'alerts.episodes': true }, { 'alerts.movies': true }], 'alerts.day': { $ne: day }
    }).sort({ 'alerts.sentOn': 1 });
    const tmdb = newsSource();
    let failures = 0;
    for (const user of users) {
      if (sent >= room || failures >= 3) break;
      try {
        if (await checkUser(user, day, tmdb)) sent++;
      } catch (err) {
        failures++;
        console.error('Alert failed:', err.message);
      }
    }
    if (sent) console.log(`Alerts sent: ${sent}`);
  } catch (err) {
    console.error('Alerts run failed:', err.message);
  } finally {
    running = false;
  }
  return sent;
}

export const startAlerts = () => {
  setTimeout(runAlerts, 60 * 1000).unref();
  setInterval(runAlerts, CHECK_EVERY).unref();
};
