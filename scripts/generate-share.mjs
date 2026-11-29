#!/usr/bin/env node
// Writes static share pages and card images into a finished build (run after postbuild; part of `npm run build`).
//
//   dist/<route>/index.html   one page per published entry and per hub page, with its own title, description,
//                             Open Graph / Twitter tags and canonical link (the app boots from it as usual)
//   dist/share/<id>.jpg       a 1200x630 card per published entry (needs Chromium; skipped with a warning when absent)
//
// Environment: SITE_URL (https://example.org; makes og:image / og:url absolute, which social platforms require),
// VITE_BASE (deploy sub-path), SHARE_CARDS=0 (skip card images), and the same ARCHIVE_INCLUDE_* switches as the build.
// Arguments: --dist <dir> (default dist), --default (re-render public/share/default.jpg, the committed fallback card).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPayload, loadContent } from './lib/content.mjs';
import { applyMeta, cardHtml, defaultCardHtml, HUB_PAGES, CARD_H, CARD_W, metaForArticle, metaForPage, routeFor } from './lib/share.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : undefined; };
const dist = path.resolve(root, arg('--dist') ?? 'dist');
const siteUrl = process.env.SITE_URL?.trim() || '';
const base = process.env.VITE_BASE ?? '/';
const includeDrafts = process.env.ARCHIVE_INCLUDE_DRAFTS === '1';
const includeReview = includeDrafts || process.env.ARCHIVE_INCLUDE_REVIEW === '1';
const wantCards = process.env.SHARE_CARDS !== '0';

async function openBrowser() {
  try {
    const { chromium } = await import('playwright');
    return await chromium.launch();
  } catch (err) {
    console.warn(`share: Chromium is not available (${String(err.message).split('\n')[0]}); entries will use the site-wide card.`);
    return null;
  }
}

async function render(page, html, file) {
  await page.setContent(html, { waitUntil: 'load' });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file, type: 'jpeg', quality: 84, clip: { x: 0, y: 0, width: CARD_W, height: CARD_H } });
}

async function main() {
  if (process.argv.includes('--default')) {
    const browser = await openBrowser();
    if (!browser) process.exit(1);
    const page = await browser.newPage({ viewport: { width: CARD_W, height: CARD_H } });
    await render(page, defaultCardHtml(), path.join(root, 'public', 'share', 'default.jpg'));
    await browser.close();
    console.log('share: wrote public/share/default.jpg');
    return;
  }

  const indexFile = path.join(dist, 'index.html');
  if (!fs.existsSync(indexFile)) { console.error(`share: no build at ${dist}`); process.exit(2); }
  const template = fs.readFileSync(indexFile, 'utf8');

  // Same set the build shipped, with Classic-only text removed: share pages must never carry more than the public site does.
  const payload = buildPayload(loadContent(root), { includeReview, includeDrafts, stripClassic: true });
  const articles = payload.articles;
  const categoryTitle = new Map(payload.categories.map((c) => [c.id, c.title]));
  const fallbackCard = '/share/default.jpg';

  let browser = null;
  let page = null;
  const rendered = new Set();
  if (wantCards && articles.length > 0) {
    browser = await openBrowser();
    page = browser && (await browser.newPage({ viewport: { width: CARD_W, height: CARD_H } }));
  }

  for (const a of articles) {
    if (page) {
      let heroDataUrl;
      const hero = a.presentation?.hero?.src;
      const heroFile = hero && path.join(dist, hero.replace(/^\/+/, ''));
      if (heroFile && fs.existsSync(heroFile)) heroDataUrl = `data:image/${path.extname(heroFile).slice(1) || 'webp'};base64,${fs.readFileSync(heroFile).toString('base64')}`;
      await render(page, cardHtml(a, { categoryTitle: categoryTitle.get(a.category), heroDataUrl }), path.join(dist, 'share', `${a.id}.jpg`));
      rendered.add(a.id);
    }
  }
  if (browser) await browser.close();

  const write = (route, html) => {
    const file = path.join(dist, route.replace(/^\/+/, ''), 'index.html');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
  };

  for (const a of articles) {
    const meta = metaForArticle(a, { siteUrl, base, image: rendered.has(a.id) ? `/share/${a.id}.jpg` : fallbackCard });
    write(routeFor(a), applyMeta(template, meta));
  }
  for (const hub of HUB_PAGES) {
    if (hub.path === '/v2/map' && !payload.map) continue;
    write(hub.path, applyMeta(template, metaForPage(hub, { siteUrl, base, image: fallbackCard })));
  }
  // The root page and the SPA fallback (404.html) get the site-wide tags too.
  const home = applyMeta(template, metaForPage(HUB_PAGES[0], { siteUrl, base, image: fallbackCard }));
  fs.writeFileSync(indexFile, home);
  if (fs.existsSync(path.join(dist, '404.html'))) fs.writeFileSync(path.join(dist, '404.html'), home);

  const urlNote = siteUrl ? '' : ' (SITE_URL is not set, so og:image and og:url are relative: set it for the deployed site)';
  console.log(`share: ${articles.length} entry page${articles.length === 1 ? '' : 's'}, ${rendered.size} card${rendered.size === 1 ? '' : 's'}, ${HUB_PAGES.length} hub pages${urlNote}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
