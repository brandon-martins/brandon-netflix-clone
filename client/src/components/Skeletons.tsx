const pulse = 'motion-safe:animate-pulse bg-surface-raised';

/** A pulsing placeholder shaped like a title card. */
export function CardSkeleton() {
  return <div className={`aspect-[2/3] w-36 shrink-0 rounded sm:w-44 md:w-48 ${pulse}`} />;
}

/** A row of card placeholders shown while a row loads. */
export function RowSkeleton({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-label={`Loading ${label}`}
      aria-busy="true"
      className="flex gap-2 overflow-hidden px-4 py-3 sm:px-6"
    >
      {Array.from({ length: 8 }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

/** A placeholder shaped like the hero banner. */
export function BannerSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading featured title"
      aria-busy="true"
      className={`h-[60vh] min-h-[360px] w-full md:h-[75vh] ${pulse}`}
    />
  );
}
