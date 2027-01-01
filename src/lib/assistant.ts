import { useLocation, useNavigate } from 'react-router-dom';
import { askAssistant, type AssistantAction, type ChatMedia, type ChatReply } from '../api/chat';
import { useTrailer } from '../components/Trailer';
import { useRegion } from '../components/WhereToWatch';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { useWatchLater } from '../context/WatchLaterContext';
import { setLanguage, t } from './i18n';
import { progressStore, setWatched, showStats, toShowInfo } from './store';
import { mediaPath, tmdb } from './tmdb';

/** What came of an action. Plain data, so a saved conversation can keep it. */
export interface ActionResult {
  text: string;
  ok: boolean;
  undo?: AssistantAction;
}

export interface PastMessage {
  role: 'user' | 'assistant';
  content: string;
  media?: ChatMedia[];
}

/** Lets a follow-up such as "add the second one" refer to the cards on screen. */
const withCards = (m: PastMessage) =>
  m.media?.length ? `${m.content}\n[cards shown: ${m.media.map((c, i) => `${i + 1}. ${c.title} (${c.type} ${c.id})`).join('; ')}]` : m.content;

const OPPOSITE = {
  add_favorite: 'remove_favorite',
  remove_favorite: 'add_favorite',
  add_watch_later: 'remove_watch_later',
  remove_watch_later: 'add_watch_later',
} as const;

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/** Talks to the assistant and carries out what it was asked to do, as the signed-in visitor. */
export function useAssistant() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const region = useRegion();
  const openTrailer = useTrailer();
  const { isAuthenticated } = useAuth();
  const { favorites, addToFavorites, removeFromFavorites } = useFavorites();
  const { watchLaterItems, addToWatchLater, removeFromWatchLater } = useWatchLater();

  const context = () => ({
    signedIn: isAuthenticated,
    region,
    path: pathname,
    favorites: favorites.slice(0, 40).map(f => ({ id: Number(f.movieId), type: f.movieType, title: f.movieTitle })),
    watchLater: watchLaterItems.slice(0, 40).map(w => ({ id: Number(w.itemId), type: w.mediaType, title: w.title })),
    following: Object.values(progressStore.get()).slice(0, 20).map(s => {
      const { next } = showStats(s);
      return { id: s.id, title: s.title, next: next ? `S${next.season}E${next.episode}` : '' };
    }),
  });

  const run = async (a: AssistantAction): Promise<ActionResult | null> => {
    if ('value' in a) {
      if (a.action === 'set_theme') {
        localStorage.setItem('theme', a.value);
        const before = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
        document.documentElement.classList.toggle('dark', a.value === 'dark');
        return { ok: true, text: t(a.value === 'dark' ? 'Dark mode is on' : 'Light mode is on'), undo: before !== a.value ? { action: 'set_theme', value: before } : undefined };
      }
      if (a.action === 'set_language') {
        // Changing language reloads the page, so leave time to read the answer
        if (document.documentElement.lang !== a.value) setTimeout(() => setLanguage(a.value as 'ar' | 'en'), 1500);
        return null;
      }
      setTimeout(() => navigate(a.value), 1000);
      return null;
    }

    const { item } = a;
    const type = item.type as 'movie' | 'tv';
    const title = item.title;
    const id = String(item.id);
    const undo = (action: keyof typeof OPPOSITE): AssistantAction => ({ action: OPPOSITE[action], item });
    const isFavorite = favorites.some(f => f.movieId === id);
    const isSaved = watchLaterItems.some(w => w.itemId === id);

    switch (a.action) {
      case 'play_trailer':
        openTrailer({ title, media: { id: item.id, type } });
        return null;
      case 'open_title':
        setTimeout(() => navigate(mediaPath({ id: item.id, type })), 1000);
        return null;
      case 'add_favorite':
        if (isFavorite) return { ok: true, text: t('{title} is already in your favorites', { title }) };
        await addToFavorites({
          movieId: id, movieTitle: title, moviePoster: item.poster, movieOverview: item.overview,
          movieRating: Number(item.rating) || undefined, movieReleaseDate: item.releaseDate, movieType: type,
        });
        return { ok: true, text: t('Added {title} to favorites', { title }), undo: undo(a.action) };
      case 'remove_favorite':
        if (!isFavorite) return { ok: false, text: t('{title} is not in your favorites', { title }) };
        await removeFromFavorites(id);
        return { ok: true, text: t('Removed {title} from favorites', { title }), undo: undo(a.action) };
      case 'add_watch_later':
        if (isSaved) return { ok: true, text: t('{title} is already in Watch Later', { title }) };
        await addToWatchLater({
          itemId: id, title, poster: item.poster ?? '', mediaType: type, overview: item.overview,
          rating: Number(item.rating) || undefined, releaseDate: item.releaseDate,
        });
        return { ok: true, text: t('Added {title} to Watch Later', { title }), undo: undo(a.action) };
      case 'remove_watch_later':
        if (!isSaved) return { ok: false, text: t('{title} is not in Watch Later', { title }) };
        await removeFromWatchLater(id);
        return { ok: true, text: t('Removed {title} from Watch Later', { title }), undo: undo(a.action) };
      case 'mark_watched':
      case 'unmark_watched': {
        const show = toShowInfo(await tmdb(`/tv/${item.id}`));
        const season = show.seasons.find(s => s.number === a.season);
        if (!season) return { ok: false, text: t('{title} has no season {n}', { title, n: a.season }) };
        const vars = { title, n: a.season };
        if (a.action === 'unmark_watched') {
          setWatched(show, a.season, a.episodes ?? [], false);
          return { ok: true, text: t('Removed season {n} of {title} from your episodes', vars) };
        }
        // Episodes that have not aired yet cannot have been watched
        const aired = !show.lastAired || a.season > show.lastAired.season ? 0
          : a.season === show.lastAired.season ? show.lastAired.episode : season.count;
        const seen = progressStore.get()[show.id]?.watched[a.season] ?? [];
        const fresh = range(1, Math.min(a.episode ?? season.count, season.count, aired)).filter(e => !seen.includes(e));
        if (!fresh.length) return { ok: true, text: t('Nothing new to mark in season {n} of {title}', vars) };
        setWatched(show, a.season, fresh, true);
        return {
          ok: true,
          text: t('Marked {count} episodes of {title}, season {n}', { ...vars, count: fresh.length }),
          undo: { action: 'unmark_watched', item, season: a.season, episodes: fresh },
        };
      }
    }
  };

  const perform = async (action: AssistantAction): Promise<ActionResult | null> => {
    try {
      return await run(action);
    } catch (error) {
      console.error('Assistant action failed:', error);
      return { ok: false, text: 'item' in action ? t('Could not update {title}. Please try again.', { title: action.item.title }) : t('Something went wrong') };
    }
  };

  const ask = async (text: string, history: PastMessage[]): Promise<ChatReply & { results: ActionResult[]; leaves: boolean }> => {
    const reply = await askAssistant(text, history.map(m => ({ role: m.role, content: withCards(m) })), context());
    const results: ActionResult[] = [];
    // One at a time: each list update builds on the one before it
    for (const action of reply.actions ?? []) {
      const result = await perform(action);
      if (result) results.push(result);
    }
    return { ...reply, results, leaves: !!reply.actions?.some(a => a.action === 'open_page' || a.action === 'open_title' || a.action === 'play_trailer') };
  };

  return { ask, perform };
}
