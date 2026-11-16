import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { ROW_KEYS } from '../src/services/catalog/types.js';
import { makeApp } from './helpers.js';

const app = makeApp();

describe('GET /api/titles/rows/:rowKey', () => {
  it.each(ROW_KEYS)('returns the %s row', async (key) => {
    const res = await request(app).get(`/api/titles/rows/${key}`);
    expect(res.status).toBe(200);
    expect(res.body.rowKey).toBe(key);
    expect(typeof res.body.label).toBe('string');
    expect(res.body.results.length).toBeGreaterThan(0);
    expect(res.body.results[0]).toMatchObject({
      id: expect.any(Number),
      mediaType: expect.stringMatching(/^(movie|tv)$/),
      title: expect.any(String),
    });
  });

  it('rejects an unknown row', async () => {
    const res = await request(app).get('/api/titles/rows/not-a-row');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/titles/featured', () => {
  it('returns a single valid title', async () => {
    const res = await request(app).get('/api/titles/featured');
    expect(res.status).toBe(200);
    expect(res.body.title).toEqual(expect.any(String));
  });

  it('works for every possible random value, including the extremes', async () => {
    for (const r of [0, 0.5, 0.999999]) {
      const res = await request(makeApp(undefined, () => r)).get('/api/titles/featured');
      expect(res.status).toBe(200);
      expect(res.body.id).toEqual(expect.any(Number));
    }
  });
});

describe('GET /api/titles/search', () => {
  it('finds titles case-insensitively', async () => {
    const all = await request(app).get('/api/titles/rows/action');
    const word = String(all.body.results[0].title).split(' ')[0]!.toUpperCase();
    const res = await request(app).get('/api/titles/search').query({ q: word });
    expect(res.status).toBe(200);
    expect(res.body.query).toBe(word);
    expect(res.body.results.length).toBeGreaterThan(0);
  });

  it('returns an empty list when nothing matches', async () => {
    const res = await request(app).get('/api/titles/search').query({ q: 'zzzzqqq' });
    expect(res.status).toBe(200);
    expect(res.body.results).toEqual([]);
  });

  it.each([{}, { q: '' }, { q: '   ' }, { q: 'x'.repeat(101) }])(
    'rejects bad query %j',
    async (q) => {
      const res = await request(app).get('/api/titles/search').query(q);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    },
  );

  it('does not let search be mistaken for a title lookup', async () => {
    const res = await request(app).get('/api/titles/search').query({ q: 'a' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('results');
  });
});

describe('GET /api/titles/:type/:id', () => {
  it('returns full details', async () => {
    const row = await request(app).get('/api/titles/rows/originals');
    const first = row.body.results[0];
    const res = await request(app).get(`/api/titles/${first.mediaType}/${first.id}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: first.id,
      genres: expect.any(Array),
      cast: expect.any(Array),
      trailerKey: null,
    });
  });

  it('404s for an unknown title', async () => {
    const res = await request(app).get('/api/titles/movie/999999');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it.each([
    '/api/titles/book/1',
    '/api/titles/movie/abc',
    '/api/titles/movie/-4',
    '/api/titles/movie/1.5',
  ])('rejects invalid path %s', async (path) => {
    const res = await request(app).get(path);
    expect(res.status).toBe(400);
  });
});
