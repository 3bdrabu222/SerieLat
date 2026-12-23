import { Movie } from '../types';
import { toItem } from '../lib/tmdb';
import { PosterCard } from './PosterCard';

export function MovieCard({ movie }: { movie: Omit<Movie, 'genres'> }) {
  return <PosterCard item={toItem(movie, 'movie')} />;
}
