import { describe, expect, it } from 'vitest';
import { buildEdgeIndex, connectionGroups, edgeLabel, layoutWeb, neighbourhood, shorten, sortedEdges, WEB_H, WEB_W } from '../src/v2/web';
import { blockStrings, NO_GLOSSARY, planGlossary, splitTerms, type GlossaryEntry } from '../src/v2/glossary';
import { EMPTY_READER, parseReaderState, setRevealed, spoilerKey } from '../src/data/readerState';
import type { Article } from '../src/types/article';

const make = (over: Partial<Article> & Pick<Article, 'id'>): Article => ({
  slug: over.id, title: over.id.toUpperCase(), type: 'X', category: 'world', summary: '', aliases: [], tags: [],
  publicationStatus: 'published', canonStatus: 'established', spoilerLevel: 'none', heroImage: null,
  infobox: [], sections: [], relatedEntryIds: [], relationships: [], updatedAt: null, ...over,
});
const west = make({ id: 'west', title: 'West', relationships: [{ type: 'inhabited_by', target: 'kalaia' }, { type: 'part_of', target: 'island' }], relatedEntryIds: ['ambrosia', 'kalaia'] });
const kalaia = make({ id: 'kalaia', title: 'Kalaia', category: 'peoples', relationships: [{ type: 'member_of', target: 'wildfolk' }, { type: 'located_in', target: 'ghost' }] });
const island = make({ id: 'island', title: 'Island' });
const ambrosia = make({ id: 'ambrosia', title: 'Ambrosia', category: 'arts', relatedEntryIds: ['west'] });
const wildfolk = make({ id: 'wildfolk', title: 'Wildfolk', category: 'factions' });
const all = [west, kalaia, island, ambrosia, wildfolk];
const byId = new Map(all.map((a) => [a.id, a]));
const get = (id: string) => byId.get(id);
const index = buildEdgeIndex(all);

describe('web edges', () => {
  it('connects both ways with direction-aware labels, and skips entries that do not exist', () => {
    const fromWest = index.get('west')!;
    expect(fromWest.find((e) => e.other === 'kalaia')).toMatchObject({ dir: 'out', type: 'inhabited_by', typed: true });
    expect(edgeLabel(fromWest.find((e) => e.other === 'kalaia')!)).toBe('Inhabited by');
    const fromKalaia = index.get('kalaia')!;
    expect(fromKalaia.find((e) => e.other === 'west')).toMatchObject({ dir: 'in' });
    expect(edgeLabel(fromKalaia.find((e) => e.other === 'west')!)).toBe('Inhabits');
    expect(fromKalaia.some((e) => e.other === 'ghost')).toBe(false);
    expect(index.has('ghost')).toBe(false);
  });

  it('connects a pair once, and a stated relationship beats a plain related entry', () => {
    expect(index.get('west')!.filter((e) => e.other === 'kalaia')).toHaveLength(1);
    expect(index.get('west')!.find((e) => e.other === 'kalaia')!.typed).toBe(true);
    // west <-> ambrosia is listed from both sides as "related" but is one edge
    expect(index.get('west')!.filter((e) => e.other === 'ambrosia')).toHaveLength(1);
    expect(index.get('ambrosia')!.filter((e) => e.other === 'west')).toHaveLength(1);
    expect(index.get('ambrosia')![0].typed).toBe(false);
  });

  it('reads a pair from each entry’s own point of view when both state a link', () => {
    const a = make({ id: 'a', title: 'A', relationships: [{ type: 'part_of', target: 'b' }] });
    const b = make({ id: 'b', title: 'B', relationships: [{ type: 'part_of', target: 'a' }, { type: 'uses', target: 'c' }] });
    const c = make({ id: 'c', title: 'C' });
    const idx = buildEdgeIndex([a, b, c]);
    expect(edgeLabel(idx.get('a')!.find((e) => e.other === 'b')!)).toBe('Part of');
    expect(edgeLabel(idx.get('b')!.find((e) => e.other === 'a')!)).toBe('Part of');
    expect(idx.get('a')!).toHaveLength(1);
    expect(edgeLabel(idx.get('c')!.find((e) => e.other === 'b')!)).toBe('Used by');
  });

  it('orders stated relationships (in the panel order) before related entries', () => {
    expect(sortedEdges('west', index, get).map((e) => e.other)).toEqual(['island', 'kalaia', 'ambrosia']);
  });
});

