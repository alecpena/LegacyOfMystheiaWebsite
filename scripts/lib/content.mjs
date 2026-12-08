// Shared content tooling: loading, public/private filtering and validation.
// Used by the Vite plugin (build + dev), the validate script, and the tests.
// Plain ESM JavaScript so it can run under Node without a build step.

import fs from 'node:fs';
import path from 'node:path';

export const PUBLICATION_STATUSES = ['draft', 'review', 'published', 'archived'];
export const CANON_STATUSES = ['established', 'provisional', 'rumored', 'unconfirmed', 'deprecated'];
export const SPOILER_LEVELS = ['none', 'minor', 'major'];
export const AUDIENCES = ['all', 'classic'];
export const TONES = ['south', 'west', 'east', 'north', 'central', 'mist', 'ambrosia', 'nectar', 'ichor', 'nether', 'syzygy'];
export const PLACEHOLDER_ARTS = ['sun', 'dunes', 'tree', 'peaks', 'crossroads', 'mist', 'orbs', 'rift', 'none'];
export const RELATIONSHIP_TYPES = [
  'related_to', 'located_in', 'inhabited_by', 'member_of', 'founded_by', 'practices',
  'uses', 'part_of', 'opposes', 'appears_in', 'occurred_at', 'caused_by',
];
export const BLOCK_TYPES = [
  'paragraph', 'heading', 'image', 'quote', 'list', 'table', 'callout',
  'timeline', 'steps', 'gallery', 'relatedEntries',
];

/** Matches inline internal links in article text: [[article-id]] or [[article-id|label]]. */
export const LINK_RE = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g;

/**
 * Phrases that indicate author-side commentary rather than reader-facing prose.
 * Published articles must not contain these (validation error); review articles get a warning.
 */
export const AUTHOR_NOTE_PATTERNS = [
  [/\bv\d+\.\d+\b/i, 'version reference (e.g. "v7.3")'],
  [/\bNaming Bible\b/i, 'reference to the Naming Bible'],
  [/\bCultural Atlas\b/i, 'reference to the Cultural Atlas'],
  [/\bCompendium\b/i, 'reference to the Compendium'],
  [/(^|\.\s+)Open:/, '"Open:" author note'],
  [/\b(?:is|are|remains?|remain)\s+(?:still\s+)?open\b/i, '"is/are open" author note'],
  [/\bnot yet (?:canon|decided|written)\b/i, '"not yet canon/decided" author note'],
  [/\bundecided\b/i, '"undecided" author note'],
  [/\b(?:TODO|TBD|FIXME|lorem ipsum)\b/i, 'placeholder text'],
];

/**
 * Advisory only (never blocks publishing): editorial choices the author should make consciously,
 * e.g. whether real-world inspirations belong in a public, in-world-facing encyclopedia.
 */
export const ADVISORY_PATTERNS = [
  [/\b(?:cultural inspiration|inspired by|is inspired)\b/i, 'real-world inspiration note'],
  [/\bProtoss\b/, 'pop-culture reference'],
  [/\b(?:the )?size of (?:Great Britain|Britain|England|Scotland|Wales|Ireland|Japan|Texas|Australia)\b/i, 'real-world size comparison'],
];

/** Walk every piece of reader-visible text in an article: [location, text]. */
export function* articleTexts(article) {
  yield ['title', article.title];
  yield ['summary', article.summary ?? ''];
  for (const row of article.infobox ?? []) yield [`infobox:${row.label}`, `${row.label} ${row.value}`];
  for (const f of article.facets ?? []) yield [`facet:${f.id}`, [f.label, f.value, ...(f.items ?? []), f.detail].filter(Boolean).join(' ')];
  if (article.presentation?.tagline) yield ['presentation:tagline', article.presentation.tagline];
  for (const section of article.sections ?? []) {
    yield [`section:${section.id}:heading`, section.heading];
    for (const [i, block] of (section.blocks ?? []).entries()) {
      const loc = `section:${section.id}:block${i}`;
      switch (block.type) {
        case 'paragraph': case 'quote': yield [loc, block.text]; break;
        case 'heading': yield [loc, block.text]; break;
        case 'callout': yield [loc, `${block.title ?? ''} ${block.text}`]; break;
        case 'list': for (const item of block.items) yield [loc, item]; break;
        case 'table':
          for (const h of block.head) yield [loc, h];
          for (const r of block.rows) for (const c of r) yield [loc, c];
          break;
        case 'timeline': for (const t of block.items) yield [loc, `${t.title} ${t.text}`]; break;
        case 'steps':
          yield [loc, `${block.title ?? ''} ${block.note ?? ''}`];
          for (const t of block.items) yield [loc, `${t.label} ${t.text}`];
          break;
        default: break;
      }
    }
  }
}

