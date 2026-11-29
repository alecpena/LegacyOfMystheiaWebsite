#!/usr/bin/env node
// Content QA from plan section 11: schema, links, navigation, placeholders, author-side wording,
// and the public/private rule (published articles may only link to published articles).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent, validateContent } from './lib/content.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const quiet = process.argv.includes('--quiet');
const { errors, warnings, stats } = validateContent(loadContent(root), { publicDir: path.join(root, 'public') });

console.log(`Content: ${stats.total} articles — published ${stats.published}, review ${stats.review}, draft ${stats.draft}, archived ${stats.archived}`);
if (stats.classicOnlyNotes) console.log(`${stats.classicOnlyNotes} author-side passage(s) are Classic-only: kept in preview builds, stripped from public builds.`);
if (!quiet) {
  const grouped = new Map();
  for (const w of warnings) {
    const key = w.replace(/^[^:]+:\s*/, '').replace(/ at [^ ]+$/, '');
    grouped.set(key, (grouped.get(key) ?? 0) + 1);
  }
  if (warnings.length) {
    console.log(`\n${warnings.length} warning(s) (do not block a build; errors would if the article were published):`);
    for (const [k, n] of [...grouped].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(3)} × ${k}`);
    if (process.argv.includes('--verbose')) for (const w of warnings) console.log(`  - ${w}`);
    else console.log('  (run with --verbose for each occurrence)');
  }
}
if (errors.length) {
  console.error(`\n${errors.length} error(s):`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log('Content validation passed.');