describe('neighbourhood', () => {
  it('has the focus at depth 0 and its connections at depth 1', () => {
    const w = neighbourhood('west', index, get);
    expect(w.nodes[0]).toMatchObject({ id: 'west', depth: 0 });
    expect(w.nodes.filter((n) => n.depth === 1).map((n) => n.id).sort()).toEqual(['ambrosia', 'island', 'kalaia']);
    expect(w.links).toHaveLength(3);
    expect(w.omitted).toBe(0);
  });

  it('adds a second ring without repeating anything, and caps it', () => {
    const w = neighbourhood('west', index, get, { second: true });
    const ids = w.nodes.map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(w.nodes.find((n) => n.id === 'wildfolk')).toMatchObject({ depth: 2, parent: 'kalaia', label: 'Member of' });
    expect(neighbourhood('west', index, get, { second: true, ring2Max: 0 }).nodes.some((n) => n.depth === 2)).toBe(false);
  });

  it('caps the first ring and reports what it left out', () => {
    const w = neighbourhood('west', index, get, { ring1Max: 2 });
    expect(w.nodes.filter((n) => n.depth === 1)).toHaveLength(2);
    expect(w.omitted).toBe(1);
  });

  it('filters by subject but always keeps the focus', () => {
    const w = neighbourhood('west', index, get, { hidden: new Set(['peoples', 'world']) });
    expect(w.nodes.map((n) => n.id).sort()).toEqual(['ambrosia', 'west']);
    expect(neighbourhood('nope', index, get).nodes).toEqual([]);
  });

  it('lists every connection as text, grouped, with no cap', () => {
    const g = connectionGroups('west', index, get);
    expect(g.map((x) => x.label)).toEqual(['Part of', 'Inhabited by', 'Related entries']);
    expect(g.flatMap((x) => x.items.map((a) => a.id))).toEqual(['island', 'kalaia', 'ambrosia']);
  });
});

describe('web layout', () => {
  it('places every node inside the canvas, once, with no NaN', () => {
    const many = Array.from({ length: 14 }, (_, i) => make({ id: `n${i}`, title: `N${i}` }));
    const hub = make({ id: 'hub', relationships: many.map((m) => ({ type: 'related_to' as const, target: m.id })) });
    const list = [hub, ...many.map((m, i) => ({ ...m, relationships: [{ type: 'related_to' as const, target: `n${(i + 1) % 14}` }] }))];
    const lookup = new Map(list.map((a) => [a.id, a]));
    const idx = buildEdgeIndex(list);
    for (const second of [false, true]) {
      const web = neighbourhood('hub', idx, (id) => lookup.get(id), { second });
      const placed = layoutWeb(web.nodes);
      expect(placed.size).toBe(web.nodes.length);
      for (const p of placed.values()) {
        expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
        expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(WEB_W);
        expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(WEB_H);
      }
      expect(placed.get('hub')).toMatchObject({ x: WEB_W / 2, y: WEB_H / 2 });
      expect(new Set([...placed.values()].map((p) => `${p.x},${p.y}`)).size).toBe(placed.size);
    }
  });

  it('is deterministic, and shortens long titles', () => {
    const w = neighbourhood('west', index, get, { second: true });
    expect(layoutWeb(w.nodes)).toEqual(layoutWeb(w.nodes));
    expect(shorten('A very long title indeed', 10)).toBe('A very lo…');
    expect(shorten('Short', 10)).toBe('Short');
  });
});

