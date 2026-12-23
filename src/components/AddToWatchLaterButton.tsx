import { t } from '../lib/i18n';
import { useState } from 'react';
import { Clock, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWatchLater } from '../context/WatchLaterContext';
import { AddToWatchLaterPayload } from '../api/watchLaterService';

interface AddToWatchLaterButtonProps {
  itemId: string;
  title: string;
  poster: string;
  mediaType: 'tv' | 'movie';
  overview?: string;
  rating?: number;
  releaseDate?: string;
  variant?: 'default' | 'icon';
  className?: string;
}

export const AddToWatchLaterButton = ({
  itemId,
  title,
  poster,
  mediaType,
  overview,
  rating,
  releaseDate,
  variant = 'default',
  className = ''
}: AddToWatchLaterButtonProps) => {
  const { isAuthenticated } = useAuth();
  const { isInWatchLater, addToWatchLater, removeFromWatchLater } = useWatchLater();
  const [loading, setLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const inWatchLater = isInWatchLater(itemId);

  const showToastMessage = (message: string) => {
    setToastMessage(message);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      showToastMessage(t('Please log in to use Watch Later'));
      return;
    }

    setLoading(true);

    try {
      if (inWatchLater) {
        await removeFromWatchLater(itemId);
        showToastMessage(t('Removed from Watch Later'));
      } else {
        const item: AddToWatchLaterPayload = {
          itemId,
          title,
          poster,
          mediaType,
          overview,
          rating,
          releaseDate
        };
        await addToWatchLater(item);
        showToastMessage(t('Added to Watch Later'));
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'An error occurred';
      showToastMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (variant === 'icon') {
    return (
      <>
        <button
          onClick={handleClick}
          disabled={loading}
          className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
            inWatchLater ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-white text-gray-900 hover:bg-gray-200'
          } disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
          aria-pressed={inWatchLater}
          title={inWatchLater ? t('Added to Watch Later') : t('Add to Watch Later')}
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
          ) : inWatchLater ? (
            <Check size={20} />
          ) : (
            <Clock size={20} />
          )}
        </button>

        {showToast && (
          <div className="fixed bottom-20 start-4 lg:bottom-4 bg-gray-900 text-white px-6 py-3 rounded-lg z-50 animate-fade-in">
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <button
        onClick={handleClick}
        disabled={loading}
        className={`btn-glass ${className}`}
      >
        {loading ? (
          <>
            <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
            <span>{t('Loading...')}</span>
          </>
        ) : inWatchLater ? (
          <>
            <Check size={20} />
            <span>{t('Added to Watch Later')}</span>
          </>
        ) : (
          <>
            <Clock size={20} />
            <span>{t('Watch Later')}</span>
          </>
        )}
      </button>

      {showToast && (
        <div className="fixed bottom-20 start-4 lg:bottom-4 bg-gray-900 text-white px-6 py-3 rounded-lg z-50 animate-fade-in">
          {toastMessage}
        </div>
      )}
    </>
  );
};
