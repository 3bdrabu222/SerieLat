import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Film, Search, Star, Tv, User, X } from 'lucide-react';
import { image, MediaItem, mediaPath, tmdb, tmdbList, toItem, yearOf } from '../lib/tmdb';
import { recentStore } from '../lib/store';
import { t } from '../lib/i18n';
import { cn } from '../lib/utils';

interface Row { key: string; to: string; title: string; detail: string; image?: string; kind: 'movie' | 'tv' | 'person'; rating?: number }

const fromItem = (m: MediaItem): Row => ({
  key: `${m.type}-${m.id}`, to: mediaPath(m), title: m.title, kind: m.type, rating: m.rating,
  image: image(m.poster, 'w92'),
  detail: [m.type === 'movie' ? t('Movie') : t('TV Show'), yearOf(m.date)].filter(Boolean).join(' · '),
});

const icons = { movie: Film, tv: Tv, person: User };

export function SearchDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const recent = recentStore.use();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Row[] | null>(null);
  const [trending, setTrending] = useState<Row[]>([]);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    dialog.current?.showModal();
    tmdbList('/trending/all/day').then(items => setTrending(items.slice(0, 6).map(fromItem)), () => {});
  }, []);

  useEffect(() => {
    const q = query.trim();
    setActive(-1);
    if (!q) { setResults(null); return; }
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const data = await tmdb('/search/multi', { query: q, include_adult: 'false' });
        if (!current) return;
        setResults(data.results.slice(0, 8).map((r: any): Row =>
          r.media_type === 'person'
            ? { key: `person-${r.id}`, to: `/person/${r.id}`, title: r.name, kind: 'person', image: image(r.profile_path, 'w185'), detail: t(r.known_for_department ?? 'Person') }
            : fromItem(toItem(r))));
      } catch {
        if (current) setResults([]);
      }
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [query]);

  const groups = results
    ? [{ label: '', rows: results }]
    : [{ label: t('Recently viewed'), rows: recent.slice(0, 4).map(fromItem) }, { label: t('Trending today'), rows: trending }].filter(g => g.rows.length);
  const rows = groups.flatMap(g => g.rows.map(row => row));

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const next = Math.max(-1, Math.min(rows.length - 1, active + (e.key === 'ArrowDown' ? 1 : -1)));
    setActive(next);
    list.current?.querySelectorAll('a')[next]?.scrollIntoView({ block: 'nearest' });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const to = active >= 0 ? rows[active].to : query.trim() && `/search?q=${encodeURIComponent(query.trim())}`;
    if (!to) return;
    navigate(to);
    dialog.current?.close();
  };

  let index = -1;
  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={e => e.target === dialog.current && dialog.current?.close()}
      aria-label={t('Search')}
      className="mx-auto mt-0 max-h-[100dvh] w-full max-w-2xl bg-transparent p-0 text-gray-900 backdrop:bg-gray-950/80 dark:text-gray-100 sm:mt-[10vh]"
    >
      <div className="flex max-h-[100dvh] flex-col overflow-hidden bg-white dark:bg-gray-800 sm:max-h-[75vh] sm:rounded-xl">
        <form onSubmit={submit} className="flex items-center gap-3 border-b border-gray-200 px-4 dark:border-gray-700">
          <Search className="h-5 w-5 shrink-0 text-gray-500 dark:text-gray-400" />
          <input
            autoFocus
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={t('Search movies, shows, people')}
            aria-label={t('Search movies, shows, people')}
            enterKeyHint="search"
            className="h-16 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-gray-500 focus-visible:ring-0 focus-visible:ring-offset-0 dark:placeholder:text-gray-400"
          />
          <button type="button" onClick={() => dialog.current?.close()} aria-label={t('Close')} className="chip w-10 justify-center px-0">
            <X className="h-5 w-5" />
          </button>
        </form>
        <div ref={list} className="overflow-y-auto p-2">
          {results?.length === 0 && <p className="muted px-3 py-10 text-center">{t('Nothing found for "{query}"', { query: query.trim() })}</p>}
          {groups.map(group => (
            <div key={group.label}>
              {group.label && <h3 className="muted px-3 pb-1 pt-3 text-sm font-semibold">{group.label}</h3>}
              {group.rows.map(row => {
                index++;
                const i = index;
                const Icon = icons[row.kind];
                return (
                  <Link
                    key={row.key}
                    to={row.to}
                    onClick={() => dialog.current?.close()}
                    onMouseMove={() => setActive(i)}
                    className={cn('flex items-center gap-3 rounded-md p-2', active === i && 'bg-gray-100 dark:bg-white/10')}
                  >
                    <span className="flex h-16 w-11 shrink-0 items-center justify-center overflow-hidden rounded bg-gray-200 dark:bg-gray-700">
                      {row.image ? <img src={row.image} alt="" className="h-full w-full object-cover" /> : <Icon className="h-5 w-5 text-gray-400" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{row.title}</span>
                      <span className="muted block text-sm">{row.detail}</span>
                    </span>
                    {!!row.rating && (
                      <span className="flex items-center gap-1 pe-2 text-sm font-semibold">
                        <Star className="h-3.5 w-3.5 fill-yellow-500 text-yellow-500" />{row.rating.toFixed(1)}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </dialog>
  );
}
