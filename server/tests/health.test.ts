import { readFileSync } from 'node:fs';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env.js';
import { makeApp } from './helpers.js';

const app = makeApp();

describe('GET /api/health', () => {
  it('returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('returns a consistent error shape for unknown routes', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('loadEnv', () => {
  const base = { NODE_ENV: 'test', CLIENT_ORIGIN: 'http://localhost:5173' };

  it('refuses to boot when live-mode config is missing', () => {
    expect(() => loadEnv(base)).toThrow(/MONGODB_URI is required/);
  });

  it('does not need keys in mock mode', () => {
    expect(loadEnv({ ...base, USE_MOCK_DATA: 'true' }).USE_MOCK_DATA).toBe(true);
  });

  it('accepts a complete live configuration', () => {
    const env = loadEnv({
      ...base,
      MONGODB_URI: 'mongodb://localhost/test',
      TMDB_READ_ACCESS_TOKEN: 'x',
      JWT_SECRET: 'a-sufficiently-long-secret',
    });
    expect(env.USE_MOCK_DATA).toBe(false);
    expect(env.PORT).toBe(4000);
  });

  it('rejects a short JWT secret', () => {
    expect(() =>
      loadEnv({ ...base, MONGODB_URI: 'm', TMDB_READ_ACCESS_TOKEN: 'k', JWT_SECRET: 'short' }),
    ).toThrow(/JWT_SECRET/);
  });

  it('treats empty values as not set', () => {
    const env = loadEnv({ ...base, USE_MOCK_DATA: 'true', TMDB_READ_ACCESS_TOKEN: '' });
    expect(env.TMDB_READ_ACCESS_TOKEN).toBeUndefined();
    expect(() => loadEnv({ ...base, TMDB_READ_ACCESS_TOKEN: '' })).toThrow(
      /TMDB_READ_ACCESS_TOKEN is required/,
    );
  });

  it('boots in mock mode with the shipped .env.example, exactly as the README says', () => {
    const parsed = Object.fromEntries(
      readFileSync(new URL('../.env.example', import.meta.url), 'utf8')
        .split('\n')
        .filter((line) => line.trim() && !line.trim().startsWith('#'))
        .map((line) => {
          const i = line.indexOf('=');
          return [line.slice(0, i), line.slice(i + 1)];
        }),
    );
    expect(loadEnv(parsed).USE_MOCK_DATA).toBe(true);
  });
});
