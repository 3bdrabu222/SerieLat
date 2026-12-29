import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Info, Loader2, Play, RefreshCw, Star } from 'lucide-react';
import { image, MediaItem, mediaPath, tmdb, toItem, yearOf } from '../lib/tmdb';
import { moods } from '../lib/moods';
import { formatRuntime, isArabic, t } from '../lib/i18n';
import { useTitle } from '../lib/hooks';
import { cn } from '../lib/utils';
import { useTrailer } from '../components/Trailer';
import { useRegion, WhereToWatch } from '../components/WhereToWatch';
import { AddToWatchLaterButton } from '../components/AddToWatchLaterButton';
import { ErrorNote, PageHeader } from '../components/ui';
import AnimatedContent from '../components/reactbits/AnimatedContent';
import BlurText from '../components/reactbits/BlurText';
import StarBorder from '../components/reactbits/StarBorder';

const LightRays = lazy(() => import('../components/reactbits/LightRays'));

const times = [
  { id: 'short', label: t('An hour and a half'), min: 60, max: 97 },
  { id: 'normal', label: t('Two hours'), min: 98, max: 130 },
  { id: 'long', label: t('The whole evening'), min: 131, max: 260 },
  { id: 'series', label: t('A series to start') },
];

const origins = [
  { id: '', label: t('Anywhere') },
  { id: 'ar', label: t('Arabic') },
  { id: 'en', label: t('English') },
  { id: 'ko', label: t('Korean') },
  { id: 'tr', label: t('Turkish') },
  { id: 'ja', label: t('Japanese') },
];

type Pick = MediaItem & { details: any };

async function choose(moodId: string, timeId: string, lang: string, region: string, onlyStreaming: boolean, seen: Set<string>): Promise<Pick | null> {
  const mood = moods.find(m => m.id === moodId)!;
  const time = times.find(x => x.id === timeId)!;
  const type = time.min ? 'movie' : 'tv';
  // Smaller film industries collect fewer votes, so ask for less before trusting a rating.
  const minVotes = !lang || lang === 'en' ? 400 : lang === 'ar' ? 8 : 60;
  const params = {
    ...mood[type],
    with_original_language: lang,
    sort_by: 'vote_count.desc',
    'vote_count.gte': minVotes,
    'vote_average.gte': lang === 'ar' ? 6 : 6.8,
    'with_runtime.gte': time.min,
    'with_runtime.lte': time.max,
    ...(onlyStreaming && { watch_region: region, with_watch_monetization_types: 'flatrate|free|ads' }),
  };
  const first = await tmdb(`/discover/${type}`, params);
  const pages = Math.min(first.total_pages, 8);
  const pageOrder = Array.from({ length: pages }, (_, i) => i + 1).sort(() => Math.random() - 0.5);
  for (const page of pageOrder) {
    const { results } = await tmdb(`/discover/${type}`, { ...params, page });
    const fresh = results.filter((r: any) => !seen.has(`${type}-${r.id}`));
    if (!fresh.length) continue;
    const item = toItem(fresh[Math.floor(Math.random() * fresh.length)], type);
    const details = await tmdb(`/${type}/${item.id}`, { append_to_response: 'watch/providers' });
    if (!item.overview && isArabic) item.overview = (await tmdb(`/${type}/${item.id}`, { language: 'en-US' })).overview;
    return { ...item, details };
  }
  return null;
}

