// Details and how to add tests: test/README.md
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  test: {
    projects: [
      {
        // Each test file gets its own empty temp data folder.
        test: {
          name: 'server',
          environment: 'node',
          include: ['test/server/**/*.test.js'],
          setupFiles: ['test/setup/server.js'],
          execArgv: ['--disable-warning=ExperimentalWarning'],
          testTimeout: 20_000,
          hookTimeout: 30_000,
        },
      },
      {
        // jsdom, not happy-dom: DOMPurify only sanitizes reliably in jsdom.
        plugins: [react()],
        test: {
          name: 'client',
          environment: 'jsdom',
          include: ['test/client/**/*.test.{js,jsx}'],
          setupFiles: ['test/setup/client.js'],
          // The MUI theme reads its colours from tokens.css; other CSS stays empty in tests.
          css: { include: [/tokens\.css/] },
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['server/**/*.js', 'shared/**/*.js', 'scripts/**/*.js', 'client/src/**/*.{js,jsx}'],
      reporter: ['text-summary', 'html'],
    },
  },
});
