import { randomBytes } from 'node:crypto';
import { connectDb } from './config/db.js';
import type { Env } from './config/env.js';
import { createMemoryMyListRepo, createMemoryUserRepo } from './repositories/memory.js';
import { createMongoMyListRepo, createMongoUserRepo } from './repositories/mongo.js';
import { createMemoryCache } from './services/cache/memory.cache.js';
import { createMongoCache } from './services/cache/mongo.cache.js';
import { createAuthService } from './services/auth/auth.service.js';
import { createScryptHasher } from './services/auth/password.js';
import { createCatalogService } from './services/catalog/catalog.service.js';
import { createMockSource } from './services/mock/mock.source.js';
import { createTmdbSource } from './services/tmdb/tmdb.source.js';

/**
 * Wire everything together.
 * Mock mode keeps all data in memory (nothing persists across restarts, no external services).
 * Live mode uses TMDB for titles and MongoDB for the cache, accounts and My List.
 */
export async function buildDeps(env: Env) {
  const hasher = createScryptHasher();

  if (env.USE_MOCK_DATA) {
    const users = createMemoryUserRepo();
    return {
      catalog: createCatalogService({ source: createMockSource(), cache: createMemoryCache() }),
      // Without a configured secret, sessions simply reset whenever the server restarts.
      auth: createAuthService({
        users,
        hasher,
        secret: env.JWT_SECRET ?? randomBytes(32).toString('hex'),
      }),
      myList: createMemoryMyListRepo(),
    };
  }

  if (!env.MONGODB_URI || !env.TMDB_READ_ACCESS_TOKEN || !env.JWT_SECRET) {
    throw new Error(
      'MONGODB_URI, TMDB_READ_ACCESS_TOKEN and JWT_SECRET are required unless USE_MOCK_DATA=true',
    );
  }
  await connectDb(env.MONGODB_URI);
  return {
    catalog: createCatalogService({
      source: createTmdbSource({ accessToken: env.TMDB_READ_ACCESS_TOKEN }),
      cache: createMongoCache(),
    }),
    auth: createAuthService({ users: createMongoUserRepo(), hasher, secret: env.JWT_SECRET }),
    myList: createMongoMyListRepo(),
  };
}
