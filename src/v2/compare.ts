// Pure model for comparing two regions side by side. Rows come from what the entries actually contain (infobox rows and
// facets), so nothing is added that the canon does not say. No React and no dataset imports: the page supplies a lookup.

import { plainText } from '../data/inline';
import type { Article, CanonStatus } from '../types/article';
import { concentrationOf, facetOf, type Lookup } from './model';

export interface CompareCell {
  /** Inline markup to render (infobox values keep their links). Empty when this region has nothing for the row. */
  markup: string;
  /** Plain text, used to decide whether the two sides match. */
  text: string;
  /** For list-shaped rows (strengths, flaws). */
  items?: string[];
  canon?: CanonStatus;
}

export interface CompareRow {
  id: string;
  label: string;
  a: CompareCell;
  b: CompareCell;
  /** Both sides say the same thing (compared as plain text, or as sets for lists). */
  same: boolean;
}

const EMPTY: CompareCell = { markup: '', text: '' };
const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();

function infoCell(article: Article, label: string): CompareCell {
  const row = article.infobox.find((r) => r.label === label);
  return row ? { markup: row.value, text: plainText(row.value, 'public') } : EMPTY;
}

function facetCell(article: Article, id: string): CompareCell {
  const f = facetOf(article, id);
  if (!f) return EMPTY;
  const items = f.items ?? [];
  const text = items.length ? items.join('; ') : f.value ?? '';
  return { markup: items.length ? '' : text, text, items: items.length ? items : undefined, canon: f.canonStatus };
}

const sameCells = (a: CompareCell, b: CompareCell): boolean => {
  if (a.items || b.items) {
    const set = (c: CompareCell) => new Set((c.items ?? []).map(norm));
    const x = set(a), y = set(b);
    return x.size === y.size && [...x].every((i) => y.has(i));
  }
  return norm(a.text) === norm(b.text);
};

/** Infobox rows in the order they first appear, then the facets, then the kind of Ambrosial concentration. Rows both sides lack are left out. */
export function compareRegions(a: Article, b: Article, get: Lookup): CompareRow[] {
  const labels: string[] = [];
  for (const r of [...a.infobox, ...b.infobox]) if (!labels.includes(r.label)) labels.push(r.label);
  const rows: CompareRow[] = labels.map((label) => ({ id: `info:${label}`, label, a: infoCell(a, label), b: infoCell(b, label), same: false }));

  const facets: [string, string][] = [['tendencies-strengths', 'Strengths'], ['tendencies-flaws', 'Flaws'], ['latticecraft-tradition', 'Latticecraft tradition']];
  for (const [id, label] of facets) rows.push({ id: `facet:${id}`, label, a: facetCell(a, id), b: facetCell(b, id), same: false });

  const kind = (r: Article): CompareCell => { const c = concentrationOf(r, get); return c?.kind ? { markup: c.kind, text: c.kind } : EMPTY; };
  rows.push({ id: 'concentration-kind', label: 'Kind of concentration', a: kind(a), b: kind(b), same: false });

  return rows
    .filter((r) => r.a.text !== '' || r.b.text !== '')
    .map((r) => ({ ...r, same: r.a.text !== '' && r.b.text !== '' && sameCells(r.a, r.b) }));
}

export const countDifferences = (rows: CompareRow[]): number => rows.filter((r) => !r.same).length;

/** The pair to show: the asked-for ids when they are different, shipped regions; otherwise sensible defaults, never the same region twice. */
export function pickPair(askedA: string | null, askedB: string | null, available: string[]): [string, string] | null {
  if (available.length < 2) return null;
  const ok = (id: string | null): id is string => !!id && available.includes(id);
  const a = ok(askedA) ? askedA : null;
  const b = ok(askedB) && askedB !== a ? askedB : null;
  const first = a ?? available.find((id) => id !== b)!;
  const second = b ?? available.find((id) => id !== first)!;
  return [first, second];
}

/** The compare page address for two regions (ids are the same as slugs). */
export const comparePath = (a?: string, b?: string): string => {
  const q = new URLSearchParams();
  if (a) q.set('a', a);
  if (b) q.set('b', b);
  const s = q.toString();
  return `/v2/regions/compare${s ? `?${s}` : ''}`;
};
