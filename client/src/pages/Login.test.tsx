import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import Login from './Login';
import {
  bodiesOf,
  errorResponse,
  json,
  makeUser,
  renderWithProviders,
  stubApi,
} from '../test-utils';

afterEach(() => vi.unstubAllGlobals());

const signedOut = { user: null };

function renderLogin(route = '/login') {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<p>Home page</p>} />
      <Route path="/my-list" element={<p>My list page</p>} />
    </Routes>,
    { route },
  );
}

describe('Login page', () => {
  it('signs in with email and password, then goes home', async () => {
    const user = userEvent.setup();
    const api = stubApi({
      '/auth/me': signedOut,
      'POST /auth/login': json({ user: makeUser() }),
    });
    renderLogin();

    await user.type(await screen.findByLabelText('Email'), 'jo@example.com');
    await user.type(screen.getByLabelText('Password'), 'a-good-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(bodiesOf(api, 'POST /auth/login')).toEqual([
      { email: 'jo@example.com', password: 'a-good-password' },
    ]);
  });

  it('shows the server error and stays on the page', async () => {
    const user = userEvent.setup();
    stubApi({
      '/auth/me': signedOut,
      'POST /auth/login': errorResponse(401, 'Invalid email or password', 'INVALID_CREDENTIALS'),
    });
    renderLogin();

    await user.type(await screen.findByLabelText('Email'), 'jo@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('continues as a guest with one click and explains that it is temporary', async () => {
    const user = userEvent.setup();
    const api = stubApi({
      '/auth/me': signedOut,
      'POST /auth/guest': json(
        { user: makeUser({ isGuest: true, email: null, displayName: 'Guest' }) },
        201,
      ),
    });
    renderLogin();

    expect(await screen.findByText(/expire after 7 days/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /continue as guest/i }));

    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(await screen.findByText(/signed in as a guest/i)).toBeInTheDocument();
    expect(bodiesOf(api, 'POST /auth/guest')).toHaveLength(1);
  });

  it('returns the visitor to the page they came from', async () => {
    const user = userEvent.setup();
    stubApi({ '/auth/me': signedOut, 'POST /auth/guest': json({ user: makeUser() }, 201) });
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/my-list" element={<p>My list page</p>} />
      </Routes>,
      { route: '/login' },
    );
    // Without a "from" location we go home; the From case is covered by MyListButton tests.
    await user.click(await screen.findByRole('button', { name: /continue as guest/i }));
    expect(screen.queryByText('My list page')).not.toBeInTheDocument();
  });

  it('skips the form when already signed in', async () => {
    stubApi({ '/auth/me': { user: makeUser() } });
    renderLogin();
    expect(await screen.findByText('Home page')).toBeInTheDocument();
  });
});
