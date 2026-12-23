import { NavLink } from 'react-router-dom';
import { t } from '../lib/i18n';
import { cn } from '../lib/utils';

export function MediaTabs({ movies, tv }: { movies: string; tv: string }) {
  return (
    <nav aria-label={t('Movies or TV shows')} className="flex gap-2">
      {[[movies, t('Movies')], [tv, t('TV Shows')]].map(([to, label]) => (
        <NavLink key={to} to={to} replace className={({ isActive }) => cn('chip h-11 px-5', isActive && 'chip-on')}>{label}</NavLink>
      ))}
    </nav>
  );
}
