import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { browseSeo, pageSeo } from '../../shared/seo.js';
import { tmdb } from '../lib/tmdb';
import { useAsync } from '../lib/hooks';
import { cn } from '../lib/utils';
import { DATE_LOCALE, formatDate, LANG, t } from '../lib/i18n';

interface Day { day: string; visitors: number; views: number; fresh: number }
interface Stats {
  online: number; week: number; month: number; total: number; since: string | null; days: Day[];
  sources: { name: string; visits: number }[];
  pages: { path: string; views: number }[];
}

const EVERY = 60 * 1000;
const SOURCE_NAMES: Record<string, string> = {
  google: 'Google', bing: 'Bing', duckduckgo: 'DuckDuckGo', yandex: 'Yandex', x: 'X', facebook: 'Facebook', instagram: 'Instagram', whatsapp: 'WhatsApp',
  telegram: 'Telegram', youtube: 'YouTube', tiktok: 'TikTok', snapchat: 'Snapchat', linkedin: 'LinkedIn', github: 'GitHub',
  direct: t('Direct link or app'), other: t('Other sites'),
};
const number = (n: number) => n.toLocaleString('en-US');
const shortDay = (day: string) => formatDate(day, { day: 'numeric', month: 'short' });

const PAGE_NAMES: Record<string, string> = {
  '/login': t('Login'), '/register': t('Sign Up'), '/search': t('Search'), '/my-shows': t('My Shows'), '/favorites': t('My Favorites'),
  '/watch-later': t('Watch Later'), '/profile': t('Profile'), '/settings': t('Settings'), '/forgot-password': t('Forgot password?'),
  '/reset-password': t('Choose a new password'), '/alerts': t('Email alerts'),
};

/** The name people know a page by, instead of its address. */
async function pageName(path: string) {
  const [, kind, id] = path.split('/');
  try {
    if (kind === 'movie') return (await tmdb(`/movie/${id}`)).title;
    if (kind === 'series') return (await tmdb(`/tv/${id}`)).name;
    if (kind === 'person' || kind === 'actor') return (await tmdb(`/person/${id}`)).name;
    const last = path.split('/').pop()!;
    if (kind === 'year') return browseSeo('tv', { year: last }, LANG);
    if (path.startsWith('/movies/years/')) return browseSeo('movie', { year: last }, LANG);
    if (kind === 'genre' || path.startsWith('/movies/genres/')) {
      const type = kind === 'genre' ? 'tv' : 'movie';
      const { genres } = await tmdb(`/genre/${type}/list`);
      return browseSeo(type, { genre: genres.find((g: any) => String(g.id) === last)?.name }, LANG);
    }
  } catch { /* the address will do */ }
  return pageSeo(path, LANG)?.title ?? PAGE_NAMES[path] ?? path;
}

function Figure({ label, value, note, live }: { label: string; value: number; note?: string; live?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-2 text-sm text-gray-300">
        {live && <span aria-hidden="true" className={cn('h-2.5 w-2.5 rounded-full', value > 0 ? 'bg-green-500' : 'bg-gray-500')} />}{label}
      </p>
      <p className="mt-1 font-display text-5xl leading-none text-white">{number(value)}</p>
      {note && <p className="mt-2 text-sm text-gray-400">{note}</p>}
    </div>
  );
}

