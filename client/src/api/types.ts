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
