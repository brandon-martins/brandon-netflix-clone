import { useEffect, useState } from 'react';
import { Search as SearchIcon } from 'lucide-react';
import { useSearchParams } from 'react-router';
import ErrorState from '../components/ErrorState';
import { CardSkeleton } from '../components/Skeletons';
import TitleCard from '../components/TitleCard';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useSearch } from '../hooks/useSearch';
import { gridClasses } from '../lib/ui';

/** The search page: type a title, see matching titles. The term lives in the address bar. */
export default function Search() {
  useDocumentTitle('Search · Nightreel');
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get('q') ?? '');
  const term = useDebouncedValue(text.trim(), 300);
  const { data, isPending, isFetching, isError, error, refetch } = useSearch(term);

  // Keep the address bar in step with the search, so a search can be shared or reloaded.
  useEffect(() => {
    if ((params.get('q') ?? '') !== term) setParams(term ? { q: term } : {}, { replace: true });
  }, [term, params, setParams]);

  const searching = term.length > 0;
  const results = data?.results ?? [];
  const status = !searching
    ? ''
    : isPending || (isFetching && data?.query !== term)
      ? 'Searching…'
      : isError
        ? ''
        : `${results.length} ${results.length === 1 ? 'result' : 'results'} for “${data?.query ?? term}”`;

  return (
    <section className="gutter-x pb-12 pt-28">
      <h1 className="text-3xl font-bold">Search</h1>

      <div className="relative mt-4 max-w-xl">
        <label htmlFor="search-input" className="sr-only">
          Search movies and shows
        </label>
        <SearchIcon
          aria-hidden="true"
          size={18}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
        />
        <input
          id="search-input"
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search movies and shows"
          autoComplete="off"
          maxLength={100}
          autoFocus={!text}
          className="w-full rounded border border-white/15 bg-surface-raised py-2 pl-10 pr-3 text-ink placeholder:text-ink-muted focus-visible:border-white"
        />
      </div>

      <p role="status" className="mt-3 min-h-5 text-sm text-ink-muted">
        {status}
      </p>

      {!searching && <p className="mt-6 text-ink-muted">Type a title to start searching.</p>}

      {searching && isPending && (
        <div
          role="status"
          aria-label="Loading results"
          aria-busy="true"
          className={`${gridClasses} mt-4`}
        >
          {Array.from({ length: 6 }, (_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}

      {searching && isError && (
        <div className="mt-4 max-w-xl">
          <ErrorState message={error.message} onRetry={() => void refetch()} />
        </div>
      )}

      {searching && data && !isError && results.length === 0 && !isFetching && (
        <p className="mt-6 text-ink-muted">
          No titles match “{data.query}”. Try a different spelling or a shorter search.
        </p>
      )}

      {searching && data && results.length > 0 && (
        <ul className={`${gridClasses} mt-4`}>
          {results.map((t) => (
            <li key={`${t.mediaType}-${t.id}`}>
              <TitleCard title={t} fluid />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
