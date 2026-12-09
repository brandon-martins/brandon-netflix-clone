/** Home page rows, in display order. Keys and labels match the API. */
export const HOME_ROWS = [
  { key: 'originals', label: 'Originals' },
  { key: 'trending', label: 'Trending Now' },
  { key: 'top-rated', label: 'Top Rated' },
  { key: 'action', label: 'Action' },
  { key: 'comedy', label: 'Comedy' },
  { key: 'horror', label: 'Horror' },
  { key: 'romance', label: 'Romance' },
  { key: 'documentaries', label: 'Documentaries' },
] as const;

/** The key of a home page row. */
export type RowKey = (typeof HOME_ROWS)[number]['key'];
