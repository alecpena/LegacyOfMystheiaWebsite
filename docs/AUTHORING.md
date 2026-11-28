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
- `spoilerLevel`: `none`, `minor`, `major` (major never ships in the public build).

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
