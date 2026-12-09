import { describe, expect, it } from 'vitest';
import { createMemoryUserRepo } from '../src/repositories/memory.js';
import { GUEST_DAYS, createAuthService } from '../src/services/auth/auth.service.js';
import { TEST_SECRET, fastHasher } from './helpers.js';

function setup(startAt = new Date('2026-01-01T00:00:00Z')) {
  let current = startAt;
  const users = createMemoryUserRepo();
  const auth = createAuthService({
    users,
    hasher: fastHasher,
    secret: TEST_SECRET,
    now: () => current,
  });
  return {
    users,
    auth,
    advanceDays: (d: number) => (current = new Date(current.getTime() + d * 86_400_000)),
  };
}

describe('auth service', () => {
  it('registers, hashes the password and signs the user in', async () => {
    const { auth, users } = setup();
    const session = await auth.register({ email: 'a@example.com', password: 'password123' });
    expect(session.user.displayName).toBe('a');
    expect(session.user.passwordHash).toMatch(/^scrypt\$/);
    expect(session.user.passwordHash).not.toContain('password123');
    expect((await users.findByEmail('a@example.com'))?.id).toBe(session.user.id);
    expect((await auth.authenticate(session.token))?.id).toBe(session.user.id);
  });

  it('rejects a duplicate email', async () => {
    const { auth } = setup();
    await auth.register({ email: 'a@example.com', password: 'password123' });
    await expect(
      auth.register({ email: 'a@example.com', password: 'other-pass1' }),
    ).rejects.toMatchObject({
      status: 409,
      code: 'EMAIL_TAKEN',
    });
  });

  it('gives the same error for an unknown email and a wrong password', async () => {
    const { auth } = setup();
    await auth.register({ email: 'a@example.com', password: 'password123' });
    const wrongPassword = await auth
      .login({ email: 'a@example.com', password: 'nope-nope' })
      .catch((e) => e);
    const unknownEmail = await auth
      .login({ email: 'who@example.com', password: 'nope-nope' })
      .catch((e) => e);
    expect(wrongPassword).toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
    expect(unknownEmail.message).toBe(wrongPassword.message);
    expect(unknownEmail.code).toBe(wrongPassword.code);
  });

  it('logs in with the right password', async () => {
    const { auth } = setup();
    await auth.register({ email: 'a@example.com', password: 'password123' });
    const session = await auth.login({ email: 'a@example.com', password: 'password123' });
    expect(session.user.email).toBe('a@example.com');
  });

  it('creates guests that expire in 7 days and cannot log in with a password', async () => {
    const { auth, advanceDays } = setup();
    const guest = await auth.createGuest();
    expect(GUEST_DAYS).toBe(7);
    expect(guest.user.isGuest).toBe(true);
    expect(guest.user.passwordHash).toBeNull();
    expect(guest.expiresAt.getTime() - Date.UTC(2026, 0, 1)).toBe(7 * 86_400_000);
    expect(await auth.authenticate(guest.token)).not.toBeNull();
    await expect(
      auth.login({ email: guest.user.email, password: 'anything1' }),
    ).rejects.toMatchObject({
      status: 401,
    });
    advanceDays(7.01);
    expect(await auth.authenticate(guest.token)).toBeNull();
  });

  it('ends a normal session after 7 days', async () => {
    const { auth, advanceDays } = setup();
    const { token } = await auth.register({ email: 'a@example.com', password: 'password123' });
    advanceDays(6.9);
    expect(await auth.authenticate(token)).not.toBeNull();
    advanceDays(0.2);
    expect(await auth.authenticate(token)).toBeNull();
  });

  it('rejects tampered, foreign and garbage tokens', async () => {
    const { auth } = setup();
    const { token } = await auth.register({ email: 'a@example.com', password: 'password123' });
    const other = setup();
    const foreign = (await other.auth.register({ email: 'b@example.com', password: 'password123' }))
      .token;
    const [h, p, s] = token.split('.');
    expect(await auth.authenticate(`${h}.${p}.${s!.slice(0, -2)}xx`)).toBeNull();
    expect(await auth.authenticate(foreign)).toBeNull();
    expect(await auth.authenticate('not-a-token')).toBeNull();
    // An unsigned token claiming to be this user must not be accepted.
    const none = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${p}.`;
    expect(await auth.authenticate(none)).toBeNull();
  });

  it('rejects a valid token whose user no longer exists', async () => {
    const { auth } = setup();
    const guest = await auth.createGuest();
    // Simulate the database TTL cleanup removing the guest: a fresh, empty user store.
    const fresh = createAuthService({
      users: createMemoryUserRepo(),
      hasher: fastHasher,
      secret: TEST_SECRET,
    });
    expect(await fresh.authenticate(guest.token)).toBeNull();
  });
});
