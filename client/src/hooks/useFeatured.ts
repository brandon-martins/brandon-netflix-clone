import { useQuery } from '@tanstack/react-query';
import { getFeatured } from '../api/titles';

/** The hero title is random per page load, then stays put while the user navigates around. */
export function useFeatured() {
  return useQuery({
    queryKey: ['featured'],
    queryFn: ({ signal }) => getFeatured(signal),
    staleTime: Infinity,
  });
}
