# The V2 map

`/v2/map` is the public map (phase D). It reads **`src/content/map/schematic.json`**; regions whose article is not in the build are dropped from the
data, as with every other page, so an unpublished region's name and blurb never ship.

## What it does

- **Map view:** select a region (click, tap, or Tab to it and press Enter); a panel shows its tagline, summary, key facts and a link to its page. Esc clears.
  The selection lives in the URL (`/v2/map?region=north`), so a region can be linked to; every region page has an "Open on the map" link.
- **Layers:** Regions (colour fills), Names (labels), Borders (outlines). Toggle them with the chips above the map.
- **Zoom and pan:** drag to pan; scroll, pinch or the +/− buttons to zoom. The map is sized to the screen (as tall as fits under the header, with the side panel taking the rest of the width), so a plain scroll over it zooms it; at either zoom limit the wheel goes on to scroll the page (after a short pause, so trackpad momentum does not jump the page), so the map is never a trap. With focus on the map: arrow keys pan, `+` / `-` zoom, `0` shows the whole map. Picking a region zooms to its land (`src/v2/mapBounds.ts` measures it through the coastline); picking a landmark flies to it; Esc or picking it again zooms back out. Details below.
- **Landmarks:** zoomed out you see the region names only; between 1.2× and 1.5× zoom the names fade out and the landmark pins fade in. There is also a "Landmarks" list under the regions, so they can be reached without zooming. The panel shows the Compendium text and links to the article. `?place=clear-lake` links straight to one.
- **List view:** the same six regions as cards, for anyone who prefers not to use a map.
- **Phones:** the map crops to the island and labels become numbered pins; the numbered list under the map carries the names.
- The regions index (`/v2/regions`) and each region page (mini map) use the same renderer (`src/v2/WorldMap.tsx`).

## Zoom and pan

Code: `src/v2/mapView.ts` (the maths, unit-tested in `tests/mapview.test.ts`), `src/v2/useMapView.ts` (pointer, wheel and key handling, animated fly-to) and `WorldMap.tsx` (`zoomable` prop; only the map page sets it).

- The view is a centre and a zoom `k`; the SVG's `viewBox` is set from it, so regions, hit areas and the painting all share one coordinate system and nothing else in the data changes.
- `k = 1` shows the whole painting (the island crop on phones); the visible area can never leave it. The limit is `artwork.maxZoom` in `schematic.json` (default **2.5**). The painting is 1108 px wide; past about 2.5× it is stretched more than 1.5 art pixels per screen pixel. **If you supply sharper art, raise `maxZoom` in the same change.**
- Region names, pins and landmark labels are drawn at 1/k so they keep their size on screen; borders use `vector-effect: non-scaling-stroke`. Between 1.2× and 1.5× the region names give way to the landmark pins (`PLACES_ZOOM` / `PLACES_FULL` in `mapView.ts`); the pins follow the zoom only, so a picked landmark does not bring them back on a fitted map.
- Layers: with Regions and Borders both off, nothing is drawn for hover or a pick (only the keyboard focus ring stays).
- Touch: while fitted, one finger scrolls the page and two fingers pinch; once zoomed, one finger pans (the page cannot be scrolled from over the map, so use the − or "show the whole map" button, or scroll from outside it).
- Reduced motion: fly-to jumps instead of animating.

### Landmarks

`landmarks` in `schematic.json`: `id`, `label`, `articleId` (the article that says the place exists), `regionId` (optional, a map region), `x`/`y` in map units, `blurb` (Compendium wording). Like regions, a landmark whose article is not in the build is dropped from the data (`filterMap`), and `npm run validate` checks the fields. Current set: the four ambrosia concentrations named in *Sources and Concentrations of Ambrosia* (World Tree, Aurora Mountain, Clear Lake, Abyssal Chasm) and the Arohani Isles. Do not add places the Compendium does not name.

## The current map

`/v2/map` shows the painted map (**Stormbound Forbidden Lands Map**, 1108 × 1420 px). The original is kept in
`art-source/map/world-map-stormbound-1108x1420.png`; the published copy is `public/art/map/world-map.webp`.

`src/content/map/schematic.json` holds, in map units (viewBox 670 × 859, so 1 unit = 1.654 art pixels):

- `land`: the coastline traced over the art, which clips the region shapes. The lower island, the islets and the east are found by colour;
  the storm over the Forbidden Lands and the floating rocks beside it have no coast, so they are traced by eye.
