// Tests: two projects with their own environment. Details and how to add tests: test/README.md
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  test: {
    projects: [
      {
        // Server, scripts and shared rules in Node. Each test file gets its own empty temp data folder.
        test: {
          name: 'server',
          environment: 'node',
          include: ['test/server/**/*.test.js'],
          setupFiles: ['test/setup/server.js'],
          execArgv: ['--disable-warning=ExperimentalWarning'], // node:sqlite, as in the npm scripts
          // API tests start a real server and write files – give slow machines some room
          testTimeout: 20_000,
          hookTimeout: 30_000,
        },
      },
      {
        // Frontend in a simulated browser. jsdom, not happy-dom: DOMPurify only sanitizes reliably in jsdom.
        plugins: [react()],
        test: {
          name: 'client',
          environment: 'jsdom',
          include: ['test/client/**/*.test.{js,jsx}'],
          setupFiles: ['test/setup/client.js'],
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