function DailyChart({ days }: { days: Day[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(4, ...days.map(d => d.visitors));
  const shown = days[active ?? days.length - 1];
  return (
    <figure>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="font-semibold text-white">{t('Visitors per day')}</h3>
        <p className="flex flex-wrap gap-x-4 text-sm text-gray-300" aria-live="off">
          <span>{shortDay(shown.day)}</span><strong className="text-white">{t('Visitors: {n}', { n: number(shown.visitors) })}</strong><span>{t('Pages opened: {n}', { n: number(shown.views) })}</span>
        </p>
      </figcaption>
      <div className="mt-4 flex h-40 items-stretch border-b border-gray-600" onPointerLeave={() => setActive(null)}>
        {days.map((d, i) => (
          <button
            key={d.day} type="button" onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} onClick={() => setActive(i)}
            aria-label={`${shortDay(d.day)}. ${t('Visitors: {n}', { n: d.visitors })}. ${t('Pages opened: {n}', { n: d.views })}`}
            className="group flex min-w-0 flex-1 items-end justify-center px-px"
          >
            <span className={cn('w-full max-w-5 rounded-t transition-colors', active === null || active === i ? 'bg-red-500' : 'bg-red-500/50')} style={{ height: d.visitors ? `max(3px, ${(d.visitors / max) * 100}%)` : 0 }} />
          </button>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-gray-400" aria-hidden="true"><span>{shortDay(days[0].day)}</span><span>{shortDay(days[days.length - 1].day)}</span></div>
    </figure>
  );
}

function Ranking({ title, rows }: { title: string; rows: { key: string; label: React.ReactNode; value: number }[] }) {
  const max = Math.max(1, ...rows.map(r => r.value));
  return (
    <div className="min-w-0">
      <h3 className="font-semibold text-white">{title}</h3>
      <ul className="mt-3 space-y-3">
        {rows.map(row => (
          <li key={row.key} className="text-sm">
            <div className="flex justify-between gap-4"><span className="min-w-0 truncate text-gray-200">{row.label}</span><span className="tabular-nums text-white">{number(row.value)}</span></div>
            <div className="mt-1.5 h-1.5"><div className="h-full rounded-e bg-red-500" style={{ width: `${(row.value / max) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function VisitorStats() {
  const [stats, setStats] = useState<Stats>();
  const [failed, setFailed] = useState(false);
  const [updated, setUpdated] = useState<Date>();

  useEffect(() => {
    let active = true;
    let last = 0;
    const load = async () => {
      last = Date.now();
      try {
        const { data } = await axiosClient.get('/user/admin/visits');
        if (!active) return;
        setStats(data);
        setUpdated(new Date());
        setFailed(false);
      } catch {
        if (active) setFailed(true);
      }
    };
    // Nobody is reading a hidden tab, so it catches up when it is opened again
    const ifDue = () => document.visibilityState === 'visible' && Date.now() - last >= EVERY - 500 && load();
    load();
    const timer = setInterval(ifDue, EVERY);
    document.addEventListener('visibilitychange', ifDue);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', ifDue);
    };
  }, []);

  const paths = stats?.pages.map(p => p.path) ?? [];
  const { data: names } = useAsync(async () => Object.fromEntries(await Promise.all(paths.map(async p => [p, await pageName(p)]))) as Record<string, string>, [paths.join()]);

  const today = stats?.days[stats.days.length - 1];
  const yesterday = stats?.days[stats.days.length - 2];
  return (
    <section className="mb-8 rounded-2xl bg-gray-800 p-6 sm:p-8" aria-labelledby="visitors">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="visitors" className="text-xl font-bold text-white">{t('Visitors')}</h2>
        {updated && <p className="text-sm text-gray-400">{t('Updated every minute. Last update {time}', { time: updated.toLocaleTimeString(DATE_LOCALE, { hour: 'numeric', minute: '2-digit' }) })}</p>}
      </div>
      {failed && <p role="alert" className="mt-4 text-red-400">{t('Could not load the visitor numbers.')}</p>}
      {!stats ? !failed && <div className="mt-6 h-72 animate-pulse rounded-md bg-gray-700" /> : (
        <div className="mt-6 space-y-10">
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-3 lg:grid-cols-5">
            <Figure live label={t('On the site now')} value={stats.online} note={t('Active in the last 5 minutes')} />
            <Figure label={t('Visitors today')} value={today!.visitors} note={t('Yesterday: {n}', { n: number(yesterday!.visitors) })} />
            <Figure label={t('Last 7 days')} value={stats.week} />
            <Figure label={t('Last 30 days')} value={stats.month} />
            <Figure label={t('All visitors')} value={stats.total} note={stats.since ? t('Since {date}', { date: formatDate(stats.since) }) : undefined} />
          </div>
          {stats.total === 0 ? <p className="text-gray-300">{t('No visits counted yet.')}</p> : (
            <>
              <DailyChart days={stats.days} />
              <div className="grid gap-10 md:grid-cols-2">
                <Ranking title={t('Most opened pages, last 7 days')} rows={stats.pages.map(p => ({ key: p.path, value: p.views, label: <Link to={p.path} className="hover:text-red-400">{names?.[p.path] ?? p.path}</Link> }))} />
                <Ranking title={`${t('Where visits came from')} (${t('Last 30 days')})`} rows={stats.sources.map(s => ({ key: s.name, value: s.visits, label: SOURCE_NAMES[s.name] ?? s.name }))} />
              </div>
            </>
          )}
          <p className="text-sm text-gray-400">{t('Admin visits are not counted. One person on two devices counts as two.')}</p>
        </div>
      )}
    </section>
  );
}
