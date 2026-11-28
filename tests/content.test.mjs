import { describe, expect, it } from 'vitest';
import { filterPublic, sanitizeShipped, validateContent } from '../scripts/lib/content.mjs';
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
});
