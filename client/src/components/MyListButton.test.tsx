import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import MyListButton from './MyListButton';
import {
  bodiesOf,
  errorResponse,
  json,
  makeItem,
  makeTitle,
  makeUser,
  noContent,
  renderWithProviders,
  stubApi,
} from '../test-utils';

afterEach(() => vi.unstubAllGlobals());

const title = makeTitle(5, { title: 'Saved Film' });
const signedIn = { '/auth/me': { user: makeUser() } };

function renderButton() {
  return renderWithProviders(
    <Routes>
      <Route path="/" element={<MyListButton title={title} />} />
      <Route path="/login" element={<p>Login page</p>} />
    </Routes>,
  );
}

describe('MyListButton', () => {
  it('sends signed-out visitors to sign in', async () => {
    const user = userEvent.setup();
    stubApi({ '/auth/me': { user: null } });
    renderButton();
    const button = await screen.findByRole('button', { name: 'My List' });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
    expect(await screen.findByText('Login page')).toBeInTheDocument();
  });

  it('adds a title, flipping instantly before the server answers', async () => {
    const user = userEvent.setup();
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const api = stubApi({
      ...signedIn,
      '/my-list': { items: [] },
      'POST /my-list': async () => {
        await gate;
        return json({ item: makeItem(5) }, 201)();
      },
    });
    renderButton();

    const button = await screen.findByRole('button', { name: 'My List' });
    await waitFor(() => expect(button).toBeEnabled());
    expect(button).toHaveAttribute('aria-pressed', 'false');

    await user.click(button);
    await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'true')); // before the server replied
    release();

    expect(await screen.findByText('Added Saved Film to My List.')).toBeInTheDocument();
    expect(bodiesOf(api, 'POST /my-list')).toEqual([{ tmdbId: 5, mediaType: 'movie' }]);
  });

  it('rolls back and explains when the server refuses', async () => {
    const user = userEvent.setup();
    stubApi({
      ...signedIn,
      '/my-list': { items: [] },
      'POST /my-list': errorResponse(
        403,
        'Your list is full (50 titles). Remove something to add more.',
        'LIST_FULL',
      ),
    });
    renderButton();

    const button = await screen.findByRole('button', { name: 'My List' });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);

    expect(await screen.findByRole('alert')).toHaveTextContent(/list is full/i);
    await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'false'));
  });

  it('removes a title that is already saved', async () => {
    const user = userEvent.setup();
    const api = stubApi({
      ...signedIn,
      '/my-list': { items: [makeItem(5)] },
      'DELETE /my-list/movie/5': noContent,
    });
    renderButton();

    const button = await screen.findByRole('button', { name: 'My List' });
    await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'true'));
    await user.click(button);

    expect(await screen.findByText('Removed Saved Film from My List.')).toBeInTheDocument();
    expect(
      api.mock.calls.some(
        ([u, i]) => String(u) === '/api/my-list/movie/5' && i?.method === 'DELETE',
      ),
    ).toBe(true);
  });
});
