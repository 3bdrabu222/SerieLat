import { Link } from 'react-router-dom';
import { image, MediaItem, MediaType, tmdb, tmdbList } from '../lib/tmdb';
import { useAsync, useTitle } from '../lib/hooks';
import { t } from '../lib/i18n';
import { ErrorNote, PageHeader } from '../components/ui';
import AnimatedContent from '../components/reactbits/AnimatedContent';
import GlareHover from '../components/reactbits/GlareHover';
import { MediaTabs } from '../components/MediaTabs';

async function loadGenres(type: MediaType) {
  const { genres } = await tmdb(`/genre/${type}/list`);
  const lists: MediaItem[][] = await Promise.all(genres.map((g: any) =>
    tmdbList(`/discover/${type}`, { with_genres: g.id, sort_by: 'vote_count.desc' }, type)));
  // Give each genre its own artwork, even when hits overlap.
  const used = new Set<number>();
  return genres.map((genre: any, i: number) => {
    const cover = lists[i].find(m => m.backdrop && !used.has(m.id)) ?? lists[i][0];
    if (cover) used.add(cover.id);
    return { id: genre.id, name: genre.name, backdrop: cover?.backdrop };
  });
}

export function Genres({ mediaType }: { mediaType: MediaType }) {
  useTitle(t('Genres'));
  const { data, loading, error, retry } = useAsync(() => loadGenres(mediaType), [mediaType]);
  return (
    <div>
      <PageHeader title={t('Browse by Genre')}><MediaTabs movies="/genres/movies" tv="/genres/tv" /></PageHeader>
      {error ? <ErrorNote onRetry={retry} /> : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {loading || !data ? Array.from({ length: 12 }, (_, i) => <div key={i} className="skeleton aspect-[16/10]" />) : data.map((genre: any, i: number) => (
            <AnimatedContent key={genre.id} distance={28} delay={(i % 4) * 0.06}>
            <Link to={mediaType === 'movie' ? `/movies/genres/${genre.id}` : `/genre/${genre.id}`} className="group block rounded-md">
              <GlareHover width="100%" borderRadius="6px" glareOpacity={0.35} transitionDuration={900} className="!grid aspect-[16/10] border-0 bg-gray-950">
              {genre.backdrop && <img src={image(genre.backdrop, 'w780')} alt="" loading="lazy" className="h-full w-full object-cover opacity-70 transition duration-500 group-hover:scale-105 group-hover:opacity-90" />}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-gray-950 to-transparent p-4 pt-12 font-display text-2xl leading-tight text-white sm:text-3xl">{genre.name}</span>
              </GlareHover>
            </Link>
            </AnimatedContent>
          ))}
        </div>
      )}
    </div>
  );
}
