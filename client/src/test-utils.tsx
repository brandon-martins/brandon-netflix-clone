import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, type InitialEntry } from 'react-router';
import { vi } from 'vitest';
import type { ListItem, TitleDetails, TitleSummary, User } from './api/types';
import { ToastProvider } from './components/Toast';

/** A title card with predictable fields, for tests. */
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

/** A signed-in user, for tests. */
export function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'u1',
    email: 'jo@example.com',
    displayName: 'Jo',
    isGuest: false,
    expiresAt: null,
    ...overrides,
  };
}

/** A saved My List title, for tests. */
export function makeItem(id: number, overrides: Partial<ListItem> = {}): ListItem {
  return {
    id,
    mediaType: 'movie',
    title: `Title ${id}`,
    posterPath: null,
    backdropPath: null,
    addedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

/** Render with the query, toast and router providers the app uses. */
export function renderWithProviders(
  ui: ReactElement,
  {
    route = '/',
    entries,
    index,
  }: { route?: string; entries?: InitialEntry[]; index?: number } = {},
) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={entries ?? [route]} initialIndex={index}>
          {ui}
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

type Handler = unknown | (() => Response | Promise<Response>);

/** A response factory that returns a JSON body with the given status. */
export const json =
  (body: unknown, status = 200) =>
  () =>
    new Response(JSON.stringify(body), { status });
/** A 204 response factory, as the server sends after a delete or sign-out. */
export const noContent = () => new Response(null, { status: 204 });
/** A response factory for the API's error shape. */
export const errorResponse =
  (status = 500, message = 'Server exploded', code = 'BOOM') =>
  () =>
    new Response(JSON.stringify({ error: { code, message } }), { status });

/**
 * Stub global fetch. Keys are API paths without /api, optionally prefixed by a method,
 * e.g. '/titles/featured' (GET) or 'POST /auth/login'. Values are JSON bodies or response factories.
 */
export function stubApi(routes: Record<string, Handler>) {
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input).replace(/^\/api/, '');
    const method = init?.method ?? 'GET';
    const handler = routes[`${method} ${path}`] ?? (method === 'GET' ? routes[path] : undefined);
    if (handler === undefined) {
      return new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'nope' } }), {
        status: 404,
      });
    }
    if (typeof handler === 'function')
      return await (handler as () => Response | Promise<Response>)();
    return new Response(JSON.stringify(handler), { status: 200 });
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

/** The parsed JSON bodies of every request made to `METHOD /path`. */
export function bodiesOf(fn: ReturnType<typeof stubApi>, key: string): unknown[] {
  const [method, path] = key.split(' ');
  return fn.mock.calls
    .filter(([url, init]) => String(url) === `/api${path}` && (init?.method ?? 'GET') === method)
    .map(([, init]) => (init?.body ? JSON.parse(String(init.body)) : undefined));
}

/** Full title details with empty extras, for tests. */
export function makeDetails(id: number, overrides: Partial<TitleDetails> = {}): TitleDetails {
  return {
    ...makeTitle(id),
    tagline: null,
    genres: [],
    runtimeMinutes: null,
    cast: [],
    trailerKey: null,
    ...overrides,
  };
}
