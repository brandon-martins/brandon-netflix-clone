import { HttpError } from '../../middleware/errorHandler.js';
import type { CacheStore } from '../cache/cache.js';
import { pickRandom } from './random.js';
import { ROWS } from './rows.js';
import type { MediaType, RowKey, TitleDetails, TitleSource, TitleSummary } from './types.js';

const TTL = { row: 60 * 60, details: 6 * 60 * 60, search: 10 * 60 } as const;

/** What the catalogue service needs: a data source, a cache and a random function. */
export interface CatalogDeps {
  source: TitleSource;
  cache: CacheStore;
  random?: () => number;
}

/** Serves rows, the featured title, search and details, caching each result. */
export function createCatalogService({ source, cache, random = Math.random }: CatalogDeps) {
  async function cached<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
    const hit = await cache.get<T>(key);
    if (hit !== null) return hit;
    const value = await load();
    await cache.set(key, value, ttl);
    return value;
  }

  async function getRow(key: RowKey) {
    const results = await cached<TitleSummary[]>(`row:${key}`, TTL.row, () => source.getRow(key));
    return { rowKey: key, label: ROWS[key].label, results };
  }

  return {
    getRow,

    async getFeatured(): Promise<TitleSummary> {
      const { results } = await getRow('trending');
      // Prefer titles that have a backdrop image, since the hero banner is image-led.
      const withBackdrop = results.filter((t) => t.backdropPath);
      const pick = pickRandom(withBackdrop.length > 0 ? withBackdrop : results, random);
      if (!pick) {
        throw new HttpError(503, 'NO_FEATURED_TITLE', 'No featured title is available right now');
      }
      return pick;
    },

    async search(query: string) {
      const q = query.trim();
      const results = await cached<TitleSummary[]>(`search:${q.toLowerCase()}`, TTL.search, () =>
        source.search(q),
      );
      return { query: q, results };
    },

    getDetails(type: MediaType, id: number): Promise<TitleDetails> {
      return cached(`details:${type}:${id}`, TTL.details, () => source.getDetails(type, id));
    },
  };
}

/** The catalogue service's public interface. */
export type CatalogService = ReturnType<typeof createCatalogService>;
