import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests run against the production build of the client and the API in mock-data mode,
 * so they need no TMDB key or database.
 *
 * Set BASE_URL to test a deployed site instead; no local servers are started then.
 */
const baseURL = process.env.BASE_URL ?? 'http://localhost:4173';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Never reuse a server that is already running: a dev server on these ports allows a different
  // client origin, and an old preview could serve a stale build. If a port is busy, stop what is
  // using it and run again.
  webServer: process.env.BASE_URL
    ? undefined
    : [
        {
          command: 'npx tsx src/server.ts',
          cwd: 'server',
          url: 'http://localhost:4000/api/health',
          reuseExistingServer: false,
          env: {
            NODE_ENV: 'development',
            PORT: '4000',
            CLIENT_ORIGIN: 'http://localhost:4173',
            USE_MOCK_DATA: 'true',
          },
        },
        {
          command:
            'npm run build -w client && npm run preview -w client -- --port 4173 --strictPort',
          url: 'http://localhost:4173',
          reuseExistingServer: false,
          timeout: 120_000,
        },
      ],
});
