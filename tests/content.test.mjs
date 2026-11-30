import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { filterPublic, sanitizeShipped, stripClassicContent, validateContent } from '../scripts/lib/content.mjs';
import { cleanAuthorNotes, createLinker, splitOnBold } from '../scripts/lib/convert.mjs';

const art = (over) => ({
  id: 'a', slug: 'a', title: 'A', type: 'T', category: 'world', summary: 'S',
  publicationStatus: 'published', canonStatus: 'established', spoilerLevel: 'none',
  sections: [{ id: 'o', heading: 'Overview', blocks: [{ type: 'paragraph', text: 'Text.' }] }],
  infobox: [], relatedEntryIds: [], relationships: [], aliases: [], ...over,
});
const categories = { categories: [{ id: 'world', title: 'World', subcategories: [] }] };

describe('public/private filtering', () => {
  const all = [
    art({ id: 'pub' }), art({ id: 'rev', slug: 'rev', publicationStatus: 'review' }),
    art({ id: 'dra', slug: 'dra', publicationStatus: 'draft' }), art({ id: 'arc', slug: 'arc', publicationStatus: 'archived' }),
    art({ id: 'maj', slug: 'maj', spoilerLevel: 'major' }),
  ];
  it('ships only published, non-major-spoiler articles by default', () => {
    expect(filterPublic(all).map((a) => a.id)).toEqual(['pub']);
  });
  it('preview builds add review articles but never drafts or archived', () => {
    expect(filterPublic(all, { includeReview: true }).map((a) => a.id).sort()).toEqual(['maj', 'pub', 'rev']);
  });
  it('drafts only ship with an explicit local flag', () => {
    expect(filterPublic(all, { includeDrafts: true }).map((a) => a.id)).toContain('dra');
  });
  it('strips links and relations to articles that were not shipped', () => {
    const a = art({
      id: 'x', slug: 'x', relatedEntryIds: ['pub', 'gone'], relationships: [{ type: 'related_to', target: 'gone' }],
      infobox: [{ label: 'L', value: '[[gone|Hidden]]' }],
      sections: [{ id: 'o', heading: 'O', blocks: [{ type: 'paragraph', text: 'See [[gone|Hidden]] and [[pub|Pub]].' }] }],
    });
    const [out] = sanitizeShipped([a, art({ id: 'pub' })]).filter((s) => s.id === 'x');
    expect(out.relatedEntryIds).toEqual(['pub']);
    expect(out.relationships).toEqual([]);
    expect(out.infobox[0].value).toBe('Hidden');
    expect(out.sections[0].blocks[0].text).toBe('See Hidden and [[pub|Pub]].');
  });
});

describe('validation', () => {
  it('flags missing link targets and slug mismatches', () => {
    const { errors } = validateContent({ articles: [art({ relatedEntryIds: ['nope'] }), art({ id: 'b', slug: 'wrong' })], categories });
    expect(errors.join('\n')).toMatch(/missing article "nope"/);
    expect(errors.join('\n')).toMatch(/slug "wrong" must equal id/);
  });
  it('warns (not errors) when a published article links to an unpublished one, because the build strips the link', () => {
    const { errors, warnings } = validateContent({
      articles: [art({ id: 'p', slug: 'p', relatedEntryIds: ['r'] }), art({ id: 'r', slug: 'r', publicationStatus: 'review' })],
      categories,
    });
    expect(errors).toEqual([]);
    expect(warnings.join('\n')).toMatch(/links to non-published article "r"/);
  });
  it('treats author-side wording as an error when published, a warning in review', () => {
    const note = [{ id: 'o', heading: 'O', blocks: [{ type: 'paragraph', text: 'Defined in the Naming Bible v3.11.' }] }];
    expect(validateContent({ articles: [art({ sections: note })], categories }).errors.length).toBeGreaterThan(0);
    const review = validateContent({ articles: [art({ sections: note, publicationStatus: 'review' })], categories });
    expect(review.errors).toEqual([]);
    expect(review.warnings.length).toBeGreaterThan(0);
  });
  it('rejects placeholder infobox values instead of letting them be fabricated', () => {
    const { errors } = validateContent({ articles: [art({ infobox: [{ label: 'Founded', value: 'TBD' }] })], categories });
    expect(errors.join('\n')).toMatch(/placeholder/);
  });
});

