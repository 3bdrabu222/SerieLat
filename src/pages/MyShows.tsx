import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, Trash2 } from 'lucide-react';
import { image, tmdb } from '../lib/tmdb';
import { progressStore, refreshShow, removeShow, setWatched, showStats, toShowInfo } from '../lib/store';
import { relativeDay, t } from '../lib/i18n';
import { useAuth } from '../context/AuthContext';
import { useTitle } from '../lib/hooks';
import { PageHeader } from '../components/ui';
import CountUp from '../components/reactbits/CountUp';
import ClickSpark from '../components/reactbits/ClickSpark';
import AnimatedContent from '../components/reactbits/AnimatedContent';

export function MyShows() {
  useTitle(t('My Shows'));
  const { isAuthenticated } = useAuth();
  const progress = progressStore.use();
  const followed = Object.keys(progress).length;
  const [upcoming, setUpcoming] = useState<Record<number, any>>({});

  // Once per visit, and when the account's shows arrive: pick up newly aired episodes and the next air date.
  useEffect(() => {
    Object.values(progressStore.get()).forEach(show =>
      tmdb(`/tv/${show.id}`).then(raw => {
        refreshShow(toShowInfo(raw));
        if (raw.next_episode_to_air) setUpcoming(u => ({ ...u, [show.id]: raw.next_episode_to_air }));
      }, () => {}));
  }, [followed]);

  const shows = Object.values(progress).map(show => ({ show, ...showStats(show) })).sort((a, b) => b.show.updatedAt - a.show.updatedAt);
  const episodes = shows.reduce((n, s) => n + s.seen, 0);
  const hours = Math.round(shows.reduce((n, s) => n + s.seen * s.show.runtime, 0) / 60);

  if (!shows.length) {
    return (
      <div>
        <PageHeader title={t('My Shows')} />
        <div className="panel px-6 py-16 text-center">
          <h2 className="font-display text-3xl">{t('Keep your place in every show')}</h2>
          <p className="muted mx-auto mt-2 max-w-md">{t("Open any show and tick the episodes you've seen. It will appear here with the next episode ready.")}</p>
          <Link to="/discover/tv" className="btn-primary mt-6">{t('Browse TV shows')}</Link>
        </div>
      </div>
    );
  }

  const groups = [
    { title: t('Up next'), items: shows.filter(s => s.next) },
    { title: t('All caught up'), items: shows.filter(s => !s.next) },
  ].filter(g => g.items.length);

  return (
    <div>
      <PageHeader title={t('My Shows')} subtitle={isAuthenticated
        ? <>{t('Saved in your account, on all your devices.')} <Link to="/settings?tab=alerts" className="inline-flex items-center gap-1.5 font-semibold text-red-600 hover:underline dark:text-red-400"><Bell className="h-4 w-4" />{t('Email me about new episodes')}</Link></>
        : <>{t('Saved on this device only.')} <Link to="/login" className="font-semibold text-red-600 hover:underline dark:text-red-400">{t('Sign in to keep it in your account')}</Link></>}>
        <dl className="flex gap-8">
          {([[t('Episodes watched'), episodes], [t('Hours'), hours]] as const).map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse"><dt className="muted text-sm">{label}</dt><dd className="font-display text-4xl leading-none"><CountUp to={value} duration={1.2} /></dd></div>
          ))}
        </dl>
      </PageHeader>
      <div className="space-y-12">
        {groups.map(group => (
          <section key={group.title}>
            <h2 className="mb-4 font-display text-2xl">{group.title}</h2>
            <ul className="grid gap-4 lg:grid-cols-2">
              {group.items.map(({ show, next, seen, aired, percent }) => (
                <li key={show.id}><AnimatedContent distance={28} className="panel flex h-full gap-4 p-3">
                  <Link to={`/series/${show.id}`} className="w-20 shrink-0 self-start overflow-hidden rounded sm:w-24">
                    {show.poster ? <img src={image(show.poster)} alt={show.title} loading="lazy" className="aspect-[2/3] w-full object-cover" /> : <span className="block aspect-[2/3] bg-gray-200 dark:bg-gray-700" />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="pt-2 font-semibold leading-tight"><Link to={`/series/${show.id}`}>{show.title}</Link></h3>
                      <button onClick={() => window.confirm(t('Remove {title} and its watched episodes?', { title: show.title })) && removeShow(show.id)} aria-label={t('Remove {title}', { title: show.title })} className="muted flex h-10 w-10 shrink-0 items-center justify-center rounded-md hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                    </div>
                    <p className="muted text-sm">
                      {next ? t('Next: season {s}, episode {e}', { s: next.season, e: next.episode })
                        : upcoming[show.id]?.air_date ? t('New episode {when}', { when: relativeDay(upcoming[show.id].air_date) })
                        : t('No new episodes scheduled')}
                    </p>
                    <div className="mt-auto pt-3">
                      <div className="h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"><div className="h-full bg-red-600 transition-[width]" style={{ width: `${percent}%` }} /></div>
                      <div className="mt-2 flex min-h-10 items-center justify-between gap-3">
                        <span className="muted text-sm tabular-nums" dir="ltr">{seen} / {aired}</span>
                        {next && <ClickSpark sparkColor={['#f4452f', '#ffa294', '#eab308']} sparkCount={12} sparkRadius={34} shape="star" className="!h-auto !w-auto"><button onClick={() => setWatched(show, next.season, [next.episode], true)} className="chip"><Check className="h-4 w-4" />{t('Watched it')}</button></ClickSpark>}
                      </div>
                    </div>
                  </div>
                </AnimatedContent></li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
