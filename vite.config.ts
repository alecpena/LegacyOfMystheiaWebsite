import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { archiveContentPlugin } from './scripts/vite-plugin-archive.mjs';

// Base path for static hosting under a sub-path (e.g. GitHub Pages): VITE_BASE=/repo-name/
// V1 (Classic, the author-facing compendium) exists only in dev and preview builds. A public build is V2-only,
// and this constant lets the bundler drop the V1 pages entirely.
const includeReview = process.env.ARCHIVE_INCLUDE_REVIEW === '1' || process.env.ARCHIVE_INCLUDE_DRAFTS === '1';

export default defineConfig(({ command }) => ({
  base: process.env.VITE_BASE ?? '/',
  define: { __V1_ENABLED__: JSON.stringify(command === 'serve' || includeReview) },
  plugins: [react(), archiveContentPlugin({ isDev: command === 'serve' })],
  build: { sourcemap: false },
  test: { include: ['tests/**/*.test.{ts,mjs}'], environment: 'node' },
}));
