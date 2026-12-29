import { TMDB_API_KEY, TMDB_BASE_URL, TMDB_IMAGE_BASE_URL } from './utils';
import { TMDB_LANG } from './i18n';

export type MediaType = 'movie' | 'tv';

/** One shape for movies and shows, so cards and rails need no branching. */
export interface MediaItem {
  id: number;
  type: MediaType;
  title: string;
  poster: string | null;
  backdrop: string | null;
  overview: string;
  date: string;
  rating: number;
}

type Params = Record<string, string | number | undefined>;

const cache = new Map<string, Promise<any>>();

export function tmdb<T = any>(path: string, params: Params = {}): Promise<T> {
  const query = new URLSearchParams({ api_key: TMDB_API_KEY, language: TMDB_LANG });
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') query.set(k, String(v));
  const url = `${TMDB_BASE_URL}${path}?${query}`;

  let request = cache.get(url);
  if (!request) {
    request = fetch(url).then(res => {
      if (!res.ok) throw new Error(`TMDB ${res.status} on ${path}`);
      return res.json();
    });
    request.catch(() => cache.delete(url));
    cache.set(url, request);
  }
  return request;
}

export function toItem(raw: any, type?: MediaType): MediaItem {
  return {
    id: raw.id,
    type: type ?? (raw.media_type === 'tv' || (raw.media_type !== 'movie' && raw.name) ? 'tv' : 'movie'),
    title: raw.title ?? raw.name ?? '',
    poster: raw.poster_path ?? null,
    backdrop: raw.backdrop_path ?? null,
    overview: raw.overview ?? '',
    date: raw.release_date ?? raw.first_air_date ?? '',
    rating: raw.vote_average ?? 0,
  };
}

export async function tmdbList(path: string, params: Params = {}, type?: MediaType): Promise<MediaItem[]> {
  const data = await tmdb(path, params);
  return data.results
    .filter((r: any) => r.media_type !== 'person')
    .map((r: any) => toItem(r, type));
}

export const image = (path: string | null | undefined, size = 'w342') =>
  path ? `${TMDB_IMAGE_BASE_URL}/${size}${path}` : undefined;

export const mediaPath = (item: { id: number; type: MediaType }) =>
  item.type === 'movie' ? `/movie/${item.id}` : `/series/${item.id}`;

export const yearOf = (date?: string) => date?.slice(0, 4) ?? '';

/** Official trailer first, then teaser, then anything on YouTube. */
export async function findTrailer(type: MediaType, id: number): Promise<string | null> {
  const { results } = await tmdb(`/${type}/${id}/videos`, { language: 'en-US', include_video_language: 'en,ar,null' });
  const videos = results.filter((v: any) => v.site === 'YouTube');
  const pick =
    videos.find((v: any) => v.type === 'Trailer' && v.official) ??
    videos.find((v: any) => v.type === 'Trailer') ??
    videos.find((v: any) => v.type === 'Teaser') ??
    videos[0];
  return pick?.key ?? null;
}

/** TMDB pages can shift between requests, so the same title may arrive twice. */
export const uniqueItems = (items: MediaItem[]) => [...new Map(items.map(item => [`${item.type}-${item.id}`, item])).values()];

/** Full-width artwork: the 4K original only goes to screens that can show it. */
export const backdropSet = (path: string | null) => (path ? `${image(path, 'w1280')} 1920w, ${image(path, 'original')} 3840w` : undefined);
