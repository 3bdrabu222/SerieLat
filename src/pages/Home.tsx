import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Info, Pause, Play, Star } from 'lucide-react';
import { backdropSet, image, mediaPath, MediaItem, tmdb, tmdbList, yearOf } from '../lib/tmdb';
import { progressStore, recentStore, setWatched, showStats } from '../lib/store';
import { useAsync, useTitle } from '../lib/hooks';
import { isArabic, t } from '../lib/i18n';
import { cn } from '../lib/utils';
import { moods } from '../lib/moods';
import { useTrailer } from '../components/Trailer';
import BlurText from '../components/reactbits/BlurText';
import Magnet from '../components/reactbits/Magnet';
import Noise from '../components/reactbits/Noise';
import ScrollVelocity from '../components/reactbits/ScrollVelocity';
import SpotlightCard from '../components/reactbits/SpotlightCard';
import StarBorder from '../components/reactbits/StarBorder';
import AnimatedContent from '../components/reactbits/AnimatedContent';
import { ErrorNote, PosterRail, Rail } from '../components/ui';

const SLIDE_MS = 9000;

async function loadSlides(): Promise<MediaItem[]> {
  const items = (await tmdbList('/trending/all/week')).filter(i => i.backdrop).slice(0, 5);
  // Arabic synopses are sometimes missing; an English one beats an empty hero.
  return Promise.all(items.map(async item =>
    item.overview ? item : { ...item, overview: (await tmdb(`/${item.type}/${item.id}`, { language: 'en-US' })).overview ?? '' }));
}

