import { apiGet } from './client';
import type { MediaType, RowResponse, SearchResponse, TitleDetails, TitleSummary } from './types';

/** Fetches one row of titles by its key. */
export const getRow = (rowKey: string, signal?: AbortSignal) =>
  apiGet<RowResponse>(`/titles/rows/${rowKey}`, { signal });

/** Fetches the random title shown in the hero banner. */
export const getFeatured = (signal?: AbortSignal) =>
  apiGet<TitleSummary>('/titles/featured', { signal });

/** Searches titles by name. */
export const searchTitles = (query: string, signal?: AbortSignal) =>
  apiGet<SearchResponse>(`/titles/search?q=${encodeURIComponent(query)}`, { signal });

/** Fetches the full details, cast and trailer key for one title. */
export const getTitleDetails = (type: MediaType, id: number, signal?: AbortSignal) =>
  apiGet<TitleDetails>(`/titles/${type}/${id}`, { signal });
