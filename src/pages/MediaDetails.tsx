import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Play, Share2, Star, User } from 'lucide-react';
import { backdropSet, image, MediaItem, MediaType, tmdb, toItem, yearOf } from '../lib/tmdb';
import { addRecent, refreshShow, toShowInfo } from '../lib/store';
import { useAsync, useTitle } from '../lib/hooks';
import { formatDate, formatRuntime, isArabic, LANG, t, TMDB_LANG } from '../lib/i18n';
import { titleSeo } from '../../shared/seo.js';
import { useTrailer } from '../components/Trailer';
import { WhereToWatch } from '../components/WhereToWatch';
import { EpisodeTracker } from '../components/EpisodeTracker';
import { AddToFavoriteButton } from '../components/AddToFavoriteButton';
import { AddToWatchLaterButton } from '../components/AddToWatchLaterButton';
import { PosterCard } from '../components/PosterCard';
import { ErrorNote, Rail } from '../components/ui';
import AnimatedContent from '../components/reactbits/AnimatedContent';
import BlurText from '../components/reactbits/BlurText';
import CountUp from '../components/reactbits/CountUp';
import Magnet from '../components/reactbits/Magnet';
import Noise from '../components/reactbits/Noise';
import TiltedCard from '../components/reactbits/TiltedCard';

async function loadDetails(type: MediaType, id: string) {
  const data = await tmdb(`/${type}/${id}`, {
    append_to_response: 'credits,recommendations,external_ids,watch/providers',
  });
  if (isArabic && !data.overview) {
    const english = await tmdb(`/${type}/${id}`, { language: 'en-US' });
    data.overview ||= english.overview;
  }
  return data;
}

const money = (n: number) => new Intl.NumberFormat(TMDB_LANG === 'ar-SA' ? 'ar-u-nu-latn' : 'en-US', { notation: 'compact', style: 'currency', currency: 'USD', maximumFractionDigits: 1 }).format(n);

function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch { /* share sheet dismissed */ }
  };
  return (
    <button onClick={share} className="btn-glass">
      {copied ? <Check className="h-5 w-5" /> : <Share2 className="h-5 w-5" />}{copied ? t('Link copied') : t('Share')}
    </button>
  );
}

function Collection({ id, currentId }: { id: number; currentId: number }) {
  const { data } = useAsync(() => tmdb(`/collection/${id}`), [id]);
  if (!data || data.parts.length < 2) return null;
  const parts: MediaItem[] = data.parts
    .map((p: any) => toItem(p, 'movie'))
    .sort((a: MediaItem, b: MediaItem) => (a.date || '9999').localeCompare(b.date || '9999'));
  return (
    <Rail title={t('In the same series')}>
      {parts.map((item, i) => (
        <div key={item.id} className="w-36 shrink-0 snap-start sm:w-44">
          <PosterCard item={item} badge={i + 1} caption={item.id === currentId ? t('You are here') : undefined} />
        </div>
      ))}
    </Rail>
  );
}

