import { image } from '../lib/tmdb';
import { regionStore } from '../lib/store';
import { DATE_LOCALE, isArabic, t } from '../lib/i18n';

const REGIONS = ['SA', 'AE', 'EG', 'KW', 'QA', 'BH', 'OM', 'JO', 'LB', 'IQ', 'YE', 'PS', 'MA', 'DZ', 'TN', 'LY', 'TR', 'US', 'GB', 'CA', 'DE', 'FR', 'IN', 'AU'];

function defaultRegion() {
  const fromLocale = navigator.language.split('-')[1]?.toUpperCase();
  if (!fromLocale || !REGIONS.includes(fromLocale)) return 'SA';
  // An Arabic reader on an English (US) browser is rarely in the US.
  return isArabic && !navigator.language.startsWith('ar') ? 'SA' : fromLocale;
}

export function useRegion() {
  return regionStore.use() || defaultRegion();
}

interface Provider { provider_id: number; provider_name: string; logo_path: string }
type RegionProviders = { link: string } & Partial<Record<'flatrate' | 'free' | 'ads' | 'rent' | 'buy', Provider[]>>;

export function WhereToWatch({ results }: { results: Record<string, RegionProviders> }) {
  const region = useRegion();
  const names = new Intl.DisplayNames([DATE_LOCALE], { type: 'region' });
  const here = results[region];
  const included = [...(here?.flatrate ?? []), ...(here?.free ?? []), ...(here?.ads ?? [])];
  const paid = [...(here?.rent ?? []), ...(here?.buy ?? [])];
  const unique = (list: Provider[]) => [...new Map(list.map(p => [p.provider_id, p])).values()];

  const group = (label: string, providers: Provider[]) => providers.length > 0 && (
    <div>
      <h3 className="muted mb-2 text-sm">{label}</h3>
      <ul className="flex flex-wrap gap-3">
        {unique(providers).map(p => (
          <li key={p.provider_id}>
            <a href={here.link} target="_blank" rel="noopener noreferrer" title={p.provider_name} className="block w-16 text-center">
              <img src={image(p.logo_path, 'w92')} alt="" className="mx-auto h-14 w-14 rounded-lg" />
              <span className="mt-1.5 line-clamp-2 block text-xs leading-tight">{p.provider_name}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <section className="panel space-y-5 p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl">{t('Where to watch')}</h2>
        <select value={region} onChange={e => regionStore.set(e.target.value)} aria-label={t('Country')} className="field max-w-36">
          {REGIONS.map(code => <option key={code} value={code}>{names.of(code)}</option>)}
        </select>
      </div>
      {group(t('Included or free'), included)}
      {group(t('Rent or buy'), paid)}
      {!included.length && !paid.length && <p className="muted text-sm">{t('Not listed on any service in {country} right now. Try another country.', { country: names.of(region) ?? region })}</p>}
      <p className="muted text-xs">{t('Availability data by JustWatch.')}</p>
    </section>
  );
}
