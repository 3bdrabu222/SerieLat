import { image, mediaPath, tmdb, tmdbList } from '../lib/tmdb';
import { useAsync, useTitle } from '../lib/hooks';
import { DATE_LOCALE, t } from '../lib/i18n';
import { Link } from 'react-router-dom';
import { ErrorNote, PageHeader } from '../components/ui';
import { Star } from 'lucide-react';

const usd = new Intl.NumberFormat(DATE_LOCALE, { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 });

async function loadBoxOffice() {
  const films = await tmdbList('/movie/now_playing', { region: 'US' }, 'movie');
  const withRevenue = await Promise.all(films.map(async film => ({
    ...film,
    revenue: await tmdb(`/movie/${film.id}`).then(d => d.revenue as number, () => 0),
  })));
  // Array.sort is stable, so films with no figures keep their popularity order.
  return withRevenue.sort((a, b) => b.revenue - a.revenue);
}

export function TopBoxOffice() {
  useTitle(t('Now in Cinema'));
  const { data, loading, error, retry } = useAsync(loadBoxOffice, []);
  const top = data?.[0]?.revenue || 1;
  return (
    <div>
      <PageHeader title={t('Now in Cinema')} subtitle={t('Films in theatres, ranked by worldwide takings so far.')} />
      {error ? <ErrorNote onRetry={retry} /> : (
        <ol className="space-y-2">
          {loading || !data ? Array.from({ length: 8 }, (_, i) => <li key={i} className="skeleton h-32" />) : data.map((film, i) => (
            <li key={film.id}>
              <Link to={mediaPath(film)} className="panel group flex items-center gap-4 p-3 transition-colors hover:bg-gray-100 dark:hover:bg-gray-700/60 sm:gap-6">
                <span className="w-8 shrink-0 text-center font-display text-3xl text-gray-500 dark:text-gray-400 sm:w-12 sm:text-5xl">{i + 1}</span>
                <span className="block w-16 shrink-0 overflow-hidden rounded bg-gray-200 dark:bg-gray-700 sm:w-20">{film.poster && <img src={image(film.poster, 'w185')} alt="" loading="lazy" className="aspect-[2/3] w-full object-cover" />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-semibold leading-tight">{film.title}</span>
                  {film.rating > 0 && <span className="muted mt-1 flex items-center gap-1 text-sm"><Star className="h-3.5 w-3.5 fill-yellow-500 text-yellow-500" />{film.rating.toFixed(1)}</span>}
                  {film.revenue > 0 ? (
                    <span className="mt-3 flex items-center gap-3">
                      <span className="hidden h-2 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700 sm:block"><span className="block h-full rounded-full bg-red-600" style={{ width: `${Math.max(2, (film.revenue / top) * 100)}%` }} /></span>
                      <span className="font-semibold tabular-nums sm:w-32 sm:text-end">{usd.format(film.revenue)}</span>
                    </span>
                  ) : <span className="muted mt-2 block text-sm">{t('No figures yet')}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