function Choices({ legend, options, value, onChange }: { legend: string; options: { id: string; label: string; icon?: React.ElementType }[]; value: string; onChange: (id: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-3 text-lg font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={cn('chip h-11', value === id && 'chip-on')}>
            {Icon && <Icon className="h-4 w-4" />}{label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function Tonight() {
  useTitle(t('What to watch tonight?'));
  const [params, setParams] = useSearchParams();
  const linkedMood = moods.some(m => m.id === params.get('mood')) ? params.get('mood')! : '';
  const [mood, setMood] = useState(linkedMood || moods[0].id);
  const [time, setTime] = useState('normal');
  const [origin, setOrigin] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [pick, setPick] = useState<Pick | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'empty' | 'error'>('idle');
  const seen = useRef(new Set<string>());
  const result = useRef<HTMLDivElement>(null);
  const region = useRegion();
  const openTrailer = useTrailer();

  const suggest = async (moodId = mood) => {
    setStatus('loading');
    try {
      const next = await choose(moodId, time, origin, region, streaming, seen.current);
      if (next) seen.current.add(`${next.type}-${next.id}`);
      setPick(next);
      setStatus(next ? 'done' : 'empty');
      requestAnimationFrame(() => result.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch (error) {
      console.error(error);
      setStatus('error');
    }
  };

  // Arriving from a mood link on the home page answers straight away.
  useEffect(() => {
    if (linkedMood) {
      setMood(linkedMood);
      suggest(linkedMood);
      setParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedMood]);

  return (
    <div className="relative isolate">
      {/* The projector is behind the audience, so its beam falls from above. */}
      <div className="full-bleed pointer-events-none absolute inset-x-0 -top-24 -z-10 hidden h-[46rem] [mask-image:linear-gradient(#000_55%,transparent)] dark:block">
        <Suspense fallback={null}><LightRays raysOrigin="top-center" raysColor="#ffb199" lightSpread={0.7} rayLength={2.4} intensity={0.75} glow={0.5} atmosphere={0.25} haze={0.45} noiseAmount={0.08} mouseInfluence={0.18} maxDevicePixelRatio={1.5} /></Suspense>
      </div>
      <PageHeader title={t('What to watch tonight?')} subtitle={t('Answer three questions and get one suggestion, not a hundred.')} />
      <form className="space-y-7" onSubmit={e => { e.preventDefault(); suggest(); }}>
        <Choices legend={t("What's your mood tonight?")} options={moods} value={mood} onChange={setMood} />
        <Choices legend={t('How much time do you have?')} options={times} value={time} onChange={setTime} />
        <Choices legend={t('From where?')} options={origins} value={origin} onChange={setOrigin} />
        <label className="flex w-fit cursor-pointer items-center gap-3 py-1">
          <input type="checkbox" checked={streaming} onChange={e => setStreaming(e.target.checked)} className="h-5 w-5 accent-red-600" />
          {t('Only titles I can stream in my country')}
        </label>
        <StarBorder type="submit" disabled={status === 'loading'} color="#ffffff" trailColor="#ff6f5b" backgroundColor="#d62f1c" borderColor="rgb(255 255 255 / .2)" textColor="#fff" thickness={2} radius={8} stars={2} className="h-14 !px-8 text-lg !font-semibold">
          {status === 'loading' ? <Loader2 className="h-5 w-5 animate-spin" /> : <RefreshCw className="h-5 w-5" />}
          {pick ? t('Suggest another') : t('Pick for me')}
        </StarBorder>
      </form>

      <div ref={result} className="scroll-mt-20 pt-10" aria-live="polite">
        {status === 'error' && <ErrorNote onRetry={() => suggest()} />}
        {status === 'empty' && (
          <div className="panel px-6 py-12 text-center">
            <p className="font-semibold">{t('Nothing left that fits all of that.')}</p>
            <p className="muted mt-1">{t('Try another length or origin.')}</p>
          </div>
        )}
        {pick && status !== 'empty' && status !== 'error' && (
          <AnimatedContent key={`${pick.type}-${pick.id}`} distance={60} scale={0.96}>
          <div className={cn('grid gap-6 transition-opacity lg:grid-cols-[minmax(0,1fr)_22rem]', status === 'loading' && 'opacity-40')}>
            <article className="relative isolate flex min-h-[480px] items-end overflow-hidden rounded-lg bg-gray-950 p-6 text-white sm:p-10">
              {(pick.backdrop ?? pick.poster) && <img src={image(pick.backdrop ?? pick.poster, 'w1280')} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-top" />}
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-gray-950 via-gray-950/70 to-transparent" />
              <div className="max-w-2xl">
                <h2 className="font-display text-4xl leading-tight sm:text-6xl"><BlurText text={pick.title} trigger="load" effect="focus" delay={120} stepDuration={0.5} /></h2>
                <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-gray-200">
                  <span className="flex items-center gap-1.5 font-semibold text-white"><Star className="h-4 w-4 fill-yellow-500 text-yellow-500" />{pick.rating.toFixed(1)}</span>
                  <span>{yearOf(pick.date)}</span>
                  <span>{pick.type === 'movie' ? formatRuntime(pick.details.runtime) : t('Seasons: {n}', { n: pick.details.number_of_seasons })}</span>
                  <span>{pick.details.genres.slice(0, 3).map((g: any) => g.name).join(' · ')}</span>
                </p>
                <p className="mt-4 line-clamp-4 text-lg leading-relaxed text-gray-200" dir="auto">{pick.overview}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button onClick={() => openTrailer({ title: pick.title, media: pick })} className="btn-primary"><Play className="h-5 w-5 fill-current" />{t('Watch Trailer')}</button>
                  <Link to={mediaPath(pick)} className="btn-glass"><Info className="h-5 w-5" />{t('Details')}</Link>
                  <AddToWatchLaterButton itemId={String(pick.id)} title={pick.title} poster={pick.poster ?? ''} mediaType={pick.type} overview={pick.overview} rating={pick.rating} releaseDate={pick.date} />
                </div>
              </div>
            </article>
            <WhereToWatch results={pick.details['watch/providers']?.results ?? {}} />
          </div>
          </AnimatedContent>
        )}
      </div>
    </div>
  );
}
