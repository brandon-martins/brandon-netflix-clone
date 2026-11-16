import { createApp } from '../src/app.js';
import { createMemoryCache } from '../src/services/cache/memory.cache.js';
import { createCatalogService } from '../src/services/catalog/catalog.service.js';
import type { TitleSource } from '../src/services/catalog/types.js';
import { createMockSource } from '../src/services/mock/mock.source.js';

export function makeApp(source: TitleSource = createMockSource(), random?: () => number) {
  const catalog = createCatalogService({ source, cache: createMemoryCache(), random });
  return createApp({ CLIENT_ORIGIN: 'http://localhost:5173', NODE_ENV: 'test' }, { catalog });
}
