import { useState } from 'react';
import { Check, CheckCheck, Tv } from 'lucide-react';
import { image, tmdb } from '../lib/tmdb';
import { progressStore, setWatched, ShowInfo, showStats } from '../lib/store';
import { useAsync } from '../lib/hooks';
import { daysUntil, formatDate, formatRuntime, relativeDay, t } from '../lib/i18n';
import { cn } from '../lib/utils';
import { ErrorNote } from './ui';
import ClickSpark from './reactbits/ClickSpark';

interface Episode { id: number; episode_number: number; name: string; overview: string; still_path: string | null; air_date: string | null; runtime: number | null }

interface EpisodeTrackerProps {
  show: ShowInfo;
  nextEpisode?: { season_number: number; episode_number: number; air_date: string } | null;
}

export function EpisodeTracker({ show, nextEpisode }: EpisodeTrackerProps) {
  const progress = progressStore.use()[show.id];
  // Stored metadata may be older than this page's, so measure against the fresh copy.
  const stats = progress && showStats({ ...progress, ...show });
  const [season, setSeason] = useState(() => stats?.next?.season ?? show.seasons[0].number);
  const { data, loading, error, retry } = useAsync<Episode[]>(
    async () => (await tmdb(`/tv/${show.id}/season/${season}`)).episodes, [show.id, season]);

  const watched = new Set(progress?.watched[season] ?? []);
  const hasAired = (e: Episode) => !!e.air_date && daysUntil(e.air_date) <= 0;
  // Positions, not episode_number: some shows number episodes across seasons.
  const airedPositions = (data ?? []).flatMap((e, i) => (hasAired(e) ? [i + 1] : []));
  const allSeen = airedPositions.length > 0 && airedPositions.every(p => watched.has(p));

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl">{t('Episodes')}</h2>
          {nextEpisode?.air_date && (
            <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400">
              {t('Season {s}, episode {e} airs {when}', { s: nextEpisode.season_number, e: nextEpisode.episode_number, when: relativeDay(nextEpisode.air_date) })}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={season} onChange={e => setSeason(Number(e.target.value))} aria-label={t('Season')} className="field">
            {show.seasons.map(s => <option key={s.number} value={s.number}>{t('Season {n}', { n: s.number })}</option>)}
          </select>
          <button disabled={loading || !airedPositions.length} onClick={() => setWatched(show, season, airedPositions, !allSeen)} className="btn-ghost h-11 px-4 text-sm">
            <CheckCheck className="h-4 w-4" />{allSeen ? t('Unmark season') : t('Mark season as watched')}
          </button>
        </div>
      </div>

      {stats && (
        <div className="mb-5">
          <div className="h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800" role="progressbar" aria-valuenow={stats.percent} aria-valuemin={0} aria-valuemax={100} aria-label={t('Your progress')}>
            <div className="h-full rounded-full bg-red-600 transition-[width] duration-500" style={{ width: `${stats.percent}%` }} />
          </div>
          <p className="muted mt-2 text-sm">{t('{seen} of {total} episodes watched', { seen: stats.seen, total: stats.aired })}</p>
        </div>
      )}

      {error ? <ErrorNote onRetry={retry} /> : (
        <ol className={cn('max-h-[42rem] divide-y divide-gray-200 overflow-y-auto rounded-lg bg-white dark:divide-gray-700/60 dark:bg-gray-800', loading && 'opacity-60')}>
          {!data && Array.from({ length: 5 }, (_, i) => <li key={i} className="p-3"><div className="skeleton h-20 dark:bg-gray-700" /></li>)}
          {data?.map((episode, i) => {
            const seen = watched.has(i + 1);
            const aired = hasAired(episode);
            return (
              <li key={episode.id} className="flex items-center gap-4 p-3">
                <div className="hidden aspect-video w-36 shrink-0 items-center justify-center overflow-hidden rounded bg-gray-200 dark:bg-gray-700 sm:flex">
                  {episode.still_path ? <img src={image(episode.still_path, 'w300')} alt="" loading="lazy" className={cn('h-full w-full object-cover', seen && 'opacity-40')} /> : <Tv className="h-6 w-6 text-gray-400" />}
                </div>
                <div className={cn('min-w-0 flex-1', (seen || !aired) && 'opacity-60')}>
                  <h3 className="font-semibold"><span className="tabular-nums">{episode.episode_number}.</span> <bdi>{episode.name}</bdi></h3>
                  <p className="muted text-sm">
                    {[episode.air_date && formatDate(episode.air_date, { year: 'numeric', month: 'short', day: 'numeric' }), formatRuntime(episode.runtime)].filter(Boolean).join(' · ') || t('Date not announced')}
                  </p>
                  {episode.overview && <p className="muted mt-1 line-clamp-2 text-sm">{episode.overview}</p>}
                </div>
                {aired ? (
                  <ClickSpark disabled={seen} sparkColor={['#f4452f', '#ffa294', '#eab308']} sparkCount={12} sparkRadius={34} shape="star" className="!h-auto !w-auto shrink-0">
                  <button
                    onClick={() => setWatched(show, season, [i + 1], !seen)}
                    aria-pressed={seen}
                    aria-label={t('Watched: episode {n}', { n: episode.episode_number })}
                    className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 transition-colors', seen ? 'border-red-600 bg-red-600 text-white' : 'border-gray-300 text-transparent hover:border-red-500 hover:text-red-500 dark:border-gray-600')}
                  >
                    <Check className="h-5 w-5" />
                  </button>
                  </ClickSpark>
                ) : episode.air_date && <span className="muted shrink-0 text-sm">{relativeDay(episode.air_date)}</span>}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
