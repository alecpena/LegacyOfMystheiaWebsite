import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildPayload, loadContent } from '../scripts/lib/content.mjs';
import { absolute, applyMeta, cardHtml, describe as describeText, escapeHtml, HUB_PAGES, metaForArticle, metaForPage, plain, routeFor, toneColor, withBase } from '../scripts/lib/share.mjs';
import { plainText } from '../src/data/inline';
import { FACTION_IDS, PEOPLE_IDS, REGIONS, TONE_COLOR, v2PathFor } from '../src/v2/config';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const content = loadContent(root);
const shipped = buildPayload(content, { includeReview: true, stripClassic: true }).articles;

const PAGE = `<!doctype html>
<html lang="en">
  <head>
    <meta name="robots" content="noindex, nofollow" />
    <meta name="description" content="Old description." />
    <title>Old title</title>
  </head>
  <body><div id="root"></div></body>
</html>`;
const meta = (over = {}) => ({ title: 'T · Site', shortTitle: 'T', description: 'D', url: 'https://x.test/v2/article/t', image: 'https://x.test/share/t.jpg', type: 'article', ...over });

describe('build script stays in step with the app', () => {
  it('maps every entry to the same address as the app does', () => {
    expect(shipped.length).toBeGreaterThan(40);
    for (const a of shipped) expect(routeFor(a), a.id).toBe(v2PathFor(a));
  });

  it('uses the same region, people and faction lists and the same colours', async () => {
    const routes = JSON.parse(fs.readFileSync(path.join(root, 'src/v2/entry-routes.json'), 'utf8'));
    // The build script cannot import config.ts, so it reads this JSON copy. If one of these fails, the lists in
    // src/v2/config.ts changed: update src/v2/entry-routes.json to match, or the build will write the wrong page address.
    const hint = 'src/v2/config.ts changed: update src/v2/entry-routes.json to match';
    expect(routes.regions, hint).toEqual(REGIONS.map((r) => r.id));
    expect(routes.peoples, hint).toEqual(PEOPLE_IDS);
    expect(routes.factions, hint).toEqual(FACTION_IDS);
    const theme = JSON.parse(fs.readFileSync(path.join(root, 'src/v2/share-theme.json'), 'utf8'));
    expect(TONE_COLOR).toEqual(theme.tones);
  });

  it('reads inline markup as plain text exactly as the app does', () => {
    const samples = ['A **bold** [[x|link]] and *italic* [[bare]].', 'Keep{{classic| (real-world analogy)}} this.', '  spaced\n\nout  '];
    for (const s of samples) expect(plain(s)).toBe(plainText(s, 'public').replace(/\s+/g, ' ').trim());
    for (const a of shipped) expect(plain(a.summary), a.id).toBe(plainText(a.summary, 'public').replace(/\s+/g, ' ').trim());
  });

  it('only lists hub pages that the app has a route for', () => {
    const app = fs.readFileSync(path.join(root, 'src/app/App.tsx'), 'utf8');
    const routes = new Set([...app.matchAll(/path="(v2[^"]*)"/g)].map((m) => `/${m[1]}`));
    for (const hub of HUB_PAGES) expect(routes.has(hub.path), hub.path).toBe(true);
    expect(new Set(HUB_PAGES.map((h) => h.path)).size).toBe(HUB_PAGES.length);
  });
});

describe('text helpers', () => {
  it('cuts descriptions at a word boundary and only adds an ellipsis when it cut', () => {
    expect(describeText('Short text.', 200)).toBe('Short text.');
    const long = describeText('word '.repeat(100), 60);
    expect(long.length).toBeLessThanOrEqual(60);
    expect(long.endsWith('…')).toBe(true);
    expect(long).not.toMatch(/wor…$/);
  });

  it('escapes everything that could break out of an attribute', () => {
    expect(escapeHtml(`a"b<c>&d'e`)).toBe('a&quot;b&lt;c&gt;&amp;d&#39;e');
  });

  it('builds addresses under a deploy base, absolute only when a site URL is known', () => {
    expect(withBase('/', '/v2/x')).toBe('/v2/x');
    expect(withBase('/repo/', 'v2/x')).toBe('/repo/v2/x');
    expect(absolute('', '/repo/', '/share/a.jpg')).toBe('/repo/share/a.jpg');
    expect(absolute('https://site.test', '/', '/share/a.jpg')).toBe('https://site.test/share/a.jpg');
    expect(absolute('https://site.test/', '/repo/', '/v2/x')).toBe('https://site.test/repo/v2/x');
  });
});

describe('page tags', () => {
  it('replaces title and description, keeps robots, and adds Open Graph, Twitter and canonical tags', () => {
    const out = applyMeta(PAGE, meta());
    expect(out).toContain('<title>T · Site</title>');
    expect(out).toContain('<meta name="description" content="D" />');
    expect(out).toContain('<meta name="robots" content="noindex, nofollow" />');
    expect(out).toContain('<link rel="canonical" href="https://x.test/v2/article/t"');
    for (const p of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:width', 'og:image:alt', 'og:type', 'og:site_name']) expect(out, p).toContain(`property="${p}"`);
    for (const n of ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image']) expect(out, n).toContain(`name="${n}"`);
    expect(out).toContain('content="summary_large_image"');
    expect(out).not.toContain('Old title');
    expect(out).toContain('</head>');
  });

  it('is safe to run twice (no duplicate tags) and the second run wins', () => {
    const once = applyMeta(PAGE, meta());
    const twice = applyMeta(once, meta({ shortTitle: 'Other', url: 'https://x.test/other' }));
    expect(twice.match(/og:title/g)).toHaveLength(1);
    expect(twice.match(/rel="canonical"/g)).toHaveLength(1);
    expect(twice).toContain('content="Other"');
    expect(applyMeta(once, meta())).toBe(once);
  });

  it('escapes hostile text from content', () => {
    const out = applyMeta(PAGE, meta({ shortTitle: `"><script>alert(1)</script>`, description: `<img src=x onerror=alert(1)>` }));
    expect(out).not.toContain('<script>alert');
    expect(out).not.toContain('<img src=x');
  });

  it('builds tags for every shipped entry with no markup or Classic-only text', () => {
    for (const a of shipped) {
      const m = metaForArticle(a, { siteUrl: 'https://site.test', base: '/', image: `/share/${a.id}.jpg` });
      expect(m.description.length, a.id).toBeGreaterThan(0);
      expect(m.description.length, a.id).toBeLessThanOrEqual(200);
      expect(m.description, a.id).not.toMatch(/\{\{|\[\[|\*\*/);
      expect(m.url).toBe(`https://site.test${v2PathFor(a)}`);
      expect(m.image).toBe(`https://site.test/share/${a.id}.jpg`);
    }
    expect(metaForPage(HUB_PAGES[0], { siteUrl: '', base: '/', image: '/share/default.jpg' }).title).toBe('Legacy of Mystheia — The World Archive');
  });

  it('never puts text of an entry that is not published into a page or card', () => {
    const published = ['ambrosia'];
    const only = buildPayload({ ...content, articles: content.articles.map((a) => ({ ...a, publicationStatus: published.includes(a.id) ? 'published' : 'review' })) }, { stripClassic: true }).articles;
    expect(only.map((a) => a.id)).toEqual(published);
    const blob = only.map((a) => applyMeta(PAGE, metaForArticle(a, { siteUrl: '', base: '/', image: '/share/x.jpg' })) + cardHtml(a)).join('');
    const hidden = content.articles.find((a) => a.id === 'kalaia');
    expect(blob).not.toContain(hidden.title + ' ·');
    expect(blob).not.toContain(plain(hidden.summary).slice(0, 60));
  });
});

describe('share card', () => {
  it('renders the title, kind and tone, escapes content, and sizes long titles down', () => {
    const a = shipped.find((x) => x.id === 'unforgiving-west');
    const html = cardHtml(a, { categoryTitle: 'The World' });
    expect(html).toContain('The Unforgiving West');
    expect(html).toContain('The World · Region');
    expect(html).toContain(toneColor(a));
    const evil = cardHtml({ ...a, title: '<b onload=x>"Hi"</b>' }, {});
    expect(evil).not.toContain('<b onload');
    const size = (t) => Number(/h1\{[^}]*font-size:(\d+)px/.exec(cardHtml({ ...a, title: t }, {}))[1]);
    expect(size('Ambrosia')).toBeGreaterThan(size('Sources and Concentrations of Ambrosia'));
    expect(size('Sources and Concentrations of Ambrosia')).toBeGreaterThan(size('x'.repeat(60)));
  });

  it('shows a canon chip only when the entry is not established', () => {
    const a = shipped.find((x) => x.id === 'unforgiving-west');
    expect(cardHtml({ ...a, canonStatus: 'established' })).not.toContain('class="canon"');
    expect(cardHtml({ ...a, canonStatus: 'provisional' })).toContain('Provisional');
  });
});
