import { Link, useLocation } from 'react-router';
import type { TitleSummary } from '../api/types';
import { imageSrcSet, imageUrl, placeholderGradient } from '../lib/images';
import type { DetailsLinkState } from '../lib/ui';

const POSTER_SIZES = [
  ['w185', 185],
  ['w342', 342],
  ['w500', 500],
] as const;

/** The fields a card needs, so a saved title (which has no overview) can use it too. */
type CardTitle = Pick<TitleSummary, 'id' | 'mediaType' | 'title' | 'posterPath'>;

/**
 * A poster card that links to a title, with a gradient fallback when there is no poster. A
 * `fluid` card fills its grid cell; otherwise it has a fixed width for use in a scrolling row.
 */
export default function TitleCard({ title, fluid = false }: { title: CardTitle; fluid?: boolean }) {
  const location = useLocation();
  const src = imageUrl(title.posterPath, 'w342');
  // Remember where the card is, so the details dialog can open over this page and close back to it.
  const state: DetailsLinkState = { backgroundLocation: location };

  return (
    <Link
      to={`/title/${title.mediaType}/${title.id}`}
      state={state}
      aria-label={title.title}
      className={`relative block aspect-[2/3] snap-start overflow-hidden rounded bg-surface-raised motion-safe:transition-transform motion-safe:duration-200 hover:z-10 hover:scale-105 focus-visible:z-10 focus-visible:scale-105 ${
        fluid ? 'w-full' : 'w-36 shrink-0 sm:w-44 md:w-48'
      }`}
    >
      {src ? (
        <img
          src={src}
          srcSet={imageSrcSet(title.posterPath, POSTER_SIZES)}
          sizes="(min-width: 768px) 192px, (min-width: 640px) 176px, 144px"
          alt=""
          loading="lazy"
          decoding="async"
          width={342}
          height={513}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className="flex h-full w-full items-end p-3"
          style={{ background: placeholderGradient(title.id) }}
        >
          <span className="text-sm font-semibold leading-tight">{title.title}</span>
        </div>
      )}
    </Link>
  );
}
