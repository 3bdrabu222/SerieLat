import { tmdbList } from '../lib/tmdb';
import { useAsync, useTitle } from '../lib/hooks';
import { t } from '../lib/i18n';
import { PosterCard, PosterGridSkeleton } from '../components/PosterCard';
import { ErrorNote, PageHeader, PosterGrid } from '../components/ui';

export function WhatsOnTV() {
  useTitle(t("What's on TV"));
  const { data, loading, error, retry } = useAsync(
    () => Promise.all([tmdbList('/tv/airing_today', {}, 'tv'), tmdbList('/tv/on_the_air', {}, 'tv')]), []);
  return (
    <div>
      <PageHeader title={t("What's on TV")} subtitle={t('New episodes today and this week.')} />
      {error ? <ErrorNote onRetry={retry} /> : loading || !data ? <PosterGridSkeleton /> : (
        <div className="space-y-14">
          {[t('Airing Today'), t('This week')].map((title, i) => (
            <section key={title}>
              <h2 className="mb-5 font-display text-3xl">{title}</h2>
              {data[i].length ? <PosterGrid>{data[i].map(item => <PosterCard key={item.id} item={item} />)}</PosterGrid> : <p className="muted">{t('Nothing scheduled.')}</p>}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