export function MediaDetails({ type }: { type: MediaType }) {
  const { id = '' } = useParams();
  const openTrailer = useTrailer();
  const { data, loading, error, retry } = useAsync(() => loadDetails(type, id), [type, id]);
  const item = data && toItem(data, type);
  useTitle(item && titleSeo(type, item.title, data.original_title ?? data.original_name, yearOf(item.date), LANG));

  useEffect(() => {
    if (!data || String(data.id) !== id) return;
    addRecent(toItem(data, type));
    if (type === 'tv') refreshShow(toShowInfo(data));
  }, [data, id, type]);

  if (error) return <ErrorNote onRetry={retry} />;
  if (!data || !item || loading) {
    return (
      <div className="full-bleed under-header flex h-[620px] items-end bg-gray-200 dark:bg-gray-950" aria-busy="true">
        <div className="container mx-auto space-y-4 !px-4 pb-10 sm:!px-6 lg:!px-8"><div className="skeleton h-14 w-2/3 max-w-xl" /><div className="skeleton h-5 w-1/3 max-w-xs" /></div>
      </div>
    );
  }

  const isMovie = type === 'movie';
  const director = data.credits.crew.find((c: any) => c.job === 'Director');
  const makers: any[] = isMovie ? (director ? [director] : []) : data.created_by ?? [];
  const cast: any[] = data.credits.cast.slice(0, 18);
  const recommendations: MediaItem[] = data.recommendations.results.map((r: any) => toItem(r, type));
  const show = isMovie ? null : toShowInfo(data);
  const imdb = data.external_ids?.imdb_id;

  const facts: [string, React.ReactNode][] = ([
    [isMovie ? t('Director') : t('Created by'), makers.length > 0 && makers.map((m, i) => (
      <span key={m.id}>{i > 0 && (isArabic ? '، ' : ', ')}<Link to={`/person/${m.id}`} className="hover:text-red-600 dark:hover:text-red-400">{m.name}</Link></span>
    ))],
    [t('Release date'), item.date && formatDate(item.date)],
    [t('Status'), data.status && t(data.status)],
    [t('Network'), data.networks?.map((n: any) => n.name).slice(0, 2).join(' · ')],
    [t('Original title'), (data.original_title ?? data.original_name) !== item.title && <bdi>{data.original_title ?? data.original_name}</bdi>],
    [t('Budget'), data.budget > 0 && money(data.budget)],
    [t('Box office'), data.revenue > 0 && money(data.revenue)],
  ] as [string, React.ReactNode][]).filter(([, value]) => value);

  return (
    <div className="space-y-12">
      <section className="full-bleed under-header relative isolate flex min-h-[600px] items-end overflow-hidden bg-gray-950 text-white lg:min-h-[680px]">
        {item.backdrop && <img src={image(item.backdrop, 'w1280')} srcSet={backdropSet(item.backdrop)} sizes="100vw" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-top" />}
        <div className="scrim-side absolute inset-0 -z-10" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-gray-950 via-gray-950/50 to-gray-950/30" />
        <Noise style={{ zIndex: 'auto' }} opacity={0.09} dust={0.2} scratches={0.2} fps={18} />
        <div className="container relative mx-auto flex items-end gap-10 !px-4 pb-10 pt-32 sm:!px-6 lg:!px-8">
          {item.poster && <div className="hidden shrink-0 md:block"><TiltedCard key={item.id} imageSrc={image(item.poster, 'w500')} altText="" containerWidth={256} containerHeight={384} imageWidth={256} imageHeight={384} radius={10} rotateAmplitude={14} scaleOnHover={1.04} glare={0.7} showTooltip={false} /></div>}
          <div className="min-w-0 max-w-3xl">
            <h1 className="font-display text-5xl leading-[1.05] sm:text-6xl"><BlurText key={item.id} text={item.title} trigger="load" effect="focus" delay={110} stepDuration={0.45} /></h1>
            {data.tagline && <p className="mt-2 text-lg text-gray-300" dir="auto">{data.tagline}</p>}
            <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-gray-200">
              {item.rating > 0 && (
                <span className="flex items-center gap-1.5"><Star className="h-5 w-5 fill-yellow-500 text-yellow-500" /><strong className="text-lg text-white"><CountUp to={item.rating} decimals={1} duration={1.4} trigger="load" /></strong><span className="text-sm">{t('({n} votes)', { n: data.vote_count.toLocaleString('en-US') })}</span></span>
              )}
              <span>{yearOf(item.date)}</span>
              {isMovie ? <span>{formatRuntime(data.runtime)}</span> : <><span>{t('Seasons: {n}', { n: data.number_of_seasons })}</span><span>{t('Episodes: {n}', { n: data.number_of_episodes })}</span></>}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {data.genres.map((g: any) => (
                <Link key={g.id} to={isMovie ? `/movies/genres/${g.id}` : `/genre/${g.id}`} className="rounded-md bg-white/15 px-3 py-1.5 text-sm hover:bg-white/25">{g.name}</Link>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Magnet padding={50} magnetStrength={4}><button onClick={() => openTrailer({ title: item.title, media: item })} className="btn-primary"><Play className="h-5 w-5 fill-current" />{t('Watch Trailer')}</button></Magnet>
              <AddToWatchLaterButton itemId={id} title={item.title} poster={item.poster ?? ''} mediaType={type} overview={item.overview} rating={item.rating} releaseDate={item.date} />
              <AddToFavoriteButton movieId={id} movieTitle={item.title} moviePoster={item.poster ?? undefined} movieOverview={item.overview} movieRating={item.rating} movieReleaseDate={item.date} movieType={type} />
              <ShareButton title={item.title} />
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-12">
          {item.overview && (
            <AnimatedContent>
              <h2 className="mb-3 font-display text-3xl">{t('Overview')}</h2>
              <p className="max-w-[70ch] text-lg leading-relaxed text-gray-700 dark:text-gray-300" dir="auto">{item.overview}</p>
            </AnimatedContent>
          )}
          {cast.length > 0 && (
            <Rail title={t('Cast')}>
              {cast.map(actor => (
                <Link key={actor.credit_id} to={`/person/${actor.id}`} className="group w-28 shrink-0 snap-start sm:w-32">
                  <div className="flex aspect-[4/5] items-center justify-center overflow-hidden rounded-md bg-gray-200 dark:bg-gray-800">
                    {actor.profile_path
                      ? <img src={image(actor.profile_path, 'w185')} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      : <User className="h-8 w-8 text-gray-400" />}
                  </div>
                  <p className="mt-2 text-sm font-semibold leading-tight">{actor.name}</p>
                  <p className="muted mt-0.5 line-clamp-2 text-xs">{actor.character}</p>
                </Link>
              ))}
            </Rail>
          )}
          {show && show.seasons.length > 0 && <EpisodeTracker key={show.id} show={show} nextEpisode={data.next_episode_to_air} />}
        </div>

        <aside className="space-y-6">
          <WhereToWatch results={data['watch/providers']?.results ?? {}} />
          <section className="panel p-5">
            <dl className="space-y-4">
              {facts.map(([label, value]) => (
                <div key={label}><dt className="muted text-sm">{label}</dt><dd className="font-medium">{value}</dd></div>
              ))}
            </dl>
            <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-red-600 dark:text-red-400">
              {imdb && <a href={`https://www.imdb.com/title/${imdb}`} target="_blank" rel="noopener noreferrer" className="hover:underline">IMDb</a>}
              {data.homepage && <a href={data.homepage} target="_blank" rel="noopener noreferrer" className="hover:underline">{t('Official site')}</a>}
              <a href={`https://www.themoviedb.org/${type}/${id}`} target="_blank" rel="noopener noreferrer" className="hover:underline">TMDB</a>
            </p>
          </section>
        </aside>
      </div>

      {data.belongs_to_collection && <Collection id={data.belongs_to_collection.id} currentId={item.id} />}
      {recommendations.length > 0 && (
        <Rail title={t('You May Also Like')}>
          {recommendations.map(r => <div key={r.id} className="w-36 shrink-0 snap-start sm:w-44 lg:w-48"><PosterCard item={r} /></div>)}
        </Rail>
      )}
    </div>
  );
}
