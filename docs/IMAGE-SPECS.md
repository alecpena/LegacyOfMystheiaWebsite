# Image specifications

Every image slot, its size, and where it goes. Template images with the safe zones drawn on are in
[`docs/image-templates/`](image-templates/): open one, paint over it (or use it as a layer guide), and export without the overlay.

Preview builds also show these specs on the pages themselves: a dashed box in each empty slot, and a note in the page header.

## Header images

A header image fills a **full-width band** and is scaled to *cover* it, so the visible part depends on the screen. These masters
are sized so the subject survives on laptops and on very wide monitors alike.

| | Page header | Landing page header |
|---|---|---|
| **Used on** | every region, people, faction and entry page | the V2 home page |
| **Band on screen** | full width × 610px (phones: × 660px) | full width × screen height, up to 900px |
| **Desktop master** | **2880 × 960 px** (3:1) | **2880 × 1500 px** (1.92:1) |
| **Mobile master** | **1200 × 2000 px** (3:5) | **1200 × 2600 px** (6:13) |
| **Desktop safe area** | central 75% wide × 70% tall (about x 360–2520, y 150–820) | central 83% wide × 67% tall (about x 245–2635, y 250–1250) |
| **Mobile safe area** | central 90% wide; the text covers the upper two thirds, so keep the art soft and low-contrast there and put any focal element 65–80% of the way down | central 85% wide × 80% tall |
| **Content field** | `presentation.hero` (`src`, `alt`, optional `mobileSrc`) on the article | `landingHero` (`src`, `alt`, optional `mobileSrc`) in `src/content/site.json` |
| **Templates** | `page-header-desktop-2880x960.png`, `page-header-mobile-1200x2000.png` | `landing-header-desktop-2880x1500.png`, `landing-header-mobile-1200x2600.png` |

### Why those sizes

The same image is shown at very different shapes:

| Screen | Page-header band | Share of a 2880 × 960 master that is visible |
|---|---|---|
| 1366 px laptop | 1366 × 610 (2.2:1) | 75% of the width, all of the height |
| 1440 px laptop | 1440 × 610 (2.4:1) | 79% of the width, all of the height |
| 1920 px desktop | 1920 × 610 (3.1:1) | all of the width, 95% of the height |
| 2560 px monitor | 2560 × 610 (4.2:1) | all of the width, 71% of the height |

So the **left and right edges can be cut on laptops**, and the **top and bottom edges on very wide monitors**. Keep anything important
inside the safe area, but make the art fill the whole canvas. Things drawn over the image:

- the **navigation bar** across the top strip (about the top 12%);
- the **title and introduction**, on the left (about 17%–68% across, 28%–76% down on desktop);
- a **dark fade and the fact strip** over the lowest quarter. Keep it quiet.

On desktop put the focal subject in the **centre-right**, away from the text. The image is anchored slightly above centre (`object-position: 50% 40%`).

## Other slots

| Slot | Field | Ratio | Master size | Notes |
|---|---|---|---|---|
| Portrait | `presentation.portrait` | 4:5 | 1200 × 1500 | Right-hand column on profile and entry pages. Index cards show roughly the top 35%, so keep the subject high. Template: `portrait-1200x1500.png`. |
| Landing region card | `presentation.card` (`src` only, decorative) | 3:5 | 900 × 1500 | The tall cards in "The regions" on the landing page. **Optional:** with no card image the page uses the entry's header phone crop (`hero.mobileSrc`), then the built-in placeholder. A closed card shows only the central ~40% of the width (about 163 × 520 px on desktop), an open one about 372 × 520, and on phones a 354 × 190 strip. So put the subject in the **middle 40% of the width and the upper 60% of the height**; the lower 40% sits under the title and text. Under 150 KB. |
| Gallery | `presentation.gallery` (up to 6) | 3:2 | 1500 × 1000 each | Thumbnails open in a lightbox and crop the edges slightly. Template: `gallery-1500x1000.png`. |
| Social share image | (not wired up yet) | 1.91:1 | 1200 × 630 | Planned: one per region and a default. |
| World map | `/v2/map` | 0.784 : 1 (670 × 855 view) | 2320 × 2960 (current art, rendered from `terrain-map-fog.svg`) | `public/art/map/world-map.webp`. The coastline, regions and borders are traced over it; see `docs/MAP.md`. |

## Rules for every image

- **No text in the image**: titles, labels and facts are live text.
- **Alt text is required** (the validator fails without it) and every referenced file must exist under `public/`.
- **Format:** AVIF or WebP (JPEG as a fallback), sRGB.
- **Weight:** page header under about 400 KB on desktop and 200 KB on mobile; portrait and gallery images under about 150 KB.
- **Where files go:** `public/art/<article-id>/` (for the landing header, `public/art/site/`), referenced as `/art/<article-id>/hero.webp`.
