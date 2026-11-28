#!/usr/bin/env node
// One-time import: Consolidated Compendium (HTML) -> structured article JSON in src/content/articles.
//
//   npm run import:compendium -- path/to/Compendium.html [--force] [--dry-run]
//
// This is a SEED tool. After the first import the JSON files are the source of truth and are meant
// to be edited by hand; re-running with --force overwrites them (it refuses otherwise).
// Everything is written with publicationStatus "review". Nothing is published automatically.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { ARTICLES, EXCLUSION_NOTES, META_EXCLUDED } from './import-map.mjs';
import { htmlToInline, cleanAuthorNotes, splitOnBold, createLinker, firstSentences } from './lib/convert.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
const source = args.find((a) => !a.startsWith('--'));
if (!source) {
  console.error('Usage: npm run import:compendium -- <Compendium.html> [--force] [--dry-run]');
  process.exit(2);
}
const outDir = path.join(root, 'src', 'content', 'articles');
if (!flags.has('--dry-run') && !flags.has('--force') && fs.existsSync(outDir) && fs.readdirSync(outDir).some((f) => f.endsWith('.json'))) {
  console.error('src/content/articles already contains articles. They are now hand-edited source of truth; pass --force to overwrite.');
  process.exit(1);
}

// ------------------------------------------------------------------------------------------
// 1. Evaluate the Compendium's data block with structured stand-ins for its HTML helpers.
// ------------------------------------------------------------------------------------------
const html = fs.readFileSync(source, 'utf8');
const scriptStart = html.indexOf('<script>') + '<script>'.length;
const byIdAt = html.indexOf('\nconst byId=');
const dataSrc = html.slice(scriptStart, byIdAt);
const afterHelpers = dataSrc.slice(dataSrc.indexOf('const C={'));
const stubs = `
const J=(k,o)=>"@@"+JSON.stringify(Object.assign({kind:k},o))+"@@";
const flow=(title,nodes,note)=>J("flow",{title,nodes,note});
const regions=(arr)=>J("regions",{items:arr});
const stages=(arr)=>J("stages",{items:arr});
const timeline=(arr)=>J("timeline",{items:arr});
const table=(head,rows)=>J("table",{head,rows});
`;
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(`${stubs}\n${afterHelpers}\n;globalThis.__S=S;`, sandbox, { timeout: 5000 });
const sections = JSON.parse(JSON.stringify(sandbox.__S));
const secById = Object.fromEntries(sections.map((s) => [s.id, s]));

// ------------------------------------------------------------------------------------------
// 2. Conversion
// ------------------------------------------------------------------------------------------
const DATE = '2026-11-28';
const removals = [];
const used = new Set(); // "section/title" entries consumed
const spoilerFlags = [];
const SPOILER_HINT = /deliberately (?:open|mysterious)|true alignment|founder of the Gnostics/i;
const clean = (articleId, text) => {
  const { text: out, removed } = cleanAuthorNotes(text);
  for (const r of removed) removals.push({ article: articleId, text: r });
  return out;
};
const INLINE = (articleId, h) => clean(articleId, htmlToInline(h));

function entryRef(ref) {
  const slash = ref.indexOf('/');
  const sid = ref.slice(0, slash);
  const title = ref.slice(slash + 1);
  const sec = secById[sid];
  if (!sec) throw new Error(`Unknown section in ref "${ref}"`);
  const matches = sec.entries.filter((e) => e.t === title);
  if (matches.length !== 1) throw new Error(`Ref "${ref}" matched ${matches.length} entries`);
  if (matches[0].s === 'open') throw new Error(`Ref "${ref}" is an open question; not importable`);
  used.add(ref);
  return matches[0];
}

function parsePre(sid) {
  const pre = secById[sid]?.pre;
  if (!pre) throw new Error(`Section "${sid}" has no pre block`);
  return pre.split(/(@@.*?@@)/).filter((p) => p.trim()).map((part) => {
    if (part.startsWith('@@')) return { json: JSON.parse(part.slice(2, -2)) };
    return { html: part };
  });
}

