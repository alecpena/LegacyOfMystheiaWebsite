#!/usr/bin/env node
// Promote or demote articles:   npm run set-status -- published ambrosia kalaia
//                               npm run set-status -- review --all
//                               npm run set-status -- published --category arts --canon established
// Validation runs afterwards: an article cannot stay "published" if it still contains author-side
// wording or links to a non-published article.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLICATION_STATUSES, loadContent, validateContent } from './lib/content.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [status, ...rest] = process.argv.slice(2);
if (!PUBLICATION_STATUSES.includes(status)) {
  console.error(`Usage: set-status <${PUBLICATION_STATUSES.join('|')}> (<id>... | --all | --category <id> [--canon <status>])`);
  process.exit(2);
}
const opt = (name) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : undefined; };
const ids = rest.filter((r, i) => !r.startsWith('--') && !['--category', '--canon'].includes(rest[i - 1]));
const content = loadContent(root);
const dir = path.join(root, 'src', 'content', 'articles');

const selected = content.articles.filter((a) => {
  if (rest.includes('--all')) return true;
  if (opt('--category') && a.category !== opt('--category')) return false;
  if (opt('--canon') && a.canonStatus !== opt('--canon')) return false;
  if (opt('--category') || opt('--canon')) return true;
  return ids.includes(a.id);
});
const missing = ids.filter((id) => !content.articles.some((a) => a.id === id));
if (missing.length) { console.error(`Unknown article id(s): ${missing.join(', ')}`); process.exit(1); }
if (!selected.length) { console.error('No articles selected.'); process.exit(1); }

for (const a of selected) {
  const file = path.join(dir, a.__file);
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  raw.publicationStatus = status;
  fs.writeFileSync(file, JSON.stringify(raw, null, 2) + '\n');
}
console.log(`Set ${selected.length} article(s) to "${status}".`);
const { errors } = validateContent(loadContent(root), { publicDir: path.join(root, 'public') });
if (errors.length) {
  console.error(`\nValidation now reports ${errors.length} error(s):`);
  for (const e of errors.slice(0, 40)) console.error(`  ✗ ${e}`);
  console.error('\nFix these before building a public site (or set the articles back to "review").');
  process.exit(1);
}