describe('importer helpers', () => {
  it('removes cross-references and unknown-statements but keeps world facts', () => {
    const { text, removed } = cleanAuthorNotes('Proud and majestic (see Geography). Their endonym remains open. They keep one name.');
    expect(text).toBe('Proud and majestic. They keep one name.');
    expect(removed.length).toBe(2);
  });
  it('keeps the content of version-prefixed sentences', () => {
    expect(cleanAuthorNotes('v7.4: Exalted are not powered by Ambrosia.').text).toBe('Exalted are not powered by Ambrosia.');
  });
  it('splits an entry on its bold labels', () => {
    const { lead, items } = splitOnBold('Working labels: **Alpha** (x): first. **Beta**: second.');
    expect(lead).toBe('Working labels:');
    expect(items).toEqual([{ label: 'Alpha', text: '(x): first.' }, { label: 'Beta', text: 'second.' }]);
  });
  it('links only the first occurrence, longest term first, never inside bold or existing links', () => {
    const link = createLinker([{ id: 'ambrosia', terms: ['Ambrosia'] }, { id: 'ambrosial-arts', terms: ['Ambrosial Arts'] }]);
    const [a, b] = link('self', ['**Ambrosia** is core to Ambrosial Arts and Ambrosia.', 'More Ambrosia and Ambrosial Arts.']);
    expect(a).toBe('**Ambrosia** is core to [[ambrosial-arts|Ambrosial Arts]] and [[ambrosia|Ambrosia]].');
    expect(b).toBe('More Ambrosia and Ambrosial Arts.');
  });

  it('validates facets, presentation and Classic-only spans', () => {
    const bad = validateContent({ articles: [art({
      facets: [{ id: 'a', label: 'A' }, { id: 'a', label: 'B', value: 'x', canonStatus: 'maybe' }],
      presentation: { tone: 'purple', placeholderArt: 'castle', hero: { src: '/x.webp' } },
      sections: [{ id: 'o', heading: 'O', audience: 'everyone', blocks: [{ type: 'paragraph', text: 'Open {{classic|span' }] }],
    })], categories }).errors.join('\n');
    expect(bad).toMatch(/needs a value or items/);
    expect(bad).toMatch(/duplicate facet id/);
    expect(bad).toMatch(/invalid canonStatus/);
    expect(bad).toMatch(/presentation.tone/);
    expect(bad).toMatch(/placeholderArt/);
    expect(bad).toMatch(/hero needs both src and alt/);
    expect(bad).toMatch(/invalid audience/);
    expect(bad).toMatch(/unbalanced/);
    const good = validateContent({ articles: [art({
      facets: [{ id: 'tradition', label: 'Tradition', value: 'Inscribed', canonStatus: 'provisional' }, { id: 'strengths', label: 'Strengths', items: ['Craft'] }],
      presentation: { tone: 'south', placeholderArt: 'sun', hero: { src: '/x.webp', alt: 'A sun over mountains', mobileSrc: '/x-m.webp' } },
      sections: [{ id: 'o', heading: 'O', audience: 'classic', blocks: [{ type: 'paragraph', text: 'Fine {{classic|(Venice)}}.', audience: 'classic' }] }],
    })], categories });
    expect(good.errors).toEqual([]);
  });
  it('does not flag real-world analogies that are already marked Classic-only', () => {
    const marked = validateContent({ articles: [art({ sections: [{ id: 'o', heading: 'O', blocks: [{ type: 'paragraph', text: 'A state{{classic|, inspired by a real kingdom}}.' }] }] })], categories });
    const unmarked = validateContent({ articles: [art({ sections: [{ id: 'o', heading: 'O', blocks: [{ type: 'paragraph', text: 'A state, inspired by a real kingdom.' }] }] })], categories });
    expect(marked.warnings.join()).not.toMatch(/inspiration/);
    expect(unmarked.warnings.join()).toMatch(/inspiration/);
  });

  it('validates portrait and gallery images: alt text, count, and that local files exist', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'art-'));
    fs.mkdirSync(path.join(dir, 'art'));
    fs.writeFileSync(path.join(dir, 'art', 'p.webp'), 'x');
    const run = (presentation, publicDir) => validateContent({ articles: [art({ presentation })], categories }, { publicDir }).errors.join('\n');
    expect(run({ portrait: { src: '/art/p.webp', alt: 'A Diamach Artificer' }, gallery: [{ src: '/art/p.webp', alt: 'A forge' }] }, dir)).toBe('');
    expect(run({ portrait: { src: '/art/p.webp' } }, dir)).toMatch(/portrait needs both src and alt/);
    expect(run({ gallery: [{ src: '/art/p.webp' }] }, dir)).toMatch(/gallery\[0\] needs both/);
    expect(run({ gallery: Array.from({ length: 7 }, () => ({ src: '/art/p.webp', alt: 'x' })) }, dir)).toMatch(/more than 6/);
    expect(run({ portrait: { src: '/art/missing.webp', alt: 'x' } }, dir)).toMatch(/file "\/art\/missing.webp" not found in public/);
    expect(run({ portrait: { src: '/art/missing.webp', alt: 'x' } }, undefined)).toBe(''); // no public dir given: no file check
    expect(run({ hero: { src: '/art/p.webp', alt: 'x', mobileSrc: '/art/nope.webp' } }, dir)).toMatch(/mobileSrc: file/);
  });

  it('strips Classic-only spans, blocks and sections for public builds, and tidies the spacing', () => {
    const a = art({
      summary: 'A state{{classic|, inspired by a real kingdom}}.',
      infobox: [{ label: 'Name', value: 'Bellacorte{{classic| (Venice & Genoa)}}' }],
      sections: [
        { id: 'o', heading: 'O', blocks: [
          { type: 'paragraph', text: 'Open facts. {{classic|Final names remain open.}} More facts.' },
          { type: 'paragraph', text: 'Author-only block.', audience: 'classic' },
          { type: 'list', items: ['**A**{{classic| (Venice)}}: first', 'B'] },
        ] },
        { id: 'c', heading: 'Notes', audience: 'classic', blocks: [{ type: 'paragraph', text: 'Whole section is Classic-only.' }] },
      ],
    });
    const out = stripClassicContent(a);
    expect(out.summary).toBe('A state.');
    expect(out.infobox[0].value).toBe('Bellacorte');
    expect(out.sections.map((s) => s.id)).toEqual(['o']);
    expect(out.sections[0].blocks).toHaveLength(2);
    expect(out.sections[0].blocks[0].text).toBe('Open facts. More facts.');
    expect(out.sections[0].blocks[1].items).toEqual(['**A**: first', 'B']);
    expect(JSON.stringify(out)).not.toMatch(/Venice|inspired|remain open|Classic-only/);
    expect(JSON.stringify(a)).toMatch(/Venice/); // the source article is untouched
  });
  it('drops an infobox row whose whole value was Classic-only', () => {
    const out = stripClassicContent(art({ infobox: [{ label: 'Size', value: '{{classic|Roughly the size of Somewhere}}' }, { label: 'Kind', value: 'Island' }] }));
    expect(out.infobox).toEqual([{ label: 'Kind', value: 'Island' }]);
  });
  it('flags real-world size comparisons as an advisory, but not when Classic-only', () => {
    const bad = validateContent({ articles: [art({ summary: 'An island the size of Great Britain.' })], categories });
    expect(bad.warnings.join('\n')).toMatch(/real-world size comparison/);
    const ok = validateContent({ articles: [art({ summary: 'An island{{classic| the size of Great Britain}}.' })], categories });
    expect(ok.warnings.join('\n')).not.toMatch(/size comparison/);
  });
  describe('map data', () => {
    const region = (over) => ({ id: 'r', label: 'R', articleId: 'a', tone: 'south', blurb: 'B', shape: { type: 'polygon', points: '0,0 10,0 10,10 0,10' }, name: { lines: ['R'], x: 1, y: 1, anchor: 'middle', pin: [2, 2] }, ...over });
    const map = (regions, over) => ({ title: 'M', notice: 'N', viewBox: [0, 0, 100, 100], land: 'M0 0 L10 0 L10 10 Z', regions, ...over });
    const run = (m) => validateContent({ articles: [art()], categories, map: m });
    it('accepts a well-formed map', () => expect(run(map([region({}), region({ id: 'c', shape: { type: 'circle', cx: 1, cy: 1, r: 2 } })])).errors).toEqual([]));
    it('accepts a smooth path shape and rejects one that does not start with M', () => {
      expect(run(map([region({ shape: { type: 'path', d: 'M0 0 C1 1 2 2 3 3 Z' } })])).errors).toEqual([]);
      expect(run(map([region({ shape: { type: 'path', d: 'oops' } })])).errors.join()).toMatch(/path shape needs/);
    });
    it('rejects bad shapes, missing names and a bad outline', () => {
      expect(run(map([region({ shape: { type: 'polygon', points: '0,0 1,1' } })])).errors.join()).toMatch(/polygon needs/);
      expect(run(map([region({ shape: { type: 'circle', cx: 1 } })])).errors.join()).toMatch(/circle needs/);
      expect(run(map([region({ name: undefined })])).errors.join()).toMatch(/name needs/);
      expect(run(map([region({})], { land: 'oops' })).errors.join()).toMatch(/land must be/);
      expect(run(map([region({ articleId: 'nope' })])).errors.join()).toMatch(/missing article/);
    });
    it('checks landmarks: article, region, position, text and a sane zoom limit', () => {
      const place = (over) => ({ id: 'p', label: 'P', articleId: 'a', regionId: 'r', x: 10, y: 10, blurb: 'B', ...over });
      const withPlaces = (places, over) => run(map([region({})], { landmarks: places, ...over })).errors.join();
      expect(withPlaces([place({})])).toBe('');
      expect(withPlaces([place({ articleId: 'nope' })])).toMatch(/missing article/);
      expect(withPlaces([place({ regionId: 'nope' })])).toMatch(/not a map region/);
      expect(withPlaces([place({ x: 500 })])).toMatch(/inside the viewBox/);
      expect(withPlaces([place({ blurb: '' })])).toMatch(/blurb is required/);
      expect(withPlaces([place({}), place({})])).toMatch(/unique id/);
      expect(withPlaces([], { artwork: { src: '/x', alt: 'A', maxZoom: 40 } })).toMatch(/maxZoom/);
    });
    it('requires alt text for map artwork', () => {
      expect(run(map([region({})], { artwork: { src: '/art/map.png', alt: '' } })).errors.join()).toMatch(/artwork needs alt/);
    });
  });
  it('lets a published article keep Classic-only author notes (they never ship publicly), and counts them', () => {
    const sections = [{ id: 'o', heading: 'O', blocks: [{ type: 'paragraph', text: 'A fact.{{classic| Details remain open; see the Naming Bible v3.11.}}' }] }];
    const ok = validateContent({ articles: [art({ sections })], categories });
    expect(ok.errors).toEqual([]);
    expect(ok.stats.classicOnlyNotes).toBeGreaterThan(0);
    const leaked = validateContent({ articles: [art({ sections: [{ id: 'o', heading: 'O', blocks: [{ type: 'paragraph', text: 'A fact. Details remain open; see the Naming Bible v3.11.' }] }] })], categories });
    expect(leaked.errors.length).toBeGreaterThan(0);
  });
});
