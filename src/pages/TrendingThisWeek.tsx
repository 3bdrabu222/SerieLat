import { useState } from 'react';
import { tmdbList, uniqueItems } from '../lib/tmdb';
import { useAsync, useTitle } from '../lib/hooks';
import { t } from '../lib/i18n';
import { cn } from '../lib/utils';
import { PosterCard, PosterGridSkeleton } from '../components/PosterCard';
import { ErrorNote, PageHeader, PosterGrid } from '../components/ui';

const tabs = [{ id: 'all', label: t('All') }, { id: 'movie', label: t('Movies') }, { id: 'tv', label: t('TV Shows') }] as const;

export function TrendingThisWeek() {
  useTitle(t('Trending This Week'));
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('all');
  const { data, loading, error, retry } = useAsync(
    async () => uniqueItems((await Promise.all([1, 2].map(page => tmdbList(`/trending/${tab}/week`, { page }, tab === 'all' ? undefined : tab)))).flat()), [tab]);
  return (
    <div>
      <PageHeader title={t('Trending This Week')} subtitle={t('What everyone is watching right now.')}>
        <div className="flex gap-2">
          {tabs.map(({ id, label }) => <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)} className={cn('chip h-11 px-5', tab === id && 'chip-on')}>{label}</button>)}
        </div>
      </PageHeader>
      {error ? <ErrorNote onRetry={retry} /> : loading || !data ? <PosterGridSkeleton count={18} /> : (
        <PosterGrid>{data.map((item, i) => <PosterCard key={`${item.type}-${item.id}`} item={item} badge={i + 1} showType={tab === 'all'} />)}</PosterGrid>
      )}
    </div>
  );
}
