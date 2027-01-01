const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const tmdbKey = () => process.env.TMDB_API_KEY || 'be6a15cd5e66f9474ea44c6f4bdf41bd';

// "latest" aliases keep working when Google retires a version, which is what
// silently broke the assistant before. The pinned model is the backup.
const models = () => [process.env.GEMINI_MODEL || 'gemini-flash-lite-latest', 'gemini-3.5-flash-lite'];

/** Pages the assistant may open. Anything else it returns is ignored. */
const PAGES = [
  '/discover/movies', '/discover/tv', '/genres/movies', '/genres/tv', '/years/movies', '/years/tv',
  '/best-movies', '/best-tv', '/popular-people', '/tonight', '/my-shows', '/guess', '/release-calendar',
  '/latest-trailers', '/whats-on-tv', '/born-today', '/top-box-office', '/trending',
];

const SYSTEM = `You are SerieLat AI, the film and TV assistant of the SerieLat website. SerieLat helps people find what to watch and where; it does not stream anything itself.
- Be warm and concise: 1-4 complete sentences of plain text, no markdown. "message" must read well on its own, so name the titles in it.
- Put every title or person you recommend or discuss in "titles" (at most 5), using the original or English name, so the site can show a card for each.
- "page" moves the user away from the chat. Set it only when they explicitly ask to open or go to a section of the site. Recommendations and questions always leave it empty.
- "suggestions": up to 3 short follow-ups the user could tap next, in the same language.
- If you are not sure of a fact, say so. Steer unrelated topics back to films and TV.`;

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    message: { type: 'STRING' },
    titles: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          type: { type: 'STRING', enum: ['movie', 'tv', 'person'] },
          year: { type: 'STRING' },
        },
        required: ['name', 'type'],
      },
    },
    page: { type: 'STRING', description: `Empty, or one of: ${PAGES.join(' ')}` },
    suggestions: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: ['message', 'titles', 'suggestions'],
};

const TEXT = {
  en: {
    found: 'The assistant is busy right now, but here is what I found:',
    popular: 'The assistant is busy right now, but these are popular at the moment:',
    suggestions: ['Recommend a movie', 'Recommend a TV show'],
  },
  ar: {
    found: 'المساعد مشغول الآن، لكن هذا ما وجدته:',
    popular: 'المساعد مشغول الآن، لكن هذه أعمال رائجة حالياً:',
    suggestions: ['رشّح لي فيلماً', 'رشّح لي مسلسلاً'],
  },
};

async function tmdb(path, params, lang) {
  const query = new URLSearchParams({ api_key: tmdbKey(), language: lang === 'ar' ? 'ar-SA' : 'en-US', ...params });
  const res = await fetch(`${TMDB_BASE_URL}${path}?${query}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`TMDB ${res.status}`);
  return (await res.json()).results || [];
}

const card = (item, type) => {
  const image = item.poster_path || item.profile_path;
  return {
    id: item.id,
    title: item.title || item.name,
    type,
    image: image ? `https://image.tmdb.org/t/p/w185${image}` : null,
    rating: item.vote_average ? item.vote_average.toFixed(1) : undefined,
    year: (item.release_date || item.first_air_date || '').slice(0, 4) || undefined,
    department: item.known_for_department,
  };
};

async function findTitle({ name, type, year }, lang) {
  if (!name || !['movie', 'tv', 'person'].includes(type)) return null;
  const results = await tmdb(`/search/${type}`, { query: name }, lang).catch(() => []);
  const match = (year && results.find(r => (r.release_date || r.first_air_date || '').startsWith(year))) || results[0];
  return match ? card(match, type) : null;
}

async function askGemini(message, history, lang) {
  const contents = history.slice(-10)
    .filter(m => typeof m?.content === 'string' && m.content)
    .map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content.slice(0, 1000) }] }));
  while (contents[0]?.role === 'model') contents.shift(); // a conversation has to open with the user
  contents.push({ role: 'user', parts: [{ text: message }] });

  let failure;
  for (const model of models()) {
    try {
      const res = await fetch(`${GEMINI_BASE_URL}/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY || '' },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: `${SYSTEM}\n- Write "message" and "suggestions" in the language of the user's last message. If that is unclear, use ${lang === 'ar' ? 'Arabic' : 'English'}.` }] },
          contents,
          generationConfig: { temperature: 0.6, responseMimeType: 'application/json', responseSchema: SCHEMA, maxOutputTokens: 2048 },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(`${model}: ${res.status} ${data.error?.message || ''}`);
      const text = (data.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
      const reply = JSON.parse(text);
      if (!reply.message) throw new Error(`${model}: empty reply`);
      return reply;
    } catch (err) {
      failure = err;
      console.error('Gemini error:', err.message);
    }
  }
  throw failure;
}

/** Keeps the chat useful when the AI is down or out of quota: search, then popular titles. */
async function withoutAI(message, lang) {
  const found = (await tmdb('/search/multi', { query: message }, lang)).filter(r => r.poster_path || r.profile_path);
  const wantsTv = /\btv\b|show|series|مسلسل/i.test(message);
  const items = found.length ? found : await tmdb(wantsTv ? '/tv/popular' : '/movie/popular', {}, lang);
  return {
    message: found.length ? TEXT[lang].found : TEXT[lang].popular,
    mediaResults: items.slice(0, 4).map(r => card(r, r.media_type || (wantsTv ? 'tv' : 'movie'))),
    suggestions: TEXT[lang].suggestions,
  };
}

export async function answer(message, history, lang) {
  let reply;
  try {
    reply = await askGemini(message, history, lang);
  } catch {
    return withoutAI(message, lang);
  }
  const cards = await Promise.all((reply.titles || []).slice(0, 5).map(title => findTitle(title, lang)));
  return {
    message: reply.message,
    mediaResults: cards.filter((c, i) => c && cards.findIndex(o => o?.id === c.id && o.type === c.type) === i),
    navigation: PAGES.includes(reply.page) ? reply.page : undefined,
    suggestions: (reply.suggestions || []).slice(0, 3),
  };
}