const GLOSS: GlossaryEntry[] = [
  { id: 'ambrosia', forms: ['Ambrosia'] },
  { id: 'latticecraft', forms: ['Latticecraft', 'Lattices', 'Lattice'] },
  { id: 'nectar', forms: ['Nectar'] },
];
const canLink = (id: string) => id !== 'nectar';

describe('glossary plan', () => {
  it('marks only the first plain mention of each term on the page', () => {
    const plan = planGlossary('west', ['Ambrosia flows. Ambrosia again.', 'More Ambrosia and a Lattice.', 'A second Lattice.'], GLOSS, canLink);
    expect(plan.get('Ambrosia flows. Ambrosia again.')).toEqual(['ambrosia']);
    expect(plan.get('More Ambrosia and a Lattice.')).toEqual(['latticecraft']);
    expect(plan.has('A second Lattice.')).toBe(false);
  });

  it('skips terms the page already links, its own subject, terms with no page, and lowercase or partial words', () => {
    const plan = planGlossary('latticecraft', ['See [[ambrosia|Ambrosia]] first.', 'Then Ambrosia, Lattice and Nectar. Ambrosial, nectar, Latticework.'], GLOSS, canLink);
    expect(plan.has('See [[ambrosia|Ambrosia]] first.')).toBe(false);
    expect(plan.has('Then Ambrosia, Lattice and Nectar. Ambrosial, nectar, Latticework.')).toBe(false);
    const ok = planGlossary(null, ['Ambrosial and nectar and Latticework only.'], GLOSS, canLink);
    expect(ok.size).toBe(0);
  });

  it('ignores Classic-only spans', () => {
    expect(planGlossary(null, ['Plain.{{classic| Ambrosia is real-world.}}'], GLOSS, canLink).size).toBe(0);
  });

  it('prefers the longest form and splits a text node around the first mention', () => {
    const used = new Set<string>();
    const segs = splitTerms('The Lattices and a Lattice use Ambrosia.', ['latticecraft', 'ambrosia'], used, GLOSS);
    expect(segs).toEqual([
      { text: 'The ' }, { text: 'Lattices', term: 'latticecraft' }, { text: ' and a Lattice use ' }, { text: 'Ambrosia', term: 'ambrosia' }, { text: '.' },
    ]);
    expect(used).toEqual(new Set(['latticecraft', 'ambrosia']));
    expect(splitTerms('Ambrosia again', ['ambrosia'], used, GLOSS)).toEqual([{ text: 'Ambrosia again' }]);
    expect(NO_GLOSSARY.size).toBe(0);
  });

  it('collects every string a block renders as markup', () => {
    expect(blockStrings({ type: 'list', items: ['a', 'b'] })).toEqual(['a', 'b']);
    expect(blockStrings({ type: 'timeline', items: [{ title: 'T', text: 'x' }] })).toEqual(['x']);
    expect(blockStrings({ type: 'table', head: ['H'], rows: [['r1', 'r2']] })).toEqual(['r1', 'r2']);
    expect(blockStrings({ type: 'heading', text: 'H' })).toEqual([]);
  });
});

describe('revealed spoilers', () => {
  it('remembers, forgets, and ignores bad keys', () => {
    const key = spoilerKey('chasmics', 'the-infected');
    const on = setRevealed(EMPTY_READER, key, true);
    expect(on.revealed).toEqual([key]);
    expect(setRevealed(on, key, true)).toBe(on);
    expect(setRevealed(on, key, false).revealed).toEqual([]);
    expect(parseReaderState(JSON.stringify({ revealed: [key, 'nohash', '<x>#y', 5] })).revealed).toEqual([key]);
    expect(parseReaderState(JSON.stringify({ bookmarks: ['a'] })).revealed).toEqual([]);
  });
});