export function linkTargets(article) {
  const targets = new Set();
  for (const [, text] of articleTexts(article)) {
    for (const m of text.matchAll(LINK_RE)) targets.add(m[1]);
  }
  for (const id of article.relatedEntryIds ?? []) targets.add(id);
  for (const rel of article.relationships ?? []) targets.add(rel.target);
  return targets;
}

export function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/** Load raw content from src/content. Does not filter by publication status. */
export function loadContent(root) {
  const contentDir = path.join(root, 'src', 'content');
  const articlesDir = path.join(contentDir, 'articles');
  const files = fs.existsSync(articlesDir)
    ? fs.readdirSync(articlesDir).filter((f) => f.endsWith('.json')).sort()
    : [];
  const articles = files.map((f) => ({ ...readJson(path.join(articlesDir, f)), __file: f }));
  const categories = readJson(path.join(contentDir, 'categories.json'));
  const mapFile = path.join(contentDir, 'map', 'schematic.json');
  const map = fs.existsSync(mapFile) ? readJson(mapFile) : null;
  const siteFile = path.join(contentDir, 'site.json');
  const site = fs.existsSync(siteFile) ? readJson(siteFile) : {};
  return { articles, categories, map, site };
}

/**
 * Decide which articles may be shipped to readers.
 *  - drafts are never shipped unless includeDrafts is explicitly set (local authoring only)
 *  - review articles ship only in preview builds (includeReview)
 *  - archived articles are retained in the data but never shipped
 *  - spoilerLevel "major" never ships in a production build
 */
export function filterPublic(articles, { includeReview = false, includeDrafts = false } = {}) {
  const allowed = new Set(['published']);
  if (includeReview || includeDrafts) allowed.add('review');
  if (includeDrafts) allowed.add('draft');
  return articles.filter((a) => {
    if (!allowed.has(a.publicationStatus)) return false;
    if (!includeReview && !includeDrafts && a.spoilerLevel === 'major') return false;
    return true;
  });
}

export const CLASSIC_RE = /\{\{classic\|[\s\S]*?\}\}/g;

/**
 * Remove Classic-only content from an article for a public build: {{classic|…}} spans are deleted and sections/blocks
 * marked audience "classic" are dropped, so that text is genuinely absent from the shipped bundle (not merely hidden).
 */
export function stripClassicContent(article) {
  const tidy = (v) => (typeof v === 'string' ? v.replace(CLASSIC_RE, '').replace(/ {2,}/g, ' ').trim() : v);
  const walk = (v) => {
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return tidy(v);
  };
  const out = walk(article);
  out.sections = (out.sections ?? [])
    .filter((s) => s.audience !== 'classic')
    .map((s) => ({ ...s, blocks: (s.blocks ?? []).filter((b) => b.audience !== 'classic') }));
  // An infobox row whose whole value was Classic-only has nothing left to show.
  out.infobox = (out.infobox ?? []).filter((r) => String(r.value ?? '').trim() !== '');
  return out;
}

/**
 * Strip references that point at non-shipped articles, so the shipped dataset is self-consistent
 * and never leaks the existence of private entries through ids.
 */
export function sanitizeShipped(shipped) {
  const ids = new Set(shipped.map((a) => a.id));
  const fixText = (text) =>
    typeof text === 'string'
      ? text.replace(LINK_RE, (_, id, label) => (ids.has(id) ? `[[${id}${label ? `|${label}` : ''}]]` : (label ?? id)))
      : text;
  return shipped.map((a) => {
    const copy = JSON.parse(JSON.stringify(a));
    delete copy.__file;
    copy.relatedEntryIds = (copy.relatedEntryIds ?? []).filter((id) => ids.has(id));
    copy.relationships = (copy.relationships ?? []).filter((r) => ids.has(r.target));
    const mapText = (s) => fixText(s);
    copy.infobox = (copy.infobox ?? []).map((r) => ({ ...r, value: mapText(r.value) }));
    if (copy.facets) copy.facets = copy.facets.map((f) => ({ ...f, ...(f.detail ? { detail: mapText(f.detail) } : {}), ...(f.value ? { value: mapText(f.value) } : {}) }));
    for (const section of copy.sections ?? []) {
      for (const b of section.blocks ?? []) {
        for (const key of ['text', 'title', 'note']) if (key in b) b[key] = mapText(b[key]);
        if (b.items) b.items = b.items.map((it) => (typeof it === 'string' ? mapText(it) : { ...it, text: mapText(it.text), title: mapText(it.title), label: mapText(it.label) }));
        if (b.rows) b.rows = b.rows.map((r) => r.map(mapText));
        if (b.ids) b.ids = b.ids.filter((id) => ids.has(id));
      }
    }
    return copy;
  });
}

