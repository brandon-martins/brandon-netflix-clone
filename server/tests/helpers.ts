import { createApp } from '../src/app.js';
import { createMemoryMyListRepo, createMemoryUserRepo } from '../src/repositories/memory.js';
import { createAuthService } from '../src/services/auth/auth.service.js';
import { createScryptHasher } from '../src/services/auth/password.js';
import { createMemoryCache } from '../src/services/cache/memory.cache.js';
import { createCatalogService } from '../src/services/catalog/catalog.service.js';
import type { TitleSource } from '../src/services/catalog/types.js';
import { createMockSource } from '../src/services/mock/mock.source.js';

export const TEST_ORIGIN = 'http://localhost:5173';
export const TEST_SECRET = 'test-secret-test-secret-test-secret';
/** Deliberately cheap so tests stay fast. Production uses the default parameters. */
export const fastHasher = createScryptHasher({ N: 16, r: 8, p: 1 });

export function makeServices(source: TitleSource = createMockSource(), random?: () => number) {
  const users = createMemoryUserRepo();
  const catalog = createCatalogService({ source, cache: createMemoryCache(), random });
  const auth = createAuthService({ users, hasher: fastHasher, secret: TEST_SECRET });
  return { users, catalog, auth, myList: createMemoryMyListRepo() };
}

export function makeApp(source?: TitleSource, random?: () => number) {
  return createApp({ CLIENT_ORIGIN: TEST_ORIGIN, NODE_ENV: 'test' }, makeServices(source, random));
}
