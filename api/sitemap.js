/** The addresses search engines should read, refreshed once a day from TMDB. */
import { tmdb } from './_lib/tmdb.js';
import { SITE, lists, staticPaths } from '../shared/seo.js';

// The film and series parts ask TMDB about a hundred times
export const config = { maxDuration: 60 };

const pages = (path, count, params) => Array.from({ length: count }, (_, i) => [path, { ...params, page: i + 1 }]);
const day = shift => new Date(Date.now() + shift * 86400000).toISOString().slice(0, 10);

const known = { include_adult: 'false', sort_by: 'vote_count.desc' };
const popular = { include_adult: 'false', sort_by: 'popularity.desc' };
const noTalk = { without_genres: '10767,10763' };
const sources = {
  movies: () => [
    ...pages('/discover/movie', 60, known),
    ...pages('/discover/movie', 25, { ...popular, with_original_language: 'ar' }),
    ...pages('/discover/movie', 15, { ...popular, 'primary_release_date.gte': day(-365), 'primary_release_date.lte': day(90) }),
  ],
  series: () => [
    ...pages('/discover/tv', 40, { ...known, ...noTalk }),
    ...pages('/discover/tv', 30, { ...popular, ...noTalk, with_original_language: 'ar' }),
    ...pages('/discover/tv', 10, { ...popular, ...noTalk, with_original_language: 'tr' }),
    ...pages('/discover/tv', 15, { ...popular, ...noTalk, 'first_air_date.gte': day(-365), 'first_air_date.lte': day(90) }),
  ],
  people: () => pages('/person/popular', 25),
};

/** Runs the requests a few at a time. A page that fails is left out until tomorrow. */
async function collect(requests) {
  const ids = new Set();
  const queue = [...requests];
  let failed = 0;
  await Promise.all(Array.from({ length: 15 }, async () => {
    for (let next; (next = queue.shift());) {
      try {
        for (const item of (await tmdb(...next)).results) if (!item.adult && (item.poster_path || item.profile_path)) ids.add(item.id);
      } catch {
        failed++;
      }
    }
  }));
  if (failed > requests.length / 2) throw new Error('TMDB is not answering');
  return [...ids];
}

async function addresses(part) {
  if (part === 'movies') return (await collect(sources.movies())).map(id => `/movie/${id}`);
  if (part === 'series') return (await collect(sources.series())).map(id => `/series/${id}`);
  if (part === 'people') return (await collect(sources.people())).map(id => `/person/${id}`);
  const [movie, tv] = await Promise.all(['movie', 'tv'].map(type => tmdb(`/genre/${type}/list`)));
  const now = new Date().getFullYear();
  const years = Array.from({ length: now - 1979 }, (_, i) => now - i);
  return [
    ...staticPaths, ...lists.map(l => `/lists/${l.slug}`),
    ...movie.genres.map(g => `/movies/genres/${g.id}`), ...tv.genres.map(g => `/genre/${g.id}`),
    ...years.map(y => `/movies/years/${y}`), ...years.map(y => `/year/${y}`),
  ];
}

const xml = (root, tag, locs) => `<?xml version="1.0" encoding="UTF-8"?>
<${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${locs.map(loc => `<${tag}><loc>${SITE}${loc}</loc></${tag}>`).join('\n')}
</${root}>
`;

export default async function handler(req, res) {
  const { part } = req.query;
  try {
    const body = part
      ? xml('urlset', 'url', await addresses(part))
      : xml('sitemapindex', 'sitemap', ['pages', 'movies', 'series', 'people'].map(p => `/sitemap-${p}.xml`));
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800');
    res.status(200).send(body);
  } catch (err) {
    console.error('Sitemap failed:', part, err.message);
    res.status(503).send('Try again later');
  }
}
