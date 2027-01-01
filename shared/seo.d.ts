type Lang = 'ar' | 'en';
type Kind = 'movie' | 'tv';
export interface TitleList {
  slug: string;
  type: Kind;
  service?: string;
  group: Record<Lang, string>;
  short?: Record<Lang, string>;
  ar: [string, string];
  en: [string, string];
  params: Record<string, string | number>;
}
export const SITE: string;
export const lists: TitleList[];
export const staticPaths: string[];
export function findList(slug: string): TitleList | undefined;
export function relatedLists(list: TitleList): TitleList[];
export function pageSeo(path: string, lang: Lang): { title: string; description: string } | null;
export function titleSeo(type: Kind, title: string, original: string | undefined, year: string, lang: Lang): string;
export function personSeo(name: string, lang: Lang): string;
export function browseSeo(type: Kind, filters: { genre?: string; year?: string }, lang: Lang): string;
