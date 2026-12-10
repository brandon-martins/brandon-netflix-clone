import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import Register from './Register';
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

function renderRegister() {
  return renderWithProviders(
    <Routes>
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<p>Home page</p>} />
    </Routes>,
    { route: '/register' },
  );
}

describe('Register page', () => {
  it('creates an account and signs in, sending the optional name only when given', async () => {
    const user = userEvent.setup();
    const api = stubApi({
      '/auth/me': signedOut,
      'POST /auth/register': json({ user: makeUser({ displayName: 'Jo' }) }, 201),
    });
    renderRegister();

    await user.type(await screen.findByLabelText(/name/i), 'Jo');
    await user.type(screen.getByLabelText('Email'), 'jo@example.com');
    await user.type(screen.getByLabelText('Password'), 'a-good-password');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(bodiesOf(api, 'POST /auth/register')).toEqual([
      { email: 'jo@example.com', password: 'a-good-password', displayName: 'Jo' },
    ]);
  });

  it('omits the name when left blank', async () => {
    const user = userEvent.setup();
    const api = stubApi({
      '/auth/me': signedOut,
      'POST /auth/register': json({ user: makeUser() }, 201),
    });
    renderRegister();
    await user.type(await screen.findByLabelText('Email'), 'jo@example.com');
    await user.type(screen.getByLabelText('Password'), 'a-good-password');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    await screen.findByText('Home page');
    expect(bodiesOf(api, 'POST /auth/register')).toEqual([
      { email: 'jo@example.com', password: 'a-good-password' },
    ]);
  });

  it('shows a clear message when the email is taken', async () => {
    const user = userEvent.setup();
    stubApi({
      '/auth/me': signedOut,
      'POST /auth/register': errorResponse(
        409,
        'An account with this email already exists',
        'EMAIL_TAKEN',
      ),
    });
    renderRegister();
    await user.type(await screen.findByLabelText('Email'), 'jo@example.com');
    await user.type(screen.getByLabelText('Password'), 'a-good-password');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already exists/i);
  });
});
