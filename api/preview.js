/**
 * The app fills its pages in the browser, so WhatsApp, X and Google would see
 * the same title and picture on every link. vercel.json sends only those
 * readers here: they get the normal page with this title's own details in it.
 */
const TMDB = 'https://api.themoviedb.org/3';
const KEY = process.env.TMDB_API_KEY || 'be6a15cd5e66f9474ea44c6f4bdf41bd';
const KINDS = { movie: 'movie', series: 'tv', person: 'person' };

const escapeHtml = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const shorten = text => (text.length > 200 ? `${text.slice(0, 200).replace(/\s+\S*$/, '')}…` : text);

async function details(kind, id, lang) {
  const res = await fetch(`${TMDB}/${KINDS[kind]}/${id}?api_key=${KEY}&language=${lang}`, { signal: AbortSignal.timeout(4000) });
  if (!res.ok) throw new Error(`TMDB ${res.status}`);
  return res.json();
}

export async function describe(kind, id) {
  let d = await details(kind, id, 'ar-SA');
  // Less known titles often have no Arabic text
  if (!(d.overview || d.biography)) d = { ...(await details(kind, id, 'en-US')), ...(d.title || d.name ? { title: d.title, name: d.name } : {}) };
  const original = d.original_title || d.original_name;
  const name = d.title || d.name;
  const year = (d.release_date || d.first_air_date || '').slice(0, 4);
  const full = original && original !== name && /^[\x20-\u024f]+$/.test(original) ? `${name} | ${original}` : name;
  const rating = d.vote_count > 20 ? `★ ${d.vote_average.toFixed(1)}` : '';
  const genres = (d.genres || []).slice(0, 3).map(g => g.name).join('، ');
  const image = d.backdrop_path || d.poster_path || d.profile_path;
  return {
    title: year ? `${full} (${year})` : full,
    description: [[rating, genres].filter(Boolean).join(' '), shorten(d.overview || d.biography || '')].filter(Boolean).join('\n'),
    image: image && `https://image.tmdb.org/t/p/${d.backdrop_path ? 'w780' : 'w500'}${image}`,
    size: d.backdrop_path ? [780, 439] : [500, 750],
    type: { movie: 'video.movie', series: 'video.tv_show', person: 'profile' }[kind],
  };
}

export function fill(html, page, url) {
  const set = (attr, name, value) => {
    html = html.replace(new RegExp(`(<meta ${attr}="${name}" content=")[^"]*`), (_, start) => start + escapeHtml(value));
  };
  const head = `<title>${escapeHtml(page.title)} | SerieLat</title>
    <link rel="canonical" href="${escapeHtml(url)}" />
    <meta property="og:url" content="${escapeHtml(url)}" />`;
  html = html.replace(/<title>[^<]*<\/title>/, () => head);
  set('name', 'description', page.description);
  set('property', 'og:title', page.title);
  set('property', 'og:description', page.description);
  set('property', 'og:type', page.type);
  if (page.image) {
    set('property', 'og:image', page.image);
    set('property', 'og:image:width', page.size[0]);
    set('property', 'og:image:height', page.size[1]);
  }
  return html;
}

export default async function handler(req, res) {
  const site = `https://${req.headers.host}`;
  const { kind, id } = req.query;
  const shell = await fetch(`${site}/index.html`);
  let html = await shell.text();
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (KINDS[kind] && /^\d{1,9}$/.test(id)) {
    try {
      html = fill(html, await describe(kind, id), `${site}/${kind}/${id}`);
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400');
    } catch (err) {
      // The ordinary page is still a working answer
      console.error('Preview failed:', err.message);
    }
  }
  res.status(200).send(html);
}
