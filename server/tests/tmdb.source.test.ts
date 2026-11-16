import { describe, expect, it, vi } from 'vitest';
import { ROWS } from '../src/services/catalog/rows.js';
import { ROW_KEYS } from '../src/services/catalog/types.js';
import { createTmdbSource } from '../src/services/tmdb/tmdb.source.js';

function mockFetch(body: unknown, status = 200) {
  return vi.fn(
    async (_url: URL | string | Request) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
      }),
  );
}

function calledUrl(fn: ReturnType<typeof mockFetch>): URL {
  return new URL(String(fn.mock.calls[0]![0]));
}

function calledHeaders(fn: ReturnType<typeof mockFetch>): Record<string, string> {
  return (fn.mock.calls[0]![1]?.headers ?? {}) as Record<string, string>;
}

describe('createTmdbSource', () => {
  it('builds well-formed URLs for every row and authenticates with a Bearer header (regression: original URLs were broken)', async () => {
    for (const key of ROW_KEYS) {
      const fetchImpl = mockFetch({ results: [] });
      await createTmdbSource({ accessToken: 'TOKEN123', fetchImpl: fetchImpl as never }).getRow(
        key,
      );
      const url = calledUrl(fetchImpl);
      expect(url.href).not.toMatch(/undefined|\$\{|\]/);
      expect(url.hostname).toBe('api.themoviedb.org');
      expect(url.pathname).toBe(`/3${ROWS[key].path}`);
      expect(url.searchParams.has('api_key')).toBe(false);
      expect(calledHeaders(fetchImpl).Authorization).toBe('Bearer TOKEN123');
      for (const [k, v] of Object.entries(ROWS[key].params ?? {})) {
        expect(url.searchParams.get(k)).toBe(v);
      }
    }
  });

  it('applies the row media type when TMDB omits it', async () => {
    const fetchImpl = mockFetch({ results: [{ id: 1, name: 'Show' }] });
    const [item] = await createTmdbSource({
      accessToken: 'k',
      fetchImpl: fetchImpl as never,
    }).getRow('originals');
    expect(item).toMatchObject({ id: 1, mediaType: 'tv', title: 'Show' });
  });

  it('searches across movies and shows and drops people', async () => {
    const fetchImpl = mockFetch({
      results: [
        { id: 1, media_type: 'movie', title: 'Match' },
        { id: 2, media_type: 'person', name: 'Somebody' },
      ],
    });
    const results = await createTmdbSource({
      accessToken: 'k',
      fetchImpl: fetchImpl as never,
    }).search('match me');
    expect(calledUrl(fetchImpl).searchParams.get('query')).toBe('match me');
    expect(results.map((r) => r.id)).toEqual([1]);
  });

  it('requests details with trailers and cast in one call', async () => {
    const fetchImpl = mockFetch({ id: 7, title: 'Film' });
    await createTmdbSource({ accessToken: 'k', fetchImpl: fetchImpl as never }).getDetails(
      'movie',
      7,
    );
    const url = calledUrl(fetchImpl);
    expect(url.pathname).toBe('/3/movie/7');
    expect(url.searchParams.get('append_to_response')).toBe('videos,credits');
  });

  it('maps upstream failures without leaking the access token', async () => {
    const failing = mockFetch({}, 500);
    await expect(
      createTmdbSource({ accessToken: 'SECRET', fetchImpl: failing as never }).getRow('trending'),
    ).rejects.toMatchObject({ status: 502, code: 'UPSTREAM_ERROR' });

    const down = vi.fn(async () => {
      throw new Error('connect ECONNREFUSED, Authorization: Bearer SECRET');
    });
    const err = await createTmdbSource({ accessToken: 'SECRET', fetchImpl: down as never })
      .getRow('trending')
      .catch((e: Error) => e);
    expect(err).toMatchObject({ status: 502, code: 'UPSTREAM_UNAVAILABLE' });
    expect((err as Error).message).not.toContain('SECRET');
  });

  it('maps a missing title to 404', async () => {
    const fetchImpl = mockFetch({ status_message: 'nope' }, 404);
    await expect(
      createTmdbSource({ accessToken: 'k', fetchImpl: fetchImpl as never }).getDetails('tv', 1),
    ).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND' });
  });
});
