import { defineConfig } from 'vite';

// Relative base so dist/ opens from any path offline.
export default defineConfig({
  base: './',
  server: { port: 5173 },
  build: { target: 'es2022', assetsInlineLimit: 0 },
});
