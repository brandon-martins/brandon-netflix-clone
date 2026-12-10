import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { searchTitles } from '../api/titles';

/** Searches titles for a term; an empty term makes no request. */
export function useSearch(term: string) {
  return useQuery({
    queryKey: ['search', term.toLowerCase()],
    queryFn: ({ signal }) => searchTitles(term, signal),
    enabled: term.length > 0,
    // Keep showing the previous results while the next ones load, so typing does not flicker.
    placeholderData: keepPreviousData,
  });
}
