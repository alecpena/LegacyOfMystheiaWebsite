import { describe, expect, it } from 'vitest';
import { comparePath, compareRegions, countDifferences, pickPair } from '../src/v2/compare';
import { pageUrl } from '../src/v2/share';
import type { Article } from '../src/types/article';

const make = (over: Partial<Article> & Pick<Article, 'id'>): Article => ({
  slug: over.id, title: over.id, type: 'Region', category: 'world', summary: '', aliases: [], tags: [],
  publicationStatus: 'published', canonStatus: 'established', spoilerLevel: 'none', heroImage: null,
  infobox: [], sections: [], relatedEntryIds: [], relationships: [], updatedAt: null, ...over,
});

const west = make({
  id: 'west',
  infobox: [{ label: 'Region', value: 'Western Mystheia' }, { label: 'Regional identity', value: '[[freefolks|Freefolks]]' }, { label: 'Ambrosial concentration', value: 'Clear Lake' }],
  facets: [
    { id: 'tendencies-strengths', label: 'Strengths', items: ['Adaptable', 'Resilient'], canonStatus: 'established' },
    { id: 'latticecraft-tradition', label: 'Latticecraft tradition', value: 'Woven', canonStatus: 'provisional' },
  ],
});
const east = make({
  id: 'east',
  infobox: [{ label: 'Region', value: 'Eastern Mystheia' }, { label: 'Regional identity', value: '[[verdants|Verdants]]' }, { label: 'Ambrosial concentration', value: 'Clear Lake' }, { label: 'Nearest territory', value: 'Somewhere' }],
  facets: [
    { id: 'tendencies-strengths', label: 'Strengths', items: ['resilient', 'ADAPTABLE'], canonStatus: 'established' },
    { id: 'latticecraft-tradition', label: 'Latticecraft tradition', value: 'Rooted', canonStatus: 'provisional' },
  ],
});
const get = (id: string) => ({ west, east }[id as 'west' | 'east']);

describe('compareRegions', () => {
  const rows = compareRegions(west, east, get);
  const row = (id: string) => rows.find((r) => r.id === id)!;

  it('builds rows from what the entries contain, in order, leaving out rows neither has', () => {
    expect(rows.map((r) => r.label)).toEqual(['Region', 'Regional identity', 'Ambrosial concentration', 'Nearest territory', 'Strengths', 'Latticecraft tradition']);
    expect(rows.some((r) => r.label === 'Flaws')).toBe(false);
  });

  it('marks matching and differing rows, ignoring case, spacing and list order', () => {
    expect(row('info:Ambrosial concentration').same).toBe(true);
    expect(row('info:Region').same).toBe(false);
    expect(row('facet:tendencies-strengths').same).toBe(true);
    expect(row('facet:latticecraft-tradition').same).toBe(false);
  });

  it('treats a row only one side has as different, with an empty cell on the other', () => {
    const r = row('info:Nearest territory');
    expect(r.same).toBe(false);
    expect(r.a.text).toBe('');
    expect(r.b.text).toBe('Somewhere');
  });

  it('keeps links in the markup but plain text for comparing, and carries canon status', () => {
    expect(row('info:Regional identity').a.markup).toBe('[[freefolks|Freefolks]]');
    expect(row('info:Regional identity').a.text).toBe('Freefolks');
    expect(row('facet:latticecraft-tradition').a.canon).toBe('provisional');
    expect(countDifferences(rows)).toBe(4);
  });

  it('compares a region with itself as all the same', () => {
    expect(countDifferences(compareRegions(west, west, get))).toBe(0);
  });
});

describe('pickPair and comparePath', () => {
  const all = ['a', 'b', 'c'];
  it('uses the asked-for regions when valid and different', () => {
    expect(pickPair('b', 'c', all)).toEqual(['b', 'c']);
  });
  it('fills in defaults, never repeats a region, and ignores unknown ids', () => {
    expect(pickPair(null, null, all)).toEqual(['a', 'b']);
    expect(pickPair('c', null, all)).toEqual(['c', 'a']);
    expect(pickPair(null, 'a', all)).toEqual(['b', 'a']);
    expect(pickPair('b', 'b', all)).toEqual(['b', 'a']);
    expect(pickPair('zzz', 'nope', all)).toEqual(['a', 'b']);
    expect(pickPair('a', 'b', ['a'])).toBeNull();
  });
  it('builds a shareable address', () => {
    expect(comparePath()).toBe('/v2/regions/compare');
    expect(comparePath('a', 'b')).toBe('/v2/regions/compare?a=a&b=b');
    expect(comparePath('x')).toBe('/v2/regions/compare?a=x');
  });
});

describe('pageUrl', () => {
  const loc = { origin: 'https://site.test', pathname: '/v2/article/ambrosia', search: '' };
  it('uses the page own address, with an optional section', () => {
    expect(pageUrl(loc)).toBe('https://site.test/v2/article/ambrosia');
    expect(pageUrl(loc, 'sec-overview')).toBe('https://site.test/v2/article/ambrosia#sec-overview');
    expect(pageUrl(loc, '#sec-overview')).toBe('https://site.test/v2/article/ambrosia#sec-overview');
    expect(pageUrl({ ...loc, search: '?a=1&b=2' })).toBe('https://site.test/v2/article/ambrosia?a=1&b=2');
  });
});
