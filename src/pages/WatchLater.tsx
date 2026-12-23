import { useTitle } from '../lib/hooks';
import { t } from '../lib/i18n';
import { Link } from 'react-router-dom';
import { Clock, Star, Calendar, Trash2, Film, Tv } from 'lucide-react';
import { useWatchLater } from '../context/WatchLaterContext';
import { useState } from 'react';

export const WatchLater = () => {
  useTitle(t('Watch Later'));
  const { watchLaterItems, loading, removeFromWatchLater } = useWatchLater();
  const [removingId, setRemovingId] = useState<string | null>(null);

  // Separate movies and TV shows
  const movies = watchLaterItems.filter(item => item.mediaType === 'movie');
  const tvShows = watchLaterItems.filter(item => item.mediaType === 'tv');

  const handleRemove = async (itemId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setRemovingId(itemId);
    try {
      await removeFromWatchLater(itemId);
    } catch (error) {
      console.error('Error removing item:', error);
    } finally {
      setRemovingId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  if (watchLaterItems.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Clock size={64} className="text-gray-400 dark:text-gray-600 mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          {t('No Items in Watch Later')}
        </h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6 text-center max-w-md">
          {t('Save movies and TV series to watch later and keep track of what you want to see!')}
        </p>
        <Link
          to="/"
          className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-300"
        >
          {t('Browse Content')}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Clock size={32} className="text-red-600" />
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            {t('Watch Later')}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {watchLaterItems.length} {t('total items (')}{movies.length} {t('movies,')} {tvShows.length} {t('shows)')}
          </p>
        </div>
      </div>

      {/* Movies Section */}
      {movies.length > 0 && (
        <div className="space-y-6">
          {/* Movies Header */}
          <div className="flex items-center gap-3">
            <Film size={28} className="text-red-600" />
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {t('Movies to Watch')}
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                {movies.length} {movies.length === 1 ? t('movie') : t('movies')}
              </p>
            </div>
          </div>

          {/* Movies Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
            {movies.map((item) => (
              <div
                key={item.id}
                className="group relative bg-white dark:bg-gray-800 rounded-lg overflow-hidden transition-all duration-300 transform hover:-translate-y-2"
              >
                <Link 
                  to={`/movie/${item.itemId}`} 
                  className="block"
                >
                  {/* Poster */}
                  <div className="relative aspect-[2/3] overflow-hidden">
                    {item.poster ? (
                      <img
                        src={`https://image.tmdb.org/t/p/w500${item.poster}`}
                        alt={item.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-300 dark:bg-gray-700 flex items-center justify-center">
                        <Clock size={48} className="text-gray-400" />
                      </div>
                    )}

                    {/* Remove Button Overlay */}
                    <div className="absolute top-2 end-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <button
                        onClick={(e) => handleRemove(item.itemId, e)}
                        disabled={removingId === item.itemId}
                        className="p-2 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed "
                        title={t('Remove from Watch Later')}
                      >
                        {removingId === item.itemId ? (
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Trash2 size={20} />
                        )}
                      </button>
                    </div>

                    {/* Rating Badge */}
                    {item.rating && (
                      <div className="absolute top-2 start-2 bg-black/80 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center gap-1">
                        <Star size={14} className="text-yellow-400 fill-current" />
                        <span className="text-white text-sm font-semibold">
                          {item.rating.toFixed(1)}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="p-3">
                    <h3 className="font-semibold text-gray-900 dark:text-white line-clamp-2 mb-1 text-sm">
                      {item.title}
                    </h3>
                    {item.releaseDate && (
                      <div className="flex items-center gap-1 text-gray-600 dark:text-gray-400 text-xs">
                        <Calendar size={12} />
                        <span>{item.releaseDate.split('-')[0]}</span>
                      </div>
                    )}
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TV Shows Section */}
      {tvShows.length > 0 && (
        <div className="space-y-6">
          {/* TV Shows Header */}
          <div className="flex items-center gap-3">
            <Tv size={28} className="text-red-600" />
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {t('TV Shows to Watch')}
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                {tvShows.length} {tvShows.length === 1 ? t('show') : t('shows')}
              </p>
            </div>
          </div>

          {/* TV Shows Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
            {tvShows.map((item) => (
              <div
                key={item.id}
                className="group relative bg-white dark:bg-gray-800 rounded-lg overflow-hidden transition-all duration-300 transform hover:-translate-y-2"
              >
                <Link 
                  to={`/series/${item.itemId}`} 
                  className="block"
                >
                  {/* Poster */}
                  <div className="relative aspect-[2/3] overflow-hidden">
                    {item.poster ? (
                      <img
                        src={`https://image.tmdb.org/t/p/w500${item.poster}`}
                        alt={item.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-300 dark:bg-gray-700 flex items-center justify-center">
                        <Clock size={48} className="text-gray-400" />
                      </div>
                    )}

                    {/* Remove Button Overlay */}
                    <div className="absolute top-2 end-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <button
                        onClick={(e) => handleRemove(item.itemId, e)}
                        disabled={removingId === item.itemId}
                        className="p-2 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed "
                        title={t('Remove from Watch Later')}
                      >
                        {removingId === item.itemId ? (
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Trash2 size={20} />
                        )}
                      </button>
                    </div>

                    {/* Rating Badge */}
                    {item.rating && (
                      <div className="absolute top-2 start-2 bg-black/80 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center gap-1">
                        <Star size={14} className="text-yellow-400 fill-current" />
                        <span className="text-white text-sm font-semibold">
                          {item.rating.toFixed(1)}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="p-3">
                    <h3 className="font-semibold text-gray-900 dark:text-white line-clamp-2 mb-1 text-sm">
                      {item.title}
                    </h3>
                    {item.releaseDate && (
                      <div className="flex items-center gap-1 text-gray-600 dark:text-gray-400 text-xs">
                        <Calendar size={12} />
                        <span>{item.releaseDate.split('-')[0]}</span>
                      </div>
                    )}
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
