import { describe, expect, it, vi } from 'vitest';
import { createMemoryCache } from '../src/services/cache/memory.cache.js';
import { createCatalogService } from '../src/services/catalog/catalog.service.js';
import type { TitleSource, TitleSummary } from '../src/services/catalog/types.js';

const title = (id: number, backdropPath: string | null = '/b.jpg'): TitleSummary => ({
  id,
  mediaType: 'movie',
  title: `T${id}`,
  overview: '',
  posterPath: null,
  backdropPath,
  releaseYear: 2020,
  rating: 7,
});

function makeSource(rows: TitleSummary[]): TitleSource {
  return {
    getRow: vi.fn(async () => rows),
    search: vi.fn(async () => rows),
    getDetails: vi.fn(async () => {
      throw new Error('not used');
    }),
  };
}

describe('catalogue caching', () => {
  it('serves repeat row requests from the cache', async () => {
    const source = makeSource([title(1)]);
    const catalog = createCatalogService({ source, cache: createMemoryCache() });
    await catalog.getRow('trending');
    await catalog.getRow('trending');
    expect(source.getRow).toHaveBeenCalledTimes(1);
  });

  it('refetches after the cache entry expires', async () => {
    let now = 0;
    const source = makeSource([title(1)]);
    const catalog = createCatalogService({ source, cache: createMemoryCache(() => now) });
    await catalog.getRow('trending');
    now += 61 * 60 * 1000;
    await catalog.getRow('trending');
    expect(source.getRow).toHaveBeenCalledTimes(2);
  });

  it('treats search queries case-insensitively for caching', async () => {
    const source = makeSource([title(1)]);
    const catalog = createCatalogService({ source, cache: createMemoryCache() });
    await catalog.search('Matrix');
    await catalog.search('  matrix ');
    expect(source.search).toHaveBeenCalledTimes(1);
  });
});

describe('featured title', () => {
  it('prefers titles with a backdrop', async () => {
    const source = makeSource([title(1, null), title(2), title(3, null)]);
    const catalog = createCatalogService({ source, cache: createMemoryCache(), random: () => 0 });
    expect((await catalog.getFeatured()).id).toBe(2);
  });

  it('falls back to any title when none have a backdrop', async () => {
    const source = makeSource([title(1, null), title(2, null)]);
    const catalog = createCatalogService({
      source,
      cache: createMemoryCache(),
      random: () => 0.99,
    });
    expect((await catalog.getFeatured()).id).toBe(2);
  });

  it('fails cleanly when there is nothing to feature', async () => {
    const catalog = createCatalogService({ source: makeSource([]), cache: createMemoryCache() });
    await expect(catalog.getFeatured()).rejects.toMatchObject({
      status: 503,
      code: 'NO_FEATURED_TITLE',
    });
  });
});
