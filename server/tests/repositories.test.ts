import { describe, expect, it } from 'vitest';
import { createMemoryMyListRepo } from '../src/repositories/memory.js';

describe('My List repository', () => {
  it('treats a movie and a show with the same id as different titles', async () => {
    const repo = createMemoryMyListRepo();
    const base = { title: 'X', posterPath: null, backdropPath: null };
    const opts = { expiresAt: null, maxItems: 10 };
    expect((await repo.add('u', { ...base, tmdbId: 1, mediaType: 'movie' }, opts)).status).toBe(
      'created',
    );
    expect((await repo.add('u', { ...base, tmdbId: 1, mediaType: 'tv' }, opts)).status).toBe(
      'created',
    );
    expect(await repo.list('u')).toHaveLength(2);
    expect(await repo.remove('u', 'movie', 1)).toBe(true);
    const left = await repo.list('u');
    expect(left).toHaveLength(1);
    expect(left[0]!.mediaType).toBe('tv');
  });
});
