import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { port: 5177, host: '127.0.0.1' },
  build: { chunkSizeWarningLimit: 700 },
});
