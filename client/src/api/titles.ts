import { apiGet } from './client';
import type { RowResponse, TitleSummary } from './types';

/** Fetches one row of titles by its key. */
export const getRow = (rowKey: string, signal?: AbortSignal) =>
  apiGet<RowResponse>(`/titles/rows/${rowKey}`, { signal });

/** Fetches the random title shown in the hero banner. */
export const getFeatured = (signal?: AbortSignal) =>
  apiGet<TitleSummary>('/titles/featured', { signal });
