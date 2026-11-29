#!/usr/bin/env node
// Static-hosting helpers: SPA fallback so deep links (/article/ambrosia) work on any static host.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPayload, loadContent } from './lib/content.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
fs.copyFileSync(path.join(dist, 'index.html'), path.join(dist, '404.html')); // GitHub Pages
fs.writeFileSync(path.join(dist, '_redirects'), '/*    /index.html   200\n'); // Netlify / Cloudflare Pages
console.log('postbuild: wrote 404.html and _redirects for SPA routing');

// Images in public/ are copied wholesale, which would put an unpublished entry's art on the web (reachable by guessing its URL).
// Remove public/art/<article-id>/ for every article that is not in this build. Folders that are not article ids (site, map) stay.
const includeDrafts = process.env.ARCHIVE_INCLUDE_DRAFTS === '1';
const includeReview = includeDrafts || process.env.ARCHIVE_INCLUDE_REVIEW === '1';
const content = loadContent(root);
const shipped = new Set(buildPayload(content, { includeReview, includeDrafts, stripClassic: !includeReview }).articles.map((a) => a.id));
const known = new Set(content.articles.map((a) => a.id));
const artDir = path.join(dist, 'art');
let removed = 0;
if (fs.existsSync(artDir)) {
  for (const d of fs.readdirSync(artDir, { withFileTypes: true })) {
    if (d.isDirectory() && known.has(d.name) && !shipped.has(d.name)) {
      fs.rmSync(path.join(artDir, d.name), { recursive: true, force: true });
      removed++;
    }
  }
}
console.log(`postbuild: removed art for ${removed} unpublished entr${removed === 1 ? 'y' : 'ies'}`);
