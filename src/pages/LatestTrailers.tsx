import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import { image, mediaPath, MediaItem, tmdb, tmdbList } from '../lib/tmdb';
import { useAsync, useTitle } from '../lib/hooks';
import { formatDate, t } from '../lib/i18n';
import { useTrailer } from '../components/Trailer';
import { ErrorNote, PageHeader } from '../components/ui';
import { cn } from '../lib/utils';

async function loadTrailers() {
  const [playing, upcoming, shows] = await Promise.all([
    tmdbList('/movie/now_playing', {}, 'movie'), tmdbList('/movie/upcoming', {}, 'movie'), tmdbList('/tv/on_the_air', {}, 'tv'),
  ]);
  const media = [...new Map([...playing.slice(0, 10), ...upcoming.slice(0, 10), ...shows.slice(0, 6)].map(m => [`${m.type}-${m.id}`, m])).values()];
  const found = await Promise.all(media.map(async (item): Promise<{ item: MediaItem; key: string; date: string } | null> => {
    const videos = await tmdb(`/${item.type}/${item.id}/videos`, { language: 'en-US', include_video_language: 'en,ar,null' }).catch(() => ({ results: [] }));
    const trailer = videos.results.filter((v: any) => v.site === 'YouTube' && v.type === 'Trailer')
      .sort((a: any, b: any) => b.published_at.localeCompare(a.published_at))[0];
    return trailer && item.backdrop ? { item, key: trailer.key, date: trailer.published_at } : null;
  }));
  return found.filter(x => x !== null).sort((a, b) => b.date.localeCompare(a.date));
}

export function LatestTrailers() {
  useTitle(t('Latest Trailers'));
  const { data, loading, error, retry } = useAsync(loadTrailers, []);
  const openTrailer = useTrailer();
  return (
    <div>
      <PageHeader title={t('Latest Trailers')} subtitle={t('Newest first, for films and shows out now or coming soon.')} />
      {error ? <ErrorNote onRetry={retry} /> : (
        <div className="grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {loading || !data ? Array.from({ length: 9 }, (_, i) => <div key={i} className="skeleton aspect-video" />) : data.map(({ item, key, date }, i) => (
            <article key={`${item.type}-${item.id}`} className={cn(i === 0 && 'sm:col-span-2 lg:row-span-2')}>
              <button onClick={() => openTrailer({ title: item.title, videoKey: key })} aria-label={t('Play trailer for {title}', { title: item.title })} className="group relative block aspect-video w-full overflow-hidden rounded-md bg-gray-950">
                <img src={image(item.backdrop, i === 0 ? 'w1280' : 'w780')} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03] group-hover:brightness-75" />
                <span className="absolute bottom-3 start-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-600 text-white"><Play className="h-5 w-5 fill-current" /></span>
              </button>
              <h2 className={cn('mt-3 font-semibold', i === 0 && 'font-display text-3xl font-normal')}><Link to={mediaPath(item)} className="hover:text-red-600 dark:hover:text-red-400">{item.title}</Link></h2>
              <p className="muted text-sm">{formatDate(date)}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
