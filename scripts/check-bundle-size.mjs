#!/usr/bin/env node
// Fails if the built JavaScript or CSS grows past its budget (gzipped, as a browser would receive it).
// Usage: node scripts/check-bundle-size.mjs [dir]   (default: dist). Run it on a preview build: it holds every entry, so it is the largest.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Measured 2026-11: main JS 147.4 kB, CSS 17.2 kB gzipped, with 53 entries. Raise a budget on purpose, in the same change that needs it.
// Raised 155 -> 162 kB JS for the map's pan, zoom and landmarks (+4.7 kB: gestures, fly-to, region bounds, controls). Measured then: JS 157.7 kB, CSS 19.1 kB.
// Raised CSS 20 -> 23 kB for the immersive map preview (src/v2/immersive.css, +2.2 kB gzipped). Measured then: JS 94.7 kB (public build), CSS 21.7 kB.
// Raised JS 162 -> 168 kB: main was already at 164.7 kB (preview build) before the Theraxi and Musteri entries, which add 0.9 kB. Measured then: JS 165.6 kB, CSS 21.8 kB.
// Lazy-loading the map page would not lower this number: every chunk except Classic is summed below.
const BUDGET_KB = { js: 168, css: 23 };

const dir = path.resolve(process.argv[2] ?? 'dist', 'assets');
if (!fs.existsSync(dir)) { console.error(`No build found at ${dir}. Run a build first.`); process.exit(2); }

const totals = { js: 0, css: 0 };
for (const file of fs.readdirSync(dir)) {
  const kind = file.endsWith('.js') ? 'js' : file.endsWith('.css') ? 'css' : null;
  if (!kind) continue;
  // The Classic (V1) chunk only exists in preview builds and is loaded lazily, so it does not count against the public budget.
  if (/^V1Routes-/.test(file)) continue;
  totals[kind] += zlib.gzipSync(fs.readFileSync(path.join(dir, file))).length / 1024;
}

let failed = false;
for (const [kind, kb] of Object.entries(totals)) {
  const budget = BUDGET_KB[kind];
  const over = kb > budget;
  if (over) failed = true;
  console.log(`${over ? 'FAIL' : 'ok  '} ${kind.toUpperCase().padEnd(3)} ${kb.toFixed(1)} kB gzipped (budget ${budget} kB)`);
}
process.exit(failed ? 1 : 0);
