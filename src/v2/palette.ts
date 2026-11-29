// Pure model for the command palette: which pages and actions exist, how a query matches them, and how results are
// grouped. No React and no dataset imports, so it can be unit-tested.

import { fold } from '../data/searchIndex';

export interface PaletteItem {
  key: string;
  group: string;
  label: string;
  meta?: string;
  /** Route to open. Omitted for actions that compute their own destination. */
  to?: string;
  action?: 'surprise';
}

export const PAGE_ITEMS: PaletteItem[] = [
  { key: 'page:regions', group: 'Go to', label: 'Regions', meta: 'The six regions of Mystheia', to: '/v2/regions' },
  { key: 'page:compare', group: 'Go to', label: 'Compare regions', meta: 'Two regions side by side', to: '/v2/regions/compare' },
  { key: 'page:peoples', group: 'Go to', label: 'Peoples', meta: 'Who lives where', to: '/v2/peoples' },
  { key: 'page:factions', group: 'Go to', label: 'Factions', meta: 'States, orders and organizations', to: '/v2/factions' },
  { key: 'page:powers', group: 'Go to', label: 'Powers and Technologies', meta: 'Arts and Lattices', to: '/v2/powers' },
  { key: 'page:cosmology', group: 'Go to', label: 'Cosmology', meta: 'The forces behind the world', to: '/v2/cosmology' },
  { key: 'page:history', group: 'Go to', label: 'History', meta: 'The ages of Mystheia', to: '/v2/history' },
  { key: 'page:map', group: 'Go to', label: 'Map', meta: 'Explore the island', to: '/v2/map' },
  { key: 'page:web', group: 'Go to', label: 'Web of Mystheia', meta: 'Explore how entries connect', to: '/v2/web' },
  { key: 'page:browse', group: 'Go to', label: 'Browse all entries', meta: 'Filter by subject, type and canon', to: '/v2/browse' },
  { key: 'page:journey', group: 'Go to', label: 'Your journey', meta: 'Saved entries and progress', to: '/v2/journey' },
  { key: 'action:surprise', group: 'Go to', label: 'Surprise me', meta: 'Open an entry you have not read yet', action: 'surprise' },
];

/** Pages and actions whose name starts with, or has a word starting with, the query. */
export function matchPages(query: string, pages: PaletteItem[] = PAGE_ITEMS): PaletteItem[] {
  const q = fold(query).trim();
  if (!q) return [];
  return pages.filter((p) => fold(p.label).split(/[^a-z0-9]+/).some((w) => w.startsWith(q)) || fold(p.label).startsWith(q));
}

export interface PaletteGroup { group: string; items: PaletteItem[] }

/** Groups items by `group`, keeping first-seen order of both groups and items. */
export function groupItems(items: PaletteItem[]): PaletteGroup[] {
  const out: PaletteGroup[] = [];
  for (const item of items) {
    let g = out.find((x) => x.group === item.group);
    if (!g) { g = { group: item.group, items: [] }; out.push(g); }
    g.items.push(item);
  }
  return out;
}

/** Turns search hits into palette items grouped by subject, never more than `perGroup` per group. */
export function entryItems(
  hits: { article: { id: string; title: string; type: string; category: string }; fuzzy?: boolean }[],
  categoryTitle: (id: string) => string,
  hrefFor: (id: string) => string | null,
  perGroup = 5,
): PaletteItem[] {
  const counts = new Map<string, number>();
  const items: PaletteItem[] = [];
  for (const { article } of hits) {
    const to = hrefFor(article.id);
    if (!to) continue;
    const group = categoryTitle(article.category);
    const n = counts.get(group) ?? 0;
    if (n >= perGroup) continue;
    counts.set(group, n + 1);
    items.push({ key: `entry:${article.id}`, group, label: article.title, meta: article.type, to });
  }
  // Keep each group together, in the order the best hit of that group first appeared.
  return groupItems(items).flatMap((g) => g.items);
}
