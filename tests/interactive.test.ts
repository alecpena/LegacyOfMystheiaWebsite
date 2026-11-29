import { describe, expect, it } from 'vitest';
import { buildIndex, editDistance, fuzzySearch, searchWithTypos } from '../src/data/searchIndex';
import { entryItems, groupItems, matchPages, PAGE_ITEMS } from '../src/v2/palette';
import { slugFromPath } from '../src/v2/config';
import { linkedIds } from '../src/v2/model';
import type { Article } from '../src/types/article';

const make = (over: Partial<Article> & Pick<Article, 'id' | 'title'>): Article => ({
  slug: over.id, type: 'People', category: 'peoples', summary: '', aliases: [], tags: [],
  publicationStatus: 'published', canonStatus: 'established', spoilerLevel: 'none', heroImage: null,
  infobox: [], sections: [], relatedEntryIds: [], relationships: [], updatedAt: null, ...over,
});
const index = buildIndex([
  make({ id: 'kalaia', title: 'Kalaia', aliases: ['Wildfolks'] }),
  make({ id: 'ambrosia', title: 'Ambrosia', category: 'arts', type: 'Substance' }),
  make({ id: 'diamach-republic', title: 'The Diamach Republic', aliases: ['Hajnalvár'], category: 'world', type: 'State' }),
  make({ id: 'orichalcum', title: 'Orichalcum', category: 'arts', type: 'Material' }),
], (id) => id);

describe('typo-tolerant search', () => {
  it('measures edit distance including swaps, and gives up past the limit', () => {
    expect(editDistance('kalaia', 'kalaia')).toBe(0);
    expect(editDistance('kalaya', 'kalaia')).toBe(1);
    expect(editDistance('ambrosai', 'ambrosia')).toBe(1);
    expect(editDistance('abc', 'xyzxyz', 2)).toBeGreaterThan(2);
  });

  it('finds the intended entry despite a typo', () => {
    expect(fuzzySearch(index, 'Kalaya')[0].article.id).toBe('kalaia');
    expect(fuzzySearch(index, 'Ambrosa')[0].article.id).toBe('ambrosia');
    expect(fuzzySearch(index, 'orichalcm')[0].article.id).toBe('orichalcum');
    expect(fuzzySearch(index, 'wildfolcks')[0].article.id).toBe('kalaia');
    expect(fuzzySearch(index, 'diamach republik')[0].article.id).toBe('diamach-republic');
  });

  it('marks close matches, and leaves unrelated or very short queries empty', () => {
    expect(fuzzySearch(index, 'Kalaya')[0].fuzzy).toBe(true);
    expect(fuzzySearch(index, 'zzzzzz')).toEqual([]);
    expect(fuzzySearch(index, 'ka')).toEqual([]);
    expect(fuzzySearch(index, '')).toEqual([]);
  });

  it('prefers exact results and only falls back when there are none', () => {
    const exact = searchWithTypos(index, 'Kalaia');
    expect(exact[0].article.id).toBe('kalaia');
    expect(exact[0].fuzzy).toBeUndefined();
    expect(searchWithTypos(index, 'Kalaya')[0].fuzzy).toBe(true);
  });
});

describe('public search and spoilers', () => {
  it('keeps veiled spoiler sections out of the public index, but not the Classic one', () => {
    const a = make({
      id: 'infected', title: 'Infected',
      sections: [
        { id: 'o', heading: 'Overview', blocks: [{ type: 'paragraph', text: 'Plain overview text.' }] },
        { id: 's', heading: 'Twist', spoilerLevel: 'minor', blocks: [{ type: 'paragraph', text: 'The secret culprit is the herald.' }] },
      ],
    });
    const pub = buildIndex([a], (id) => id, 'public');
    const classic = buildIndex([a], (id) => id, 'classic');
    expect(searchWithTypos(pub, 'culprit')).toEqual([]);
    expect(searchWithTypos(pub, 'overview')).toHaveLength(1);
    expect(searchWithTypos(classic, 'culprit')[0].excerpt).toContain('culprit');
  });
});

describe('command palette model', () => {
  it('matches pages by the start of any word', () => {
    expect(matchPages('peo').map((p) => p.key)).toEqual(['page:peoples']);
    expect(matchPages('tech').map((p) => p.key)).toEqual(['page:powers']);
    expect(matchPages('JOUR').map((p) => p.key)).toEqual(['page:journey']);
    expect(matchPages('web').map((p) => p.key)).toEqual(['page:web']);
    expect(matchPages('')).toEqual([]);
    expect(matchPages('zzz')).toEqual([]);
  });

  it('has a destination or action for every page item, with unique keys', () => {
    for (const p of PAGE_ITEMS) expect(Boolean(p.to) !== Boolean(p.action)).toBe(true);
    expect(new Set(PAGE_ITEMS.map((p) => p.key)).size).toBe(PAGE_ITEMS.length);
  });

  it('groups entries by subject, caps each group, and skips entries with no page', () => {
    const hits = [
      { article: { id: 'a', title: 'A', type: 'T', category: 'arts' } },
      { article: { id: 'b', title: 'B', type: 'T', category: 'peoples' } },
      { article: { id: 'c', title: 'C', type: 'T', category: 'arts' } },
      { article: { id: 'd', title: 'D', type: 'T', category: 'arts' } },
      { article: { id: 'hidden', title: 'H', type: 'T', category: 'arts' } },
    ];
    const items = entryItems(hits, (id) => id.toUpperCase(), (id) => (id === 'hidden' ? null : `/v2/article/${id}`), 2);
    expect(items.map((i) => i.label)).toEqual(['A', 'C', 'B']);
    expect(groupItems(items).map((g) => g.group)).toEqual(['ARTS', 'PEOPLES']);
  });
});

describe('V2 paths and timeline links', () => {
  it('reads an entry slug from V2 article paths only', () => {
    expect(slugFromPath('/v2/regions/unforgiving-west')).toBe('unforgiving-west');
    expect(slugFromPath('/v2/peoples/kalaia/')).toBe('kalaia');
    expect(slugFromPath('/v2/factions/gnostics')).toBe('gnostics');
    expect(slugFromPath('/v2/article/orichalcum')).toBe('orichalcum');
    for (const p of ['/v2', '/v2/regions', '/v2/map', '/v2/journey', '/v2/search', '/v2/article/a/b', '/archive/kalaia']) expect(slugFromPath(p)).toBeNull();
    expect(slugFromPath('/v2/article/%E0%A4%A')).toBeNull();
  });

  it('lists the entries a timeline stage links to, once each, in order', () => {
    const text = 'See [[ambrosia|Ambrosia]], **bold [[kalaia|Kalaia]]**, again [[ambrosia|it]] and {{classic|[[secret|S]]}}.';
    expect(linkedIds(text)).toEqual(['ambrosia', 'kalaia']);
    expect(linkedIds('no links here')).toEqual([]);
  });
});
