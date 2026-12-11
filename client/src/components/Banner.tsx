import { Link, useLocation } from 'react-router';
import { Play } from 'lucide-react';
import { useFeatured } from '../hooks/useFeatured';
import { imageSrcSet, imageUrl, placeholderGradient } from '../lib/images';
import type { DetailsLinkState } from '../lib/ui';
import ErrorState from './ErrorState';
import MyListButton from './MyListButton';
import { BannerSkeleton } from './Skeletons';

const BACKDROP_SIZES = [
  ['w780', 780],
  ['w1280', 1280],
] as const;

/** The hero banner showing a random featured title. */
export default function Banner() {
  const { data: title, isPending, isError, error, refetch } = useFeatured();
  const location = useLocation();

  if (isPending) return <BannerSkeleton />;

  if (isError) {
    return (
      // The home page pulls the rows up by 3rem (5rem from md), so keep that much space below.
      <div className="gutter-x pb-12 pt-28 md:pb-20">
        <ErrorState message={error.message} onRetry={() => void refetch()} />
      </div>
    );
  }

  const backdrop = imageUrl(title.backdropPath, 'w1280');
  const meta = [
    title.mediaType === 'tv' ? 'Series' : 'Movie',
    title.releaseYear,
    title.rating ? `★ ${title.rating}` : null,
  ].filter(Boolean);

  return (
    <section
      aria-label="Featured title"
      className="relative flex h-[60vh] min-h-[360px] items-end overflow-hidden md:h-[75vh]"
    >
      <div
        className="absolute inset-0"
        style={{ background: placeholderGradient(title.id) }}
        aria-hidden="true"
      />
      {backdrop && (
        <img
          src={backdrop}
          srcSet={imageSrcSet(title.backdropPath, BACKDROP_SIZES)}
          sizes="100vw"
          alt=""
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-top"
        />
      )}
      {/* Scrims keep the text readable over any artwork, and blend into the page below. */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-surface to-transparent" />

      <div className="gutter-x relative z-10 w-full pb-16 md:pb-24">
        <div className="max-w-xl">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl">
            {title.title}
          </h1>
          <p className="mt-2 text-sm text-ink-muted">{meta.join(' · ')}</p>
          {title.overview && (
            <p className="mt-3 line-clamp-3 text-sm md:text-base">{title.overview}</p>
          )}
          <div className="mt-5 flex gap-3">
            <Link
              to={`/title/${title.mediaType}/${title.id}`}
              state={{ backgroundLocation: location, autoplay: true } satisfies DetailsLinkState}
              className="inline-flex items-center gap-2 rounded bg-white px-5 py-2 font-semibold text-black hover:bg-white/80"
            >
              <Play aria-hidden="true" size={18} fill="currentColor" />
              Play
            </Link>
            <MyListButton title={title} />
          </div>
        </div>
      </div>
    </section>
  );
}
