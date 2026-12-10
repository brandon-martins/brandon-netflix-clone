import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Banner from './Banner';
import { errorResponse, makeTitle, renderWithProviders, stubApi } from '../test-utils';

afterEach(() => vi.unstubAllGlobals());

describe('Banner', () => {
  it('shows the featured title with a Play link to its details', async () => {
    stubApi({
      '/titles/featured': makeTitle(7, {
        title: 'Featured Show',
        mediaType: 'tv',
        overview: 'A gripping overview.',
        releaseYear: 2023,
        rating: 8.1,
      }),
    });
    renderWithProviders(<Banner />);

    expect(screen.getByRole('status', { name: /loading featured/i })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Featured Show' })).toBeInTheDocument();
    expect(screen.getByText('A gripping overview.')).toBeInTheDocument();
    expect(screen.getByText(/Series · 2023 · ★ 8.1/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /play/i })).toHaveAttribute('href', '/title/tv/7');
    expect(screen.getByRole('button', { name: 'My List' })).toBeInTheDocument();
  });

  it('copes with a title that has no overview, year or rating', async () => {
    stubApi({
      '/titles/featured': makeTitle(1, { overview: '', releaseYear: null, rating: null }),
    });
    renderWithProviders(<Banner />);
    expect(await screen.findByRole('heading', { name: 'Title 1' })).toBeInTheDocument();
    expect(screen.getByText('Movie')).toBeInTheDocument();
  });

  it('shows an error with retry', async () => {
    const user = userEvent.setup();
    let calls = 0;
    stubApi({
      '/titles/featured': () => {
        calls += 1;
        return calls === 1
          ? errorResponse(503, 'No featured title is available right now')()
          : new Response(JSON.stringify(makeTitle(2, { title: 'Second Try' })));
      },
    });
    renderWithProviders(<Banner />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/no featured title/i);
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByRole('heading', { name: 'Second Try' })).toBeInTheDocument();
  });
});
