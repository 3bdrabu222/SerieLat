import { t } from '../lib/i18n';
import { useState } from 'react';
import { Heart } from 'lucide-react';
import { useFavorites } from '../context/FavoritesContext';
import { useAuth } from '../context/AuthContext';

interface AddToFavoriteButtonProps {
  movieId: string;
  movieTitle: string;
  moviePoster?: string;
  movieOverview?: string;
  movieRating?: number;
  movieReleaseDate?: string;
  movieType?: string;
  variant?: 'icon' | 'button';
  className?: string;
}

export const AddToFavoriteButton = ({
  movieId,
  movieTitle,
  moviePoster,
  movieOverview,
  movieRating,
  movieReleaseDate,
  movieType = 'tv',
  variant = 'button',
  className = ''
}: AddToFavoriteButtonProps) => {
  const { isAuthenticated } = useAuth();
  const { isFavorite, addToFavorites, removeFromFavorites } = useFavorites();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const favorite = isFavorite(movieId);

  const handleToggleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      setError(t('Please login to add favorites'));
      setTimeout(() => setError(''), 3000);
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      if (favorite) {
        await removeFromFavorites(movieId);
      } else {
        await addToFavorites({
          movieId,
          movieTitle,
          moviePoster,
          movieOverview,
          movieRating,
          movieReleaseDate,
          movieType
        });
      }
    } catch (err: any) {
      setError(err.message || t('Something went wrong'));
      setTimeout(() => setError(''), 3000);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAuthenticated) {
    return null; // Don't show button if not logged in
  }

  if (variant === 'icon') {
    return (
      <div className="relative">
        <button
          onClick={handleToggleFavorite}
          disabled={isLoading}
          className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
            favorite ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-white text-gray-900 hover:bg-gray-200'
          } disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
          title={favorite ? t('Remove from favorites') : t('Add to favorites')}
        >
          <Heart
            size={18}
            className={favorite ? 'fill-current' : ''}
          />
        </button>
        {error && (
          <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-red-600 text-white text-xs px-3 py-1 rounded whitespace-nowrap z-50">
            {error}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={handleToggleFavorite}
        disabled={isLoading}
        className={`btn-glass ${className}`}
      >
        <Heart
          size={20}
          className={favorite ? 'fill-current' : ''}
        />
        <span>
          {isLoading
            ? t('Loading...')
            : favorite
            ? t('Remove from Favorites')
            : t('Add to Favorites')}
        </span>
      </button>
      {error && (
        <div className="absolute top-full mt-2 start-0 bg-red-600 text-white text-sm px-3 py-2 rounded z-50">
          {error}
        </div>
      )}
    </div>
  );
};
