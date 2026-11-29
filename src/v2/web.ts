// Pure model for the relationship web: an undirected edge index over the shipped articles, the neighbourhood of one
// entry (one ring, optionally two), and a deterministic layout. No React and no dataset imports, so it is unit-testable
// and can only ever contain the articles it is given.

import { RELATIONSHIP_LABELS, RELATIONSHIP_ORDER } from '../types/relationship';
import type { Article, RelationshipType } from '../types/article';

/** How an edge reads when followed from the other end (the stored relationship is from the source's point of view). */
export const INVERSE_LABELS: Record<RelationshipType, string> = {
  related_to: 'Related to',
  located_in: 'Contains',
  inhabited_by: 'Inhabits',
  member_of: 'Has member',
  founded_by: 'Founded',
  practices: 'Practiced by',
  uses: 'Used by',
  part_of: 'Includes',
  opposes: 'Opposed by',
  appears_in: 'Features',
  occurred_at: 'Site of',
  caused_by: 'Caused',
};

export interface WebEdge {
  other: string;
  type: RelationshipType;
  /** "out": the stored relationship runs from this entry to `other`; "in": from `other` to this entry. */
  dir: 'out' | 'in';
  /** False for plain "related entries" (no stated relationship). */
  typed: boolean;
}
export type EdgeIndex = ReadonlyMap<string, WebEdge[]>;

export const edgeLabel = (e: Pick<WebEdge, 'type' | 'dir'>): string => (e.dir === 'out' ? RELATIONSHIP_LABELS[e.type] : INVERSE_LABELS[e.type]);

/**
 * Edges both ways between entries that exist in `articles`. Each entry gets one edge per neighbour, read from its own
 * point of view: its own stated relationship first, then one stated by the neighbour (shown inverted), then a plain
 * "related entry". (When two entries each state the same kind of link to the other, each shows its own.)
 */
export function buildEdgeIndex(articles: Article[]): EdgeIndex {
  const ids = new Set(articles.map((a) => a.id));
  const candidates = new Map<string, WebEdge[]>(articles.map((a) => [a.id, []]));
  const add = (at: string, edge: WebEdge) => { if (at !== edge.other && ids.has(edge.other)) candidates.get(at)!.push(edge); };
  for (const a of articles) {
    for (const r of a.relationships) {
      if (!ids.has(r.target) || r.target === a.id) continue;
      add(a.id, { other: r.target, type: r.type, dir: 'out', typed: true });
      add(r.target, { other: a.id, type: r.type, dir: 'in', typed: true });
    }
    for (const id of a.relatedEntryIds) {
      add(a.id, { other: id, type: 'related_to', dir: 'out', typed: false });
      add(id, { other: a.id, type: 'related_to', dir: 'out', typed: false });
    }
  }
  const preference = (e: WebEdge) => (e.typed ? (e.dir === 'out' ? 0 : 1) : 2);
  const index = new Map<string, WebEdge[]>();
  for (const [id, list] of candidates) {
    const best = new Map<string, WebEdge>();
    for (const e of list) { const cur = best.get(e.other); if (!cur || preference(e) < preference(cur)) best.set(e.other, e); }
    index.set(id, [...best.values()]);
  }
  return index;
}

export interface WebNode { id: string; title: string; category: string; depth: 0 | 1 | 2; parent?: string; label?: string }
export interface WebLink { from: string; to: string; label: string }
export interface Web {
  nodes: WebNode[];
  links: WebLink[];
  /** Entries directly connected to the focus that the ring cap or the filter left out. */
  omitted: number;
}

export interface WebOptions {
  /** Add a second ring: the neighbours of the first ring's entries. */
  second?: boolean;
  /** Categories to leave out (the focus itself is always shown). */
  hidden?: ReadonlySet<string>;
  ring1Max?: number;
  ring2PerNode?: number;
  ring2Max?: number;
}

const rank = (e: WebEdge) => (e.typed ? RELATIONSHIP_ORDER.indexOf(e.type) : RELATIONSHIP_ORDER.length + 1);

/** Neighbours of `id`, best first: stated relationships in the panel's order, then related entries, then A to Z. */
export function sortedEdges(id: string, index: EdgeIndex, get: (id: string) => Article | undefined): WebEdge[] {
  return [...(index.get(id) ?? [])]
    .filter((e) => get(e.other))
    .sort((a, b) => rank(a) - rank(b) || get(a.other)!.title.localeCompare(get(b.other)!.title));
}

