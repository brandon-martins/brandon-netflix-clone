import { apiDelete, apiGet, apiPost } from './client';
import type { ListItem, MediaType } from './types';

/** Fetch the signed-in user's saved titles, newest first. */
export const getMyList = (signal?: AbortSignal) =>
  apiGet<{ items: ListItem[] }>('/my-list', { signal });

/** Save a title to My List. */
export const addToMyList = (input: { tmdbId: number; mediaType: MediaType }) =>
  apiPost<{ item: ListItem }>('/my-list', input);

/** Remove a title from My List. */
export const removeFromMyList = (input: { tmdbId: number; mediaType: MediaType }) =>
  apiDelete(`/my-list/${input.mediaType}/${input.tmdbId}`);
