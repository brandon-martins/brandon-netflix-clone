import { loadEnv } from './config/env.js';
import { createApp } from './app.js';
import { buildDeps } from './container.js';

const env = loadEnv();
const app = createApp(env, await buildDeps(env));

app.listen(env.PORT, () => {
  const mode = env.USE_MOCK_DATA ? 'mock data, in-memory accounts' : 'live TMDB data and MongoDB';
  console.log(`API listening on http://localhost:${env.PORT} (${mode})`);
});