/** Keep only map regions whose article ships; region blurbs are lore text and must not outlive their article. */
export function filterMap(map, shippedIds) {
  if (!map) return null;
  const regions = (map.regions ?? []).filter((r) => r.articleId && shippedIds.has(r.articleId));
  if (!regions.length) return null;
  const { landmarks, borders, ...rest } = map;
  const places = (landmarks ?? []).filter((l) => l.articleId && shippedIds.has(l.articleId));
  // A border belongs to a region: it ships only with that region's article.
  const kept = new Set(regions.map((r) => r.id));
  const shownBorders = Object.fromEntries(Object.entries(borders ?? {}).map(([k, list]) => [k, (list ?? []).filter((b) => kept.has(b.regionId))]).filter(([, list]) => list.length));
  const out = { ...rest, regions };
  if (places.length) out.landmarks = places;
  if (Object.keys(shownBorders).length) out.borders = shownBorders;
  return out;
}

/** The single code path that produces what the browser receives. Used by the Vite plugin and the leak tests. */
export function buildPayload({ articles, categories, map, site = {} }, options = {}) {
  let shipped = sanitizeShipped(filterPublic(articles, options));
  // Public builds are V2-only: Classic-only text is removed from the data itself.
  if (options.stripClassic) shipped = shipped.map(stripClassicContent);
  const ids = new Set(shipped.map((a) => a.id));
  return {
    articles: shipped,
    categories: categories.categories,
    map: filterMap(map, ids),
    site: { ...(site.landingHero ? { landingHero: site.landingHero } : {}), ...(site.landingSlides?.length ? { landingSlides: site.landingSlides } : {}) },
    withheld: articles.length - shipped.length,
  };
}

