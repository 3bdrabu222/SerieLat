import { Brain, Compass, Ghost, Heart, Laugh, LucideIcon, Users, Zap, CloudRain } from 'lucide-react';
import { t } from './i18n';

export interface Mood {
  id: string;
  label: string;
  icon: LucideIcon;
  movie: { with_genres?: string; without_genres?: string };
  tv: { with_genres?: string; with_keywords?: string; without_genres?: string };
}

// TV has no horror or romance genre on TMDB, so those moods use keywords.
export const moods: Mood[] = [
  { id: 'laugh', label: t('Make me laugh'), icon: Laugh, movie: { with_genres: '35' }, tv: { with_genres: '35', without_genres: '10767' } },
  { id: 'thrill', label: t('Edge of my seat'), icon: Zap, movie: { with_genres: '53|28' }, tv: { with_genres: '80|10759', without_genres: '16' } },
  { id: 'cry', label: t('A good cry'), icon: CloudRain, movie: { with_genres: '18', without_genres: '35,28,27' }, tv: { with_genres: '18', without_genres: '35,10759,10765' } },
  { id: 'scare', label: t('Scare me'), icon: Ghost, movie: { with_genres: '27' }, tv: { with_keywords: '315058' } },
  { id: 'think', label: t('Make me think'), icon: Brain, movie: { with_genres: '878|9648' }, tv: { with_genres: '10765|9648', without_genres: '16' } },
  { id: 'love', label: t('A love story'), icon: Heart, movie: { with_genres: '10749' }, tv: { with_keywords: '9840' } },
  { id: 'family', label: t('With the family'), icon: Users, movie: { with_genres: '10751' }, tv: { with_genres: '10751|10762' } },
  { id: 'escape', label: t('Take me far away'), icon: Compass, movie: { with_genres: '12|14' }, tv: { with_genres: '10765|10759' } },
];
