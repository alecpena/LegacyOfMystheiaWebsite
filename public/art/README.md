# Artwork for the V2 pages

Put images for an entry in `public/art/<article-id>/` (for example `public/art/diamachs/portrait.webp`) and reference them
from that article's JSON as `/art/<article-id>/portrait.webp`. The validator fails if a referenced file is missing.

Every V2 profile page has an image column on the right. Until an image exists, preview builds show a labelled slot with the
size and field name; public builds show nothing for an empty slot.

| Slot | Field | Ratio | Master size | Notes |
|---|---|---|---|---|
| Hero (page header) | `presentation.hero` (`src`, `alt`, optional `mobileSrc`) | about 21:9, mobile 2:3 | 2560 × 1080; mobile 1200 × 1800 | Keep the lower third quiet: the fact strip sits there. |
| Portrait | `presentation.portrait` (`src`, `alt`, optional `caption`, `credit`) | 4:5 | 1200 × 1500 | Also used as the card image on index pages (cropped from the top). |
| Gallery | `presentation.gallery` (list of up to 6) | 3:2 | 1500 × 1000 each | Opens in a lightbox. |

Rules for every image: no text baked into the image; alt text is required; AVIF or WebP (JPEG fallback), sRGB; aim for
a desktop hero under 400 KB, a mobile hero under 200 KB, and other images under 150 KB.
