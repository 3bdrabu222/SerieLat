import { useParams, useSearchParams } from 'react-router-dom';
import { image, MediaType, tmdb, toItem } from '../lib/tmdb';
import { useAsync, useTitle } from '../lib/hooks';
import { LANG, t } from '../lib/i18n';
import { browseSeo } from '../../shared/seo.js';
import { cn } from '../lib/utils';
import { PosterCard, PosterGridSkeleton } from '../components/PosterCard';
import { ErrorNote, PageHeader, Pagination, PosterGrid } from '../components/ui';

const sorts = [
  { id: 'popular', label: t('Most popular') },
  { id: 'top', label: t('Top Rated') },
  { id: 'new', label: t('Newest') },
];

const languages: [string, string][] = [
  ['ar', t('Arabic')], ['en', t('English')], ['tr', t('Turkish')], ['ko', t('Korean')], ['ja', t('Japanese')],
  ['hi', t('Hindi')], ['es', t('Spanish')], ['fr', t('French')],
];

const thisYear = new Date().getFullYear();
const years = Array.from({ length: thisYear - 1939 }, (_, i) => thisYear + 1 - i);

/**
 * One browse page for films and shows. /genre/:genreId and /year/:year open it
 * with that filter fixed; everything else lives in the URL so Back works.
 */
export function Discover({ mediaType }: { mediaType: MediaType }) {
  const { genreId, year: routeYear } = useParams();
  const [params, setParams] = useSearchParams();
  const isMovie = mediaType === 'movie';

  const sort = params.get('sort') ?? 'popular';
  const genre = genreId ?? params.get('genre') ?? '';
  const year = routeYear ?? params.get('year') ?? '';
  const lang = params.get('lang') ?? '';
  const rating = params.get('rating') ?? '';
  const page = Number(params.get('page')) || 1;

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: key !== 'page' });
    if (key === 'page') window.scrollTo({ top: 0 });
  };

  const { data: genres } = useAsync<{ id: number; name: string }[]>(async () => (await tmdb(`/genre/${mediaType}/list`)).genres, [mediaType]);

  const dateField = isMovie ? 'primary_release_date' : 'first_air_date';
  const { data, loading, error, retry } = useAsync(() => tmdb(`/discover/${mediaType}`, {
    page,
    with_genres: genre,
    with_original_language: lang,
    'vote_average.gte': rating,
    [isMovie ? 'primary_release_year' : 'first_air_date_year']: year,
    include_adult: 'false',
    sort_by: sort === 'top' ? 'vote_average.desc' : sort === 'new' ? `${dateField}.desc` : 'popularity.desc',
    // Without a floor, one perfect vote would top the list.
    'vote_count.gte': sort === 'top' ? (lang && lang !== 'en' ? 40 : 300) : rating ? 20 : sort === 'new' ? 3 : undefined,
    [`${dateField}.lte`]: sort === 'new' ? new Date().toISOString().slice(0, 10) : undefined,
    without_genres: !isMovie && !genre && sort === 'popular' ? '10767,10763' : undefined,
  }), [mediaType, page, genre, lang, rating, year, sort]);

  const genreName = genres?.find(g => String(g.id) === genre)?.name;
  const title = genreId || routeYear
    ? browseSeo(mediaType, { genre: genreId && genreName, year: routeYear }, LANG)
    : isMovie ? t('Movies') : t('TV Shows');
  useTitle(title);

  const items = data?.results.map((r: any) => toItem(r, mediaType));
  const backdrop = items?.find((i: any) => i.backdrop)?.backdrop;
  const active = ['genre', 'year', 'lang', 'rating'].some(k => params.has(k));

  return (
    <div>
      {backdrop && (
        <div aria-hidden="true" className="full-bleed under-header pointer-events-none relative -mb-72 h-96 overflow-hidden opacity-25 dark:opacity-40">
          <img src={image(backdrop, 'w1280')} alt="" className="h-full w-full object-cover object-top" />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-50 to-gray-50/30 dark:from-gray-900 dark:to-gray-900/30" />
        </div>
      )}
      <div className="relative">
        <PageHeader title={title} subtitle={data && t('{n} titles', { n: data.total_results.toLocaleString('en-US') })} />

        <div className="mb-8 flex flex-wrap items-center gap-2">
          {sorts.map(s => (
            <button key={s.id} aria-pressed={sort === s.id} onClick={() => setFilter('sort', s.id === 'popular' ? '' : s.id)} className={cn('chip h-11', sort === s.id && 'chip-on')}>{s.label}</button>
          ))}
          <span className="hidden flex-1 lg:block" />
          {!genreId && (
            <select className="field max-w-40" value={genre} onChange={e => setFilter('genre', e.target.value)} aria-label={t('Genre')}>
              <option value="">{t('All genres')}</option>
              {genres?.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          )}
          {!routeYear && (
            <select className="field" value={year} onChange={e => setFilter('year', e.target.value)} aria-label={t('Year')}>
              <option value="">{t('Any year')}</option>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          )}
          <select className="field" value={lang} onChange={e => setFilter('lang', e.target.value)} aria-label={t('Original language')}>
            <option value="">{t('Any language')}</option>
            {languages.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
          <select className="field" value={rating} onChange={e => setFilter('rating', e.target.value)} aria-label={t('Rating')}>
            <option value="">{t('Any rating')}</option>
            {[8, 7, 6, 5].map(r => <option key={r} value={r}>{t('{n} and up', { n: r })}</option>)}
          </select>
          {active && <button className="chip h-11" onClick={() => setParams(sort === 'popular' ? {} : { sort })}>{t('Clear filters')}</button>}
        </div>

        {error ? <ErrorNote onRetry={retry} /> : !items ? <PosterGridSkeleton count={18} /> : items.length === 0 ? (
          <div className="panel px-6 py-16 text-center"><p className="font-semibold">{t('No titles match these filters.')}</p><p className="muted mt-1">{t('Remove one and try again.')}</p></div>
        ) : (
          <>
            <PosterGrid className={cn('transition-opacity', loading && 'opacity-40')}>
              {items.map((item: any) => <PosterCard key={item.id} item={item} />)}
            </PosterGrid>
            <Pagination page={page} total={Math.min(data.total_pages, 500)} onChange={p => setFilter('page', p === 1 ? '' : String(p))} />
          </>
        )}
      </div>
    </div>
  );
}
