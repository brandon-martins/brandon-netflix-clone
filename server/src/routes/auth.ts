import { Router, type Response } from 'express';
import { z } from 'zod';
import type { Env } from '../config/env.js';
import { SESSION_COOKIE, sessionCookieOptions } from '../middleware/auth.js';
import { parseInput } from '../middleware/validate.js';
import type { UserRecord } from '../repositories/types.js';
import type { AuthService, Session } from '../services/auth/auth.service.js';

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('must be a valid email address').max(254));
const password = z
  .string()
  .min(8, 'must be at least 8 characters')
  .max(128, 'must be at most 128 characters');

const registerBody = z.object({
  email,
  password,
  displayName: z.string().trim().min(1).max(40).optional(),
});
const loginBody = z.object({ email, password: z.string().min(1).max(128) });

/** The account fields that are safe to send to the browser. */
export function publicUser(user: UserRecord) {
  return {
    id: user.id,
    // Guest emails are synthetic placeholders, so they are not shown.
    email: user.isGuest ? null : user.email,
    displayName: user.displayName,
    isGuest: user.isGuest,
    expiresAt: user.expiresAt?.toISOString() ?? null,
  };
}

/** Builds the router for register, login, guest, logout and the current user. */
export function createAuthRouter(auth: AuthService, config: Pick<Env, 'NODE_ENV'>) {
  const router = Router();

  function startSession(res: Response, session: Session, status = 200) {
    res.cookie(SESSION_COOKIE, session.token, sessionCookieOptions(config, session.expiresAt));
    res.status(status).json({ user: publicUser(session.user) });
  }

  router.post('/register', async (req, res) => {
    const input = parseInput(registerBody, req.body);
    startSession(res, await auth.register(input), 201);
  });

  router.post('/login', async (req, res) => {
    const input = parseInput(loginBody, req.body);
    startSession(res, await auth.login(input));
  });

  router.post('/guest', async (_req, res) => {
    startSession(res, await auth.createGuest(), 201);
  });

  router.post('/logout', (_req, res) => {
    res.clearCookie(SESSION_COOKIE, sessionCookieOptions(config));
    res.status(204).end();
  });

  // "Who am I?" is a question with a valid answer when nobody is signed in, so it answers 200 with
  // { user: null } instead of 401 (which would also put red errors in every visitor's console).
  router.get('/me', async (req, res) => {
    const token = req.cookies?.[SESSION_COOKIE];
    const user = typeof token === 'string' ? await auth.authenticate(token) : null;
    if (!user && token) res.clearCookie(SESSION_COOKIE, sessionCookieOptions(config));
    res.json({ user: user ? publicUser(user) : null });
  });

  return router;
}
