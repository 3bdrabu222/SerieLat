import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Film, Play, Star, Tv } from 'lucide-react';
import { image, MediaItem, mediaPath, yearOf } from '../lib/tmdb';
import { t } from '../lib/i18n';
import { AddToFavoriteButton } from './AddToFavoriteButton';
import { AddToWatchLaterButton } from './AddToWatchLaterButton';
import { useTrailer } from './Trailer';
import GlareHover from './reactbits/GlareHover';

interface PosterCardProps {
  item: MediaItem;
  /** Shown over the poster's corner, e.g. a rank. */
  badge?: ReactNode;
  /** Replaces the default year line. */
  caption?: ReactNode;
  showType?: boolean;
}

export function PosterCard({ item, badge, caption, showType }: PosterCardProps) {
  const openTrailer = useTrailer();
  const Icon = item.type === 'movie' ? Film : Tv;

  return (
    <article className="group relative">
      <Link to={mediaPath(item)} className="block rounded-md">
        <GlareHover width="100%" borderRadius="6px" glareOpacity={0.35} transitionDuration={800} className="!grid aspect-[2/3] border-0 bg-gray-200 dark:bg-gray-800">
          {item.poster ? (
            <img
              src={image(item.poster)}
              srcSet={`${image(item.poster, 'w342')} 342w, ${image(item.poster, 'w500')} 500w`}
              sizes="(min-width: 1024px) 220px, 45vw"
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04] group-hover:brightness-[.6]"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <Icon className="h-10 w-10 text-gray-400 dark:text-gray-600" />
            </div>
          )}
          {badge && (
            <span className="absolute bottom-0 start-0 rounded-se-md bg-red-600 px-2.5 pt-1.5 pb-0.5 font-display text-lg leading-none text-white">
              {badge}
            </span>
          )}
        </GlareHover>
        <h3 className="mt-2.5 line-clamp-2 text-sm font-semibold leading-snug text-gray-900 dark:text-gray-100">{item.title}</h3>
        <p className="mt-1 flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
          {item.rating > 0 && (
            <span className="inline-flex items-center gap-1 font-semibold text-gray-800 dark:text-gray-200">
              <Star className="h-3 w-3 fill-yellow-500 text-yellow-500" />
              {item.rating.toFixed(1)}
            </span>
          )}
          <span>{caption ?? yearOf(item.date)}</span>
          {showType && <span>{item.type === 'movie' ? t('Movie') : t('TV Show')}</span>}
        </p>
      </Link>

      {/* Siblings of the link, so buttons are not nested inside an anchor. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-[2/3] opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:hidden">
        <button
          onClick={() => openTrailer({ title: item.title, media: item })}
          aria-label={t('Play trailer for {title}', { title: item.title })}
          className="pointer-events-auto absolute start-1/2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white text-gray-900 transition-transform hover:scale-110 ltr:-translate-x-1/2 rtl:translate-x-1/2"
        >
          <Play className="h-5 w-5 fill-current" />
        </button>
        <div className="pointer-events-auto absolute end-2 top-2 flex flex-col gap-2">
          <AddToFavoriteButton
            movieId={String(item.id)}
            movieTitle={item.title}
            moviePoster={item.poster ?? undefined}
            movieOverview={item.overview}
            movieRating={item.rating}
            movieReleaseDate={item.date}
            movieType={item.type}
            variant="icon"
          />
          <AddToWatchLaterButton
            itemId={String(item.id)}
            title={item.title}
            poster={item.poster ?? ''}
            mediaType={item.type}
            overview={item.overview}
            rating={item.rating}
            releaseDate={item.date}
            variant="icon"
          />
        </div>
      </div>
    </article>
  );
}

export function PosterSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-[2/3]" />
      <div className="skeleton mt-3 h-3.5 w-4/5" />
      <div className="skeleton mt-2 h-3 w-1/3" />
    </div>
  );
}

export function PosterGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="poster-grid" aria-busy="true">
      {Array.from({ length: count }, (_, i) => <PosterSkeleton key={i} />)}
    </div>
  );
}
