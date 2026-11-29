import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { config } from './server/config.js';

export default defineConfig({
  root: 'client',
  plugins: [react()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': `http://${config.host}:${config.port}`,
    },
  },
});