export function neighbourhood(focusId: string, index: EdgeIndex, get: (id: string) => Article | undefined, opts: WebOptions = {}): Web {
  const { second = false, hidden = new Set<string>(), ring1Max = 14, ring2PerNode = 3, ring2Max = 24 } = opts;
  const focus = get(focusId);
  if (!focus) return { nodes: [], links: [], omitted: 0 };
  const nodes: WebNode[] = [{ id: focus.id, title: focus.title, category: focus.category, depth: 0 }];
  const links: WebLink[] = [];
  const seen = new Set([focus.id]);

  const visible = sortedEdges(focus.id, index, get).filter((e) => !hidden.has(get(e.other)!.category));
  const ring1 = visible.slice(0, ring1Max);
  const totalEdges = sortedEdges(focus.id, index, get).length;
  for (const e of ring1) {
    const a = get(e.other)!;
    seen.add(a.id);
    nodes.push({ id: a.id, title: a.title, category: a.category, depth: 1, parent: focus.id, label: edgeLabel(e) });
    links.push({ from: focus.id, to: a.id, label: edgeLabel(e) });
  }

  if (second) {
    let added = 0;
    for (const parent of ring1) {
      let perNode = 0;
      for (const e of sortedEdges(parent.other, index, get)) {
        if (perNode >= ring2PerNode || added >= ring2Max) break;
        const a = get(e.other)!;
        if (seen.has(a.id) || hidden.has(a.category)) continue;
        seen.add(a.id);
        perNode++; added++;
        nodes.push({ id: a.id, title: a.title, category: a.category, depth: 2, parent: parent.other, label: edgeLabel(e) });
        links.push({ from: parent.other, to: a.id, label: edgeLabel(e) });
      }
    }
  }
  return { nodes, links, omitted: totalEdges - ring1.length };
}

export const WEB_W = 900;
export const WEB_H = 580;
export interface Placed { x: number; y: number; angle: number }

/** Focus in the middle, first ring on an ellipse (or tighter when a second ring follows), second ring outside it near its parent. */
export function layoutWeb(nodes: WebNode[], w = WEB_W, h = WEB_H): Map<string, Placed> {
  const cx = w / 2, cy = h / 2;
  const out = new Map<string, Placed>();
  const ring1 = nodes.filter((n) => n.depth === 1);
  const ring2 = nodes.filter((n) => n.depth === 2);
  const tight = ring2.length > 0;
  const r1x = w * (tight ? 0.235 : 0.3), r1y = h * (tight ? 0.25 : 0.32);
  const r2x = w * 0.43, r2y = h * 0.44;
  const point = (rx: number, ry: number, a: number): Placed => ({ x: Math.round(cx + rx * Math.cos(a)), y: Math.round(cy + ry * Math.sin(a)), angle: a });
  const center = nodes.find((n) => n.depth === 0);
  if (center) out.set(center.id, { x: cx, y: cy, angle: 0 });
  const step = (2 * Math.PI) / Math.max(ring1.length, 1);
  ring1.forEach((n, i) => out.set(n.id, point(r1x, r1y, -Math.PI / 2 + i * step)));
  for (const parent of ring1) {
    const kids = ring2.filter((n) => n.parent === parent.id);
    const base = out.get(parent.id)!.angle;
    const delta = Math.min(0.24, step / (kids.length + 1));
    kids.forEach((k, j) => out.set(k.id, point(r2x, r2y, base + (j - (kids.length - 1) / 2) * delta)));
  }
  return out;
}

/** Entries grouped by how they connect to the focus, in the Connections panel's order: the complete, text alternative. */
export function connectionGroups(focusId: string, index: EdgeIndex, get: (id: string) => Article | undefined): { label: string; items: Article[] }[] {
  const groups = new Map<string, Article[]>();
  for (const e of sortedEdges(focusId, index, get)) {
    const label = e.typed ? edgeLabel(e) : 'Related entries';
    groups.set(label, [...(groups.get(label) ?? []), get(e.other)!]);
  }
  return [...groups].map(([label, items]) => ({ label, items }));
}

/** Shortens a title for a label inside the graph (the full title stays in the accessible name and the list). */
export const shorten = (s: string, max: number): string => (s.length <= max ? s : `${s.slice(0, max - 1).trimEnd()}…`);
