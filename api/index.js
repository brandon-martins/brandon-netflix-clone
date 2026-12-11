// Vercel serverless entry point. All /api/* requests are rewritten here (see vercel.json).
// It loads the compiled server (npm run build creates server/dist), so no TypeScript step is
// needed at runtime.
import { createLazyHandler } from '../server/dist/handler.js';

export default createLazyHandler();
