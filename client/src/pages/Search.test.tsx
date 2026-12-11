import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Search from './Search';
import { errorResponse, makeTitle, renderWithProviders, stubApi } from '../test-utils';

afterEach(() => vi.unstubAllGlobals());

const result = (
  q: string,
  titles = [
    makeTitle(1, { title: 'Harbor Lights' }),
    makeTitle(2, { mediaType: 'tv', title: 'Harbor Nights' }),
  ],
) => ({
  query: q,
  results: titles,
});

const searchCalls = (fn: ReturnType<typeof stubApi>) =>
  fn.mock.calls.map(([u]) => String(u)).filter((u) => u.startsWith('/api/titles/search'));

describe('Search page', () => {
  it('starts with an invitation, not an empty grid', () => {
    stubApi({});
    renderWithProviders(<Search />, { route: '/search' });
    expect(screen.getByRole('searchbox', { name: /search movies and shows/i })).toBeInTheDocument();
    expect(screen.getByText(/type a title to start searching/i)).toBeInTheDocument();
  });

  it('waits for a pause in typing, then shows matching titles and announces the count', async () => {
    const user = userEvent.setup();
    const api = stubApi({ '/titles/search?q=harbor': result('harbor') });
    renderWithProviders(<Search />, { route: '/search' });

    await user.type(screen.getByRole('searchbox'), 'harbor');
    expect(searchCalls(api)).toHaveLength(0); // still inside the debounce window

    const first = await screen.findByRole('link', { name: 'Harbor Lights' });
    expect(first).toHaveAttribute('href', '/title/movie/1');
    expect(screen.getByRole('link', { name: 'Harbor Nights' })).toHaveAttribute(
      'href',
      '/title/tv/2',
    );
    expect(await screen.findByText('2 results for “harbor”')).toBeInTheDocument();
    expect(searchCalls(api)).toEqual(['/api/titles/search?q=harbor']); // one request, not six
  });

  it('says when nothing matches', async () => {
    const user = userEvent.setup();
    stubApi({ '/titles/search?q=zzzz': result('zzzz', []) });
    renderWithProviders(<Search />, { route: '/search' });
    await user.type(screen.getByRole('searchbox'), 'zzzz');
    expect(await screen.findByText(/no titles match “zzzz”/i)).toBeInTheDocument();
    expect(screen.getByText('0 results for “zzzz”')).toBeInTheDocument();
  });

  it('shows an error with retry', async () => {
    const user = userEvent.setup();
    let calls = 0;
    stubApi({
      '/titles/search?q=oops': () => {
        calls += 1;
        return calls === 1
          ? errorResponse(502, 'The movie data provider is unavailable')()
          : new Response(JSON.stringify(result('oops')));
      },
    });
    renderWithProviders(<Search />, { route: '/search' });
    await user.type(screen.getByRole('searchbox'), 'oops');
    expect(await screen.findByRole('alert')).toHaveTextContent(/provider is unavailable/i);
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByRole('link', { name: 'Harbor Lights' })).toBeInTheDocument();
  });

  it('searches immediately for a shared link and fills the box', async () => {
    stubApi({ '/titles/search?q=harbor': result('harbor') });
    renderWithProviders(<Search />, { route: '/search?q=harbor' });
    expect(screen.getByRole('searchbox')).toHaveValue('harbor');
    expect(await screen.findByRole('link', { name: 'Harbor Lights' })).toBeInTheDocument();
  });

  it('returns to the invitation when the box is cleared', async () => {
    const user = userEvent.setup();
    stubApi({ '/titles/search?q=harbor': result('harbor') });
    renderWithProviders(<Search />, { route: '/search?q=harbor' });
    await screen.findByRole('link', { name: 'Harbor Lights' });
    await user.clear(screen.getByRole('searchbox'));
    expect(await screen.findByText(/type a title to start searching/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Harbor Lights' })).not.toBeInTheDocument();
  });

  it('ignores a search made only of spaces', async () => {
    const user = userEvent.setup();
    const api = stubApi({});
    renderWithProviders(<Search />, { route: '/search' });
    await user.type(screen.getByRole('searchbox'), '   ');
    await new Promise((r) => setTimeout(r, 450));
    expect(searchCalls(api)).toHaveLength(0);
  });
});
