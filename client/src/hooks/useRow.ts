import { useQuery } from '@tanstack/react-query';
import { getRow } from '../api/titles';

/** Loads one content row, with caching and retries handled by TanStack Query. */
export function useRow(rowKey: string) {
  return useQuery({ queryKey: ['row', rowKey], queryFn: ({ signal }) => getRow(rowKey, signal) });
}
