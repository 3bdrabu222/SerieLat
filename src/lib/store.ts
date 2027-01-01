import { useSyncExternalStore } from 'react';
import { MediaItem } from './tmdb';

/** A tiny localStorage-backed value that components can subscribe to. */
function createStore<T>(key: string, initial: T) {
  let value = initial;
  try {
    const saved = localStorage.getItem(key);
    if (saved) value = JSON.parse(saved);
  } catch { /* unreadable storage: start fresh */ }
  const listeners = new Set<() => void>();
  const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
  const get = () => value;
  // Another tab changed it: an old copy here would otherwise overwrite that
  window.addEventListener('storage', e => {
    if (e.key !== key && e.key !== null) return;
    try { value = e.newValue ? JSON.parse(e.newValue) : initial; } catch { return; }
    listeners.forEach(fn => fn());
  });
  return {
    get,
    subscribe,
    set(next: T) {
      value = next;
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* storage full or blocked */ }
      listeners.forEach(fn => fn());
    },
    use: () => useSyncExternalStore(subscribe, get),
  };
}

export const recentStore = createStore<MediaItem[]>('serielat:recent', []);

export function addRecent(item: MediaItem) {
  const rest = recentStore.get().filter(r => r.id !== item.id || r.type !== item.type);
  recentStore.set([item, ...rest].slice(0, 20));
}

export const quizBestStore = createStore<number>('serielat:quiz-best', 0);
export const regionStore = createStore<string>('serielat:region', '');

/* ---------- Episode tracker ---------- */

export interface ShowProgress {
  id: number;
  title: string;
  poster: string | null;
  backdrop: string | null;
  /** Regular seasons with their episode counts. */
  seasons: { number: number; count: number }[];
  /** Most recent episode that has aired. */
  lastAired: { season: number; episode: number } | null;
  runtime: number;
  watched: Record<string, number[]>;
  updatedAt: number;
}

export type ShowInfo = Omit<ShowProgress, 'watched' | 'updatedAt'>;

export const progressStore = createStore<Record<string, ShowProgress>>('serielat:progress', {});
/** Whose account the list was last matched with, and each show's version then. */
export const syncedStore = createStore<{ owner: string; versions: Record<string, number> }>('serielat:progress-synced', { owner: '', versions: {} });

export function toShowInfo(raw: any): ShowInfo {
  const last = raw.last_episode_to_air;
  return {
    id: raw.id,
    title: raw.name,
    poster: raw.poster_path,
    backdrop: raw.backdrop_path,
    seasons: (raw.seasons ?? [])
      .filter((s: any) => s.season_number > 0 && s.episode_count > 0)
      .map((s: any) => ({ number: s.season_number, count: s.episode_count })),
    lastAired: last ? { season: last.season_number, episode: last.episode_number } : null,
    runtime: raw.episode_run_time?.[0] ?? last?.runtime ?? 45,
  };
}

export function setWatched(show: ShowInfo, season: number, episodes: number[], watched: boolean) {
  const all = progressStore.get();
  const seen = new Set(all[show.id]?.watched[season] ?? []);
  episodes.forEach(e => (watched ? seen.add(e) : seen.delete(e)));
  const nextWatched = { ...all[show.id]?.watched, [season]: [...seen].sort((a, b) => a - b) };

  const next = { ...all };
  if (Object.values<number[]>(nextWatched).some(list => list.length)) {
    next[show.id] = { ...show, watched: nextWatched, updatedAt: Date.now() };
  } else {
    delete next[show.id];
  }
  progressStore.set(next);
}

/** Refresh stored metadata (new seasons, newly aired episodes) without touching history. */
export function refreshShow(show: ShowInfo) {
  const all = progressStore.get();
  const current = all[show.id];
  if (current) progressStore.set({ ...all, [show.id]: { ...current, ...show } });
}

export function removeShow(id: number) {
  const next = { ...progressStore.get() };
  delete next[id];
  progressStore.set(next);
}

function airedCount(show: ShowInfo, season: { number: number; count: number }) {
  if (!show.lastAired || season.number > show.lastAired.season) return 0;
  return season.number === show.lastAired.season ? Math.min(season.count, show.lastAired.episode) : season.count;
}

export function showStats(show: ShowProgress) {
  let aired = 0;
  let seen = 0;
  let next: { season: number; episode: number } | null = null;
  for (const season of show.seasons) {
    const available = airedCount(show, season);
    const watched = new Set(show.watched[season.number] ?? []);
    aired += available;
    for (let e = 1; e <= available; e++) {
      if (watched.has(e)) seen++;
      else next ??= { season: season.number, episode: e };
    }
  }
  return { aired, seen, next, percent: aired ? Math.round((seen / aired) * 100) : 0 };
}
