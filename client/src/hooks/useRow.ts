import { useQuery } from '@tanstack/react-query';
import { getRow } from '../api/titles';

export function useRow(rowKey: string) {
  return useQuery({ queryKey: ['row', rowKey], queryFn: ({ signal }) => getRow(rowKey, signal) });
}