function Hero() {
  const { data: slides, error, retry } = useAsync(loadSlides, []);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const openTrailer = useTrailer();

  useEffect(() => {
    if (!slides || paused) return;
    const timer = setTimeout(() => setIndex((index + 1) % slides.length), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, paused, slides]);

  if (error) return <ErrorNote onRetry={retry} />;
  const current = slides?.[index];

  return (
    <section aria-label={t('Trending This Week')} className="full-bleed under-header relative isolate h-[min(88svh,820px)] min-h-[560px] overflow-hidden bg-gray-950 text-white">
      {slides?.map((slide, i) => (
        Math.abs(i - index) <= 1 || i === (index + 1) % slides.length ? (
          <picture key={slide.id}>
            {slide.poster && <source media="(max-width: 640px)" srcSet={image(slide.poster, 'w780')} />}
            <img src={image(slide.backdrop, 'w1280')} srcSet={backdropSet(slide.backdrop)} sizes="100vw" alt="" className={cn('absolute inset-0 -z-10 h-full w-full object-cover object-top transition-opacity duration-1000', i === index ? 'opacity-100' : 'opacity-0')} />
          </picture>
        ) : null
      ))}
      <div className="scrim-side absolute inset-0 -z-10 max-sm:hidden" />
      <div className="absolute inset-x-0 top-0 -z-10 h-32 bg-gradient-to-b from-gray-950/80 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-4/5 bg-gradient-to-t from-gray-950 via-gray-950/60 to-transparent sm:h-1/2 sm:via-gray-950/40" />
      {/* Film grain, with the odd scratch and speck of an old print. */}
      <Noise style={{ zIndex: 'auto' }} opacity={0.1} dust={0.3} scratches={0.3} fps={18} />

      <div className="container relative mx-auto flex h-full flex-col justify-end gap-8 !px-4 pb-8 sm:!px-6 lg:!px-8">
        {current && (
          <div key={current.id} className="max-w-2xl">
            <h1 className={cn('font-display text-5xl leading-[1.05]', current.title.length > 32 ? 'sm:text-6xl' : 'sm:text-7xl')}><BlurText text={current.title} trigger="load" effect="focus" delay={110} stepDuration={0.45} /></h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-gray-200">
              {current.rating > 0 && <span className="flex items-center gap-1.5 font-semibold text-white"><Star className="h-4 w-4 fill-yellow-500 text-yellow-500" />{current.rating.toFixed(1)}</span>}
              <span>{yearOf(current.date)}</span>
              <span>{current.type === 'movie' ? t('Movie') : t('TV Show')}</span>
            </p>
            <p className="mt-4 line-clamp-3 max-w-xl text-lg leading-relaxed text-gray-200" dir="auto">{current.overview}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Magnet padding={50} magnetStrength={4}><button onClick={() => { setPaused(true); openTrailer({ title: current.title, media: current }); }} className="btn-primary"><Play className="h-5 w-5 fill-current" />{t('Watch Trailer')}</button></Magnet>
              <Link to={mediaPath(current)} className="btn-glass"><Info className="h-5 w-5" />{t('Details')}</Link>
            </div>
          </div>
        )}
        <div className="flex items-end gap-3">
          <button onClick={() => setPaused(!paused)} aria-label={paused ? t('Play slideshow') : t('Pause slideshow')} className="flex h-11 w-8 shrink-0 items-center justify-center rounded-md text-white/80 hover:text-white">
            {paused ? <Play className="h-4 w-4 fill-current" /> : <Pause className="h-4 w-4 fill-current" />}
          </button>
          {slides?.map((slide, i) => (
            <button key={slide.id} onClick={() => setIndex(i)} aria-current={i === index} aria-label={slide.title} className={cn('group min-w-0 flex-1 text-start sm:max-w-52', i !== index && 'text-white/70 hover:text-white')}>
              <span className="mb-2 hidden truncate text-sm font-medium sm:block">{slide.title}</span>
              <span className="block py-2">
                <span className="block h-1 overflow-hidden rounded-full bg-white/25">
                  {i === index && (
                    <span key={`${index}-${paused}`} className="block h-full bg-red-500 ltr:origin-left rtl:origin-right" style={paused ? undefined : { animation: `slide-progress ${SLIDE_MS}ms linear` }} />
                  )}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function ContinueWatching() {
  const progress = progressStore.use();
  const shows = Object.values(progress)
    .map(show => ({ show, ...showStats(show) }))
    .filter(s => s.next)
    .sort((a, b) => b.show.updatedAt - a.show.updatedAt)
    .slice(0, 12);
  if (!shows.length) return null;
  return (
    <Rail title={t('Continue watching')} to="/my-shows">
      {shows.map(({ show, next, percent }) => (
        <article key={show.id} className="w-64 shrink-0 snap-start sm:w-72">
          <Link to={`/series/${show.id}`} className="block rounded-md">
            <div className="relative aspect-video overflow-hidden rounded-md bg-gray-200 dark:bg-gray-800">
              {show.backdrop && <img src={image(show.backdrop, 'w780')} alt="" loading="lazy" className="h-full w-full object-cover" />}
              <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/60"><div className="h-full bg-red-500" style={{ width: `${percent}%` }} /></div>
            </div>
          </Link>
          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold">{show.title}</h3>
              <p className="muted text-xs">{t('Next: season {s}, episode {e}', { s: next!.season, e: next!.episode })}</p>
            </div>
            <button onClick={() => setWatched(show, next!.season, [next!.episode], true)} aria-label={t('Mark episode as watched')} title={t('Mark episode as watched')} className="chip w-10 shrink-0 justify-center px-0"><Check className="h-4 w-4" /></button>
          </div>
        </article>
      ))}
    </Rail>
  );
}

function MoodStrip() {
  return (
    <AnimatedContent>
      <section>
        <h2 className="font-display text-3xl sm:text-4xl">{t("What's your mood tonight?")}</h2>
        <p className="muted mt-1">{t("Choose one and we'll pick a single title for you.")}</p>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {moods.map(({ id, label, icon: Icon }) => (
            <Link key={id} to={`/tonight?mood=${id}`} className="group rounded-lg">
              <SpotlightCard spotlightColor="#f4452f" intensity={0.4} borderGlow={0.9} spotlightSize={220} proximity={140} className="spot flex h-full min-h-28 flex-col justify-between gap-4 !rounded-lg !p-5">
                <Icon className="h-7 w-7 text-red-600 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-125 dark:text-red-400" />
                <span className="font-display text-xl leading-tight sm:text-2xl">{label}</span>
              </SpotlightCard>
            </Link>
          ))}
        </div>
      </section>
    </AnimatedContent>
  );
}

function FilmStrip({ frames }: { frames: MediaItem[] }) {
  return (
    <span className="film-strip flex shrink-0">
      {frames.map(f => <img key={f.id} src={image(f.backdrop, 'w300')} alt="" loading="lazy" className="me-2 h-24 w-40 shrink-0 rounded-sm object-cover blur-[3px] sm:h-28 sm:w-48" />)}
    </span>
  );
}

function QuizBanner() {
  const { data } = useAsync(() => tmdbList('/discover/movie', { sort_by: 'vote_count.desc' }, 'movie'), []);
  const frames = (data ?? []).filter(f => f.backdrop);
  return (
    <AnimatedContent>
      <section className="full-bleed relative isolate flex min-h-[26rem] items-center justify-center overflow-hidden bg-gray-950 px-4 py-12 text-white">
        {/* Two reels running opposite ways; scrolling the page speeds them up. */}
        {frames.length > 0 && (
          <div dir="ltr" aria-hidden="true" className="absolute inset-0 -z-10 flex -rotate-3 scale-110 flex-col justify-center opacity-60">
            <ScrollVelocity velocity={35} numCopies={4} texts={[<FilmStrip key="a" frames={frames.slice(0, 10)} />, <FilmStrip key="b" frames={frames.slice(10)} />, <FilmStrip key="c" frames={frames.slice(4, 14)} />]} />
          </div>
        )}
        <div className="absolute inset-0 -z-10" style={{ background: 'radial-gradient(ellipse at center, rgb(10 8 7 / .92) 20%, rgb(10 8 7 / .35) 75%)' }} />
        <div className="max-w-2xl text-center">
          <h2 className="font-display text-4xl leading-tight sm:text-5xl">{t('Can you name the film from one blurred frame?')}</h2>
          <p className="mb-8 mt-2 text-lg text-gray-200">{t('Ten frames. The faster you answer, the more you score.')}</p>
          <StarBorder as={Link} to="/guess" color="#ffffff" trailColor="#ff6f5b" backgroundColor="#d62f1c" borderColor="rgb(255 255 255 / .2)" textColor="#fff" thickness={2} radius={8} stars={2} sparkle className="!px-8 text-lg !font-semibold">{t('Start playing')}</StarBorder>
        </div>
      </section>
    </AnimatedContent>
  );
}

export function Home() {
  useTitle();
  const recent = recentStore.use();
  // Fixed for the visit, so the row does not reshuffle while browsing.
  const [seed] = useState(recent[0]);

  const arabicRow = (
    <PosterRail
      title={t('Arabic cinema')}
      to="/discover/movies?lang=ar"
      load={() => tmdbList('/discover/movie', { with_original_language: 'ar', sort_by: 'popularity.desc', 'vote_count.gte': 5 }, 'movie')}
    />
  );

  return (
    <div className="space-y-14">
      <Hero />
      <ContinueWatching />
      <PosterRail title={t('Top 10 this week')} to="/trending" ranked load={async () => (await tmdbList('/trending/all/week')).slice(0, 10)} />
      <MoodStrip />
      {isArabic && arabicRow}
      {seed && (
        <PosterRail
          title={t('Because you viewed {title}', { title: seed.title })}
          load={() => tmdbList(`/${seed.type}/${seed.id}/recommendations`, {}, seed.type)}
          deps={[seed.id]}
        />
      )}
      <PosterRail title={t('In cinemas now')} to="/top-box-office" load={() => tmdbList('/movie/now_playing', {}, 'movie')} />
      <PosterRail title={t('Popular shows')} to="/discover/tv" load={() => tmdbList('/discover/tv', { sort_by: 'popularity.desc', 'vote_count.gte': 200, without_genres: '10767,10763,10764' }, 'tv')} />
      <QuizBanner />
      <PosterRail title={t('Highest rated films')} to="/best-movies" load={() => tmdbList('/movie/top_rated', {}, 'movie')} />
      {!isArabic && arabicRow}
    </div>
  );
}
