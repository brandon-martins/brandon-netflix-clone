import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MyList from './MyList';
import {
  errorResponse,
  makeItem,
  makeUser,
  noContent,
  renderWithProviders,
  stubApi,
} from '../test-utils';

afterEach(() => vi.unstubAllGlobals());

const signedIn = { '/auth/me': { user: makeUser() } };

describe('My List page', () => {
  it('asks signed-out visitors to sign in', async () => {
    stubApi({ '/auth/me': { user: null } });
    renderWithProviders(<MyList />);
    expect(await screen.findByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('heading', { name: 'My List' })).toBeInTheDocument();
  });

  it('shows a friendly empty state', async () => {
    stubApi({ ...signedIn, '/my-list': { items: [] } });
    renderWithProviders(<MyList />);
    expect(await screen.findByText(/your list is empty/i)).toBeInTheDocument();
  });

  it('shows saved titles as links to their details', async () => {
    stubApi({
      ...signedIn,
      '/my-list': { items: [makeItem(1), makeItem(2, { mediaType: 'tv' })] },
    });
    renderWithProviders(<MyList />);
    expect(await screen.findByRole('link', { name: 'Title 2' })).toHaveAttribute(
      'href',
      '/title/tv/2',
    );
    expect(screen.getAllByRole('button', { name: /^remove/i })).toHaveLength(2);
  });

  it('removes a title, and it stays gone after the list is re-fetched', async () => {
    const user = userEvent.setup();
    // Behave like the real server: the list shrinks once the delete has happened.
    let items = [makeItem(1), makeItem(2)];
    stubApi({
      ...signedIn,
      '/my-list': () => new Response(JSON.stringify({ items })),
      'DELETE /my-list/movie/1': () => {
        items = items.filter((i) => i.id !== 1);
        return noContent();
      },
    });
    renderWithProviders(<MyList />);
    await user.click(await screen.findByRole('button', { name: 'Remove Title 1 from My List' }));
    await screen.findByText('Removed Title 1 from My List.');
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'Title 1' })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('link', { name: 'Title 2' })).toBeInTheDocument();
  });

  it('shows an error with retry', async () => {
    const user = userEvent.setup();
    let calls = 0;
    stubApi({
      ...signedIn,
      '/my-list': () => {
        calls += 1;
        return calls === 1
          ? errorResponse(500, 'Something went wrong. Please try again.')()
          : new Response(JSON.stringify({ items: [makeItem(1)] }));
      },
    });
    renderWithProviders(<MyList />);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByRole('link', { name: 'Title 1' })).toBeInTheDocument();
  });
});
