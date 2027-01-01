import ar from './ar.json';

const dictionary = ar as Record<string, string>;

// index.html sets <html lang> before first paint; this only reads it.
export const isArabic = document.documentElement.lang === 'ar';
export const LANG = isArabic ? 'ar' : 'en';
export const TMDB_LANG = isArabic ? 'ar-SA' : 'en-US';
/** Gregorian months with Latin digits, matching the numbers TMDB data uses. */
export const DATE_LOCALE = isArabic ? 'ar-EG-u-nu-latn' : 'en-US';

/** English source text is the key; missing translations fall back to it. */
export function t(text: string, vars?: Record<string, string | number>): string {
  const out = (isArabic && dictionary[text]) || text;
  return vars ? out.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')) : out;
}

/** Reloads so every request is made again in the new language. */
export function setLanguage(lang: 'ar' | 'en') {
  localStorage.setItem('language', lang);
  window.location.reload();
}

export function formatDate(date: string, options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' }) {
  // Date-only strings parse as UTC, so format in UTC to avoid slipping a day.
  return new Date(date).toLocaleDateString(DATE_LOCALE, { timeZone: 'UTC', ...options });
}

export function daysUntil(date: string) {
  const now = new Date();
  return Math.round((Date.parse(date) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
}

export function relativeDay(date: string) {
  const days = daysUntil(date);
  if (days === 0) return t('Today');
  if (days === 1) return t('Tomorrow');
  return new Intl.RelativeTimeFormat(DATE_LOCALE, { numeric: 'auto' }).format(
    Math.abs(days) < 14 ? days : Math.abs(days) < 60 ? Math.round(days / 7) : Math.round(days / 30),
    Math.abs(days) < 14 ? 'day' : Math.abs(days) < 60 ? 'week' : 'month',
  );
}

export function formatRuntime(minutes?: number | null) {
  if (!minutes) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && t('{n}h', { n: h }), m && t('{n}m', { n: m })].filter(Boolean).join(' ');
}
