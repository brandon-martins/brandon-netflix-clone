import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import App from './App';
import { HOME_ROWS } from './lib/rows';
import { makeTitle, renderWithProviders, stubApi } from './test-utils';

afterEach(() => vi.unstubAllGlobals());

function stubAll() {
  const routes: Record<string, unknown> = {
    '/titles/featured': makeTitle(1, { title: 'Hero Title' }),
  };
  for (const row of HOME_ROWS) {
    routes[`/titles/rows/${row.key}`] = {
      rowKey: row.key,
      label: row.label,
      results: [makeTitle(10), makeTitle(11)],
    };
  }
  return stubApi(routes);
}

describe('App shell', () => {
  it('renders navigation, the hero banner and all eight home rows', async () => {
    stubAll();
    renderWithProviders(<App />, { route: '/' });

    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Hero Title' })).toBeInTheDocument();
    for (const row of HOME_ROWS) {
      expect(await screen.findByRole('heading', { name: row.label })).toBeInTheDocument();
    }
    expect(screen.getByText(/not affiliated with or endorsed by netflix/i)).toBeInTheDocument();
    expect(screen.getByText(/this product uses the tmdb api/i)).toBeInTheDocument();
  });

  it('routes to My List', () => {
    stubAll();
    renderWithProviders(<App />, { route: '/my-list' });
    expect(screen.getByRole('heading', { name: 'My List' })).toBeInTheDocument();
  });
});