const REGION_TABLE_HEADS = {
  geography: ['Region', 'Regional identity', 'Peoples and character'],
  concentrations: ['Site', 'Kind', 'Notes'],
  regionalcraft: ['Tradition', 'Character', 'Description'],
};

function preBlocks(articleId, sid, pick) {
  const parts = parsePre(sid);
  const chosen = pick ? pick.map((i) => parts[i]) : parts;
  const blocks = [];
  for (const part of chosen) {
    if (part.html) {
      const m = part.html.match(/<div class="callout[^"]*"><strong>(.*?)<\/strong>(.*)<\/div>/s);
      if (!m) continue;
      const title = htmlToInline(m[1]);
      if (/^Status of this section/i.test(title)) continue;
      blocks.push({ type: 'callout', title, tone: /principle|concepts/i.test(part.html) ? 'principle' : 'note', text: INLINE(articleId, m[2]) });
      continue;
    }
    const j = part.json;
    if (j.kind === 'table') {
      blocks.push({ type: 'table', head: j.head, rows: j.rows.map((r) => r.map((c) => INLINE(articleId, c))) });
    } else if (j.kind === 'regions') {
      const head = REGION_TABLE_HEADS[sid] ?? ['Name', 'Kind', 'Description'];
      blocks.push({ type: 'table', head, rows: j.items.map((r) => [INLINE(articleId, r[1]), INLINE(articleId, r[2]), INLINE(articleId, r[3])]) });
    } else if (j.kind === 'stages') {
      blocks.push({ type: 'steps', items: j.items.map((s) => ({ label: s[1], text: INLINE(articleId, s[2]) })) });
    } else if (j.kind === 'flow') {
      blocks.push({ type: 'steps', title: j.title, note: j.note ? INLINE(articleId, j.note) : undefined, items: j.nodes.map((n) => ({ label: n[0].replace(/\b([A-Z])([A-Z&]+)/g, (_, a, b) => a + b.toLowerCase()), text: n[1] })) });
    } else if (j.kind === 'timeline') {
      blocks.push({ type: 'timeline', items: j.items.map((t) => ({ title: t[0], text: INLINE(articleId, t[1]) })) });
    }
  }
  return blocks;
}

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const merge = (a, b) => (a === 'provisional' || b === 'provisional' ? 'provisional' : 'established');

function buildSection(article, spec, taken) {
  const blocks = [];
  let canon = null;
  const entries = (spec.refs ?? []).map((ref) => ({ ref, e: entryRef(ref) }));
  for (const { e } of entries) canon = canon ? merge(canon, e.s) : e.s;

  if (spec.as === 'list') {
    blocks.push({ type: 'list', items: entries.map(({ e }) => `**${e.t.replace(/[.:]$/, '')}.** ${INLINE(article.id, e.x)}`) });
  } else if (spec.as === 'split') {
    const inline = INLINE(article.id, entries[0].e.x);
    const { lead, items } = splitOnBold(inline);
    if (lead) blocks.push({ type: 'paragraph', text: lead });
    const fixed = items.map((it) => {
      let text = it.text;
      if (spec.fix === 'sovereign-states' && /^see below\.?$/i.test(text)) text = 'Described in [[diamach-republic|its own article]].';
      return text.startsWith('(') ? `**${it.label}** ${text}` : `**${it.label}.** ${text}`;
    });
    if (fixed.length) blocks.push({ type: 'list', items: fixed });
  } else {
    for (const { e } of entries) blocks.push({ type: 'paragraph', text: INLINE(article.id, e.x) });
  }

  if (spec.pre) {
    blocks.push(...preBlocks(article.id, spec.pre, spec.pick));
    if (!canon) canon = ['history', 'regionalcraft', 'chasmic'].includes(spec.pre) ? 'provisional' : 'established';
  }
  if (spec.related) blocks.push({ type: 'relatedEntries', ids: spec.related });
  if (!canon) canon = 'established';

  let id = slug(spec.h);
  let n = 2;
  while (taken.has(id)) id = `${slug(spec.h)}-${n++}`;
  taken.add(id);

  const section = { id, heading: spec.h, canonStatus: canon, blocks };
  const allText = JSON.stringify(blocks);
  if (SPOILER_HINT.test(allText)) { section.spoilerLevel = 'minor'; spoilerFlags.push(`${article.id} › ${spec.h}`); }
  return section;
}

