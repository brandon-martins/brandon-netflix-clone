import { loadEnv } from './config/env.js';
import { createApp } from './app.js';
import { buildCatalog } from './container.js';

const env = loadEnv();
const catalog = await buildCatalog(env);
const app = createApp(env, { catalog });

app.listen(env.PORT, () => {
  const mode = env.USE_MOCK_DATA ? 'mock data' : 'live TMDB data';
  console.log(`API listening on http://localhost:${env.PORT} (${mode})`);
});
