export type MediaType = 'movie' | 'tv';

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

export interface CastMember {
  id: number;
  name: string;
  character: string | null;
  profilePath: string | null;
}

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

export type RowKey = (typeof ROW_KEYS)[number];