// A title that starts with "The" (e.g. "The Unforgiving West") links as a whole when written in full.
const linkTargets = ARTICLES.map((a) => ({ id: a.id, terms: [...(a.terms ?? []), ...(a.title.startsWith('The ') && (a.terms ?? []).length ? [a.title] : [])] }));
const linker = createLinker(linkTargets);

function mapTexts(section, fn) {
  // fn(text) -> text, in reading order; skips headings and table heads.
  for (const b of section.blocks) {
    switch (b.type) {
      case 'paragraph': case 'quote': b.text = fn(b.text); break;
      case 'callout': b.text = fn(b.text); break;
      case 'list': b.items = b.items.map(fn); break;
      case 'table': b.rows = b.rows.map((r) => r.map(fn)); break;
      case 'timeline': b.items = b.items.map((t) => ({ title: t.title, text: fn(t.text) })); break;
      case 'steps': b.items = b.items.map((t) => ({ label: t.label, text: fn(t.text) })); break;
      default: break;
    }
  }
}

const built = [];
for (const spec of ARTICLES) {
  const taken = new Set();
  const art = {
    id: spec.id, slug: spec.id, title: spec.title,
    type: spec.type, category: spec.category, subcategory: spec.subcategory,
    summary: '', aliases: spec.aliases ?? [], tags: [slug(spec.type)],
    publicationStatus: 'review', canonStatus: 'established', spoilerLevel: 'none',
    ...(spec.featured ? { featured: true } : {}), ...(spec.stub ? { stub: true } : {}),
    heroImage: null,
    infobox: spec.infobox.map(([label, value]) => ({ label, value })),
    sections: [],
    relatedEntryIds: spec.related ?? [],
    relationships: (spec.rel ?? []).map(([type, target]) => ({ type, target })),
    updatedAt: DATE,
  };
  for (const s of spec.sections) art.sections.push(buildSection(art, s, taken));

  // Link the first occurrence of each known term across the whole article, in reading order.
  const pointers = [];
  for (const s of art.sections) {
    const probe = JSON.parse(JSON.stringify(s));
    const collected = [];
    mapTexts(probe, (t) => { collected.push(t); return t; });
    pointers.push({ s, count: collected.length, texts: collected });
  }
  const allTexts = pointers.flatMap((p) => p.texts);
  const linked = linker(art.id, allTexts);
  let cursor = 0;
  for (const p of pointers) {
    mapTexts(p.s, () => linked[cursor++]);
  }

  // Summary: explicit, else first sentence(s) of the lead entry.
  if (spec.summary) {
    art.summary = spec.summary;
  } else {
    const first = art.sections[0].blocks.find((b) => b.type === 'paragraph' || b.type === 'list');
    const raw = first.type === 'paragraph' ? first.text : first.items[0];
    art.summary = firstSentences(raw);
  }

  // Article-level canon: provisional only if every written section is provisional.
  const written = art.sections.filter((s) => s.blocks.some((b) => b.type === 'paragraph' || b.type === 'list'));
  art.canonStatus = written.length && written.every((s) => s.canonStatus === 'provisional') ? 'provisional' : (written[0]?.canonStatus ?? 'established');
  if (art.canonStatus !== 'provisional' && written.length && written[0].canonStatus === 'provisional') art.canonStatus = 'provisional';
  built.push(art);
}

