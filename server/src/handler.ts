import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { buildDeps } from './container.js';

type Listener = (req: IncomingMessage, res: ServerResponse) => void;
/** Builds the request listener; the handler calls it once and reuses the result. */
export type AppFactory = () => Promise<Listener>;

const fromEnvironment: AppFactory = async () => {
  const env = loadEnv();
  return createApp(env, await buildDeps(env)) as unknown as Listener;
};

/**
 * A request handler for serverless hosts (Vercel). The app is built on the first request and
 * reused afterwards, so database connections are opened once per warm instance. If start-up
 * fails (for example the database is unreachable), the request gets a generic 503 and the next
 * request tries again instead of caching the failure.
 */
export function createLazyHandler(
  factory: AppFactory = fromEnvironment,
  log: (error: unknown) => void = console.error,
) {
  let pending: Promise<Listener> | undefined;

  return async function handler(req: IncomingMessage, res: ServerResponse) {
    try {
      pending ??= factory().catch((error) => {
        pending = undefined;
        throw error;
      });
      (await pending)(req, res);
    } catch (error) {
      // Details go to the server log only. Config errors can name settings, so never send them out.
      log(error);
      if (!res.headersSent) {
        res.statusCode = 503;
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Retry-After', '5');
        res.end(
          JSON.stringify({
            error: {
              code: 'SERVICE_UNAVAILABLE',
              message: 'The service is unavailable right now. Please try again shortly.',
            },
          }),
        );
      }
    }
  };
}
