const KEY = process.env.TMDB_API_KEY || 'be6a15cd5e66f9474ea44c6f4bdf41bd';

/** One TMDB request, tried again once when the connection drops. `null` when it does not exist. */
export async function tmdb(path, params = {}) {
  const url = `https://api.themoviedb.org/3${path}?${new URLSearchParams({ api_key: KEY, language: 'ar-SA', ...params })}`;
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`TMDB ${res.status}`);
      return await res.json();
    } catch (err) {
      if (attempt) throw err;
    }
  }
}
