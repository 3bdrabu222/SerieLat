import { MediaType, tmdbList, uniqueItems } from '../lib/tmdb';
import { useAsync, useTitle } from '../lib/hooks';
import { t } from '../lib/i18n';
import { PosterCard, PosterGridSkeleton } from '../components/PosterCard';
import { ErrorNote, PageHeader, PosterGrid } from '../components/ui';
import { MediaTabs } from '../components/MediaTabs';

export function Best100({ mediaType }: { mediaType: MediaType }) {
  const title = mediaType === 'movie' ? t('Top 100 Movies') : t('Top 100 TV Shows');
  useTitle(title);
  const { data, loading, error, retry } = useAsync(
    async () => uniqueItems((await Promise.all([1, 2, 3, 4, 5].map(page => tmdbList(`/${mediaType}/top_rated`, { page }, mediaType)))).flat()), [mediaType]);
  return (
    <div>
      <PageHeader title={title} subtitle={t('Ranked by TMDB viewers worldwide.')}><MediaTabs movies="/best-movies" tv="/best-tv" /></PageHeader>
      {error ? <ErrorNote onRetry={retry} /> : loading || !data ? <PosterGridSkeleton count={24} /> : (
        <PosterGrid>{data.map((item, i) => <PosterCard key={item.id} item={item} badge={i + 1} />)}</PosterGrid>
      )}
    </div>
  );
}