/** Validate content. Returns { errors: string[], warnings: string[], stats }. */
export function validateContent({ articles, categories, map, site = {} }, { publicDir } = {}) {
  const errors = [];
  const warnings = [];
  const err = (id, msg) => errors.push(`${id}: ${msg}`);
  const warn = (id, msg) => warnings.push(`${id}: ${msg}`);

  const byId = new Map();
  const slugs = new Map();
  let classicOnlyNotes = 0;
  const categoryIds = new Set(categories.categories.map((c) => c.id));
  const subcategoryKeys = new Set(
    categories.categories.flatMap((c) => (c.subcategories ?? []).map((s) => `${c.id}/${s.id}`)),
  );

  for (const a of articles) {
    const id = a.id ?? a.__file ?? '(unknown)';
    for (const f of ['id', 'slug', 'title', 'type', 'category', 'summary', 'publicationStatus', 'canonStatus', 'spoilerLevel']) {
      if (a[f] === undefined || a[f] === null || a[f] === '') err(id, `missing required field "${f}"`);
    }
    if (!a.id) continue;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.id)) err(id, 'id must be lowercase kebab-case');
    if (a.slug !== a.id) err(id, `slug "${a.slug}" must equal id (stable URLs)`);
    if (a.__file && a.__file !== `${a.id}.json`) err(id, `file name "${a.__file}" must be "${a.id}.json"`);
    if (byId.has(a.id)) err(id, 'duplicate id');
    byId.set(a.id, a);
    if (slugs.has(a.slug)) err(id, `duplicate slug "${a.slug}"`);
    slugs.set(a.slug, a.id);
    if (a.publicationStatus && !PUBLICATION_STATUSES.includes(a.publicationStatus)) err(id, `invalid publicationStatus "${a.publicationStatus}"`);
    if (a.canonStatus && !CANON_STATUSES.includes(a.canonStatus)) err(id, `invalid canonStatus "${a.canonStatus}"`);
    if (a.spoilerLevel && !SPOILER_LEVELS.includes(a.spoilerLevel)) err(id, `invalid spoilerLevel "${a.spoilerLevel}"`);
    if (a.category && !categoryIds.has(a.category)) err(id, `unknown category "${a.category}"`);
    if (a.category && a.subcategory && !subcategoryKeys.has(`${a.category}/${a.subcategory}`)) err(id, `unknown subcategory "${a.category}/${a.subcategory}"`);
    if (!Array.isArray(a.sections) || a.sections.length === 0) err(id, 'article needs at least one section');

    const sectionIds = new Set();
    for (const s of a.sections ?? []) {
      if (!s.id || !s.heading) err(id, 'section needs id and heading');
      if (sectionIds.has(s.id)) err(id, `duplicate section id "${s.id}"`);
      sectionIds.add(s.id);
      if (s.canonStatus && !CANON_STATUSES.includes(s.canonStatus)) err(id, `section "${s.id}": invalid canonStatus`);
      if (s.spoilerLevel && !SPOILER_LEVELS.includes(s.spoilerLevel)) err(id, `section "${s.id}": invalid spoilerLevel`);
      if (s.audience && !AUDIENCES.includes(s.audience)) err(id, `section "${s.id}": invalid audience "${s.audience}"`);
      for (const [i, b] of (s.blocks ?? []).entries()) {
        if (!BLOCK_TYPES.includes(b.type)) err(id, `section "${s.id}" block ${i}: unknown block type "${b.type}"`);
        if (b.audience && !AUDIENCES.includes(b.audience)) err(id, `section "${s.id}" block ${i}: invalid audience "${b.audience}"`);
        if (b.type === 'image' && !b.alt) err(id, `section "${s.id}" block ${i}: image needs alt text`);
        if (b.type === 'table' && b.rows?.some((r) => r.length !== b.head.length)) err(id, `section "${s.id}" block ${i}: table row length mismatch`);
      }
    }
    for (const row of a.infobox ?? []) {
      if (!row.label || !row.value) err(id, 'infobox rows need a label and a value (omit the row rather than leaving it empty)');
      else if (/^(tbd|todo|n\/a|none|\?+|lorem.*)$/i.test(String(row.value).trim())) err(id, `infobox "${row.label}" contains a placeholder value`);
    }
    const facetIds = new Set();
    for (const f of a.facets ?? []) {
      if (!f.id || !f.label) err(id, 'facet needs an id and a label');
      else if (facetIds.has(f.id)) err(id, `duplicate facet id "${f.id}"`);
      facetIds.add(f.id);
      if (!f.value && !(f.items && f.items.length)) err(id, `facet "${f.id}" needs a value or items (omit the facet rather than leaving it empty)`);
      if (f.canonStatus && !CANON_STATUSES.includes(f.canonStatus)) err(id, `facet "${f.id}": invalid canonStatus`);
    }
    if (a.presentation) {
      const p = a.presentation;
      if (p.tone && !TONES.includes(p.tone)) err(id, `presentation.tone "${p.tone}" is not one of ${TONES.join(', ')}`);
      if (p.placeholderArt && !PLACEHOLDER_ARTS.includes(p.placeholderArt)) err(id, `presentation.placeholderArt "${p.placeholderArt}" is not recognised`);
      if (p.hero && (!p.hero.src || !p.hero.alt)) err(id, 'presentation.hero needs both src and alt text');
      const checkFile = (src, what) => {
        // Local images must exist under public/ so a typo cannot ship a broken picture.
        if (publicDir && typeof src === 'string' && src.startsWith('/') && !fs.existsSync(path.join(publicDir, src))) err(id, `${what}: file "${src}" not found in public/`);
      };
      if (p.hero) { checkFile(p.hero.src, 'presentation.hero'); if (p.hero.mobileSrc) checkFile(p.hero.mobileSrc, 'presentation.hero.mobileSrc'); }
      if (p.card) { if (!p.card.src) err(id, 'presentation.card needs a src'); else checkFile(p.card.src, 'presentation.card'); }
      if (p.portrait) {
        if (!p.portrait.src || !p.portrait.alt) err(id, 'presentation.portrait needs both src and alt text');
        else checkFile(p.portrait.src, 'presentation.portrait');
      }
      if (p.gallery !== undefined) {
        if (!Array.isArray(p.gallery)) err(id, 'presentation.gallery must be a list');
        else {
          if (p.gallery.length > 6) err(id, 'presentation.gallery has more than 6 images');
          for (const [i, g] of p.gallery.entries()) {
            if (!g.src || !g.alt) err(id, `presentation.gallery[${i}] needs both src and alt text`);
            else checkFile(g.src, `presentation.gallery[${i}]`);
          }
        }
      }
    }
    for (const [loc, text] of articleTexts(a)) {
      const opens = (text.match(/\{\{classic\|/g) ?? []).length;
      const closes = (text.match(/\}\}/g) ?? []).length;
      if (opens !== closes) err(id, `unbalanced {{classic|…}} span at ${loc}`);
    }
    for (const rel of a.relationships ?? []) {
      if (!RELATIONSHIP_TYPES.includes(rel.type)) err(id, `invalid relationship type "${rel.type}"`);
    }

    // Advisory lint: always a warning.
    const advisorySeen = new Set();
    for (const [loc, rawText] of articleTexts(a)) {
      // Material already marked Classic-only is a conscious choice, so it is not flagged.
      const text = rawText.replace(/\{\{classic\|[\s\S]*?\}\}/g, '');
      for (const [re, label] of ADVISORY_PATTERNS) {
        if (re.test(text) && !advisorySeen.has(label)) { advisorySeen.add(label); warn(id, `advisory (${label}) at ${loc}`); }
      }
    }

    // Author-note lint: error when publishing, warning while in review.
    const lintSeverity = a.publicationStatus === 'published' ? err : warn;
    const seen = new Set();
    for (const [loc, rawText] of articleTexts(a)) {
      // Classic-only text is stripped from public builds, so it cannot leak author notes to readers.
      const text = rawText.replace(CLASSIC_RE, '');
      for (const [re, label] of AUTHOR_NOTE_PATTERNS) {
        if (re.test(text) && !seen.has(`${label}`)) {
          seen.add(label);
          lintSeverity(id, `author-side wording at ${loc}: ${label}`);
        }
        if (re.test(rawText) && !re.test(text)) classicOnlyNotes++;
      }
    }
  }

  // Cross references.
  for (const a of byId.values()) {
    for (const target of linkTargets(a)) {
      const t = byId.get(target);
      if (!t) { err(a.id, `links to missing article "${target}"`); continue; }
      if (target === a.id) continue;
      if (a.publicationStatus === 'published' && t.publicationStatus !== 'published') {
        // Safe by construction: the build strips these links, so readers see plain text. Still worth knowing.
        warn(a.id, `links to non-published article "${target}" (${t.publicationStatus}); it renders as plain text until that article is published`);
      }
    }
  }

  // Navigation completeness.
  for (const c of categories.categories) {
    const members = [...byId.values()].filter((a) => a.category === c.id);
    if (members.length === 0) warn(`category:${c.id}`, 'has no articles (hidden from navigation until content exists)');
  }

  // Alias collisions make search ambiguous.
  const aliasOwner = new Map();
  for (const a of byId.values()) {
    for (const term of [a.title, ...(a.aliases ?? [])]) {
      const k = term.toLowerCase();
      if (aliasOwner.has(k) && aliasOwner.get(k) !== a.id) warn(a.id, `title/alias "${term}" also used by "${aliasOwner.get(k)}"`);
      else aliasOwner.set(k, a.id);
    }
  }

  // Site settings: the landing header image.
  if (site.landingHero) {
    const h = site.landingHero;
    if (!h.src || !h.alt) err('site.json', 'landingHero needs both src and alt text');
    for (const [k, v] of [['src', h.src], ['mobileSrc', h.mobileSrc]]) {
      if (publicDir && typeof v === 'string' && v.startsWith('/') && !fs.existsSync(path.join(publicDir, v))) err('site.json', `landingHero.${k}: file "${v}" not found in public/`);
    }
  }

  for (const [n, h] of (site.landingSlides ?? []).entries()) {
    if (!h.src || !h.alt) err('site.json', `landingSlides[${n}] needs both src and alt text`);
    for (const [k, v] of [['src', h.src], ['mobileSrc', h.mobileSrc]]) {
      if (publicDir && typeof v === 'string' && v.startsWith('/') && !fs.existsSync(path.join(publicDir, v))) err('site.json', `landingSlides[${n}].${k}: file "${v}" not found in public/`);
    }
  }

  // Map data.
  if (map) {
    for (const r of map.regions ?? []) {
      if (r.articleId && !byId.has(r.articleId)) err(`map:${r.id}`, `links to missing article "${r.articleId}"`);
      const sh = r.shape;
      const finite = (...n) => n.every((x) => Number.isFinite(x));
      if (!sh || !['polygon', 'circle', 'path'].includes(sh.type)) err(`map:${r.id}`, 'shape must be a polygon, a path or a circle');
      else if (sh.type === 'path' && !/^\s*M/.test(sh.d ?? '')) err(`map:${r.id}`, 'path shape needs an SVG path "d" starting with M');
      else if (sh.type === 'circle' && !finite(sh.cx, sh.cy, sh.r)) err(`map:${r.id}`, 'circle needs numeric cx, cy and r');
      else if (sh.type === 'polygon' && !/^\s*-?[\d.]+[, ]-?[\d.]+([ ,]+-?[\d.]+[, ]-?[\d.]+){2,}\s*$/.test(sh.points ?? '')) err(`map:${r.id}`, 'polygon needs at least three "x,y" points');
      const nm = r.name;
      if (!nm || !Array.isArray(nm.lines) || nm.lines.length === 0 || !finite(nm.x, nm.y) || !Array.isArray(nm.pin) || !finite(...nm.pin) || !['start', 'middle', 'end'].includes(nm.anchor)) {
        err(`map:${r.id}`, 'name needs lines, x, y, anchor (start|middle|end) and a numeric pin [x, y]');
      }
      if (!r.blurb) err(`map:${r.id}`, 'blurb is required');
    }
    const regionIds = new Set((map.regions ?? []).map((r) => r.id));
    const seenPlaces = new Set();
    for (const l of map.landmarks ?? []) {
      const at = `map:landmark:${l.id}`;
      if (!l.id || seenPlaces.has(l.id)) err(at, 'landmark needs a unique id');
      seenPlaces.add(l.id);
      if (!l.label) err(at, 'label is required');
      if (!l.blurb) err(at, 'blurb is required');
      if (!l.articleId || !byId.has(l.articleId)) err(at, `links to missing article "${l.articleId}"`);
      if (l.regionId && !regionIds.has(l.regionId)) err(at, `regionId "${l.regionId}" is not a map region`);
      const [vx, vy, vw, vh] = map.viewBox ?? [];
      if (!Number.isFinite(l.x) || !Number.isFinite(l.y) || l.x < vx || l.x > vx + vw || l.y < vy || l.y > vy + vh) err(at, 'x and y must be numbers inside the viewBox');
    }
    for (const [kind, list] of Object.entries(map.borders ?? {})) {
      if (!['peaceful', 'claims', 'disputed'].includes(kind)) { err('map', `borders.${kind}: unknown border layer (peaceful, claims or disputed)`); continue; }
      for (const b of list ?? []) {
        if (!regionIds.has(b.regionId)) err(`map:borders.${kind}`, `regionId "${b.regionId}" is not a map region`);
        if (!/^\s*M/.test(b.d ?? '')) err(`map:borders.${kind}:${b.regionId}`, 'needs an SVG path "d" starting with M');
      }
    }
    if (!map.land || !/^M/.test(map.land)) err('map', 'land must be an SVG path starting with M');
    if (!Array.isArray(map.viewBox) || map.viewBox.length !== 4 || !map.viewBox.every(Number.isFinite)) err('map', 'viewBox must be four numbers');
    if (map.beyond) {
      if (!map.beyond.alt) err('map', 'beyond needs alt text');
      if (!Array.isArray(map.beyond.viewBox) || map.beyond.viewBox.length !== 4) err('map', 'beyond.viewBox must be four numbers');
      if (publicDir && map.beyond.src && !fs.existsSync(path.join(publicDir, map.beyond.src))) err('map', `beyond file not found in public/: ${map.beyond.src}`);
    }
    if (map.artwork) {
      if (!map.artwork.alt) err('map', 'artwork needs alt text');
      if (map.artwork.maxZoom !== undefined && !(map.artwork.maxZoom > 1 && map.artwork.maxZoom <= 12)) err('map', 'artwork.maxZoom must be a number above 1 and at most 12');
      if (publicDir && map.artwork.src && !fs.existsSync(path.join(publicDir, map.artwork.src))) err('map', `artwork file not found in public/: ${map.artwork.src}`);
    }
  }

  const stats = { total: byId.size, classicOnlyNotes };
  for (const s of PUBLICATION_STATUSES) stats[s] = [...byId.values()].filter((a) => a.publicationStatus === s).length;
  return { errors, warnings, stats };
}
