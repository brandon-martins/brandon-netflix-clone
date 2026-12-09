import type { UserRecord } from '../repositories/types.js';

declare module 'express-serve-static-core' {
  interface Request {
    /** Set by the requireAuth middleware. */
    user?: UserRecord;
  }
}
