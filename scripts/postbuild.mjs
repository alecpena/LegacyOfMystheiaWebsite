#!/usr/bin/env node
// Static-hosting helpers: SPA fallback so deep links (/article/ambrosia) work on any static host.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
fs.copyFileSync(path.join(dist, 'index.html'), path.join(dist, '404.html')); // GitHub Pages
fs.writeFileSync(path.join(dist, '_redirects'), '/*    /index.html   200\n'); // Netlify / Cloudflare Pages
console.log('postbuild: wrote 404.html and _redirects for SPA routing');
