import { apiGet, apiPost } from './client';
import type { User } from './types';

/** The signed-in user, or null when nobody is signed in. */
export async function getMe(signal?: AbortSignal): Promise<User | null> {
  return (await apiGet<{ user: User | null }>('/auth/me', { signal })).user;
}

/** Sign in with an email and password; resolves to the signed-in user. */
export const login = (input: { email: string; password: string }) =>
  apiPost<{ user: User }>('/auth/login', input).then((r) => r.user);

/** Create an account and sign in; resolves to the new user. */
export const register = (input: { email: string; password: string; displayName?: string }) =>
  apiPost<{ user: User }>('/auth/register', input).then((r) => r.user);

/** Create a temporary guest account and sign in; resolves to the guest. */
export const continueAsGuest = () => apiPost<{ user: User }>('/auth/guest').then((r) => r.user);

/** Sign out and clear the session cookie. */
export const logout = () => apiPost<void>('/auth/logout');
