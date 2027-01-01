/**
 * The app fills its pages in the browser, so search engines and link previews
 * would see the same empty page on every link. vercel.json sends only those
 * readers here. They get the normal page with its own title, description and
 * the same content visitors see, as plain HTML. The app then takes over as usual.
 */
import { tmdb } from './_lib/tmdb.js';
import { SITE, browseSeo, findList, lists, pageSeo, personSeo, relatedLists, titleSeo } from '../shared/seo.js';

const escapeHtml = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const shorten = (text, max = 200) => (text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, '')}…` : text);
const link = (to, text) => `<a href="${escapeHtml(to)}">${escapeHtml(text)}</a>`;
const section = (title, body) => (body ? `<section><h2>${escapeHtml(title)}</h2>${body}</section>` : '');
const list = items => (items.length ? `<ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>` : '');
const nameOf = d => d.title || d.name || '';
const yearOf = d => (d.release_date || d.first_air_date || '').slice(0, 4);
const pathOf = (type, id) => `/${type === 'movie' ? 'movie' : 'series'}/${id}`;
const photo = (path, size) => path && `https://image.tmdb.org/t/p/${size}${path}`;

const titleLinks = (items, type, limit = 40) => list(items.filter(i => i.media_type !== 'person').slice(0, limit).map(i => {
  const kind = i.media_type || type;
  const rating = i.vote_count > 20 ? ` ★ ${i.vote_average.toFixed(1)}` : '';
  return `${link(pathOf(kind, i.id), [nameOf(i), yearOf(i) && `(${yearOf(i)})`].filter(Boolean).join(' '))}${rating}${i.overview ? `<p>${escapeHtml(shorten(i.overview, 160))}</p>` : ''}`;
}));
const listLinks = items => list(items.map(l => link(`/lists/${l.slug}`, l.ar[0])));

const mainLinks = `<nav>${list([
  ['/', 'الرئيسية'], ['/discover/movies', 'الأفلام'], ['/discover/tv', 'المسلسلات'], ['/lists', 'قوائم جاهزة'], ['/trending', 'الرائج هذا الأسبوع'],
  ['/best-movies', 'أفضل 100 فيلم'], ['/best-tv', 'أفضل 100 مسلسل'], ['/genres/movies', 'أنواع الأفلام'], ['/genres/tv', 'أنواع المسلسلات'], ['/popular-people', 'الممثلون'],
].map(([to, text]) => link(to, text)))}</nav>`;

const breadcrumbs = trail => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: trail.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })),
});

const itemList = (items, type) => ({
  '@context': 'https://schema.org', '@type': 'ItemList',
  itemListElement: items.slice(0, 40).map((item, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + pathOf(item.media_type || type, item.id) })),
});

/** What the "Where to watch" panel shows to an Arabic reader: Saudi Arabia. */
function whereToWatch(d, name) {
  const here = d['watch/providers']?.results?.SA || {};
  const names = (...groups) => [...new Set(groups.flatMap(g => here[g] || []).map(p => p.provider_name))].join('، ');
  const included = names('flatrate', 'free', 'ads');
  const paid = names('rent', 'buy');
  const text = [included && `متاح في السعودية على: ${included}.`, paid && `للإيجار أو الشراء: ${paid}.`].filter(Boolean).join(' ')
    || 'غير متاح على أي منصة مشاهدة في السعودية حالياً.';
  return section(`أين تشاهد ${name}؟`, `<p>${escapeHtml(text)}</p>`);
}

