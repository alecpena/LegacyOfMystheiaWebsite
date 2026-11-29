# Sharing: link previews, share cards, copy-link buttons

## What a reader gets

- **Share button** on every entry (and on the compare page): the native share sheet on phones, otherwise it copies the page address and says "Link copied".
- **Copy link to a section**: a small link button beside every section heading on entry pages. It copies the address with `#sec-<id>`, which scrolls to that section.
- **Rich previews**: when an entry's address is pasted into a chat app or social post, it unfurls with the entry's title, a short description and a 1200×630 card image.

## How previews work (and why it is a build step)

Social crawlers do not run JavaScript, so tags set by the app are invisible to them. `npm run build` therefore ends with
`node scripts/generate-share.mjs`, which writes into `dist/`:

| Output | Purpose |
|---|---|
| `dist/<route>/index.html` for every **published** entry | the app's page with that entry's own `<title>`, description, Open Graph, Twitter and canonical tags |
| the same for each hub page (`/v2/regions`, `/v2/peoples`, …) | hub titles and descriptions (written in `scripts/lib/share.mjs`; they describe the page, never lore) |
| `dist/share/<id>.jpg` | the card image for each published entry |
| `dist/index.html`, `dist/404.html` | the site-wide tags and card |

The pages are the normal app: opening one boots the app exactly as before. The description is the entry's `presentation.tagline` followed by its `summary`, cut at a word boundary (200 characters), with Classic-only text and markup removed.

**Only published entries get a page or a card.** The script uses the same publish rules as the build itself (`buildPayload`), so an entry that is not published has no page, no card and no text in any tag. `tests/share.test.mjs` and the browser suite check this.

## Deploying

- Set **`SITE_URL`** (for example `https://archive.example.org`) when you build the deployed site. Social platforms require *absolute* `og:image` and `og:url` addresses; without it the build still works but the tags are relative and the script says so.
- If the site lives under a sub-path (GitHub Pages project sites), the existing **`VITE_BASE`** (`/repo/`) is honoured.
- Card images need Chromium (the `playwright` dev dependency). Where it is not available the build **does not fail**: entries use the site-wide card `public/share/default.jpg` and the script prints a warning. Set `SHARE_CARDS=0` to skip rendering on purpose (the CI "checks" job does).
- Preview builds (`build:preview`) keep their `noindex` tag on every generated page.
- Pages are written as `<route>/index.html`. GitHub Pages, Netlify, Cloudflare Pages and nginx (`try_files $uri $uri/`) serve them for the address with or without a trailing slash; `vite preview` serves them only with the trailing slash (otherwise it serves the app's fallback page, which carries the site-wide tags). Canonical addresses have no trailing slash.

## Card design

Drawn by `cardHtml()` in `scripts/lib/share.mjs`: the entry's tone colour (`presentation.tone`, falling back to its subject colour), its subject and type, its title (sized to fit one to three lines), its tagline or summary, a canon chip when the entry is not established, and the site name. If the entry has a header image (`presentation.hero`), it is used as a faded background. The colours are in `src/v2/share-theme.json`, shared with the app, so cards and the site never drift apart.

Re-render the committed fallback card after changing the design:

```bash
node scripts/generate-share.mjs --default
```

## Comparing regions

`/v2/regions/compare?a=<region id>&b=<region id>` shows any two shipped regions side by side. Rows come from each entry's infobox and facets, so a dash means the entry says nothing about it, and every row says "Same" or "Differs" in text. The chosen pair is in the address, so a comparison can be shared.
