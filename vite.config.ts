import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { archiveContentPlugin } from './scripts/vite-plugin-archive.mjs';

// Base path for static hosting under a sub-path (e.g. GitHub Pages): VITE_BASE=/repo-name/
export default defineConfig(({ command }) => ({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), archiveContentPlugin({ isDev: command === 'serve' })],
  build: { sourcemap: false },
  test: { include: ['tests/**/*.test.{ts,mjs}'], environment: 'node' },
}));
