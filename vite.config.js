import { defineConfig } from 'vite';

export default defineConfig({
  root: 'client',
  base: process.env.VERCEL ? '/' : './',
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
  build: {
    outDir: '../dist/client',
    emptyOutDir: true,
  },
});
