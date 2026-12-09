import { HttpError } from '../../middleware/errorHandler.js';
import { ROWS } from '../catalog/rows.js';
import { normalizeDetails, normalizeList, type TmdbRaw } from '../catalog/normalize.js';
import type { TitleSource } from '../catalog/types.js';

/** Settings for the TMDB source. */
export interface TmdbSourceOptions {
  /** TMDB "API Read Access Token". Sent as a Bearer header so it never appears in URLs or logs. */
  accessToken: string;
  fetchImpl?: typeof fetch;
  baseUrl?: string;
  timeoutMs?: number;
}

/** A title source that reads from the live TMDB API. */
export function createTmdbSource({
  accessToken,
  fetchImpl = fetch,
  baseUrl = 'https://api.themoviedb.org/3',
  timeoutMs = 8000,
}: TmdbSourceOptions): TitleSource {
  async function request<T>(path: string, params: Record<string, string> = {}): Promise<T> {
    const url = new URL(`${baseUrl}${path}`);
    url.searchParams.set('language', 'en-US');
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

    let res: Response;
    try {
      res = await fetchImpl(url, {
        headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      // Deliberately generic: never echo the underlying error, which could include request details.
      throw new HttpError(502, 'UPSTREAM_UNAVAILABLE', 'The movie data provider is unavailable');
    }
    if (res.status === 404) throw new HttpError(404, 'NOT_FOUND', 'Title not found');
    if (!res.ok) {
      throw new HttpError(502, 'UPSTREAM_ERROR', 'The movie data provider returned an error');
    }
    return (await res.json()) as T;
  }

  return {
    async getRow(key) {
      const row = ROWS[key];
      const data = await request<{ results?: TmdbRaw[] }>(row.path, row.params);
      return normalizeList(data.results, row.mediaType);
    },

    async search(query) {
      const data = await request<{ results?: TmdbRaw[] }>('/search/multi', {
        query,
        include_adult: 'false',
      });
      // Search also returns people; normalizeList drops anything that is not a movie or show.
      return normalizeList(data.results);
    },

    async getDetails(type, id) {
      const data = await request<TmdbRaw>(`/${type}/${id}`, {
        append_to_response: 'videos,credits',
      });
      const details = normalizeDetails(data, type);
      if (!details) throw new HttpError(404, 'NOT_FOUND', 'Title not found');
      return details;
    },
  };
}
