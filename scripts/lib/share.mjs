// Build-time sharing: per-entry <head> tags (title, description, Open Graph, Twitter, canonical) and the HTML of the
// share-card image. Pure functions only, so they are unit-tested without a browser. Social crawlers do not run
// JavaScript, which is why these tags are written into static pages at build time rather than set by the app.
//
// Only articles passed in are used, and callers pass the shipped (published) set with Classic-only text already
// removed, so nothing unpublished can reach a page or an image.

import routes from '../../src/v2/entry-routes.json' with { type: 'json' };
import theme from '../../src/v2/share-theme.json' with { type: 'json' };

export const SITE_TITLE = 'Legacy of Mystheia — The World Archive';
export const SITE_DESCRIPTION = 'A living archive of peoples, places, histories, Arts, and mysteries.';
export const CARD_W = 1200;
export const CARD_H = 630;

/** Where an entry lives in V2 (the same mapping as v2PathFor in src/v2/config.ts; a test keeps them in step). */
export function routeFor(article) {
  if (routes.regions.includes(article.id)) return `/v2/regions/${article.slug}`;
  if (routes.peoples.includes(article.id)) return `/v2/peoples/${article.slug}`;
  if (routes.factions.includes(article.id)) return `/v2/factions/${article.slug}`;
  return `/v2/article/${article.slug}`;
}

/** Inline markup to plain text for the public (same rules as plainText(…, 'public') in src/data/inline.ts). */
export function plain(text = '') {
  return text
    .replace(/\{\{classic\|([\s\S]*?)\}\}/g, '')
    .replace(/\[\[[a-z0-9-]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([a-z0-9-]+)\]\]/g, '$1')
    .replace(/\*\*([^*]+?)\*\*/g, '$1')
    .replace(/\*([^*\s][^*]*?)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Cuts at a word boundary and adds an ellipsis only when something was cut. */
export function describe(text, max = 200) {
  const t = plain(text);
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const at = cut.lastIndexOf(' ');
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.\-–—]+$/, '')}…`;
}

export const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Joins the deploy base ("/" or "/repo/") and a site path. */
export const withBase = (base, p) => `${base.replace(/\/+$/, '')}/${p.replace(/^\/+/, '')}`.replace(/\/{2,}/g, '/');

/** Absolute when a site origin is known (social platforms need absolute image URLs), otherwise root-relative. */
export function absolute(siteUrl, base, p) {
  const path = withBase(base, p);
  return siteUrl ? new URL(path, siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`).href : path;
}

export const toneColor = (article) => theme.tones[article.presentation?.tone] ?? theme.categories[article.category] ?? theme.fallback;

/** Everything a page needs for its tags. `image` is a site path (e.g. /share/ambrosia.jpg). */
export function metaForArticle(article, { siteUrl, base, image }) {
  const route = routeFor(article);
  return {
    title: `${plain(article.title)} · ${SITE_TITLE}`,
    shortTitle: plain(article.title),
    description: describe(article.presentation?.tagline ? `${article.presentation.tagline} ${article.summary}` : article.summary),
    url: absolute(siteUrl, base, route),
    image: absolute(siteUrl, base, image),
    type: 'article',
  };
}

export function metaForPage({ path, title, description }, { siteUrl, base, image }) {
  return {
    title: title ? `${title} · ${SITE_TITLE}` : SITE_TITLE,
    shortTitle: title ?? SITE_TITLE,
    description,
    url: absolute(siteUrl, base, path),
    image: absolute(siteUrl, base, image),
    type: 'website',
  };
}

/** Pages that are not entries. Descriptions say only what the page is, never lore. */
export const HUB_PAGES = [
  { path: '/v2', title: undefined, description: SITE_DESCRIPTION },
  { path: '/v2/regions', title: 'Regions of Mystheia', description: 'The regions of Mystheia: an interactive map, a numbered list and a side-by-side comparison.' },
  { path: '/v2/regions/compare', title: 'Compare regions', description: 'Compare any two regions of Mystheia side by side.' },
  { path: '/v2/peoples', title: 'Peoples of Mystheia', description: 'The peoples of Mystheia and where they live.' },
  { path: '/v2/factions', title: 'Factions and organizations', description: 'The states, orders and organizations of Mystheia.' },
  { path: '/v2/powers', title: 'Powers and technologies', description: 'The Arts, materials and technologies of Mystheia.' },
  { path: '/v2/cosmology', title: 'Cosmology and the unnatural', description: 'The forces and realms behind the world of Mystheia.' },
  { path: '/v2/history', title: 'History of Mystheia', description: 'The ages and events of Mystheia.' },
  { path: '/v2/web', title: 'Web of Mystheia', description: 'Explore how the entries of the World Archive connect.' },
  { path: '/v2/browse', title: 'Browse the archive', description: 'Browse every entry by subject, type and canon status.' },
];

const TAG = 'data-share="1"';

