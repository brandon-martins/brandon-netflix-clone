import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Navbar from './Navbar';
import { makeUser, noContent, renderWithProviders, stubApi } from '../test-utils';

afterEach(() => vi.unstubAllGlobals());

describe('Navbar account area', () => {
  it('offers Sign in when nobody is signed in', async () => {
    stubApi({ '/auth/me': { user: null } });
    renderWithProviders(<Navbar />);
    expect(await screen.findByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    expect(screen.queryByRole('button', { name: /sign out/i })).not.toBeInTheDocument();
  });

  it('shows the name and Sign out, and signs out', async () => {
    const user = userEvent.setup();
    const api = stubApi({
      '/auth/me': { user: makeUser({ displayName: 'Jo' }) },
      'POST /auth/logout': noContent,
    });
    renderWithProviders(<Navbar />);

    expect(await screen.findByText('Jo')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /sign out/i }));

    expect(await screen.findByRole('link', { name: 'Sign in' })).toBeInTheDocument();
    expect(await screen.findByText('Signed out.')).toBeInTheDocument();
    expect(
      api.mock.calls.some(([u, i]) => String(u) === '/api/auth/logout' && i?.method === 'POST'),
    ).toBe(true);
  });

  it('labels guests clearly', async () => {
    stubApi({
      '/auth/me': { user: makeUser({ isGuest: true, email: null, displayName: 'Guest' }) },
    });
    renderWithProviders(<Navbar />);
    expect(await screen.findByText('Guest')).toHaveAttribute(
      'title',
      expect.stringMatching(/expire after 7 days/i),
    );
  });
});
