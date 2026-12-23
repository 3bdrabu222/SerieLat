import { tmdb, toItem, MediaItem } from '../lib/tmdb';
import { useAsync, useTitle } from '../lib/hooks';
import { formatDate, relativeDay, t } from '../lib/i18n';
import { useRegion } from '../components/WhereToWatch';
import { PosterCard, PosterGridSkeleton } from '../components/PosterCard';
import { ErrorNote, PageHeader } from '../components/ui';

const isoDay = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

async function loadCalendar(region: string) {
  const load = async (code: string) => (await Promise.all([1, 2, 3].map(page => tmdb('/discover/movie', {
    page, region: code, with_release_type: '2|3', sort_by: 'popularity.desc',
    'release_date.gte': isoDay(0), 'release_date.lte': isoDay(90),
  })))).flatMap(r => r.results);
  // Local calendars can be thin; fall back to the US one.
  let films = await load(region);
  if (films.length < 10) films = await load('US');
  const days = new Map<string, MediaItem[]>();
  for (const film of films.map(f => toItem(f, 'movie')).filter(f => f.date >= isoDay(0)).sort((a, b) => a.date.localeCompare(b.date))) {
    days.set(film.date, [...(days.get(film.date) ?? []), film]);
  }
  return [...days];
}

export function ReleaseCalendar() {
  useTitle(t('Release Calendar'));
  const region = useRegion();
  const { data, loading, error, retry } = useAsync(() => loadCalendar(region), [region]);
  return (
    <div>
      <PageHeader title={t('Release Calendar')} subtitle={t('Films reaching cinemas in the next three months.')} />
      {error ? <ErrorNote onRetry={retry} /> : loading || !data ? <PosterGridSkeleton /> : data.length === 0 ? <p className="muted">{t('Nothing scheduled.')}</p> : (
        <div className="divide-y divide-gray-200 dark:divide-gray-800">
          {data.map(([date, films]) => (
            <section key={date} className="grid gap-6 py-8 lg:grid-cols-[13rem_1fr]">
              <header className="lg:sticky lg:top-24 lg:self-start">
                <h2 className="font-display text-3xl leading-tight">{formatDate(date, { day: 'numeric', month: 'long' })}</h2>
                <p className="muted">{formatDate(date, { weekday: 'long' })} · {relativeDay(date)}</p>
              </header>
              <div className="grid grid-cols-2 gap-x-4 gap-y-7 xs:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {films.map(film => <PosterCard key={film.id} item={film} caption="" />)}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