- six regions drawn **over the art's landmarks** (the lava chasm, the World Tree, Clear Lake, Aurora Mountain, the central city). The borders are approximate:
  the Compendium gives none. The Central Lands is the circle where the four principal regions meet.
- `artwork` (picture and alt text) and `notice` ("concept art, not a canonical map").

The Arohani islands are in the art (four islets in the west sea) but are **not a region**: the map page lists the six region articles, so a seventh clickable
shape would have no entry beside it. The small green islets north-east of the East and the brown islet off the Forbidden Lands' west coast count as Forbidden Lands.

With artwork, the renderer hides the gold coast rings and draws region fills as a light tint until a region is hovered or selected (`.wm-art` in `worldmap.css`).

`docs/map-mockup/build_site_map.py` regenerates the picture and `schematic.json` from the original. Once you edit the JSON by hand, stop using it: it overwrites the file.
Do not run `build_map.py`: it writes the *first* outline back over `schematic.json`.

```bash
python3 docs/map-mockup/build_site_map.py
```

### Replacing the art

1. Put the original in `art-source/map/`, export a WebP to `public/art/map/world-map.webp` (keep the same ratio, or change `viewBox` and `focus`).
2. Re-trace in `build_site_map.py`: the storm and rock outlines, the region borders and the label points are lists in art pixels at the top of the script.
3. `npm run validate` checks the shapes, names, outline, alt text and that the file exists.

## Guides used to make the art (not used by the site)

The files below were made to steer the image generator and to show the layout; nothing under `src/` reads them. They are kept as provenance. The first
outline's generator is `build_map.py`; the second is `build_map_v2.py`.

## Draft 2: larger Forbidden Lands, Arohani islands

`docs/map-mockup/build_map_v2.py` builds a second outline from the author's red sketch (`art-source/map/sketch-v2-forbidden-arohani.webp`) laid over the first outline, which is left as it was.
The Forbidden Lands grow to the north and west and take in the cloud islands beside them; a cluster of islands sits off the north-east; the Arohani islands lie in the west sea. The islet off the Forbidden Lands' west coast counts as Forbidden Lands, not Arohani.
Region borders differ from the first outline in two places: the Ominous North reaches up to the coast at its east end, and the West/South border is one smooth line.
The canvas is **1407 × 1804 px** (ratio 0.78), taller than the first map's 0.815, so new art needs that size. `src/content/map/schematic.json` now holds the traced version of the painted map instead (see above).

| File (in `docs/map-mockup/`) | What it is |
|---|---|
| `silhouette-v2-1407x1804.png` | white land on black sea, for the image generator |
| `silhouette-v2.svg` | the same outline as vector paths, one per landmass (`data-group` says which kind) |
| `guide-regions-v2-1407x1804.png` | flat colour per region, pink for the Arohani islands |
| `mystheia-map-mockup-v2.svg` / `.png` | the schematic mockup in the first one's style |
| `silhouette-v2-over-sketch.jpg` | the outline over the sketch, to check it |
| `schematic-v2.draft.json` | the same data in `schematic.json`'s shape (map units, `arohani` region added), for when the art is approved |

```bash
python3 docs/map-mockup/build_map_v2.py            # add --retrace to re-read the sketch image
```

## Data shape

| Field | Meaning |
|---|---|
| `viewBox` | The visible area, `[x, y, width, height]`. Everything below is in these units. |
| `focus` | Optional tighter crop around the island (phones, mini maps). |
| `land` | The island outline, an SVG path. |
| `artwork` | Optional `{ src, alt }`. When set, the image replaces the flat land fill. `src` is a path under `public/`, like other images. |
| `regions[].shape` | `{type:"path", d}` (smooth curves, used now), `{type:"polygon", points:"x,y x,y …"}` or `{type:"circle", cx, cy, r}`. Drawn in array order (last on top) and **clipped to the land**, so shapes may overshoot the coast. |
| `regions[].name` | `lines` (the label, one string per line), `sub` (small italic text; `\n` starts a new line; all region names and sub-lines share one size), `x`/`y`/`anchor` (where it sits), `pin` (a point inside the region), `leader` (draw a line from the label to the pin). |
| `regions[].articleId` | The article the region opens. |
| `regions[].tone`, `dashed`, `blurb` | Colour, dashed outline, one-sentence description (used for the accessible name). |

`npm run validate` checks the shapes, names, outline, artwork alt text and that the file exists.

Do not add places, distances or scale until they are canon; the map shows only what the Compendium states.

To generate art with an image AI, see [`MAP-ART-PROMPT.md`](MAP-ART-PROMPT.md) (prompt, size and guide images).
