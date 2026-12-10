import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Play, X } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { ApiError } from '../api/client';
import type { MediaType } from '../api/types';
import { useTitleDetails } from '../hooks/useTitleDetails';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { imageSrcSet, imageUrl, placeholderGradient } from '../lib/images';
import type { DetailsLinkState } from '../lib/ui';
import ErrorState from './ErrorState';
import MyListButton from './MyListButton';

const BACKDROP_SIZES = [
  ['w780', 780],
  ['w1280', 1280],
] as const;

const parseType = (v: string | undefined): MediaType | null =>
  v === 'movie' || v === 'tv' ? v : null;
const parseId = (v: string | undefined) => (/^[1-9]\d{0,9}$/.test(v ?? '') ? Number(v) : null);
const isYouTubeKey = (v: string) => /^[\w-]{6,20}$/.test(v);

function formatRuntime(minutes: number | null) {
  if (!minutes) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

/**
 * The title details view. It is a native <dialog> opened with showModal(), so the browser provides
 * the focus trap, the Escape key, hiding the page behind it from assistive technology, and
 * returning focus to the card that opened it.
 */
export default function TitleModal() {
  const params = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as DetailsLinkState | null;

  const type = parseType(params.type);
  const id = parseId(params.id);
  const { data: title, isPending, isError, error, refetch } = useTitleDetails(type, id);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [playing, setPlaying] = useState(Boolean(state?.autoplay));

  useDocumentTitle(title ? `${title.title} · Nightreel` : 'Title details · Nightreel');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden'; // stop the page behind from scrolling
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  function onClosed() {
    // Came from inside the app: go back to exactly where they were. Opened by link: go home.
    if (state?.backgroundLocation) navigate(-1);
    else navigate('/', { replace: true });
  }

  function onBackdropClick(e: MouseEvent<HTMLDialogElement>) {
    if (e.target === e.currentTarget) dialogRef.current?.close();
  }

  const notFound = !type || !id || (isError && error instanceof ApiError && error.status === 404);
  const backdrop = imageUrl(title?.backdropPath, 'w780');
  const meta = title
    ? [
        title.mediaType === 'tv' ? 'Series' : 'Movie',
        title.releaseYear,
        formatRuntime(title.runtimeMinutes),
        title.rating ? `★ ${title.rating}` : null,
      ].filter(Boolean)
    : [];

  return (
    <dialog
      ref={dialogRef}
      aria-label={title?.title ?? 'Title details'}
      onClose={onClosed}
      onClick={onBackdropClick}
      className="m-auto max-h-[92vh] w-[min(96vw,48rem)] overflow-y-auto overscroll-contain rounded-lg bg-surface-raised p-0 text-ink backdrop:bg-black/75"
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 rounded-full bg-black/70 p-2 hover:bg-black"
        >
          <X aria-hidden="true" size={20} />
        </button>

        {isPending && !notFound && (
          <div role="status" aria-label="Loading title details" aria-busy="true" className="p-4">
            <div className="aspect-video w-full bg-surface motion-safe:animate-pulse" />
            <div className="mt-4 h-6 w-1/2 bg-surface motion-safe:animate-pulse" />
            <div className="mt-3 h-16 w-full bg-surface motion-safe:animate-pulse" />
          </div>
        )}

        {notFound && (
          <div className="p-6 pt-14">
            <h2 className="text-xl font-bold">Title not found</h2>
            <p className="mt-2 text-ink-muted">
              We couldn’t find that title. It may have been removed.
            </p>
          </div>
        )}

        {isError && !notFound && (
          <div className="p-6 pt-14">
            <ErrorState message={error.message} onRetry={() => void refetch()} />
          </div>
        )}

        {title && (
          <>
            <div className="relative aspect-video w-full overflow-hidden bg-black">
              {playing && title.trailerKey && isYouTubeKey(title.trailerKey) ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${title.trailerKey}?autoplay=1&rel=0`}
                  title={`Trailer for ${title.title}`}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="absolute inset-0 h-full w-full border-0"
                />
              ) : (
                <>
                  <div
                    className="absolute inset-0"
                    style={{ background: placeholderGradient(title.id) }}
                    aria-hidden="true"
                  />
                  {backdrop && (
                    <img
                      src={backdrop}
                      srcSet={imageSrcSet(title.backdropPath, BACKDROP_SIZES)}
                      sizes="(min-width: 768px) 768px, 96vw"
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-surface-raised via-transparent to-transparent" />
                  {title.trailerKey && (
                    <button
                      type="button"
                      onClick={() => setPlaying(true)}
                      className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded bg-white px-5 py-2 font-semibold text-black hover:bg-white/80"
                    >
                      <Play aria-hidden="true" size={18} fill="currentColor" />
                      Watch trailer
                    </button>
                  )}
                </>
              )}
            </div>

            <div className="space-y-4 p-4 sm:p-6">
              <div>
                <h2 className="text-2xl font-bold sm:text-3xl">{title.title}</h2>
                <p className="mt-1 text-sm text-ink-muted">{meta.join(' · ')}</p>
                {title.tagline && (
                  <p className="mt-1 text-sm italic text-ink-muted">{title.tagline}</p>
                )}
              </div>

              {title.genres.length > 0 && (
                <ul aria-label="Genres" className="flex flex-wrap gap-2">
                  {title.genres.map((g) => (
                    <li key={g.id} className="rounded-full bg-white/10 px-3 py-1 text-xs">
                      {g.name}
                    </li>
                  ))}
                </ul>
              )}

              {title.overview && <p>{title.overview}</p>}

              {!title.trailerKey && (
                <p className="text-sm text-ink-muted">No trailer is available for this title.</p>
              )}

              <MyListButton title={title} />

              {title.cast.length > 0 && (
                <section aria-labelledby="cast-heading">
                  <h3
                    id="cast-heading"
                    className="text-sm font-semibold uppercase tracking-wide text-ink-muted"
                  >
                    Cast
                  </h3>
                  <ul className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                    {title.cast.slice(0, 6).map((c) => (
                      <li key={c.id}>
                        <span className="font-medium">{c.name}</span>
                        {c.character && <span className="text-ink-muted"> as {c.character}</span>}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
