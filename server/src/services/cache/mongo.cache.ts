import { TmdbCache } from '../../models/TmdbCache.js';
import type { CacheStore } from './cache.js';

/** A MongoDB-backed cache that shares entries between server instances. */
export function createMongoCache(): CacheStore {
  return {
    async get<T>(key: string) {
      // The TTL monitor runs about once a minute, so also check expiry here.
      const doc = await TmdbCache.findOne({ key, expiresAt: { $gt: new Date() } }).lean();
      return (doc?.payload as T | undefined) ?? null;
    },
    async set(key, value, ttlSeconds) {
      await TmdbCache.updateOne(
        { key },
        { $set: { payload: value, expiresAt: new Date(Date.now() + ttlSeconds * 1000) } },
        { upsert: true },
      );
    },
  };
}
