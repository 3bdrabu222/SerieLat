import { Link } from 'react-router-dom';
import { MediaType } from '../lib/tmdb';
import { useTitle } from '../lib/hooks';
import { t } from '../lib/i18n';
import { PageHeader } from '../components/ui';
import AnimatedContent from '../components/reactbits/AnimatedContent';
import { MediaTabs } from '../components/MediaTabs';

const current = new Date().getFullYear();
const decades = Array.from({ length: Math.floor(current / 10) - 192 }, (_, i) => (Math.floor(current / 10) - i) * 10);

export function Years({ mediaType }: { mediaType: MediaType }) {
  useTitle(t('Years'));
  const first = mediaType === 'movie' ? 1930 : 1950;
  return (
    <div>
      <PageHeader title={t('Browse by Year')}><MediaTabs movies="/years/movies" tv="/years/tv" /></PageHeader>
      <div className="divide-y divide-gray-200 dark:divide-gray-800">
        {decades.filter(d => d >= first).map(decade => (
          <AnimatedContent key={decade} distance={28}><section className="grid gap-4 py-6 md:grid-cols-[12rem_1fr] md:items-center">
            <h2 className="font-display text-4xl leading-none text-red-600 dark:text-red-400">{t('{decade}s', { decade })}</h2>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
              {Array.from({ length: 10 }, (_, i) => decade + i).filter(y => y <= current).map(year => (
                <Link key={year} to={mediaType === 'movie' ? `/movies/years/${year}` : `/year/${year}`} className="chip h-12 justify-center px-0 tabular-nums">{year}</Link>
              ))}
            </div>
          </section></AnimatedContent>
        ))}
      </div>
    </div>
  );
}
