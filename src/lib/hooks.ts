import { useEffect, useState } from 'react';
import { pageSeo } from '../../shared/seo.js';
import { LANG } from './i18n';

/** Runs an async loader when deps change; ignores results that arrive too late. */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data?: T; loading: boolean; error: boolean }>({ loading: true, error: false });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setState(s => ({ data: s.data, loading: true, error: false }));
    load().then(
      data => active && setState({ data, loading: false, error: false }),
      err => {
        console.error(err);
        if (active) setState({ loading: false, error: true });
      },
    );
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);
  return { ...state, retry: () => setAttempt(a => a + 1) };
}

/** Pages people search for have a fuller name in shared/seo.js, which wins over `title`. */
export function useTitle(title?: string) {
  useEffect(() => {
    const full = pageSeo(window.location.pathname, LANG)?.title ?? title;
    const brand = LANG === 'ar' ? 'سيريلات' : 'SerieLat';
    document.title = !full ? brand : full.includes('SerieLat') ? full : `${full} | ${brand}`;
  }, [title]);
}
