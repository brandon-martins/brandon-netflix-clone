import { useQuery } from '@tanstack/react-query';
import { getTitleDetails } from '../api/titles';
import type { MediaType } from '../api/types';

/** Loads one title's details. The request waits until the type and id are valid. */
export function useTitleDetails(type: MediaType | null, id: number | null) {
  return useQuery({
    queryKey: ['title', type, id],
    queryFn: ({ signal }) => getTitleDetails(type!, id!, signal),
    enabled: type !== null && id !== null,
    staleTime: 5 * 60_000,
  });
}
