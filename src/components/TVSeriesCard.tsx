import { TVSeries } from '../types';
import { toItem } from '../lib/tmdb';
import { PosterCard } from './PosterCard';

export function TVSeriesCard({ series }: { series: TVSeries }) {
  return <PosterCard item={toItem(series, 'tv')} />;
}
