import { afterEach, describe, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { expectNoA11yViolations } from './a11y';
import App from './App';
import { HOME_ROWS } from './lib/rows';
import {
  makeDetails,
  makeItem,
  makeTitle,
  makeUser,
  renderWithProviders,
  stubApi,
} from './test-utils';

afterEach(() => vi.unstubAllGlobals());

function stubSite({ signedIn = true } = {}) {
  const routes: Record<string, unknown> = {
    '/auth/me': { user: signedIn ? makeUser() : null },
    '/my-list': { items: [makeItem(10), makeItem(11, { mediaType: 'tv' })] },
    '/titles/featured': makeTitle(1, {
      title: 'Hero Title',
      backdropPath: '/b.jpg',
      overview: 'Hero overview.',
    }),
    '/titles/movie/10': makeDetails(10, {
      title: 'Title 10',
      posterPath: '/p.jpg',
      genres: [{ id: 1, name: 'Drama' }],
      cast: [{ id: 1, name: 'Ava Okoye', character: 'Lead', profilePath: null }],
      trailerKey: 'abc123XYZ_-',
    }),
    '/titles/search?q=title': {
      query: 'title',
      results: [makeTitle(10, { posterPath: '/p.jpg' }), makeTitle(11)],
    },
  };
  for (const row of HOME_ROWS) {
    routes[`/titles/rows/${row.key}`] = {
      rowKey: row.key,
      label: row.label,
      results: [makeTitle(10, { posterPath: '/p.jpg' }), makeTitle(11)],
    };
  }
  return stubApi(routes);
}

/** Automated accessibility checks (axe) on every screen, in the states a visitor actually sees. */
describe('accessibility (axe)', () => {
  it('home page with banner and rows', async () => {
    stubSite();
    renderWithProviders(<App />, { route: '/' });
    await screen.findByRole('heading', { name: 'Hero Title' });
    await screen.findAllByRole('link', { name: 'Title 10' });
    await expectNoA11yViolations();
  });

  it('home page while loading', async () => {
    stubSite();
    renderWithProviders(<App />, { route: '/' });
    await expectNoA11yViolations();
  });

  it('search page with results', async () => {
    stubSite();
    renderWithProviders(<App />, { route: '/search?q=title' });
    await screen.findByText(/2 results for/i);
    await expectNoA11yViolations();
  });

  it('search page before searching', async () => {
    stubSite();
    renderWithProviders(<App />, { route: '/search' });
    await screen.findByText(/type a title/i);
    await expectNoA11yViolations();
  });

  it('sign in and register pages', async () => {
    stubSite({ signedIn: false });
    const login = renderWithProviders(<App />, { route: '/login' });
    await screen.findByRole('button', { name: /continue as guest/i });
    await expectNoA11yViolations();
    login.unmount();
    renderWithProviders(<App />, { route: '/register' });
    await screen.findByRole('button', { name: 'Create account' });
    await expectNoA11yViolations();
  });

  it('My List with saved titles, and signed out', async () => {
    stubSite();
    const list = renderWithProviders(<App />, { route: '/my-list' });
    await screen.findByRole('link', { name: 'Title 10' });
    await expectNoA11yViolations();
    list.unmount();
    stubSite({ signedIn: false });
    renderWithProviders(<App />, { route: '/my-list' });
    await screen.findByText(/sign in to save titles/i);
    await expectNoA11yViolations();
  });

  it('the details dialog', async () => {
    stubSite();
    renderWithProviders(<App />, { route: '/title/movie/10' });
    await screen.findByText('Ava Okoye');
    await expectNoA11yViolations();
  });
});

describe('accessibility harness', () => {
  it('actually catches problems (an image with no alt text fails)', async () => {
    const { container } = renderWithProviders(<img src="x.png" />);
    await expect(expectNoA11yViolations(container)).rejects.toThrow(/image-alt/);
  });
});
