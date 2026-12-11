import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import TitleModal from './TitleModal';
import { errorResponse, makeDetails, makeUser, renderWithProviders, stubApi } from '../test-utils';

afterEach(() => vi.unstubAllGlobals());

const details = makeDetails(5, {
  title: 'Deep Film',
  overview: 'A deep overview.',
  releaseYear: 2021,
  rating: 8.2,
  runtimeMinutes: 125,
  tagline: 'Dive in.',
  genres: [{ id: 1, name: 'Drama' }],
  cast: [{ id: 1, name: 'Ava Okoye', character: 'The Lead', profilePath: null }],
  trailerKey: 'abc123XYZ_-',
});

const api = (extra: Record<string, unknown> = {}) =>
  stubApi({
    '/auth/me': { user: makeUser() },
    '/titles/movie/5': details,
    '/my-list': { items: [] },
    ...extra,
  });

function renderModal(
  options: Parameters<typeof renderWithProviders>[1] = { route: '/title/movie/5' },
) {
  return renderWithProviders(
    <Routes>
      <Route path="/" element={<p>Home page</p>} />
      <Route path="/title/:type/:id" element={<TitleModal />} />
    </Routes>,
    options,
  );
}

const fromHome = {
  entries: ['/', { pathname: '/title/movie/5', state: { backgroundLocation: { pathname: '/' } } }],
  index: 1,
};

describe('TitleModal', () => {
  it('opens as a labelled dialog with the full details', async () => {
    api();
    renderModal();

    expect(screen.getByRole('status', { name: /loading title details/i })).toBeInTheDocument();
    const dialog = await screen.findByRole('dialog', { name: 'Deep Film' });
    expect(dialog).toHaveAttribute('open');
    expect(screen.getByRole('heading', { name: 'Deep Film' })).toBeInTheDocument();
    expect(screen.getByText('Movie · 2021 · 2h 5m · ★ 8.2')).toBeInTheDocument();
    expect(screen.getByText('Dive in.')).toBeInTheDocument();
    expect(screen.getByText('A deep overview.')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Genres' })).toHaveTextContent('Drama');
    expect(screen.getByText('Ava Okoye')).toBeInTheDocument();
    expect(screen.getByText(/as The Lead/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'My List' })).toBeInTheDocument();
  });

  it('does not load the trailer until asked, then embeds it privately', async () => {
    const user = userEvent.setup();
    api();
    renderModal();
    await screen.findByRole('dialog', { name: 'Deep Film' });
    expect(screen.queryByTitle(/trailer for/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /watch trailer/i }));
    const frame = screen.getByTitle('Trailer for Deep Film');
    expect(frame).toHaveAttribute(
      'src',
      expect.stringContaining('https://www.youtube-nocookie.com/embed/abc123XYZ_-'),
    );
  });

  it('starts the trailer straight away when opened with Play', async () => {
    api();
    renderModal({
      entries: [{ pathname: '/title/movie/5', state: { autoplay: true } }],
    });
    expect(await screen.findByTitle('Trailer for Deep Film')).toBeInTheDocument();
  });

  it('refuses to embed a trailer key that does not look like a YouTube id', async () => {
    api({ '/titles/movie/5': { ...details, trailerKey: 'x"><script>alert(1)</script>' } });
    renderModal({ entries: [{ pathname: '/title/movie/5', state: { autoplay: true } }] });
    await screen.findByRole('dialog', { name: 'Deep Film' });
    expect(screen.queryByTitle(/trailer for/i)).not.toBeInTheDocument();
  });

  it('says so when there is no trailer', async () => {
    api({ '/titles/movie/5': { ...details, trailerKey: null } });
    renderModal();
    expect(await screen.findByText(/no trailer is available/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /watch trailer/i })).not.toBeInTheDocument();
  });

  it('closes back to where the visitor was browsing', async () => {
    const user = userEvent.setup();
    api();
    renderModal(fromHome);
    await screen.findByRole('dialog', { name: 'Deep Film' });
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(await screen.findByText('Home page')).toBeInTheDocument();
  });

  it('closes to the home page when opened from a direct link', async () => {
    const user = userEvent.setup();
    api();
    renderModal();
    await screen.findByRole('dialog', { name: 'Deep Film' });
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(await screen.findByText('Home page')).toBeInTheDocument();
  });

  it('closes when the backdrop is clicked', async () => {
    const user = userEvent.setup();
    api();
    renderModal(fromHome);
    await user.click(await screen.findByRole('dialog', { name: 'Deep Film' }));
    expect(await screen.findByText('Home page')).toBeInTheDocument();
  });

  it('locks page scrolling while open and restores it and the tab title after', async () => {
    const user = userEvent.setup();
    document.title = 'Before';
    api();
    renderModal(fromHome);
    await screen.findByRole('dialog', { name: 'Deep Film' });
    expect(document.body.style.overflow).toBe('hidden');
    await waitFor(() => expect(document.title).toBe('Deep Film · Nightreel'));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await screen.findByText('Home page');
    expect(document.body.style.overflow).toBe('');
    expect(document.title).toBe('Before');
  });

  it('shows "not found" for a missing title', async () => {
    api({ '/titles/movie/5': errorResponse(404, 'Title not found', 'NOT_FOUND') });
    renderModal();
    expect(await screen.findByRole('heading', { name: 'Title not found' })).toBeInTheDocument();
  });

  it('shows "not found" for a malformed link without calling the API', async () => {
    const fetchMock = api();
    renderModal({ route: '/title/book/abc' });
    expect(await screen.findByRole('heading', { name: 'Title not found' })).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes('/titles/'))).toBe(false);
  });

  it('shows an error with retry when the server fails', async () => {
    const user = userEvent.setup();
    let calls = 0;
    api({
      '/titles/movie/5': () => {
        calls += 1;
        return calls === 1
          ? errorResponse(502, 'The movie data provider is unavailable', 'UPSTREAM_ERROR')()
          : new Response(JSON.stringify(details));
      },
    });
    renderModal();
    expect(await screen.findByRole('alert')).toHaveTextContent(/provider is unavailable/i);
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByRole('heading', { name: 'Deep Film' })).toBeInTheDocument();
  });
});