/** Replaces <title> and the description, removes tags a previous run added, and adds Open Graph / Twitter / canonical tags. Safe to run twice. */
export function applyMeta(html, meta) {
  const e = escapeHtml;
  const tags = [
    `<link rel="canonical" href="${e(meta.url)}" ${TAG} />`,
    `<meta property="og:site_name" content="${e(SITE_TITLE)}" ${TAG} />`,
    `<meta property="og:type" content="${meta.type}" ${TAG} />`,
    `<meta property="og:title" content="${e(meta.shortTitle)}" ${TAG} />`,
    `<meta property="og:description" content="${e(meta.description)}" ${TAG} />`,
    `<meta property="og:url" content="${e(meta.url)}" ${TAG} />`,
    `<meta property="og:image" content="${e(meta.image)}" ${TAG} />`,
    `<meta property="og:image:width" content="${CARD_W}" ${TAG} />`,
    `<meta property="og:image:height" content="${CARD_H}" ${TAG} />`,
    `<meta property="og:image:alt" content="${e(`${meta.shortTitle}: ${SITE_TITLE}`)}" ${TAG} />`,
    `<meta name="twitter:card" content="summary_large_image" ${TAG} />`,
    `<meta name="twitter:title" content="${e(meta.shortTitle)}" ${TAG} />`,
    `<meta name="twitter:description" content="${e(meta.description)}" ${TAG} />`,
    `<meta name="twitter:image" content="${e(meta.image)}" ${TAG} />`,
  ].map((t) => `    ${t}`).join('\n');

  return html
    .replace(new RegExp(`[ \\t]*<(?:meta|link)[^>]*${TAG}[^>]*>\\n?`, 'g'), '')
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${e(meta.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${e(meta.description)}" />`)
    .replace(/\s*<\/head>/, `\n${tags}\n  </head>`);
}

/** Title size that keeps one to three lines inside the card. */
const titleSize = (t) => (t.length <= 22 ? 92 : t.length <= 34 ? 76 : t.length <= 50 ? 62 : 52);

const CANON_LABEL = { established: '', provisional: 'Provisional', rumored: 'Rumored', unconfirmed: 'Unconfirmed', deprecated: 'Deprecated' };

/** The 1200x630 share card as a self-contained HTML document (rendered to an image by generate-share.mjs). */
export function cardHtml(article, { categoryTitle, heroDataUrl } = {}) {
  const e = escapeHtml;
  const tone = toneColor(article);
  const title = plain(article.title);
  const line = describe(article.presentation?.tagline ?? article.summary, 150);
  const kicker = [categoryTitle, article.type].filter(Boolean).join(' · ');
  const canon = CANON_LABEL[article.canonStatus] ?? '';
  const bg = heroDataUrl ? `<div class="hero" style="background-image:url('${heroDataUrl}')"></div>` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0}
  body{width:${CARD_W}px;height:${CARD_H}px;overflow:hidden;background:#10160f;color:#f4ecd9;font-family:Georgia,'Times New Roman','DejaVu Serif',serif;position:relative}
  .hero{position:absolute;inset:0;background-size:cover;background-position:center;opacity:.55}
  .shade{position:absolute;inset:0;background:linear-gradient(100deg,#0b100cf2 0%,#0b100ce0 48%,#0b100c80 100%)}
  .glow{position:absolute;right:-180px;top:-220px;width:780px;height:780px;border-radius:50%;background:radial-gradient(circle,${tone}66 0%,transparent 68%)}
  .bar{position:absolute;left:0;top:0;bottom:0;width:14px;background:${tone}}
  .wrap{position:absolute;inset:0;padding:60px 78px 56px 92px;display:flex;flex-direction:column}
  .brand{display:flex;align-items:center;gap:16px;font-family:'DejaVu Sans',Inter,system-ui,sans-serif;letter-spacing:.24em;font-size:19px;font-weight:700}
  .brand i{width:46px;height:46px;border:2px solid #c8aa6a;border-radius:6px;display:grid;place-items:center;color:#c8aa6a;font:400 30px Georgia,serif;letter-spacing:0;font-style:normal}
  .brand small{display:block;color:#c8aa6a;font-size:12px;letter-spacing:.3em;margin-top:3px;font-weight:600}
  .main{margin-top:auto;margin-bottom:auto;padding-top:20px}
  .kicker{font-family:'DejaVu Sans',Inter,system-ui,sans-serif;color:${tone};filter:brightness(1.35);font-size:23px;letter-spacing:.26em;text-transform:uppercase;font-weight:700}
  h1{font-weight:400;font-size:${titleSize(title)}px;line-height:1.04;margin:18px 0 22px;letter-spacing:-.01em;max-width:1000px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
  p{font-family:'DejaVu Sans',Inter,system-ui,sans-serif;font-size:29px;line-height:1.42;color:#e4dec9;max-width:940px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
  .foot{display:flex;justify-content:space-between;align-items:center;font-family:'DejaVu Sans',Inter,system-ui,sans-serif;font-size:19px;letter-spacing:.18em;color:#a9ad9d}
  .canon{border:2px solid ${tone};color:#f4ecd9;border-radius:6px;padding:6px 16px;letter-spacing:.14em;text-transform:uppercase;font-weight:700;font-size:17px}
  </style></head><body>${bg}<div class="shade"></div><div class="glow"></div><div class="bar"></div>
  <div class="wrap"><div class="brand"><i>M</i><div>MYSTHEIA<small>THE WORLD ARCHIVE</small></div></div>
  <div class="main"><div class="kicker">${e(kicker)}</div><h1>${e(title)}</h1><p>${e(line)}</p></div>
  <div class="foot"><span>LEGACY OF MYSTHEIA</span>${canon ? `<span class="canon">${e(canon)}</span>` : ''}</div></div></body></html>`;
}

/** The site-wide card: used for the landing page, hub pages, and any entry whose own card could not be rendered. */
export function defaultCardHtml() {
  return cardHtml({ id: 'site', title: 'Legacy of Mystheia', type: 'The World Archive', category: '', summary: SITE_DESCRIPTION, canonStatus: 'established', presentation: { tone: 'south' } }, { categoryTitle: '' });
}
