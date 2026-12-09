import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { pinoHttp } from 'pino-http';
import type { Env } from './config/env.js';
import { createRequireAuth, originGuard } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { limiter } from './middleware/rateLimit.js';
import type { MyListRepo } from './repositories/types.js';
import { createAuthRouter } from './routes/auth.js';
import { healthRouter } from './routes/health.js';
import { createMyListRouter } from './routes/myList.js';
import { createTitlesRouter } from './routes/titles.js';
import type { AuthService } from './services/auth/auth.service.js';
import type { CatalogService } from './services/catalog/catalog.service.js';

/** The services the API needs, passed in so tests can swap them. */
export interface AppDeps {
  catalog: CatalogService;
  auth: AuthService;
  myList: MyListRepo;
}

/** Builds the Express app with its security middleware and routes. */
export function createApp(
  config: Pick<Env, 'CLIENT_ORIGIN' | 'NODE_ENV'>,
  { catalog, auth, myList }: AppDeps,
) {
  const app = express();

  app.disable('x-powered-by');
  // Vercel and most hosts sit behind a proxy; needed for correct client IPs in rate limiting.
  app.set('trust proxy', 1);

  if (config.NODE_ENV !== 'test') app.use(pinoHttp());
  app.use(helmet());
  app.use(cors({ origin: config.CLIENT_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());
  app.use('/api', originGuard(config.CLIENT_ORIGIN));

  app.use('/api', limiter(60_000, 120));
  // Stricter limits where abuse would be most useful to an attacker.
  app.use(['/api/auth/login', '/api/auth/register'], limiter(15 * 60_000, 20));
  app.use('/api/auth/guest', limiter(60 * 60_000, 5));

  const requireAuth = createRequireAuth(auth, config);

  app.use('/api/health', healthRouter);
  app.use('/api/titles', createTitlesRouter(catalog));
  app.use('/api/auth', createAuthRouter(auth, config));
  app.use('/api/my-list', createMyListRouter(myList, catalog, requireAuth));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
