import { connectDb } from './config/db.js';
import type { Env } from './config/env.js';
import { createMemoryCache } from './services/cache/memory.cache.js';
import { createMongoCache } from './services/cache/mongo.cache.js';
import { createCatalogService } from './services/catalog/catalog.service.js';
import { createMockSource } from './services/mock/mock.source.js';
import { createTmdbSource } from './services/tmdb/tmdb.source.js';

/** Wire up the catalogue: sample data in memory, or live TMDB data cached in MongoDB. */
export async function buildCatalog(env: Env) {
  if (env.USE_MOCK_DATA) {
    return createCatalogService({ source: createMockSource(), cache: createMemoryCache() });
  }
  if (!env.MONGODB_URI || !env.TMDB_READ_ACCESS_TOKEN) {
    throw new Error(
      'MONGODB_URI and TMDB_READ_ACCESS_TOKEN are required unless USE_MOCK_DATA=true',
    );
  }
  await connectDb(env.MONGODB_URI);
  return createCatalogService({
    source: createTmdbSource({ accessToken: env.TMDB_READ_ACCESS_TOKEN }),
    cache: createMongoCache(),
  });
}
