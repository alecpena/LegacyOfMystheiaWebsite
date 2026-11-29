# Legacy of Mystheia — The World Archive

A reader-facing, interactive encyclopedia for the *Legacy of Mystheia* universe: wiki-style, interlinked
articles with a premium presentation. Built from the **World Archive Plan** (React + TypeScript + Vite, static
first release, JSON content, client-side search).

> **Status: MVP (plan Phases 0–2, with some of Phase 3).** 51 seed articles were imported from
> *Consolidated Compendium v7.6* and are all in `review`. **Nothing is published until you promote it.**
> See [`docs/PLAN-COVERAGE.md`](docs/PLAN-COVERAGE.md) for what is built and what is deliberately deferred.

## Quick start

```bash
npm install
npm run dev            # http://localhost:5173 — shows published + review articles (with a "Preview build" banner)
npm test               # unit + content-leak tests
npm run test:e2e       # browser tests: builds and serves the site, runs axe accessibility checks and feature tests in Chromium
npm run check:size     # fails if the built JS/CSS (gzipped) outgrows its budget (run after build:preview)
npm run validate       # content QA (schema, links, author-side wording, publish rules)
npm run build          # PUBLIC build: published articles only, validated first; also writes static share pages and cards (see docs/SHARING.md; set SITE_URL for the deployed site)
npm run build:preview  # labelled, noindex build that also includes review articles (for sharing a preview)
npm run preview        # serve ./dist locally
```

## V1 and V2 UI

- **V1 (Classic)** is the private, author-facing compendium: the wiki-style home at `/`, with sidebar, articles, search and map. It exists only in **dev and preview builds**. A public build does not contain it.
- **V2** is the **public** interface, under **`/v2`** (a public build redirects `/` there): the landing page, the regions index (`/v2/regions`,
  with map, list and comparison table), a page for each of the six regions (`/v2/regions/:slug`), peoples and factions (`/v2/peoples`, `/v2/factions`, each with a profile page per entry),
  **every other entry** in a general reader (`/v2/article/:slug`), subject hubs (`/v2/powers`, `/v2/cosmology`, `/v2/history`), and V2 search and browse (`/v2/search`, `/v2/browse`), plus **`/v2/journey`** (saved entries and reading progress, kept in the reader's own browser). It has its own shell, with hover link previews, glossary previews, a spoiler veil, a command palette (Ctrl/Cmd+K) the relationship web (**`/v2/web`**), side-by-side region comparison (**`/v2/regions/compare`**) and share buttons, copy-link buttons and rich link previews ([`docs/SHARING.md`](docs/SHARING.md)).
  In preview builds each page has a "Classic layout" way back to V1 (public builds have none). Copy is read from the articles
  themselves; entries that aren't in the current build are left out, and text marked `{{classic|…}}` (real-world analogies,
  author notes) is **removed from the data in public builds**. Artwork is placeholder SVG/gradients until you supply images:
  sizes and safe areas for every image slot, including the page and landing headers, are in
  [`docs/IMAGE-SPECS.md`](docs/IMAGE-SPECS.md) with templates in `docs/image-templates/`. Every entry has a V2 page, so a
  public build has no dead links. The **map** (`/v2/map`, phase D) is a selectable schematic with layers and a list view; its outline is a placeholder until approved
  art exists (see [`docs/MAP.md`](docs/MAP.md)). Code lives in `src/v2/` and
  `src/pages/V2*.tsx`; the plan is in [`docs/V2-UI-PLAN.md`](docs/V2-UI-PLAN.md).

## The one rule that shapes everything: public vs. private

The plan requires that unpublished lore never reaches readers. Hiding it in the UI is not enough, so
**filtering happens at build time** (`scripts/vite-plugin-archive.mjs` → `scripts/lib/content.mjs`):

| Build | Ships |
|---|---|
| `npm run build` (public) | **V2 only**; `published` only; Classic-only text stripped; V1 pages absent (`/` redirects to `/v2`) |
| `npm run build:preview` / `npm run dev` | V1 **and** V2; `published` + `review`; Classic-only text kept (banner shown, `noindex` added) |
| `ARCHIVE_INCLUDE_DRAFTS=1` | also `draft` (local authoring only, never deploy) |
| any | `archived` never ships; `spoilerLevel: "major"` never ships in the public build |

Links, related ids, relationships and **map regions** that point at anything not shipped are stripped from the
bundle, so a reader can neither follow nor discover them. `tests/leak.test.mjs` proves this against the real content.

## Publishing workflow

1. Review an article (canon, spoilers, wording). Edit its JSON in `src/content/articles/`.
2. Promote it:
   ```bash
   npm run set-status -- published ambrosia kalaia      # specific articles
   npm run set-status -- published --category arts      # a whole subject
   npm run set-status -- review --all                   # demote everything
   ```
3. `set-status` re-validates. A **published** article is rejected while it still contains author-side wording
   ("Open: …", "…is open", version notes like "v7.3", references to the Naming Bible/Compendium, placeholders).
   Review articles only get warnings, so you can see exactly what still needs an editorial pass.
4. `npm run build` and deploy `dist/` to any static host.

Writing or editing articles: [`docs/AUTHORING.md`](docs/AUTHORING.md).

## Project layout

```
src/
  app/            routes, path helpers
  components/     layout, navigation, search, articles (block renderer), infobox, map, common
  pages/          Home, Article, Category, Archive (filterable), Search, Map, NotFound
  data/           archive (virtual module), articleRepository, searchIndex, inline-markup parser
  content/        articles/*.json, categories.json, map/schematic.json   ← the content
  styles/         tokens.css (design tokens), globals.css
  types/          article.ts, relationship.ts
scripts/          content lib, Vite plugin, validate, set-status, one-time Compendium importer, postbuild
tests/            inline parser, search, content rules, public/private leak test
docs/             AUTHORING, PLAN-COVERAGE, CONTENT-IMPORT, import-report (generated)
```

## Deploying

`npm run build` writes `dist/` plus `404.html` and `_redirects` so deep links like `/article/ambrosia` work on
GitHub Pages, Netlify and Cloudflare Pages. Under a sub-path (e.g. GitHub Pages project sites) build with
`VITE_BASE=/your-repo/ npm run build`.

## Decisions worth knowing

- **Content is data.** A new article is a new JSON file; no code change. Ids are stable kebab-case and equal the slug and file name.
- **Canon, publication and spoiler level are separate fields**, per the plan. Canon is always shown as icon + text, never colour alone.
- **Open questions are not content.** Compendium entries marked *open*, plus all story/narrative and reference parts, were not imported.
- **Nothing was invented.** Gaps in the plan (Calamities, Greater Chasmics, Characters, timeline, map coordinates) have no source canon yet and are not faked. The Compendium retired "Veyra" for "Ambrosia"; it remains only as a search alias.
- **The map is a labelled schematic**, not a canonical map: regions are selectable and there is a list alternative. Swap in approved artwork and coordinates when they exist ([`docs/MAP.md`](docs/MAP.md)).
