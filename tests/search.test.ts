import { describe, expect, it } from 'vitest';
import { buildIndex, fold, search, tokenize } from '../src/data/searchIndex';
import type { Article } from '../src/types/article';

const make = (over: Partial<Article> & Pick<Article, 'id' | 'title'>): Article => ({
  slug: over.id, type: 'People', category: 'peoples', summary: '', aliases: [], tags: [],
  publicationStatus: 'published', canonStatus: 'established', spoilerLevel: 'none', heroImage: null,
  infobox: [], sections: [], relatedEntryIds: [], relationships: [], updatedAt: null, ...over,
});

const articles: Article[] = [
  make({ id: 'kalaia', title: 'Kalaia', aliases: ['Wildfolks'], summary: 'Dominant people of the West.',
    sections: [{ id: 'o', heading: 'Overview', blocks: [{ type: 'paragraph', text: 'Proud hunting and warrior traditions.' }] }] }),
  make({ id: 'diamach-republic', title: 'The Diamach Republic', aliases: ['Hajnalvár'], category: 'world', type: 'State',
    summary: 'A republic around Aurora Mountain.' }),
  make({ id: 'sovereign-states', title: 'The Sovereign States', category: 'world', summary: 'Seven states.',
    sections: [{ id: 'o', heading: 'States', blocks: [{ type: 'paragraph', text: 'Bellacorte{{classic| (Venice & Genoa)}} is coastal.' }] }] }),
  make({ id: 'ambrosia', title: 'Ambrosia', aliases: ['Veyra'], category: 'arts', type: 'Substance',
    summary: 'A primordial essence.',
    sections: [{ id: 'o', heading: 'Overview', blocks: [{ type: 'paragraph', text: 'Wildfolks collect Ambrosia near Clear Lake.' }] }] }),
];
const index = buildIndex(articles, (id) => id);

describe('search', () => {
  it('folds diacritics and tokenizes', () => {
    expect(fold('Hajnalvár')).toBe('hajnalvar');
    expect(tokenize('Aurora  Mountain!')).toEqual(['aurora', 'mountain']);
  });

  it('ranks title matches above body mentions', () => {
    const hits = search(index, 'ambrosia');
    expect(hits[0].article.id).toBe('ambrosia');
  });

  it('finds articles by alias and reports which alias matched', () => {
    const hits = search(index, 'wildfolks');
    expect(hits[0].article.id).toBe('kalaia');
    expect(hits[0].matchedAlias).toBe('Wildfolks');
  });

  it('retired terms still find the current entry, via alias', () => {
    expect(search(index, 'veyra')[0].article.id).toBe('ambrosia');
  });

  it('matches without diacritics and requires all words', () => {
    expect(search(index, 'hajnalvar')[0].article.id).toBe('diamach-republic');
    expect(search(index, 'aurora zzz')).toEqual([]);
  });

  it('returns an excerpt around the match and nothing for empty queries', () => {
    expect(search(index, 'clear lake')[0].excerpt).toMatch(/Clear Lake/);
    expect(search(index, '   ')).toEqual([]);
  });

  it('the public (V2) index neither matches nor excerpts Classic-only text', () => {
    const classic = buildIndex(articles, (id) => id, 'classic');
    const pub = buildIndex(articles, (id) => id, 'public');
    expect(search(classic, 'venice')[0]?.article.id).toBe('sovereign-states');
    expect(search(pub, 'venice')).toEqual([]);
    expect(search(pub, 'bellacorte')[0].excerpt).not.toMatch(/Venice/);
  });
});