// ------------------------------------------------------------------------------------------
// 3. Output + report
// ------------------------------------------------------------------------------------------
const allEntryRefs = sections.flatMap((s) => s.entries.map((e) => ({ ref: `${s.id}/${e.t}`, s: e.s, sec: s.id })));
const AUTHOR_SIDE = new Set(['narrative', 'ensemble', 'pov', 'registry', 'story', 'status', 'glossary']);
const notImported = allEntryRefs.filter((r) => !used.has(r.ref));
const bucket = (r) => (AUTHOR_SIDE.has(r.sec) ? 'authorSide' : META_EXCLUDED.has(r.ref) ? 'meta' : r.s === 'open' ? 'open' : 'unmapped');
const groups = { authorSide: [], meta: [], open: [], unmapped: [] };
for (const r of notImported) groups[bucket(r)].push(r);

if (!flags.has('--dry-run')) {
  fs.mkdirSync(outDir, { recursive: true });
  for (const a of built) fs.writeFileSync(path.join(outDir, `${a.id}.json`), JSON.stringify(a, null, 2) + '\n');
}

const lines = [];
lines.push('# Compendium import report', '');
lines.push(`Generated ${DATE} from \`${path.basename(source)}\`. This file lists titles only; no excluded text is copied here.`, '');
lines.push(`- Articles generated: **${built.length}** (all \`review\`)`);
lines.push(`- Compendium entries: ${allEntryRefs.length}; imported into articles: ${used.size}`);
lines.push(`- Not imported — author-side parts (VI & VII): ${groups.authorSide.length}`);
lines.push(`- Not imported — design/process notes: ${groups.meta.length}`);
lines.push(`- Not imported — \`open\` questions: ${groups.open.length}`);
lines.push(`- Not imported — reader-facing but unmapped (candidates for later articles): ${groups.unmapped.length}`, '');
lines.push('## Exclusion policy', '', ...Object.values(EXCLUSION_NOTES).map((t) => `- ${t}`), '');
lines.push('## Author-note text removed during import', '', 'Conservative, pattern-based removals (version notes, cross-references, “Open:” sentences). Review these to confirm nothing canonical was lost.', '');
for (const r of removals) lines.push(`- \`${r.article}\`: ${r.text.replace(/\n/g, ' ')}`);
lines.push('', '## Sections flagged as possible spoilers (spoilerLevel: minor)', '', 'Pattern-based flag for deliberate mysteries. The author must confirm each one before publishing.', '');
for (const f of spoilerFlags) lines.push(`- ${f}`);
lines.push('', '## Design / process notes (excluded on purpose)', '');
for (const r of groups.meta) lines.push(`- ${r.ref}`);
lines.push('', '## Reader-facing entries not yet mapped to an article', '');
for (const r of groups.unmapped) lines.push(`- [${r.s}] ${r.ref}`);
lines.push('', '## Open questions (not imported)', '');
for (const r of groups.open) lines.push(`- ${r.ref}`);
lines.push('', '## Gaps against the World Archive Plan', '',
  '- **Calamities** and **Greater Chasmics** are named in the plan but have no entries in Compendium v7.6; no articles were created.',
  '- **Veyra** was retired in favour of **Ambrosia** (Compendium terminology note); it is kept as a search alias on Ambrosia only.',
  '- **Characters**, **Stories and Media**, a **timeline** and **map coordinates** have no source content yet.', '');
if (!flags.has('--dry-run')) fs.writeFileSync(path.join(root, 'docs', 'import-report.md'), lines.join('\n'));

console.log(`Articles: ${built.length}${flags.has('--dry-run') ? ' (dry run, nothing written)' : ''}`);
console.log(`Entries imported: ${used.size}/${allEntryRefs.length}; author-side: ${groups.authorSide.length}; open: ${groups.open.length}; unmapped reader-facing: ${groups.unmapped.length}; removals: ${removals.length}; spoiler flags: ${spoilerFlags.length}`);
if (flags.has('--dry-run')) for (const a of built) console.log(`- ${a.id} [${a.canonStatus}] ${a.summary}`);
