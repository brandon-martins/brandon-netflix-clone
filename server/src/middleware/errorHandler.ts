import type { ErrorRequestHandler, RequestHandler } from 'express';

/** An error with an HTTP status and a stable code that is safe to show to clients. */
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Answers 404 for any route that did not match. */
export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
};

/** Turns any error into the API's standard JSON error response. */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const status = err instanceof HttpError ? err.status : 500;
  const code = err instanceof HttpError ? err.code : 'INTERNAL_ERROR';
  const message = status === 500 ? 'Something went wrong' : err.message;
  if (status === 500) req.log?.error({ err }, 'Unhandled error');
  res.status(status).json({ error: { code, message } });
};