async function titlePage(type, id) {
  const ask = { append_to_response: 'credits,recommendations,watch/providers' };
  const d = await tmdb(`/${type}/${id}`, ask);
  if (!d) return null;
  // Less known titles often have no Arabic text
  if (!d.overview) d.overview = (await tmdb(`/${type}/${id}`, { language: 'en-US' }))?.overview || '';
  const isMovie = type === 'movie';
  const name = nameOf(d);
  const original = d.original_title || d.original_name;
  const year = yearOf(d);
  const both = original && original !== name && /^[\x20-\u024f]+$/.test(original) ? `${name} | ${original}` : name;
  const rating = d.vote_count > 20 ? `★ ${d.vote_average.toFixed(1)}` : '';
  const genres = (d.genres || []).map(g => g.name);
  const cast = (d.credits?.cast || []).slice(0, 18);
  const makers = isMovie ? (d.credits?.crew || []).filter(c => c.job === 'Director') : d.created_by || [];
  const person = p => ({ '@type': 'Person', name: p.name, url: `${SITE}/person/${p.id}` });
  const facts = [
    genres.length && `النوع: ${genres.join('، ')}`,
    (d.release_date || d.first_air_date) && `تاريخ الإصدار: ${d.release_date || d.first_air_date}`,
    d.runtime > 0 && `المدة: ${d.runtime} دقيقة`,
    d.number_of_seasons && `عدد المواسم: ${d.number_of_seasons}، عدد الحلقات: ${d.number_of_episodes}`,
    rating && `التقييم: ${d.vote_average.toFixed(1)} من 10 (${d.vote_count} صوت على TMDB)`,
  ].filter(Boolean).map(escapeHtml);
  const image = d.backdrop_path || d.poster_path;
  return {
    title: titleSeo(type, name, original, year, 'ar'),
    shareTitle: year ? `${both} (${year})` : both,
    description: [[rating, genres.slice(0, 3).join('، ')].filter(Boolean).join(' '), shorten(d.overview)].filter(Boolean).join('\n'),
    image: photo(image, d.backdrop_path ? 'w780' : 'w500'),
    size: d.backdrop_path ? [780, 439] : [500, 750],
    type: isMovie ? 'video.movie' : 'video.tv_show',
    path: pathOf(type, id),
    noindex: d.adult,
    heading: year ? `${both} (${year})` : both,
    body: [
      d.poster_path && `<img src="${photo(d.poster_path, 'w500')}" alt="${escapeHtml(`بوستر ${isMovie ? 'فيلم' : 'مسلسل'} ${name}`)}" width="250" height="375">`,
      section(isMovie ? 'قصة الفيلم' : 'قصة المسلسل', d.overview && `<p>${escapeHtml(d.overview)}</p>`),
      whereToWatch(d, `${isMovie ? 'فيلم' : 'مسلسل'} ${name}`),
      section('معلومات', list(facts)),
      section(isMovie ? 'الإخراج' : 'من ابتكار', list(makers.map(m => link(`/person/${m.id}`, m.name)))),
      section('الأبطال', list(cast.map(a => `${link(`/person/${a.id}`, a.name)}${a.character ? ` ${escapeHtml(a.character)}` : ''}`))),
      section('قد يعجبك أيضاً', titleLinks(d.recommendations?.results || [], type, 20)),
    ],
    data: [{
      '@context': 'https://schema.org', '@type': isMovie ? 'Movie' : 'TVSeries',
      name, url: SITE + pathOf(type, id),
      alternateName: original !== name ? original : undefined,
      image: photo(d.poster_path, 'w500') || undefined,
      description: d.overview || undefined,
      genre: genres.length ? genres : undefined,
      [isMovie ? 'dateCreated' : 'startDate']: d.release_date || d.first_air_date || undefined,
      duration: d.runtime > 0 ? `PT${d.runtime}M` : undefined,
      numberOfSeasons: d.number_of_seasons || undefined,
      numberOfEpisodes: d.number_of_episodes || undefined,
      [isMovie ? 'director' : 'creator']: makers.length ? makers.map(person) : undefined,
      actor: cast.length ? cast.slice(0, 10).map(person) : undefined,
    }, breadcrumbs([['سيريلات', '/'], [isMovie ? 'الأفلام' : 'المسلسلات', isMovie ? '/discover/movies' : '/discover/tv'], [name, pathOf(type, id)]])],
  };
}

async function personPage(id) {
  const d = await tmdb(`/person/${id}`, { append_to_response: 'combined_credits' });
  if (!d) return null;
  if (!d.biography) d.biography = (await tmdb(`/person/${id}`, { language: 'en-US' }))?.biography || '';
  const seen = new Set();
  const known = [...(d.combined_credits?.cast || []), ...(d.combined_credits?.crew || [])]
    .sort((a, b) => b.vote_count - a.vote_count).filter(c => !c.adult && !seen.has(c.id) && seen.add(c.id));
  const facts = [d.birthday && `تاريخ الميلاد: ${d.birthday}`, d.place_of_birth && `مكان الميلاد: ${d.place_of_birth}`].filter(Boolean).map(escapeHtml);
  return {
    title: personSeo(d.name, 'ar'),
    shareTitle: d.name,
    description: shorten(d.biography) || `كل أعمال ${d.name} من أفلام ومسلسلات، مع التقييم وأين تشاهدها.`,
    image: photo(d.profile_path, 'w500'),
    size: [500, 750],
    type: 'profile',
    path: `/person/${id}`,
    noindex: d.adult,
    heading: d.name,
    body: [
      d.profile_path && `<img src="${photo(d.profile_path, 'w500')}" alt="${escapeHtml(d.name)}" width="250" height="375">`,
      section('السيرة', d.biography && `<p>${escapeHtml(d.biography)}</p>`),
      section('معلومات', list(facts)),
      section('أشهر الأعمال', titleLinks(known, 'movie', 30)),
    ],
    data: [{
      '@context': 'https://schema.org', '@type': 'Person', name: d.name, url: `${SITE}/person/${id}`,
      image: photo(d.profile_path, 'w500') || undefined, birthDate: d.birthday || undefined,
    }],
  };
}

