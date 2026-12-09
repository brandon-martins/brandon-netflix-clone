import type { MediaType, RowKey } from './types.js';

/** How one home page row is requested from TMDB. */
export interface RowDefinition {
  label: string;
  /** TMDB path, relative to the API base URL. */
  path: string;
  params?: Record<string, string>;
  /** Used when TMDB results do not say whether an item is a movie or a show. */
  mediaType?: MediaType;
}

/** The TMDB request behind each home page row. */
export const ROWS: Record<RowKey, RowDefinition> = {
  originals: {
    label: 'Originals',
    path: '/discover/tv',
    params: { with_networks: '213' },
    mediaType: 'tv',
  },
  trending: { label: 'Trending Now', path: '/trending/all/week' },
  'top-rated': { label: 'Top Rated', path: '/movie/top_rated', mediaType: 'movie' },
  action: {
    label: 'Action',
    path: '/discover/movie',
    params: { with_genres: '28' },
    mediaType: 'movie',
  },
  comedy: {
    label: 'Comedy',
    path: '/discover/movie',
    params: { with_genres: '35' },
    mediaType: 'movie',
  },
  horror: {
    label: 'Horror',
    path: '/discover/movie',
    params: { with_genres: '27' },
    mediaType: 'movie',
  },
  romance: {
    label: 'Romance',
    path: '/discover/movie',
    params: { with_genres: '10749' },
    mediaType: 'movie',
  },
  documentaries: {
    label: 'Documentaries',
    path: '/discover/movie',
    params: { with_genres: '99' },
    mediaType: 'movie',
  },
};
