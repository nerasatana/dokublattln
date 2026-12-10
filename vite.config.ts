import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { config } from './server/config.ts';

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
      // Keep the browser's Host header: the server only accepts changes whose Origin matches it.
      '/api': { target: `http://${config.host}:${config.port}`, changeOrigin: false },
    },
  },
});
