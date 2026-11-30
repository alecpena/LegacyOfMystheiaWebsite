// End-to-end guarantee for plan §7: unpublished material must not be present in what ships to the browser.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { AUTHOR_NOTE_PATTERNS, articleTexts, buildPayload, loadContent } from '../scripts/lib/content.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const real = loadContent(root);

/** Same corpus, but only the given ids are "published"; everything else is review/draft/archived. */
const withPublished = (ids) => ({
  ...real,
  articles: real.articles.map((a, i) => ({
    ...a,
    publicationStatus: ids.includes(a.id) ? 'published' : ['review', 'draft', 'archived'][i % 3],
  })),
});

const phrasesOf = (a) => [a.summary, ...a.sections.flatMap((s) => s.blocks.filter((b) => b.type === 'paragraph').map((b) => b.text.slice(0, 80)))];

describe('shipped payload', () => {
  const published = ['ambrosia', 'flourishing-south'];
  const payload = buildPayload(withPublished(published));
  const blob = JSON.stringify(payload);

  it('contains only the published articles', () => {
    expect(payload.articles.map((a) => a.id).sort()).toEqual([...published].sort());
  });

  it('contains no summary or opening text of any unpublished article (map blurbs included)', () => {
    const hidden = real.articles.filter((a) => !published.includes(a.id));
    expect(hidden.length).toBeGreaterThan(40);
    // Compendium entries can legitimately appear in several articles; only text absent from every published article counts as a leak.
    const publishedSource = JSON.stringify(real.articles.filter((a) => published.includes(a.id)));
    let checked = 0;
    for (const a of hidden) {
      for (const phrase of phrasesOf(a)) {
        if (phrase.length < 60 || publishedSource.includes(phrase)) continue;
        checked++;
        expect(blob, `leaked text from "${a.id}"`).not.toContain(phrase);
      }
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('does not ship the blurb of a map region whose article is unpublished', () => {
    const hiddenRegions = real.map.regions.filter((r) => !published.includes(r.articleId));
    expect(hiddenRegions.length).toBeGreaterThan(3);
    for (const r of hiddenRegions) expect(blob, `map blurb for ${r.id}`).not.toContain(r.blurb);
  });

  it('keeps only landmarks whose article ships, and none of the text of the others', () => {
    const hidden = real.map.landmarks.filter((l) => !published.includes(l.articleId));
    expect(hidden.length).toBeGreaterThan(3);
    for (const l of hidden) expect(blob, `landmark blurb for ${l.id}`).not.toContain(l.blurb);
    expect(payload.map?.landmarks).toBeUndefined();
    const all = buildPayload(withPublished(real.articles.map((a) => a.id)));
    expect(all.map?.landmarks.length).toBe(real.map.landmarks.length);
  });

  it('keeps only map regions whose article ships', () => {
    expect(payload.map?.regions.map((r) => r.id)).toEqual(['south']);
  });

  it('has no dangling ids: every link, relation and related id resolves inside the shipped set', () => {
    const ids = new Set(payload.articles.map((a) => a.id));
    for (const a of payload.articles) {
      for (const id of a.relatedEntryIds) expect(ids.has(id)).toBe(true);
      for (const r of a.relationships) expect(ids.has(r.target)).toBe(true);
      for (const m of JSON.stringify(a).matchAll(/\[\[([a-z0-9-]+)(?:\|[^\]]+)?\]\]/g)) expect(ids.has(m[1])).toBe(true);
    }
  });

  it('a public (V2-only) build ships no real-world size comparison, anywhere', () => {
    const everything = buildPayload(withPublished(real.articles.map((a) => a.id)), { stripClassic: true });
    expect(JSON.stringify(everything)).not.toMatch(/Britain|British/);
    expect(everything.map?.regions).toHaveLength(6);
  });

  it('ships nothing when nothing is published, and drops the map', () => {
    const empty = buildPayload(withPublished([]));
    expect(empty.articles).toEqual([]);
    expect(empty.map).toBeNull();
  });
});

// Decision: V2 is public-facing and omits real-world analogies; V1 (Classic) keeps them via {{classic|…}} spans.
describe('public (V2) view of the real content', () => {
  const FORBIDDEN = ['Venice', 'Genoa', 'Castile', 'Capetian', 'Holy Roman', 'Kievan', 'Hungary', 'Polynesian', 'Filipino', 'Scottish', 'Welsh', 'Visigothic', 'Dacian', 'Roman Empire-like'];
  const publicText = (a) => [...articleTexts(a)].map(([, t]) => t.replace(/\{\{classic\|[\s\S]*?\}\}/g, '')).join('\n');

  it('contains none of the real-world analogy terms', () => {
    for (const a of real.articles) {
      const blob = publicText(a);
      for (const term of FORBIDDEN) expect(blob, `"${term}" visible to the public in ${a.id}`).not.toContain(term);
    }
  });

  it('still contains them in the Classic view, so the compendium keeps the full material', () => {
    const all = real.articles.map((a) => [...articleTexts(a)].map(([, t]) => t).join('\n')).join('\n');
    for (const term of ['Venice', 'Kievan', 'Hungary', 'Polynesian', 'Welsh']) expect(all).toContain(term);
  });

  it('contains no author-side wording ("is open", version notes, references to the Naming Bible/Compendium…)', () => {
    for (const a of real.articles) {
      for (const [loc, rawText] of articleTexts(a)) {
        const text = rawText.replace(/\{\{classic\|[\s\S]*?\}\}/g, '');
        for (const [re, label] of AUTHOR_NOTE_PATTERNS) expect(re.test(text), `${a.id} @ ${loc}: ${label}: "${text.slice(0, 120)}"`).toBe(false);
      }
    }
  });

  // V1 is the private, author-facing compendium. A public build is V2-only and must not contain Classic-only text at all.
  describe('public build is V2-only', () => {
    const allPublished = { ...real, articles: real.articles.map((a) => ({ ...a, publicationStatus: 'published' })) };
    const publicBlob = JSON.stringify(buildPayload(allPublished, { stripClassic: true }));
    const authorBlob = JSON.stringify(buildPayload(allPublished, { includeReview: true }));
    const CLASSIC_ONLY = ['Venice', 'Genoa', 'Kievan', 'Hungary', 'Filipino', 'Polynesian', 'Visigothic', 'Dacian', 'Naming Bible', 'remain open', 'is undecided', 'the mechanism is open'];

    it('contains none of the Classic-only text anywhere in the shipped data', () => {
      for (const t of CLASSIC_ONLY) expect(publicBlob, `"${t}" shipped in a public build`).not.toContain(t);
      expect(publicBlob).not.toContain('{{classic');
    });
    it('still contains it in preview/dev builds, where V1 exists', () => {
      for (const t of ['Venice', 'Kievan', 'Naming Bible']) expect(authorBlob).toContain(t);
    });
    it('keeps every article and all of its public sections', () => {
      const pub = JSON.parse(publicBlob);
      expect(pub.articles).toHaveLength(real.articles.length);
      for (const a of pub.articles) expect(a.sections.length).toBeGreaterThan(0);
    });
  });
});