/** Same query as the site's browse page with that filter. */
async function browsePage(type, { genre, year }, path) {
  const isMovie = type === 'movie';
  const [genres, found] = await Promise.all([
    genre && tmdb(`/genre/${type}/list`),
    tmdb(`/discover/${type}`, {
      include_adult: 'false', sort_by: 'popularity.desc',
      ...(genre && { with_genres: genre }),
      ...(year && { [isMovie ? 'primary_release_year' : 'first_air_date_year']: year }),
      ...(!isMovie && !genre && { without_genres: '10767,10763' }),
    }),
  ]);
  const genreName = genre && genres.genres.find(g => String(g.id) === genre)?.name;
  if ((genre && !genreName) || !found?.results.length) return null;
  const title = browseSeo(type, { genre: genreName, year }, 'ar');
  const related = lists.filter(l => l.type === type && genre && String(l.params.with_genres) === genre);
  return {
    title: `${title}: القائمة الكاملة مع القصة وأين تشاهدها`,
    description: `${title} مرتبة حسب الأكثر شهرة، مع القصة والتقييم وأين تشاهد كل ${isMovie ? 'فيلم' : 'مسلسل'} في السعودية والعالم العربي.`,
    path, heading: title,
    body: [titleLinks(found.results, type), section('قوائم جاهزة', listLinks(related))],
    data: [itemList(found.results, type)],
  };
}

async function listPage(slug) {
  const entry = findList(slug);
  if (!entry) return null;
  const pages = await Promise.all([1, 2].map(page => tmdb(`/discover/${entry.type}`, { include_adult: 'false', ...entry.params, page })));
  const items = pages.flatMap(p => p.results);
  return {
    body: [titleLinks(items, entry.type), section('قوائم أخرى', listLinks(relatedLists(entry)))],
    data: [itemList(items, entry.type), breadcrumbs([['سيريلات', '/'], ['قوائم جاهزة', '/lists'], [entry.ar[0], `/lists/${slug}`]])],
  };
}

const many = async (path, pages, params) => (await Promise.all(Array.from({ length: pages }, (_, i) => tmdb(path, { ...params, page: i + 1 })))).flatMap(p => p.results);
const titles = (path, type, pages = 1, params) => async () => {
  const items = await many(path, pages, params);
  return { body: [titleLinks(items, type, 100)], data: [itemList(items, type)] };
};
const genreIndex = type => async () => {
  const { genres } = await tmdb(`/genre/${type}/list`);
  return { body: [list(genres.map(g => link(type === 'movie' ? `/movies/genres/${g.id}` : `/genre/${g.id}`, browseSeo(type, { genre: g.name }, 'ar'))))] };
};
const yearIndex = (type, first) => async () => {
  const now = new Date().getFullYear();
  return { body: [list(Array.from({ length: now - first + 1 }, (_, i) => String(now - i)).map(y => link(type === 'movie' ? `/movies/years/${y}` : `/year/${y}`, browseSeo(type, { year: y }, 'ar'))))] };
};

const fixed = {
  '/': async () => {
    const [trending, movies, shows] = await Promise.all([tmdb('/trending/all/week'), tmdb('/movie/popular'), tmdb('/discover/tv', { sort_by: 'popularity.desc', without_genres: '10767,10763' })]);
    return { body: [section('الرائج هذا الأسبوع', titleLinks(trending.results)), section('أفلام مشهورة', titleLinks(movies.results, 'movie')), section('مسلسلات مشهورة', titleLinks(shows.results, 'tv')), section('قوائم جاهزة', listLinks(lists))] };
  },
  '/lists': async () => {
    const groups = [...new Set(lists.map(l => l.group.ar))];
    return { body: groups.map(g => section(g, listLinks(lists.filter(l => l.group.ar === g)))) };
  },
  '/best-movies': titles('/movie/top_rated', 'movie', 5),
  '/best-tv': titles('/tv/top_rated', 'tv', 5),
  '/trending': titles('/trending/all/week'),
  '/top-box-office': titles('/movie/now_playing', 'movie'),
  '/whats-on-tv': titles('/tv/on_the_air', 'tv'),
  '/release-calendar': titles('/movie/upcoming', 'movie', 1, { region: 'US' }),
  '/latest-trailers': titles('/movie/upcoming', 'movie'),
  '/discover/movies': titles('/discover/movie', 'movie', 2, { sort_by: 'popularity.desc', include_adult: 'false' }),
  '/discover/tv': titles('/discover/tv', 'tv', 2, { sort_by: 'popularity.desc', without_genres: '10767,10763' }),
  '/popular-people': async () => ({ body: [list((await many('/person/popular', 2)).filter(p => !p.adult).map(p => link(`/person/${p.id}`, p.name)))] }),
  '/genres/movies': genreIndex('movie'),
  '/genres/tv': genreIndex('tv'),
  '/years/movies': yearIndex('movie', 1930),
  '/years/tv': yearIndex('tv', 1950),
};

