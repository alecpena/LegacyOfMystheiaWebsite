// Pure view-model logic for V2 region pages. It takes its article lookup as an argument (no imports of the
// shipped dataset), so it is unit-testable and cannot reach anything that is not in the current build.

import { plainText, applyAudience, parseInline, type InlineNode, type TextAudience } from '../data/inline';
import type { Article, Block, Facet, PlaceholderArt, Tone } from '../types/article';
import { RELATIONSHIP_LABELS } from '../types/relationship';
import { BEYOND_GROUPS, FACTION_GROUPS, PEOPLE_IDS, REGIONS, type RegionDef } from './config';

export type Lookup = (id: string) => Article | undefined;

/** Tone and placeholder art: the article's own `presentation` wins, then V2's config, then a neutral default. */
export function presentationOf(article: Article, fallback?: RegionDef): { tone: Tone; art: PlaceholderArt } {
  const def = fallback ?? REGIONS.find((r) => r.id === article.id);
  return {
    tone: article.presentation?.tone ?? def?.tone ?? 'central',
    art: article.presentation?.placeholderArt ?? def?.art ?? 'none',
  };
}

export const facetOf = (article: Article, id: string): Facet | undefined => article.facets?.find((f) => f.id === id);

export const infoValue = (article: Article, label: string, audience: TextAudience = 'public'): string | undefined => {
  const row = article.infobox.find((r) => r.label === label);
  return row ? plainText(row.value, audience) : undefined;
};

