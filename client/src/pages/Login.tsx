import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import Field from '../components/Field';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useAuth, useGuestLogin, useLogin } from '../features/auth/useAuth';

/** The sign-in page: email and password, or continue as a guest. */
export default function Login() {
  useDocumentTitle('Sign in · Nightreel');
  const { user } = useAuth();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  const login = useLogin();
  const guest = useGuestLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (user) return <Navigate to={from} replace />;

  const error = login.error ?? guest.error;
  const busy = login.isPending || guest.isPending;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    login.mutate({ email, password });
  }

  return (
    <section className="gutter-x mx-auto max-w-sm pt-28">
      <h1 className="text-3xl font-bold">Sign in</h1>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && (
          <p role="alert" className="text-sm text-error">
            {error.message}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded bg-accent py-2 font-semibold hover:bg-accent-hover disabled:opacity-60"
        >
          {login.isPending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-ink-muted">
        <span className="h-px flex-1 bg-white/10" />
        or
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <button
        type="button"
        onClick={() => guest.mutate()}
        disabled={busy}
        className="w-full rounded bg-white/10 py-2 font-semibold hover:bg-white/20 disabled:opacity-60"
      >
        {guest.isPending ? 'Setting up…' : 'Continue as guest'}
      </button>
      <p className="mt-2 text-xs text-ink-muted">
        Guest accounts are temporary and expire after 7 days.
      </p>

      <p className="mt-8 text-sm text-ink-muted">
        New here?{' '}
        <Link to="/register" state={{ from }} className="font-semibold text-ink underline">
          Create an account
        </Link>
      </p>
    </section>
  );
}
