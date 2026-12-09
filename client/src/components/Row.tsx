import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useRow } from '../hooks/useRow';
import ErrorState from './ErrorState';
import { RowSkeleton } from './Skeletons';
import TitleCard from './TitleCard';

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

/** A titled, horizontally scrolling row of title cards with loading, empty and error states. */
export default function Row({ rowKey, label }: { rowKey: string; label: string }) {
  const { data, isPending, isError, error, refetch } = useRow(rowKey);
  const headingId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [canScroll, setCanScroll] = useState({ left: false, right: false });

  const heading = data?.label ?? label;

  const updateArrows = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setCanScroll((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);

  useEffect(() => {
    updateArrows();
    const el = listRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateArrows);
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateArrows, data]);

  function scrollByPage(direction: 1 | -1) {
    const el = listRef.current;
    el?.scrollBy?.({ left: direction * el.clientWidth * 0.8, behavior: scrollBehavior() });
  }

  function onKeyDown(e: KeyboardEvent<HTMLUListElement>) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const links = Array.from(e.currentTarget.querySelectorAll<HTMLAnchorElement>('a'));
    const current = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (current === -1) return;
    const next = links[current + (e.key === 'ArrowRight' ? 1 : -1)];
    if (!next) return;
    e.preventDefault();
    next.focus();
    next.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: scrollBehavior() });
  }

  return (
    <section aria-labelledby={headingId} className="group/row relative">
      <h2 id={headingId} className="px-4 text-lg font-semibold sm:px-6 md:text-xl">
        {heading}
      </h2>

      {isPending && <RowSkeleton label={heading} />}

      {isError && (
        <div className="px-4 py-3 sm:px-6">
          <ErrorState message={error.message} onRetry={() => void refetch()} />
        </div>
      )}

      {data && data.results.length === 0 && (
        <p className="px-4 py-6 text-sm text-ink-muted sm:px-6">Nothing to show here yet.</p>
      )}

      {data && data.results.length > 0 && (
        <div className="relative">
          <ul
            ref={listRef}
            onScroll={updateArrows}
            onKeyDown={onKeyDown}
            className="flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none] sm:scroll-px-6 sm:px-6 [&::-webkit-scrollbar]:hidden"
          >
            {data.results.map((title) => (
              <li key={`${title.mediaType}-${title.id}`} className="shrink-0">
                <TitleCard title={title} />
              </li>
            ))}
          </ul>

          {canScroll.left && (
            <button
              type="button"
              onClick={() => scrollByPage(-1)}
              aria-label={`Scroll ${heading} left`}
              className="absolute inset-y-3 left-0 z-20 hidden w-10 items-center justify-center bg-gradient-to-r from-black/80 to-transparent opacity-0 transition-opacity group-hover/row:opacity-100 focus-visible:opacity-100 md:flex"
            >
              <ChevronLeft aria-hidden="true" />
            </button>
          )}
          {canScroll.right && (
            <button
              type="button"
              onClick={() => scrollByPage(1)}
              aria-label={`Scroll ${heading} right`}
              className="absolute inset-y-3 right-0 z-20 hidden w-10 items-center justify-center bg-gradient-to-l from-black/80 to-transparent opacity-0 transition-opacity group-hover/row:opacity-100 focus-visible:opacity-100 md:flex"
            >
              <ChevronRight aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
