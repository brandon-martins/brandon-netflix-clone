import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import type { Env } from './config/env.js';
import { healthRouter } from './routes/health.js';
import { createTitlesRouter } from './routes/titles.js';
import type { CatalogService } from './services/catalog/catalog.service.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

/** The services the API needs, passed in so tests can swap them. */
export interface AppDeps {
  catalog: CatalogService;
}

/** Builds the Express app with its security middleware and routes. */
export function createApp(config: Pick<Env, 'CLIENT_ORIGIN' | 'NODE_ENV'>, { catalog }: AppDeps) {
  const app = express();

  app.disable('x-powered-by');
  // Vercel and most hosts sit behind a proxy; needed for correct client IPs in rate limiting.
  app.set('trust proxy', 1);

  if (config.NODE_ENV !== 'test') app.use(pinoHttp());
  app.use(helmet());
  app.use(cors({ origin: config.CLIENT_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());
  app.use(
    '/api',
    rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-7', legacyHeaders: false }),
  );

  app.use('/api/health', healthRouter);
  app.use('/api/titles', createTitlesRouter(catalog));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
