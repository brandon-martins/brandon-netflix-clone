import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiDelete, apiGet, apiPost } from './client';

afterEach(() => vi.unstubAllGlobals());

describe('apiGet', () => {
  it('returns parsed JSON and calls the /api path', async () => {
    const fetchMock = vi.fn(async (_input: string) => new Response(JSON.stringify({ ok: 1 })));
    vi.stubGlobal('fetch', fetchMock);
    await expect(apiGet('/thing')).resolves.toEqual({ ok: 1 });
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/thing');
  });

  it('turns the server error shape into an ApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Title not found' } }),
            {
              status: 404,
            },
          ),
      ),
    );
    await expect(apiGet('/x')).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
      code: 'NOT_FOUND',
      message: 'Title not found',
    });
  });

  it('uses a friendly message for non-JSON errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('<html>bad gateway</html>', { status: 502 })),
    );
    const err = await apiGet('/x').catch((e: ApiError) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).message).toMatch(/something went wrong/i);
  });

  it('reports network failures clearly', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))),
    );
    await expect(apiGet('/x')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });

  it('sends JSON bodies with the right headers on POST', async () => {
    const fetchMock = vi.fn(
      async (_input: string, _init?: RequestInit) => new Response(JSON.stringify({ ok: 1 })),
    );
    vi.stubGlobal('fetch', fetchMock);
    await apiPost('/auth/login', { email: 'a@b.co' });
    const init = fetchMock.mock.calls[0]![1]!;
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"email":"a@b.co"}');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
  });

  it('does not send a Content-Type when there is no body, and handles 204 responses', async () => {
    const fetchMock = vi.fn(
      async (_input: string, _init?: RequestInit) => new Response(null, { status: 204 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    await expect(apiDelete('/my-list/movie/1')).resolves.toBeUndefined();
    const init = fetchMock.mock.calls[0]![1]!;
    expect(init.method).toBe('DELETE');
    expect((init.headers as Record<string, string>)['Content-Type']).toBeUndefined();
  });
});
