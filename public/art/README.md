# Artwork for the V2 pages

Put images for an entry in `public/art/<article-id>/` (for example `public/art/diamachs/portrait.webp`) and reference them
from that article's JSON as `/art/<article-id>/portrait.webp`. The validator fails if a referenced file is missing.

The full table, the screen-by-screen crop numbers and ready-made templates with the safe zones drawn on are in
[`docs/IMAGE-SPECS.md`](../../docs/IMAGE-SPECS.md) and [`docs/image-templates/`](../../docs/image-templates/).

Every V2 profile page has an image column on the right. Until an image exists, preview builds show a labelled slot with the
size and field name; public builds show nothing for an empty slot.

| Slot | Field | Ratio | Master size | Notes |
|---|---|---|---|---|
| Page header | `presentation.hero` (`src`, `alt`, optional `mobileSrc`) | 3:1, mobile 3:5 | **2880 × 960**; mobile **1200 × 2000** | Full-width band, cropped differently per screen: keep the subject in the safe area. See `docs/IMAGE-SPECS.md`. |
| Landing header | `landingHero` in `src/content/site.json` (`src`, `alt`, optional `mobileSrc`) | 1.92:1, mobile 6:13 | **2880 × 1500**; mobile **1200 × 2600** | Put its files in `public/art/site/`. |
| Landing card | `presentation.card` (optional; falls back to `hero.mobileSrc`) | 3:5 | 900 × 1500 | Tall region cards on the landing page; keep the subject in the middle 40% of the width and upper 60%. |
| Portrait | `presentation.portrait` (`src`, `alt`, optional `caption`, `credit`) | 4:5 | 1200 × 1500 | Also used as the card image on index pages (cropped from the top). |
| Gallery | `presentation.gallery` (list of up to 6) | 3:2 | 1500 × 1000 each | Opens in a lightbox. |

Rules for every image: no text baked into the image; alt text is required; AVIF or WebP (JPEG fallback), sRGB; aim for
a desktop hero under 400 KB, a mobile hero under 200 KB, and other images under 150 KB.

## Folders

| Folder | Use |
|---|---|
| `public/art/<article-id>/` | Images for one entry (header, portrait, gallery). |
| `public/art/site/` | The landing header. |
| `public/art/map/` | The final map artwork (see `docs/MAP.md`). |

Working files and AI generations belong in `art-source/` at the repo root, which is not published.

**Unpublished entries' art never ships.** `npm run build` deletes `public/art/<article-id>/` from `dist/` for every article that is not in that build, so an image cannot be reached by guessing its address before its entry is published.

Region headers were exported with `scripts/export-region-header.py` (desktop WebP plus a 3:5 mobile crop around a focal point); see `art-source/regions/README.md`.
