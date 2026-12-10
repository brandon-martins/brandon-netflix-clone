import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import Field from '../components/Field';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useAuth, useRegister } from '../features/auth/useAuth';

/** The account creation page. */
export default function Register() {
  useDocumentTitle('Create account · Nightreel');
  const { user } = useAuth();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  const register = useRegister();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (user) return <Navigate to={from} replace />;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    register.mutate({
      email,
      password,
      ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
    });
  }

  return (
    <section className="gutter-x mx-auto max-w-sm pt-28">
      <h1 className="text-3xl font-bold">Create account</h1>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <Field
          label="Name (optional)"
          autoComplete="nickname"
          maxLength={40}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />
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
          autoComplete="new-password"
          required
          minLength={8}
          hint="At least 8 characters."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {register.error && (
          <p role="alert" className="text-sm text-error">
            {register.error.message}
          </p>
        )}
        <button
          type="submit"
          disabled={register.isPending}
          className="w-full rounded bg-accent py-2 font-semibold hover:bg-accent-hover disabled:opacity-60"
        >
          {register.isPending ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="mt-8 text-sm text-ink-muted">
        Already have an account?{' '}
        <Link to="/login" state={{ from }} className="font-semibold text-ink underline">
          Sign in
        </Link>
      </p>
    </section>
  );
}
