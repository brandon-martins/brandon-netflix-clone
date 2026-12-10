/** Whether a title is a movie or a TV show. */
export type MediaType = 'movie' | 'tv';

/** The short form of a title, used on cards and in rows. */
export interface TitleSummary {
  id: number;
  mediaType: MediaType;
  title: string;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseYear: number | null;
  rating: number | null;
}

/** One content row as returned by the API. */
export interface RowResponse {
  rowKey: string;
  label: string;
  results: TitleSummary[];
}

/** The signed-in account, as the API describes it. */
export interface User {
  id: string;
  /** Null for guests. */
  email: string | null;
  displayName: string;
  isGuest: boolean;
  /** Set for guests: when the account is deleted. */
  expiresAt: string | null;
}

/** A saved title. Shaped like a card so it renders with the same component. */
export interface ListItem {
  id: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  addedAt: string;
}
