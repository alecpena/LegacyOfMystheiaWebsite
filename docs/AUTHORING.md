# Authoring guide

Articles live in `src/content/articles/<id>.json`. The file name, `id` and `slug` must be identical
(lowercase kebab-case). Ids are the stable identity used for links, so **never rename an id**; change `title` instead.

## Minimal article

```json
{
  "id": "example-place",
  "slug": "example-place",
  "title": "Example Place",
  "type": "Landmark",
  "category": "world",
  "subcategory": "territories",
  "summary": "One sentence that explains the subject before any detail.",
  "aliases": ["Alternate Name"],
  "tags": ["landmark"],
  "publicationStatus": "draft",
  "canonStatus": "provisional",
  "spoilerLevel": "none",
  "heroImage": null,
  "infobox": [{ "label": "Region", "value": "[[ominous-north|The Ominous North]]" }],
  "sections": [
    {
      "id": "overview",
      "heading": "Overview",
      "blocks": [{ "type": "paragraph", "text": "Prose with a [[kalaia|link]], **bold** and *italic*." }]
    }
  ],
  "relatedEntryIds": ["ominous-north"],
  "relationships": [{ "type": "located_in", "target": "ominous-north" }],
  "updatedAt": "2026-11-28"
}
```

`category` / `subcategory` must exist in `src/content/categories.json`. A category with no shipped articles is hidden
from navigation automatically (Characters and Stories are defined but empty for now).

## Inline markup (any text field)

`**bold**`, `*italic*`, `[[article-id]]` or `[[article-id|label]]`. Raw HTML is never rendered. A link to an article
that is not in the current build renders as plain text, so you can link freely while drafting.

## Classic-only text (`{{classic|…}}`)

V1 (Classic) is the private compendium and shows everything. V2 is the public interface and never shows anything wrapped as `{{classic|text}}`:

```json
"**Bellacorte**{{classic| (Venice & Genoa)}}: coastal, the strongest navy."
```

V1 reads "Bellacorte (Venice & Genoa): coastal…"; V2 reads "Bellacorte: coastal…". Use it for real-world analogies and
author notes. Sections and blocks can also carry `"audience": "classic"` to drop a whole section/block from V2.

- **Preview and dev builds** (which include V1) keep Classic-only text, and V2 hides it at render time.
- **Public builds** are V2-only and **remove Classic-only text from the shipped data itself**, so it is not in the bundle at all.
  (`publicationStatus` still decides *which entries* ship; this decides which *text* inside a shipped entry does.)
- Because it never ships publicly, **author notes inside a `{{classic|…}}` span do not block publishing**; the same wording
  outside a span still does. `npm run validate` reports how many such passages exist.
- The validator checks spans are balanced and skips the "real-world inspiration" advisory for text already marked Classic-only.

## `presentation` and `facets` (optional)

```json
"presentation": { "tone": "south", "placeholderArt": "sun", "tagline": "…",
                  "hero": { "src": "/art/south.webp", "alt": "…", "mobileSrc": "/art/south-m.webp" } },
"facets": [
  { "id": "tendencies-strengths", "label": "Strengths", "items": ["Civilization", "Craft"], "canonStatus": "established" },
  { "id": "latticecraft-tradition", "label": "Latticecraft tradition", "value": "Inscribed",
    "detail": "**Precision & refinement.** …", "canonStatus": "provisional" }
]
```

- `presentation` controls how V2 shows an entry: `tone` (south, west, east, north, central, mist), a built-in
  `placeholderArt` (sun, dunes, tree, peaks, crossroads, mist, none) until real art exists, an optional one-line `tagline`
  (replaces the summary in the hero), and `hero` art (alt text required; `mobileSrc` is an art-directed portrait crop).
  Recommended image sizes are in `docs/V2-UI-PLAN.md` §7.
- `facets` are structured facts with a stable id and their own canon status. V2 region pages read `tendencies-strengths`,
  `tendencies-flaws` and `latticecraft-tradition`; the comparison table reads the last one. Each facet needs a `value` or `items`.

## Image slots (V2 profile pages)

Every V2 people/faction profile has an image column on the right. Fill it from the article's `presentation`:

```json
"presentation": {
  "portrait": { "src": "/art/diamachs/portrait.webp", "alt": "A Diamach Artificer at a forge", "caption": "…", "credit": "…" },
  "gallery": [ { "src": "/art/diamachs/forge.webp", "alt": "…", "caption": "…" } ]
}
```

| Slot | Field | Size |
|---|---|---|
| Page header | `presentation.hero` | **2880 × 960** (mobile `mobileSrc` **1200 × 2000**), safe-area guidance in `docs/IMAGE-SPECS.md` |
| Landing header | `landingHero` in `src/content/site.json` | **2880 × 1500** (mobile **1200 × 2600**) |
| Portrait | `presentation.portrait` | 4:5, 1200 × 1500 |
| Gallery | `presentation.gallery` (max 6) | 3:2, 1500 × 1000 each |

Files go in `public/art/<article-id>/`. Alt text is required, and the validator fails if a referenced file does not exist.
Until an image is supplied, **preview builds show a labelled placeholder slot** (size, what to put there, field name) and
**public builds show nothing** for it. The portrait also becomes the card image on the peoples index.

## Block types

| Block | Fields |
|---|---|
| `paragraph` | `text` |
| `heading` | `text` (a sub-heading inside a section) |
| `list` | `items[]`, optional `ordered` |
| `callout` | `text`, optional `title`, `tone`: `note` \| `principle` \| `warning` |
| `table` | `head[]`, `rows[][]` (first column becomes the row header) |
| `timeline` | `items[]` of `{ title, text }` |
| `steps` | `items[]` of `{ label, text }`, optional `title`, `note` (process/flow diagrams) |
| `quote` | `text`, optional `cite` |
| `image` | `src`, `alt` (required), optional `caption` |
| `gallery` | `images[]` of `{ src, alt, caption? }` |
| `relatedEntries` | `ids[]` (renders article cards) |

Sections can carry their own `canonStatus` and `spoilerLevel`; non-established sections show a badge next to the heading.

## Statuses (three separate concerns)

- `publicationStatus`: `draft` (private) → `review` → `published`; `archived` is kept but never shipped.
- `canonStatus`: `established`, `provisional`, `rumored` (in-world rumor), `unconfirmed`, `deprecated`.
- `spoilerLevel`: `none`, `minor`, `major` (major never ships in the public build). In V2 a section marked `minor` is veiled (blurred, with a Reveal button) and left out of public search excerpts.

## Quality rules the validator enforces

- Required fields, valid enums, unique ids/slugs, file name = id, known category/subcategory.
- Every `[[link]]`, `relatedEntryIds` entry and relationship target must exist.
- Infobox rows need a real label and value. Omit a row instead of writing "TBD"/"Unknown placeholder" text.
- **Published** articles may not contain author-side wording (errors); review articles get warnings. Patterns are in
  `AUTHOR_NOTE_PATTERNS` in `scripts/lib/content.mjs`. "Advisory" warnings (e.g. real-world inspiration notes) never block.
- A published article that links to an unpublished one is a warning (the link is stripped from the public build).

Run `npm run validate -- --verbose` to see every occurrence.

## Images and maps

Put files in `public/` and reference them as `"/images/name.webp"` (include a meaningful `alt`). The map is
`src/content/map/schematic.json`; each region needs an `articleId`, and a region only ships once its article does.
