/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: { '/api': { target: 'http://localhost:4000', changeOrigin: true } },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    globals: true,
    // The first render of the whole app in each test file is slow on a busy or antivirus-scanned
    // machine (2.6 s against 0.4 s here), so leave room beyond Vitest's 5 s default.
    testTimeout: 15_000,
  },
});