const SENTENCE_SPLIT = /(?<=[.!?])\s+(?=[A-Z“"(*\[{])/;

/**
 * The hero already shows the summary, so the Overview should not repeat it. The importer builds a summary from
 * the first sentences of the first paragraph; this returns what is left of that paragraph (possibly empty).
 * If the paragraph does not start with the summary, it is returned unchanged.
 */
export function withoutLeadingSummary(raw: string, summary: string): string {
  const target = summary.trim();
  const sentences = raw.split(SENTENCE_SPLIT);
  let acc = '';
  for (let i = 0; i < sentences.length; i++) {
    acc = acc ? `${acc} ${sentences[i]}` : sentences[i];
    if (plainText(acc, 'classic').trim() === target) return sentences.slice(i + 1).join(' ').trim();
    if (plainText(acc, 'classic').length > target.length) break;
  }
  return raw;
}

/** True when a piece of markup has nothing left to show for the given audience. */
export const isEmptyFor = (markup: string, audience: TextAudience): boolean => plainText(applyAudience(markup, audience), audience).trim() === '';

/** Blocks of one section that the given audience may see (block-level `audience: "classic"` is V1 only). */
export function visibleBlocks(blocks: Block[], audience: TextAudience): Block[] {
  return blocks.filter((b) => !(audience === 'public' && b.audience === 'classic'));
}

// ---------------------------------------------------------------------------------------------
// Region page model
// ---------------------------------------------------------------------------------------------

export interface PeopleEntry { article: Article; role: string }

/** Peoples that inhabit the region, labelled by the infobox row that names them (predominant, minority…). */
export function peoplesOf(region: Article, get: Lookup): PeopleEntry[] {
  const out: PeopleEntry[] = [];
  for (const rel of region.relationships) {
    if (rel.type !== 'inhabited_by') continue;
    const person = get(rel.target);
    if (!person || out.some((o) => o.article.id === person.id)) continue;
    const row = region.infobox.find((r) => plainText(r.value, 'public').toLowerCase() === person.title.toLowerCase());
    out.push({ article: person, role: row?.label ?? 'Inhabitants' });
  }
  return out;
}

/** States, territories and institutions the region links to (not peoples, not the island itself). */
export function placesOf(region: Article, get: Lookup, excludeIds: string[] = []): Article[] {
  const skip = new Set([region.id, ...excludeIds]);
  const picked = region.relatedEntryIds
    .map(get)
    .filter((a): a is Article => !!a && !skip.has(a.id))
    .filter((a) => (a.category === 'world' && a.subcategory === 'territories') || a.category === 'factions');
  const rank = (a: Article) => (a.category === 'world' ? 0 : a.subcategory === 'identities' ? 1 : 2);
  return picked.sort((x, y) => rank(x) - rank(y));
}

export interface ConcentrationNote { name: string; kind: string; note: string }

/**
 * The region's Ambrosia concentration with its description, read from the concentrations article's table
 * (the infobox only names it).
 */
export function concentrationOf(region: Article, get: Lookup): ConcentrationNote | undefined {
  const name = infoValue(region, 'Ambrosial concentration');
  if (!name) return undefined;
  const table = get('ambrosial-concentrations')?.sections.flatMap((s) => s.blocks).find((b) => b.type === 'table');
  const bare = name.replace(/^The /, '').toLowerCase();
  if (table && table.type === 'table') {
    const row = table.rows.find((r) => plainText(r[0], 'public').toLowerCase().startsWith(bare));
    if (row) return { name, kind: plainText(row[1], 'public'), note: row[2] };
  }
  return { name, kind: '', note: '' };
}

export interface StateTile { name: string; text: string }

/**
 * "The seven states" list: `**Name** {{classic|(analogy)}}: description` becomes name + description,
 * with Classic-only spans dropped for the public audience.
 */
export function stateTiles(article: Article, audience: TextAudience): StateTile[] {
  const list = article.sections.flatMap((s) => s.blocks).find((b): b is Extract<Block, { type: 'list' }> => b.type === 'list');
  if (!list) return [];
  return list.items.map((item) => {
    const text = applyAudience(item, audience).replace(/\s+/g, ' ');
    const m = text.match(/^\*\*(.+?)\.?\*\*\s*:?\s*(.*)$/);
    return m ? { name: m[1].trim(), text: m[2].replace(/^[:.\s]+/, '').trim() } : { name: plainText(text, audience).slice(0, 24), text: '' };
  }).filter((tile) => audience === 'classic' || tile.text !== ''); // a tile with nothing to say is just a name: omit it publicly
}

// ---------------------------------------------------------------------------------------------
// Connections graph
// ---------------------------------------------------------------------------------------------

export interface GraphNode { id: string; title: string; label: string; x: number; y: number; w: number }

const kindLabel = (a: Article): string => {
  if (a.type === 'Overview') return 'Overview';
  if (a.category === 'factions' && a.subcategory === 'identities') return 'Regional identity';
  if (a.category === 'world') return a.subcategory === 'territories' ? 'Places and states' : a.subcategory === 'regions' ? 'Regions' : 'The island';
  if (a.category === 'arts') return 'Powers and craft';
  if (a.category === 'peoples') return 'Peoples';
  if (a.category === 'factions') return 'Organizations';
  return 'Related';
};

export interface Connection { article: Article; label: string }

/** Relationship targets first (typed), then related entries (labelled by what they are); de-duplicated, capped. */
export function connectionsOf(region: Article, get: Lookup, max = 9): Connection[] {
  const out: Connection[] = [];
  const add = (a: Article | undefined, label: string) => {
    if (a && a.id !== region.id && !out.some((o) => o.article.id === a.id)) out.push({ article: a, label });
  };
  for (const rel of region.relationships) add(get(rel.target), RELATIONSHIP_LABELS[rel.type]);
  for (const id of region.relatedEntryIds) { const a = get(id); if (a) add(a, kindLabel(a)); }
  return out.slice(0, max);
}

/** Spread nodes on an ellipse around the centre of an 900 × 430 canvas. */
export function layoutGraph(conns: Connection[], width = 900, height = 430): GraphNode[] {
  const cx = width / 2, cy = height / 2, rx = width * 0.36, ry = height * 0.35;
  return conns.map((c, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(conns.length, 1);
    const w = Math.min(230, Math.max(116, c.article.title.length * 8.6 + 40));
    return { id: c.article.id, title: c.article.title, label: c.label, x: Math.round(cx + rx * Math.cos(angle)), y: Math.round(cy + ry * Math.sin(angle)), w: Math.round(w) };
  });
}

// ---------------------------------------------------------------------------------------------
// Navigation between regions
// ---------------------------------------------------------------------------------------------

/** Shipped regions in display order. */
export const shippedRegions = (get: Lookup): { def: RegionDef; article: Article }[] =>
  REGIONS.map((def) => ({ def, article: get(def.id) })).filter((r): r is { def: RegionDef; article: Article } => !!r.article);

export function neighbours(id: string, get: Lookup): { prev?: Article; next?: Article } {
  const list = shippedRegions(get);
  const i = list.findIndex((r) => r.article.id === id);
  if (i < 0 || list.length < 2) return {};
  return { prev: list[(i - 1 + list.length) % list.length].article, next: list[(i + 1) % list.length].article };
}

// ---------------------------------------------------------------------------------------------
// Peoples and factions (phase B)
// ---------------------------------------------------------------------------------------------

/**
 * Regions an entry belongs to: those it declares (`located_in` / `part_of`) plus those that list it as an
 * inhabitant. Entries tied to no region (conditions, orders, bloodlines) get none, and the page says nothing.
 */
export function homeRegionsOf(article: Article, get: Lookup): Article[] {
  const ids = new Set<string>();
  for (const rel of article.relationships) if (rel.type === 'located_in' || rel.type === 'part_of') ids.add(rel.target);
  for (const def of REGIONS) {
    const region = get(def.id);
    if (region?.relationships.some((r) => r.type === 'inhabited_by' && r.target === article.id)) ids.add(def.id);
  }
  return REGIONS.filter((d) => ids.has(d.id)).map((d) => get(d.id)).filter((a): a is Article => !!a);
}

export interface PeopleGroup {
  id: string;
  /** The region this group belongs to; null for the groups no region owns. */
  region: Article | null;
  title: string;
  entries: PeopleEntry[];
  eyebrow?: string;
  lede?: string;
  tone?: Tone;
}

/**
 * Peoples grouped by the regions that name them, then the groups no region owns (exceptional beings, afflictions);
 * any other people left over goes in a final group of its own.
 */
export function peopleGroups(get: Lookup): PeopleGroup[] {
  const shipped = new Set(PEOPLE_IDS.filter((id) => !!get(id)));
  const used = new Set<string>();
  const groups: PeopleGroup[] = [];
  for (const { article } of shippedRegions(get).filter((r) => r.def.group === 'principal')) {
    const entries = peoplesOf(article, get).filter((e) => shipped.has(e.article.id) && !used.has(e.article.id));
    entries.forEach((e) => used.add(e.article.id));
    if (entries.length) groups.push({ id: article.id, region: article, title: article.title, entries });
  }
  for (const def of BEYOND_GROUPS) {
    const entries = def.entries.flatMap((e) => { const article = get(e.id); return article && !used.has(article.id) ? [{ article, role: e.role ?? article.type }] : []; });
    entries.forEach((e) => used.add(e.article.id));
    if (entries.length) groups.push({ id: def.id, region: null, title: def.title, entries, eyebrow: def.eyebrow, lede: def.lede, tone: def.tone });
  }
  const rest = PEOPLE_IDS.filter((id) => shipped.has(id) && !used.has(id)).map((id) => ({ article: get(id)!, role: get(id)!.type }));
  if (rest.length) groups.push({ id: 'other', region: null, title: 'Other peoples', entries: rest, eyebrow: 'Beyond the regions' });
  return groups;
}

export interface FactionGroup { id: string; title: string; lede?: string; entries: Article[] }

export function factionGroups(get: Lookup): FactionGroup[] {
  return FACTION_GROUPS.map((g) => ({
    id: g.id,
    title: g.title,
    lede: g.overview ? get(g.overview)?.summary : undefined,
    entries: g.ids.map(get).filter((a): a is Article => !!a),
  })).filter((g) => g.entries.length > 0);
}

/** Entries in the same V2 list as `id` (peoples or factions), for "keep exploring" and previous/next. */
export function siblingsOf(id: string, get: Lookup): Article[] {
  const list = PEOPLE_IDS.includes(id) ? PEOPLE_IDS : FACTION_GROUPS.flatMap((g) => g.ids);
  return list.map(get).filter((a): a is Article => !!a && a.id !== id);
}

/** Other entries in the same subject (for the general reader's "keep exploring"), capped. */
export function categorySiblings(entry: Article, all: Article[], max = 12): Article[] {
  return all.filter((a) => a.category === entry.category && a.id !== entry.id).slice(0, max);
}

/** Ids of the entries a stage links to, in reading order, leaving out Classic-only spans. */
export function linkedIds(text: string): string[] {
  const out: string[] = [];
  const walk = (nodes: InlineNode[]) => {
    for (const n of nodes) {
      if (n.kind === 'link' && !out.includes(n.id)) out.push(n.id);
      else if (n.kind === 'bold' || n.kind === 'italic') walk(n.children);
    }
  };
  walk(parseInline(text));
  return out;
}
