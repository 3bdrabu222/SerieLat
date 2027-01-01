import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { isArabic, t } from '../lib/i18n';
import { useAsync } from '../lib/hooks';
import { progressStore } from '../lib/store';
import { tmdb } from '../lib/tmdb';
import { cn } from '../lib/utils';
import { ErrorNote } from './ui';

interface Alerts { episodes: boolean; movies: boolean; genres: number[]; confirmed: boolean }

function Toggle({ title, text, on, onChange }: { title: string; text: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-6">
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="muted mt-1 block text-sm">{text}</span>
      </span>
      <input type="checkbox" role="switch" checked={on} onChange={e => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden="true" className={cn('mt-1 flex h-7 w-12 shrink-0 rounded-full p-1 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-red-500 peer-focus-visible:ring-offset-2 dark:peer-focus-visible:ring-offset-gray-900', on ? 'justify-end bg-red-600' : 'bg-gray-400 dark:bg-gray-600')}>
        <span className="h-5 w-5 rounded-full bg-white" />
      </span>
    </label>
  );
}

const problem = (error: any) => t(error.response?.data?.message || 'Could not save. Please try again.');

export function AlertSettings() {
  const { user } = useAuth();
  const followed = Object.keys(progressStore.use()).length;
  const { data, error, retry } = useAsync(async () => {
    const [mine, list] = await Promise.all([axiosClient.get('/user/alerts'), tmdb('/genre/movie/list')]);
    return { saved: mine.data.alerts as Alerts, available: mine.data.available as boolean, genres: list.genres as { id: number; name: string }[] };
  }, []);
  const [form, setForm] = useState<Alerts | null>(null);
  const [saved, setSaved] = useState<Alerts | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => { if (data) { setForm(data.saved); setSaved(data.saved); } }, [data]);

  if (error) return <ErrorNote onRetry={retry} />;
  if (!data || !form || !saved) return <div className="skeleton h-64" />;
  if (!data.available) return <p className="muted">{t('Email alerts are not available right now')}</p>;

  const change = (next: Partial<Alerts>) => { setForm({ ...form, ...next }); setNote(null); };
  const same = (['episodes', 'movies'] as const).every(k => form[k] === saved[k]) && [...form.genres].sort().join() === [...saved.genres].sort().join();

  const act = async (work: () => Promise<string>) => {
    setBusy(true);
    setNote(null);
    try { setNote({ ok: true, text: await work() }); } catch (e) { setNote({ ok: false, text: problem(e) }); } finally { setBusy(false); }
  };
  const save = () => act(async () => {
    const { episodes, movies, genres } = form;
    const { data: reply } = await axiosClient.put('/user/alerts', { episodes, movies, genres, lang: isArabic ? 'ar' : 'en' });
    setForm(reply.alerts);
    setSaved(reply.alerts);
    if ((episodes || movies) && !reply.alerts.confirmed) return t('Your choices are saved.');
    return episodes || movies ? t('Saved. Your alerts are on.') : t('Saved. Your alerts are off.');
  });
  const sample = () => act(async () => {
    await axiosClient.post('/user/alerts/sample');
    return t('Sent. Check your inbox, and your spam folder too.');
  });
  const on = saved.episodes || saved.movies;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold">{t('Email alerts')}</h2>
        <p className="muted mt-2">{t('We write to {email} in the evening, once a day at most, and only when there is something new.', { email: user?.email ?? '' })}</p>
      </div>

      <Toggle
        title={t('New episodes of my shows')}
        text={t("When an episode you haven't watched is out, for any show in My Shows.")}
        on={form.episodes}
        onChange={episodes => change({ episodes })}
      />
      {form.episodes && !followed && <p className="text-sm">{t('My Shows is empty.')} <Link to="/discover/tv" className="font-semibold text-red-600 hover:underline dark:text-red-400">{t('Open a show and tick an episode to follow it.')}</Link></p>}

      <div>
        <Toggle title={t('New films in genres I like')} text={t('Every Thursday, the best known films released that week.')} on={form.movies} onChange={movies => change({ movies })} />
        {form.movies && (
          <fieldset className="mt-4">
            <legend className="mb-3 text-sm font-semibold">{t('Choose your genres')}</legend>
            <div className="flex flex-wrap gap-2">
              {data.genres.map(g => {
                const picked = form.genres.includes(g.id);
                return <button key={g.id} type="button" aria-pressed={picked} onClick={() => change({ genres: picked ? form.genres.filter(id => id !== g.id) : [...form.genres, g.id] })} className={cn('chip', picked && 'chip-on')}>{g.name}</button>;
              })}
            </div>
          </fieldset>
        )}
      </div>

      {on && !saved.confirmed && (
        <p role="status" className="rounded-md border border-amber-500/60 bg-amber-500/10 px-4 py-3 text-sm">{t('One step left: open the message we sent to your email and confirm it is yours. Alerts start after that.')}</p>
      )}
      {note && <p role={note.ok ? 'status' : 'alert'} className={cn('rounded-md border px-4 py-3 text-sm', note.ok ? 'border-green-600 bg-green-600/10' : 'border-red-500/60 bg-red-500/10')}>{note.text}</p>}

      <div className="flex flex-wrap gap-3">
        <button onClick={save} disabled={busy || same || (form.movies && !form.genres.length)} className="btn-primary">{busy ? t('One moment...') : t('Save alerts')}</button>
        {on && saved.confirmed && same && <button onClick={sample} disabled={busy} className="btn-ghost">{t('Send me an example now')}</button>}
      </div>
    </div>
  );
}
