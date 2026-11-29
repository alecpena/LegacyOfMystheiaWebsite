#!/usr/bin/env node
// Fails if the built JavaScript or CSS grows past its budget (gzipped, as a browser would receive it).
// Usage: node scripts/check-bundle-size.mjs [dir]   (default: dist). Run it on a preview build: it holds every entry, so it is the largest.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Measured 2026-11: main JS 140.8 kB, CSS 16.5 kB gzipped, with 51 entries. Raise a budget on purpose, in the same change that needs it.
const BUDGET_KB = { js: 155, css: 20 };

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
