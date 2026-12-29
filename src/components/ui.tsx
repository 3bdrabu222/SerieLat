import { Children, ReactNode, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { isArabic, t } from '../lib/i18n';
import { MediaItem } from '../lib/tmdb';
import { useAsync } from '../lib/hooks';
import { cn } from '../lib/utils';
import { PosterCard, PosterSkeleton } from './PosterCard';
import AnimatedContent from './reactbits/AnimatedContent';
import BlurText from './reactbits/BlurText';

export function PageHeader({ title, subtitle, children }: { title: ReactNode; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pt-4">
      <div>
        <h1 className="font-display text-4xl leading-tight text-gray-900 dark:text-white sm:text-5xl">{typeof title === 'string' ? <BlurText key={title} text={title} delay={90} distance={24} /> : title}</h1>
        {subtitle && <p className="muted mt-2 max-w-2xl text-base">{subtitle}</p>}
      </div>
      {children}
    </header>
  );
}

export function ErrorNote({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="panel px-6 py-12 text-center" role="alert">
      <p className="font-semibold">{t("We couldn't load this right now.")}</p>
      <p className="muted mt-1 text-sm">{t('Check your connection and try again.')}</p>
      {onRetry && <button onClick={onRetry} className="btn-primary mt-5">{t('Try again')}</button>}
    </div>
  );
}

/** Horizontal strip with snap scrolling, plus arrows for mouse users. */
export function Rail({ title, to, children }: { title: ReactNode; to?: string; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const scroll = (direction: 1 | -1) => {
    const el = track.current;
    el?.scrollBy({ left: direction * (isArabic ? -1 : 1) * el.clientWidth * 0.85, behavior: 'smooth' });
  };
  return (
    <AnimatedContent>
    <section>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="font-display text-2xl text-gray-900 dark:text-white sm:text-3xl">{title}</h2>
        <div className="flex shrink-0 items-center gap-1">
          {to && (
            <Link to={to} className="muted inline-flex h-10 items-center gap-1.5 rounded-md px-2 text-sm font-medium hover:text-red-600 dark:hover:text-red-400">
              {t('See all')} <ArrowRight className="h-4 w-4" />
            </Link>
          )}
          <button onClick={() => scroll(-1)} aria-label={t('Scroll back')} className="chip hidden w-10 px-0 justify-center md:inline-flex"><ChevronLeft className="h-5 w-5" /></button>
          <button onClick={() => scroll(1)} aria-label={t('Scroll forward')} className="chip hidden w-10 px-0 justify-center md:inline-flex"><ChevronRight className="h-5 w-5" /></button>
        </div>
      </div>
      <div ref={track} className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 py-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0">
        {children}
      </div>
    </section>
    </AnimatedContent>
  );
}

const railItem = 'w-36 shrink-0 snap-start sm:w-44 lg:w-48';

interface PosterRailProps {
  title: ReactNode;
  to?: string;
  load: () => Promise<MediaItem[]>;
  deps?: unknown[];
  ranked?: boolean;
  showType?: boolean;
}

export function PosterRail({ title, to, load, deps = [], ranked, showType }: PosterRailProps) {
  const { data, loading, error } = useAsync(load, deps);
  // One missing row should not break the page, so it steps aside instead.
  if (error || (data && !loading && data.length === 0)) return null;
  return (
    <Rail title={title} to={to}>
      {!data
        ? Array.from({ length: 8 }, (_, i) => <div key={i} className={railItem}><PosterSkeleton /></div>)
        : data.map((item, i) => (
            <div key={`${item.type}-${item.id}`} className={cn('relative', ranked ? 'flex shrink-0 snap-start items-start' : railItem)}>
              {ranked && (
                <span aria-hidden="true" className="rank-digit pointer-events-none -me-4 mt-14 select-none font-display text-[9rem] leading-[1] tracking-tighter sm:mt-20 sm:text-[11rem]">
                  {i + 1}
                </span>
              )}
              <div className={ranked ? 'relative w-32 sm:w-40' : ''}>
                <PosterCard item={item} showType={showType} />
              </div>
            </div>
          ))}
    </Rail>
  );
}

/** Poster grid whose cards rise into place, row by row, as they are scrolled to. */
export function PosterGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('poster-grid', className)}>
      {Children.map(children, (child, i) => <AnimatedContent distance={28} delay={(i % 6) * 0.05}>{child}</AnimatedContent>)}
    </div>
  );
}

export function Pagination({ page, total, onChange }: { page: number; total: number; onChange: (page: number) => void }) {
  if (total <= 1) return null;
  const start = Math.max(1, Math.min(page - 2, total - 4));
  const pages = Array.from({ length: Math.min(5, total) }, (_, i) => start + i);
  return (
    <nav aria-label={t('Pages')} className="mt-12 flex flex-wrap items-center justify-center gap-2">
      <button className="chip w-11 justify-center px-0 disabled:opacity-40" disabled={page === 1} onClick={() => onChange(page - 1)} aria-label={t('Previous page')}>
        <ChevronLeft className="h-5 w-5" />
      </button>
      {pages.map(p => (
        <button key={p} onClick={() => onChange(p)} aria-current={p === page ? 'page' : undefined} className={cn('chip min-w-10 justify-center px-3 tabular-nums', p === page && 'chip-on')}>
          {p}
        </button>
      ))}
      <button className="chip w-11 justify-center px-0 disabled:opacity-40" disabled={page >= total} onClick={() => onChange(page + 1)} aria-label={t('Next page')}>
        <ChevronRight className="h-5 w-5" />
      </button>
    </nav>
  );
}
