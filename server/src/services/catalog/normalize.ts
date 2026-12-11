import type { CastMember, MediaType, TitleDetails, TitleSummary } from './types.js';

/**
 * Loose shape of the TMDB fields we read. Everything is optional because TMDB omits fields
 * freely.
 */
export interface TmdbRaw {
  id?: number;
  media_type?: string;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  tagline?: string;
  genres?: { id: number; name: string }[];
  runtime?: number | null;
  episode_run_time?: number[];
  credits?: {
    cast?: {
      id: number;
      name: string;
      character?: string;
      profile_path?: string | null;
    }[];
  };
  videos?: { results?: { key: string; site: string; type: string; official?: boolean }[] };
}

function isMediaType(value: unknown): value is MediaType {
  return value === 'movie' || value === 'tv';
}

function yearOf(date?: string): number | null {
  const year = Number.parseInt(date?.slice(0, 4) ?? '', 10);
  return Number.isFinite(year) ? year : null;
}

/** Convert a raw TMDB result to our summary shape. Returns null if it is not a movie or show. */
export function normalizeSummary(raw: TmdbRaw, fallbackType?: MediaType): TitleSummary | null {
  const mediaType = isMediaType(raw.media_type) ? raw.media_type : fallbackType;
  if (!mediaType || typeof raw.id !== 'number') return null;

  const rating =
    typeof raw.vote_average === 'number' && raw.vote_average > 0 && (raw.vote_count ?? 1) > 0
      ? Math.round(raw.vote_average * 10) / 10
      : null;

  return {
    id: raw.id,
    mediaType,
    // Movies use `title`, shows use `name`.
    title: raw.title ?? raw.name ?? raw.original_title ?? raw.original_name ?? 'Untitled',
    overview: raw.overview ?? '',
    posterPath: raw.poster_path ?? null,
    backdropPath: raw.backdrop_path ?? null,
    releaseYear: yearOf(raw.release_date ?? raw.first_air_date),
    rating,
  };
}

/** Converts raw TMDB results into title summaries, skipping items that are not movies or shows. */
export function normalizeList(results: TmdbRaw[] | undefined, fallbackType?: MediaType) {
  return (results ?? []).flatMap((r) => {
    const item = normalizeSummary(r, fallbackType);
    return item ? [item] : [];
  });
}

function pickTrailerKey(videos: NonNullable<TmdbRaw['videos']>['results']): string | null {
  // Only accept well-formed YouTube ids: the client builds an embed URL from this value.
  const youtube = (videos ?? []).filter((v) => v.site === 'YouTube' && /^[\w-]{6,20}$/.test(v.key));
  const best =
    youtube.find((v) => v.type === 'Trailer' && v.official) ??
    youtube.find((v) => v.type === 'Trailer') ??
    youtube.find((v) => v.type === 'Teaser');
  return best?.key ?? null;
}

/** Converts a raw TMDB title into full details, or null if it is not a movie or show. */
export function normalizeDetails(raw: TmdbRaw, mediaType: MediaType): TitleDetails | null {
  const summary = normalizeSummary(raw, mediaType);
  if (!summary) return null;

  const cast: CastMember[] = (raw.credits?.cast ?? []).slice(0, 8).map((c) => ({
    id: c.id,
    name: c.name,
    character: c.character || null,
    profilePath: c.profile_path ?? null,
  }));

  return {
    ...summary,
    tagline: raw.tagline || null,
    genres: raw.genres ?? [],
    runtimeMinutes: raw.runtime ?? raw.episode_run_time?.[0] ?? null,
    cast,
    trailerKey: pickTrailerKey(raw.videos?.results),
  };
}
