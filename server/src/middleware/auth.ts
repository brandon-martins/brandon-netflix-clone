import type { CookieOptions, RequestHandler } from 'express';
import type { Env } from '../config/env.js';
import type { AuthService } from '../services/auth/auth.service.js';
import { HttpError } from './errorHandler.js';

/** The name of the cookie that carries the signed session token. */
export const SESSION_COOKIE = 'nr_session';

/** Cookie settings for the session, shared by sign-in and sign-out so they always match. */
export function sessionCookieOptions(
  config: Pick<Env, 'NODE_ENV'>,
  expiresAt?: Date,
): CookieOptions {
  return {
    httpOnly: true, // not readable by JavaScript, which limits the damage of an XSS bug
    secure: config.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    ...(expiresAt ? { expires: expiresAt } : {}),
  };
}

/** Builds middleware that rejects requests without a valid session and sets `req.user`. */
export function createRequireAuth(
  auth: AuthService,
  config: Pick<Env, 'NODE_ENV'>,
): RequestHandler {
  return async (req, res, next) => {
    const token = req.cookies?.[SESSION_COOKIE];
    const user = typeof token === 'string' ? await auth.authenticate(token) : null;
    if (!user) {
      if (token) res.clearCookie(SESSION_COOKIE, sessionCookieOptions(config));
      throw new HttpError(401, 'UNAUTHENTICATED', 'Please sign in to continue');
    }
    req.user = user;
    next();
  };
}

/** True when the Origin header names the same host the request was sent to. */
function isSameHost(origin: string, host: string | undefined) {
  try {
    return Boolean(host) && new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * Extra CSRF protection on top of SameSite cookies: a browser always sends an Origin header on
 * cross-site writes, so reject any state-changing request that comes from another site.
 * The configured client origin is allowed, and so is the site's own host, which keeps preview
 * deployments and custom domains working when the API and the client share one address.
 */
export function originGuard(allowedOrigin: string): RequestHandler {
  return (req, _res, next) => {
    const safe = req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS';
    const origin = req.get('origin');
    if (!safe && origin && origin !== allowedOrigin && !isSameHost(origin, req.get('host'))) {
      throw new HttpError(403, 'BAD_ORIGIN', 'Request origin is not allowed');
    }
    next();
  };
}
