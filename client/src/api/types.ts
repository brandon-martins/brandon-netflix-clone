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

export interface RowResponse {
  rowKey: string;
  label: string;
  results: TitleSummary[];
}
