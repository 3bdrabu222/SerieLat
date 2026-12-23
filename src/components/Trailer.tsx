import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { findTrailer, MediaType } from '../lib/tmdb';
import { t } from '../lib/i18n';

interface TrailerRequest {
  title: string;
  /** Pass a known YouTube key, or a title to look one up for. */
  videoKey?: string;
  media?: { id: number; type: MediaType };
}

const TrailerContext = createContext<(request: TrailerRequest) => void>(() => {});
export const useTrailer = () => useContext(TrailerContext);

export function TrailerProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<TrailerRequest | null>(null);
  const [videoKey, setVideoKey] = useState<string | null | undefined>();
  const dialog = useRef<HTMLDialogElement>(null);

  const open = useCallback((next: TrailerRequest) => {
    setVideoKey(next.videoKey);
    setRequest(next);
  }, []);

  useEffect(() => {
    if (!request) return;
    // <dialog> gives us focus trapping, Escape and the backdrop for free.
    dialog.current?.showModal();
    if (request.videoKey || !request.media) return;
    let active = true;
    findTrailer(request.media.type, request.media.id).then(
      key => active && setVideoKey(key),
      () => active && setVideoKey(null),
    );
    return () => { active = false; };
  }, [request]);

  return (
    <TrailerContext.Provider value={open}>
      {children}
      {request && (
        <dialog
          ref={dialog}
          onClose={() => setRequest(null)}
          onClick={e => e.target === dialog.current && dialog.current?.close()}
          aria-label={t('Trailer: {title}', { title: request.title })}
          className="m-auto w-full max-w-5xl bg-transparent p-4 text-white backdrop:bg-black/90"
        >
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl line-clamp-1">{request.title}</h2>
            <button onClick={() => dialog.current?.close()} className="btn-glass w-12 px-0" aria-label={t('Close')}>
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-black">
            {videoKey ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${videoKey}?autoplay=1&rel=0`}
                title={request.title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="h-full w-full"
              />
            ) : videoKey === null ? (
              <p className="text-gray-300">{t('No trailer is available for this title yet.')}</p>
            ) : (
              <Loader2 className="h-10 w-10 animate-spin text-red-500" />
            )}
          </div>
        </dialog>
      )}
    </TrailerContext.Provider>
  );
}