/** Addresses that forward elsewhere on the site. */
const moved = { '/movies': '/discover/movies', '/best-100': '/best-movies', '/genres': '/genres/movies', '/years': '/years/movies' };
/** Real pages with nothing to find in them. */
const personal = /^\/(search|login|register|forgot-password|my-shows|profile|favorites|watch-later|settings|admin|reset-password\/[^/]+|alerts\/[^/]+)$/;
const ID = '(\\d{1,9})';
const routes = [
  [new RegExp(`^/movie/${ID}$`), id => titlePage('movie', id)],
  [new RegExp(`^/series/${ID}$`), id => titlePage('tv', id)],
  [new RegExp(`^/(?:person|actor)/${ID}$`), id => personPage(id)],
  [/^\/movies\/genres\/(\d{1,6})$/, (genre, path) => browsePage('movie', { genre }, path)],
  [/^\/genre\/(\d{1,6})$/, (genre, path) => browsePage('tv', { genre }, path)],
  [/^\/movies\/years\/((?:19|20)\d\d)$/, (year, path) => browsePage('movie', { year }, path)],
  [/^\/year\/((?:19|20)\d\d)$/, (year, path) => browsePage('tv', { year }, path)],
];

/** Everything to say about one address, or `null` when there is no such page. */
export async function describe(path) {
  if (personal.test(path)) return { title: 'سيريلات SerieLat', description: '', path, heading: 'سيريلات', body: [], noindex: true };
  const words = pageSeo(path, 'ar');
  if (words) {
    const content = path.startsWith('/lists/') ? await listPage(path.slice(7)) : await fixed[path]?.();
    return { ...words, path, heading: words.title, body: [], intro: words.description, ...content };
  }
  for (const [pattern, make] of routes) {
    const match = path.match(pattern);
    if (match) return make(match[1], path);
  }
  return null;
}

export function fill(html, page) {
  const url = SITE + page.path;
  const set = (attr, name, value) => {
    html = html.replace(new RegExp(`(<meta ${attr}="${name}" content=")[^"]*`), (_, start) => start + escapeHtml(value));
  };
  // "<" must not be able to close the script early
  const data = (page.data || []).map(d => `\n    <script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`).join('');
  const brand = /SerieLat/.test(page.title) ? page.title : `${page.title} | سيريلات`;
  const head = `<title>${escapeHtml(brand)}</title>
    ${page.noindex ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${escapeHtml(url)}" />`}
    <meta property="og:url" content="${escapeHtml(url)}" />${data}`;
  html = html.replace('<html lang="en"', '<html lang="ar" dir="rtl"').replace(/<title>[^<]*<\/title>/, () => head);
  if (page.description) {
    set('name', 'description', page.description);
    set('property', 'og:description', page.description);
  }
  set('property', 'og:title', page.shareTitle || page.title);
  if (page.type) set('property', 'og:type', page.type);
  if (page.image) {
    set('property', 'og:image', page.image);
    set('property', 'og:image:width', page.size[0]);
    set('property', 'og:image:height', page.size[1]);
  }
  const content = `${mainLinks}<main><h1>${escapeHtml(page.heading)}</h1>${page.intro ? `<p>${escapeHtml(page.intro)}</p>` : ''}${page.body.filter(Boolean).join('')}</main>`;
  return html.replace('<div id="root"></div>', () => `<div id="root">${content}</div>`);
}

const missing = path => ({ title: 'الصفحة غير موجودة', description: '', path, heading: 'الصفحة غير موجودة', body: [], noindex: true });

export default async function handler(req, res) {
  const asked = [req.query.path].flat()[0] || '';
  const path = `/${asked}`.replace(/^\/+/, '/').replace(/(.)\/+$/, '$1');
  if (Object.hasOwn(moved, path)) return res.redirect(308, moved[path]);

  const shell = await fetch(`https://${req.headers.host}/app.html`);
  let html = await shell.text();
  let status = 200;
  try {
    const page = await describe(path);
    if (!page) status = 404;
    html = fill(html, page || missing(path));
    res.setHeader('Cache-Control', `public, max-age=0, s-maxage=${page ? 86400 : 3600}`);
  } catch (err) {
    // The ordinary page is still a working answer
    console.error('Preview failed:', path, err.message);
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(status).send(html);
}
