import { randomUUID } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { HttpError } from '../../middleware/errorHandler.js';
import type { UserRecord, UserRepo } from '../../repositories/types.js';
import type { PasswordHasher } from './password.js';

/** How long a registered user stays signed in. */
export const SESSION_DAYS = 7;
/** How long a guest account lives before the database removes it. */
export const GUEST_DAYS = 7;

/** A signed-in user with the token to put in their cookie. */
export interface Session {
  user: UserRecord;
  token: string;
  expiresAt: Date;
}

/** What the auth service needs; the clock is injectable so tests can control time. */
export interface AuthDeps {
  users: UserRepo;
  hasher: PasswordHasher;
  secret: string;
  now?: () => Date;
}

const addDays = (date: Date, days: number) => new Date(date.getTime() + days * 86_400_000);

/** Builds the service that registers, signs in, verifies and creates guest sessions. */
export function createAuthService({ users, hasher, secret, now = () => new Date() }: AuthDeps) {
  const key = new TextEncoder().encode(secret);
  let dummyHash: Promise<string> | undefined;

  async function issue(user: UserRecord): Promise<Session> {
    // A guest's session ends exactly when their account does.
    const expiresAt = user.expiresAt ?? addDays(now(), SESSION_DAYS);
    const token = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(user.id)
      .setIssuedAt(Math.floor(now().getTime() / 1000))
      .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
      .sign(key);
    return { user, token, expiresAt };
  }

  const invalidCredentials = () =>
    new HttpError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');

  return {
    async register(input: { email: string; password: string; displayName?: string }) {
      const user = await users.create({
        email: input.email,
        passwordHash: await hasher.hash(input.password),
        displayName: input.displayName ?? input.email.split('@')[0]!,
        isGuest: false,
        expiresAt: null,
      });
      return issue(user);
    },

    async login(input: { email: string; password: string }) {
      const user = await users.findByEmail(input.email);
      if (!user?.passwordHash) {
        // Do the same amount of work as a real check so timing does not reveal which emails exist.
        dummyHash ??= hasher.hash(randomUUID());
        await hasher.verify(input.password, await dummyHash);
        throw invalidCredentials();
      }
      if (!(await hasher.verify(input.password, user.passwordHash))) throw invalidCredentials();
      return issue(user);
    },

    async createGuest() {
      const user = await users.create({
        email: `guest-${randomUUID()}@guest.invalid`,
        passwordHash: null,
        displayName: 'Guest',
        isGuest: true,
        expiresAt: addDays(now(), GUEST_DAYS),
      });
      return issue(user);
    },

    /** Returns the signed-in user for a session token, or null if it is invalid or expired. */
    async authenticate(token: string): Promise<UserRecord | null> {
      try {
        const { payload } = await jwtVerify(token, key, {
          algorithms: ['HS256'],
          currentDate: now(),
        });
        if (!payload.sub) return null;
        const user = await users.findById(payload.sub);
        if (!user) return null;
        if (user.expiresAt && user.expiresAt.getTime() <= now().getTime()) return null;
        return user;
      } catch {
        return null;
      }
    },
  };
}

/** The auth service type, so routes and middleware can depend on it. */
export type AuthService = ReturnType<typeof createAuthService>;
