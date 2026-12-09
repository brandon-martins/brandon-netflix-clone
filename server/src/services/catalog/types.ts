/** Whether a title is a movie or a TV show. */
export type MediaType = 'movie' | 'tv';

/** The short form of a title, used in rows and search results. */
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

/** One cast member of a title. */
export interface CastMember {
  id: number;
  name: string;
  character: string | null;
  profilePath: string | null;
}

/** Everything shown on a title's details view. */
export interface TitleDetails extends TitleSummary {
  tagline: string | null;
  genres: { id: number; name: string }[];
  runtimeMinutes: number | null;
  cast: CastMember[];
  /** YouTube video key for the trailer, if one exists. */
  trailerKey: string | null;
}

/** Anything that can supply catalogue data: the live TMDB API, or built-in sample data. */
export interface TitleSource {
  getRow(key: RowKey): Promise<TitleSummary[]>;
  search(query: string): Promise<TitleSummary[]>;
  getDetails(type: MediaType, id: number): Promise<TitleDetails>;
}

/** The keys of the home page rows, in display order. */
export const ROW_KEYS = [
  'originals',
  'trending',
  'top-rated',
  'action',
  'comedy',
  'horror',
  'romance',
  'documentaries',
] as const;

/** The key of a home page row. */
export type RowKey = (typeof ROW_KEYS)[number];
