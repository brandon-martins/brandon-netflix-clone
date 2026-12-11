import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { HOME_ROWS } from './lib/rows';
import { makeDetails, makeTitle, makeUser, renderWithProviders, stubApi } from './test-utils';

afterEach(() => {
  vi.unstubAllGlobals();
  document.title = '';
});

function stubSite() {
  const routes: Record<string, unknown> = {
    '/auth/me': { user: makeUser() },
    '/my-list': { items: [] },
    '/titles/featured': makeTitle(1, { title: 'Hero Title' }),
    '/titles/movie/10': makeDetails(10, {
      title: 'Title 10',
      overview: 'Ten.',
      trailerKey: 'abc123XYZ_-',
    }),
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

describe('opening a title from the home page', () => {
  it('shows details over the page, and closing returns to the same page', async () => {
    const user = userEvent.setup();
    stubSite();
    renderWithProviders(<App />, { route: '/' });

    const [card] = await screen.findAllByRole('link', { name: 'Title 10' });
    await user.click(card!);

    const dialog = await screen.findByRole('dialog', { name: 'Title 10' });
    expect(within(dialog).getByText('Ten.')).toBeInTheDocument();
    // The page behind is still there, so the visitor does not lose their place.
    expect(screen.getByRole('heading', { name: 'Hero Title' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Trending Now' })).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Hero Title' })).toBeInTheDocument();
  });

  it('Play on the banner opens the details with the trailer already running', async () => {
    const user = userEvent.setup();
    stubApi({
      '/auth/me': { user: makeUser() },
      '/my-list': { items: [] },
      '/titles/featured': makeTitle(10, { title: 'Title 10' }),
      '/titles/movie/10': makeDetails(10, { title: 'Title 10', trailerKey: 'abc123XYZ_-' }),
      ...Object.fromEntries(
        HOME_ROWS.map((r) => [
          `/titles/rows/${r.key}`,
          { rowKey: r.key, label: r.label, results: [] },
        ]),
      ),
    });
    renderWithProviders(<App />, { route: '/' });
    await user.click(await screen.findByRole('link', { name: /play/i }));
    expect(await screen.findByTitle('Trailer for Title 10')).toBeInTheDocument();
  });

  it('a direct link to a title shows the home page underneath', async () => {
    stubSite();
    renderWithProviders(<App />, { route: '/title/movie/10' });
    expect(await screen.findByRole('dialog', { name: 'Title 10' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Hero Title' })).toBeInTheDocument();
  });
});

describe('page navigation', () => {
  it('offers a skip link to the main content', () => {
    stubSite();
    renderWithProviders(<App />, { route: '/' });
    expect(screen.getByRole('link', { name: /skip to content/i })).toHaveAttribute('href', '#main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
  });

  it('moves focus to the content and updates the tab title on navigation', async () => {
    const user = userEvent.setup();
    stubSite();
    renderWithProviders(<App />, { route: '/' });
    await screen.findByRole('heading', { name: 'Hero Title' });
    await waitFor(() => expect(document.title).toBe('Nightreel'));

    await user.click(screen.getByRole('link', { name: 'Search' }));
    expect(await screen.findByRole('heading', { name: 'Search' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus());
    expect(document.title).toBe('Search · Nightreel');
  });
});
