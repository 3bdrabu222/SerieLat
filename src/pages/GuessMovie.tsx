import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Loader2 } from 'lucide-react';
import { image, MediaItem, mediaPath, tmdbList } from '../lib/tmdb';
import { quizBestStore } from '../lib/store';
import { t } from '../lib/i18n';
import { useAsync, useTitle } from '../lib/hooks';
import { cn } from '../lib/utils';
import { ErrorNote, PageHeader } from '../components/ui';
import ClickSpark, { ClickSparkHandle } from '../components/reactbits/ClickSpark';
import CountUp from '../components/reactbits/CountUp';
import Noise from '../components/reactbits/Noise';

const ROUNDS = 10;
const REVEAL_SECONDS = 15;

const shuffle = <T,>(list: T[]) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

async function buildGame() {
  // Most-voted films: famous enough that a guess is fair.
  const pages = shuffle([1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 3);
  const lists = await Promise.all(pages.map(page => tmdbList('/discover/movie', { sort_by: 'vote_count.desc', page }, 'movie')));
  const films = shuffle(lists.flat().filter(f => f.backdrop));
  return films.slice(0, ROUNDS).map(answer => ({
    answer,
    options: shuffle([answer, ...shuffle(films.filter(f => f.id !== answer.id)).slice(0, 3)]),
  }));
}

export function GuessMovie() {
  useTitle(t('Guess the Movie'));
  const [game, setGame] = useState(0);
  const { data: rounds, loading, error, retry } = useAsync(buildGame, [game]);
  const [round, setRound] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [guess, setGuess] = useState<MediaItem | null>(null);
  const [ready, setReady] = useState(false);
  const best = quizBestStore.use();
  const sparks = useRef<ClickSparkHandle>(null);

  const current = rounds?.[round];
  const finished = round >= ROUNDS;

  useEffect(() => {
    if (!ready || guess || finished) return;
    const timer = setInterval(() => setElapsed(e => Math.min(REVEAL_SECONDS, e + 0.25)), 250);
    return () => clearInterval(timer);
  }, [ready, guess, finished]);

  useEffect(() => {
    if (finished && score > quizBestStore.get()) quizBestStore.set(score);
  }, [finished, score]);

  const points = Math.round(100 - (elapsed / REVEAL_SECONDS) * 80);

  const answer = (option: MediaItem) => {
    setGuess(option);
    if (option.id === current!.answer.id) {
      setScore(s => s + points);
      setCorrect(c => c + 1);
      sparks.current?.spark();
    }
  };
  const next = () => { setGuess(null); setElapsed(0); setReady(false); setRound(r => r + 1); };
  const restart = () => { next(); setRound(0); setScore(0); setCorrect(0); setGame(g => g + 1); };

  if (error) return <ErrorNote onRetry={retry} />;

  if (finished) {
    return (
      <div className="panel mx-auto mt-6 max-w-xl px-6 py-14 text-center">
        <h1 className="font-display text-3xl">{correct >= 8 ? t("You've clearly seen everything") : correct >= 5 ? t('Good eye') : t('Time for a film night')}</h1>
        <p className="mt-4 font-display text-8xl leading-none text-red-600 dark:text-red-400"><CountUp to={score} mode="roll" duration={1.6} trigger="load" /></p>
        <p className="muted mt-3">{t('{n} of {total} correct', { n: correct, total: ROUNDS })} · {t('Best score: {n}', { n: Math.max(best, score) })}</p>
        <button onClick={restart} className="btn-primary mt-8">{t('Play again')}</button>
      </div>
    );
  }

  const revealed = guess ? 1 : elapsed / REVEAL_SECONDS;
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t('Guess the Movie')} subtitle={t('The frame sharpens with time, and the points drop with it.')}>
        <p className="text-lg font-semibold tabular-nums">{t('Score: {n}', { n: score })} <span className="muted ms-3 font-normal">{t('Frame {n} of {total}', { n: round + 1, total: ROUNDS })}</span></p>
      </PageHeader>
      <ClickSpark ref={sparks} sparkColor={['#f4452f', '#ffffff', '#eab308']} sparkCount={36} sparkSize={22} sparkRadius={240} sparkWidth={3} duration={1100} shape="streak" gravity={0.4}>
      <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-gray-950">
        {current && !loading && (
          <img
            key={current.answer.id}
            src={image(current.answer.backdrop, 'w1280')}
            onLoad={() => setReady(true)}
            alt={guess ? current.answer.title : t('Blurred film frame')}
            className="h-full w-full object-cover"
            style={{ filter: `blur(${(1 - revealed) * 28}px)`, transform: `scale(${1.6 - revealed * 0.6})`, transition: 'filter .3s linear, transform .3s linear', visibility: ready ? 'visible' : 'hidden' }}
          />
        )}
        {!ready && <Loader2 className="absolute h-10 w-10 animate-spin text-red-500" />}
        {ready && !guess && <span className="absolute end-4 top-4 rounded-md bg-gray-950/80 px-3 pt-2 pb-1 font-display text-2xl leading-none text-white">{points}</span>}
        <Noise style={{ zIndex: 'auto' }} opacity={0.14} dust={0.4} scratches={0.4} fps={18} />
      </div>
      </ClickSpark>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {current?.options.map(option => {
          const isAnswer = option.id === current.answer.id;
          return (
            <button
              key={option.id}
              disabled={!!guess || !ready}
              onClick={() => answer(option)}
              className={cn(
                'min-h-14 rounded-md px-5 py-3 text-start text-lg font-semibold transition-colors',
                !guess && 'bg-white hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700',
                guess && isAnswer && 'bg-green-700 text-white',
                guess && !isAnswer && guess.id === option.id && 'bg-red-600 text-white',
                guess && !isAnswer && guess.id !== option.id && 'bg-white opacity-50 dark:bg-gray-800',
              )}
            >
              {option.title}
            </button>
          );
        })}
      </div>
      {guess && current && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4" role="status">
          <p className="text-lg">
            {guess.id === current.answer.id ? t('Correct! +{n}', { n: points }) : t('It was {title}', { title: current.answer.title })}{' '}
            <Link to={mediaPath(current.answer)} className="ms-2 text-base text-red-600 underline dark:text-red-400">{t('Details')}</Link>
          </p>
          <button autoFocus onClick={next} className="btn-primary">{round + 1 === ROUNDS ? t('See result') : t('Next frame')}<ArrowRight className="h-5 w-5" /></button>
        </div>
      )}
    </div>
  );
}
