import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import type { TitleSummary } from './api/types';

export function makeTitle(id: number, overrides: Partial<TitleSummary> = {}): TitleSummary {
  return {
    id,
    mediaType: 'movie',
    title: `Title ${id}`,
    overview: `Overview ${id}`,
    posterPath: null,
    backdropPath: null,
    releaseYear: 2020,
    rating: 7.5,
    ...overrides,
  };
}

export function renderWithProviders(ui: ReactElement, { route = '/' } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

type Handler = unknown | (() => Response);

/**
 * Stub global fetch. Keys are API paths (without /api); values are JSON bodies or response
 * factories.
 */
export function stubApi(routes: Record<string, Handler>) {
  const fn = vi.fn(async (input: RequestInfo | URL) => {
    const path = String(input).replace(/^\/api/, '');
    const handler = routes[path];
    if (handler === undefined) {
      return new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'nope' } }), {
        status: 404,
      });
    }
    if (typeof handler === 'function') return (handler as () => Response)();
    return new Response(JSON.stringify(handler), { status: 200 });
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

export const errorResponse =
  (status = 500, message = 'Server exploded') =>
  () =>
    new Response(JSON.stringify({ error: { code: 'BOOM', message } }), { status });
