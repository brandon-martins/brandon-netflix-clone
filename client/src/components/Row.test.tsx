import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Row from './Row';
import { errorResponse, makeTitle, renderWithProviders, stubApi } from '../test-utils';

afterEach(() => vi.unstubAllGlobals());

const rowBody = (results = [makeTitle(1), makeTitle(2, { mediaType: 'tv' }), makeTitle(3)]) => ({
  rowKey: 'trending',
  label: 'Trending Now',
  results,
});

describe('Row', () => {
  it('shows a loading skeleton, then the titles as links to their details', async () => {
    stubApi({ '/titles/rows/trending': rowBody() });
    renderWithProviders(<Row rowKey="trending" label="Trending Now" />);

    expect(screen.getByRole('status', { name: /loading trending now/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Trending Now' })).toBeInTheDocument();

    const second = await screen.findByRole('link', { name: 'Title 2' });
    expect(second).toHaveAttribute('href', '/title/tv/2');
    expect(screen.getAllByRole('link')).toHaveLength(3);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows a title on the card when there is no poster', async () => {
    stubApi({ '/titles/rows/trending': rowBody([makeTitle(9, { title: 'No Poster Film' })]) });
    renderWithProviders(<Row rowKey="trending" label="Trending Now" />);
    expect(await screen.findByText('No Poster Film')).toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    stubApi({ '/titles/rows/trending': rowBody([]) });
    renderWithProviders(<Row rowKey="trending" label="Trending Now" />);
    expect(await screen.findByText(/nothing to show here yet/i)).toBeInTheDocument();
  });

  it('shows the error message and recovers on Retry', async () => {
    const user = userEvent.setup();
    let calls = 0;
    stubApi({
      '/titles/rows/trending': () => {
        calls += 1;
        return calls === 1
          ? errorResponse(500, 'The movie data provider is unavailable')()
          : new Response(JSON.stringify(rowBody()));
      },
    });
    renderWithProviders(<Row rowKey="trending" label="Trending Now" />);

    expect(await screen.findByRole('alert')).toHaveTextContent(/provider is unavailable/i);
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByRole('link', { name: 'Title 1' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('moves focus between cards with the left and right arrow keys', async () => {
    const user = userEvent.setup();
    stubApi({ '/titles/rows/trending': rowBody() });
    renderWithProviders(<Row rowKey="trending" label="Trending Now" />);
    await screen.findByRole('link', { name: 'Title 1' });

    await user.tab();
    expect(screen.getByRole('link', { name: 'Title 1' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('link', { name: 'Title 2' })).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(screen.getByRole('link', { name: 'Title 3' })).toHaveFocus(); // stops at the end
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('link', { name: 'Title 2' })).toHaveFocus();
  });
});
