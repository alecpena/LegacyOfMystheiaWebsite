# The V2 map

`/v2/map` is the public map (phase D). It reads **`src/content/map/schematic.json`**; regions whose article is not in the build are dropped from the
data, as with every other page, so an unpublished region's name and blurb never ship.

## What it does

- **Map view:** select a region (click, tap, or Tab to it and press Enter); a panel shows its tagline, summary, key facts and a link to its page. Esc clears.
  The selection lives in the URL (`/v2/map?region=north`), so a region can be linked to; every region page has an "Open on the map" link.
- **Layers:** Regions (colour fills), Names (labels), Peaceful borders, Claim borders, Disputed territory, and Places. Toggle them with the chips above the map. The three border layers come from `borders` in `schematic.json` (below) and are drawn over the painting; a region's own outline (shown when it is picked or hovered) follows the Peaceful borders chip.
- **Zoom and pan:** drag to pan; scroll, pinch or the +/− buttons to zoom. The map is sized to the screen (as tall as fits under the header, with the side panel taking the rest of the width), so a plain scroll over it zooms it; at either zoom limit the wheel goes on to scroll the page (after a short pause, so trackpad momentum does not jump the page), so the map is never a trap. With focus on the map: arrow keys pan, `+` / `-` zoom, `0` shows the whole map. Picking a region zooms to its land (`src/v2/mapBounds.ts` measures it through the coastline); picking a landmark flies to it; Esc or picking it again zooms back out. Details below.
- **Landmarks:** zoomed out you see the region names only; between 1.2× and 1.5× zoom the names fade out and the landmark pins fade in. There is also a "Landmarks" list under the regions, so they can be reached without zooming. The panel shows the Compendium text and links to the article. `?place=clear-lake` links straight to one.
- **List view:** the same six regions as cards, for anyone who prefers not to use a map.
- **Phones:** the map crops to the island and labels become numbered pins; the numbered list under the map carries the names.
- The regions index (`/v2/regions`) and each region page (mini map) use the same renderer (`src/v2/WorldMap.tsx`).

## Zoom and pan

Code: `src/v2/mapView.ts` (the maths, unit-tested in `tests/mapview.test.ts`), `src/v2/useMapView.ts` (pointer, wheel and key handling, animated fly-to) and `WorldMap.tsx` (`zoomable` prop; only the map page sets it).

- The view is a centre and a zoom `k`; the SVG's `viewBox` is set from it, so regions, hit areas and the painting all share one coordinate system and nothing else in the data changes.
- `k = 1` shows the whole painting (the island crop on phones); the visible area can never leave it. The limit is `artwork.maxZoom` in `schematic.json` (default **2.5**). The painting is 2320 px wide, so 2.5× is still sharp and it could take up to about 5× (raise `artwork.maxZoom` and the e2e zoom test together). **If you supply sharper art, raise `maxZoom` in the same change.**
- Region names, pins and landmark labels are drawn at 1/k so they keep their size on screen; borders use `vector-effect: non-scaling-stroke`. Between 1.2× and 1.5× the region names give way to the landmark pins (`PLACES_ZOOM` / `PLACES_FULL` in `mapView.ts`); the pins follow the zoom only, so a picked landmark does not bring them back on a fitted map.
- Layers: with Regions and Borders both off, nothing is drawn for hover or a pick (only the keyboard focus ring stays).
- Touch: while fitted, one finger scrolls the page and two fingers pinch; once zoomed, one finger pans (the page cannot be scrolled from over the map, so use the − or "show the whole map" button, or scroll from outside it).
- Reduced motion: fly-to jumps instead of animating.

## The immersive map (preview, `/v2/map/explore`)

A full-width stage where the camera leans over the painting as you zoom in. The classic page at `/v2/map` is unchanged and links to it ("Try the immersive map (preview)"); the preview links back ("Classic view"). When it has been judged, it is meant to replace `/v2/map`, keeping the List view and a flat mode.

Code: `src/v2/camera.ts` (the projection maths, unit-tested in `tests/camera.test.ts`), `src/v2/useStageCamera.ts` (drag, pinch, wheel, keys, fly-to), `src/v2/ImmersiveMap.tsx` + `immersive.css` (the stage), `src/pages/V2MapExplorePage.tsx` (toolbar, detail drawer, region and landmark rail, find box). Tests: `e2e/features.e2e.test.ts` ("immersive map") and the axe run in `e2e/a11y.e2e.test.ts`.

- **The camera is CSS 3D.** `.ix-scene` has `perspective: 1500px; perspective-origin: 50% 36%` and `.ix-plane` has `rotateX(pitch) scale(k) translate(...)`. `camera.ts` has the exact algebra of those two rules (`project` and `unproject`): a drag moves the map one for one however far it is tilted, zoom keeps the point under the cursor fixed, and pins and the overview footprint are placed with it. **If you change the perspective, its origin or the transform order in the CSS, change `PERSPECTIVE`, `ORIGIN_Y` and `planeTransform` in `camera.ts` in the same change** (the unit tests and the e2e drag test will fail if they drift apart).
- **Tilt follows zoom.** `pitchAt`: flat until 1.1x, easing to 48 degrees (30 on phones) at `maxZoom`. Flat at 1x, so the overview is the same top-down map as before.
- **Tilt switch.** The Tilt switch, the T key and the dial all use one state, remembered in `localStorage` (`wm-tilt`). With no saved choice it is off for people who ask for reduced motion. Off, the map still zooms and pans, flat.
- **The ground is the existing `WorldMap`** (`fullBase`, not `zoomable`): painting, region shapes, borders and region names lie on the plane, so the tilt foreshortens them. Region names fade out as the landmark pins fade in (1.2x to 1.5x, as on the classic map). **Pins are a second layer with the same camera**, above the haze, standing up (`rotateX(-pitch)`) and drawn at 1/k.
- **The stage** fills the screen under the sticky header (the preview banner's height is taken off). The whole painting fits at 1x with sea around it; the page background, haze and vignette hide the far edge when tilted. Picking something flies the camera so it sits in the part of the stage the drawer does not cover (a sheet at the bottom on phones).
- Keys when the stage is focused: arrows pan, + / - zoom, 0 fits, T tilts, Esc clears. The region and landmark rail and the find box are the keyboard route to every place; the classic page's List view is one link away.
- **The art is the wider map with Beyond Mystheia** (`beyond` in `schematic.json`: `public/art/map/world-map-beyond.webp`, 5424 × 4800, rendered at 2.4×, about 0.9 MB, `maxZoom` 5), rendered from `art-source/map/terrain-map-fog-beyond-clouded.svg` without its legend by `node docs/map-mockup/render_beyond_svg.mjs <svg> <out.png> 2.4` (then export as WebP). Its box in map units is `beyond.viewBox`, which starts at a negative x and y (the island's own coordinates are unchanged); `ImmersiveMap` moves pins and fly-to targets by that offset. The classic page keeps `world-map.webp`. **No region names are drawn on the immersive map** (the Names chip is gone); the rail and the drawer carry them.
- **Sharp when tilted.** Chrome draws a 3D-tilted layer below its true scale, which looked blocky at high zoom. `ImmersiveMap` therefore lays the ground out `GROUND_SCALE` (5) times larger and shrinks it back with `scale(1/5)`, so the layer is never drawn enlarged. Strokes set in screen px in `immersive.css` (the borders) are multiplied by `--S`; if you add another non-scaling stroke inside the ground, do the same.
- **Wheel zoom glides** (`glideTo` in `useStageCamera.ts`): each tick moves a target zoom and the camera eases to it, keeping the point under the cursor still. Reduced motion jumps instead. The painting is drawn as an SVG `<image>`; check Safari and iOS before promoting this page.
- The region and landmark rail wraps onto a second row on wide screens instead of clipping; on phones it is one row that scrolls sideways, with a fade at the edge.

### Landmarks

`landmarks` in `schematic.json`: `id`, `label`, `articleId` (the article that says the place exists), `regionId` (optional, a map region), `x`/`y` in map units, `blurb` (Compendium wording). Like regions, a landmark whose article is not in the build is dropped from the data (`filterMap`), and `npm run validate` checks the fields. Current set: the four ambrosia concentrations named in *Sources and Concentrations of Ambrosia* (World Tree, Aurora Mountain, Clear Lake, Abyssal Chasm) and the Arohani Isles. Do not add places the Compendium does not name.

## The current map

`/v2/map` shows the terrain map **`art-source/map/terrain-map-fog.svg`** (editable, layered; the Forbidden Lands sits under a fog layer). It is rendered without its legend and scale bar to a **2320 × 2960 px** picture (the 1160 × 1480 crop at 2x), published as `public/art/map/world-map.webp`. Earlier maps are kept in `art-source/map/`: `terrain-map-enhanced-preview (13).png` (the previous one, purple storm) and the Stormbound painting.

`src/content/map/schematic.json` holds, in map units (viewBox 670 × 855, so 1 unit = 1.731 art pixels):

- `land`: the coastline, read from the SVG's own layers (`dry-land`, the tropical islands and the Forbidden Lands' shapes under the fog). It clips the region shapes.
- six regions. The four principal ones are the peaceful regions of `art-source/map/central-borders-mockup-v3.svg` laid over the painting (the map follows the v3 silhouette, shifted by 39 × 40 art px; its northern mountain arc is new, so the north and east peaceful borders are extended up to it), with every land pixel given to the region it lies in or the nearest one. The Forbidden Lands is the storm. The Central Lands is the circle where the four claims overlap, drawn with a faint dashed outline, and its label sits just below it. The borders are approximate: the Compendium gives none.
- `borders`: `peaceful` (the accepted border, a solid line in the region's colour), `claims` (how far each region claims, a broken line in a lighter colour) and `disputed` (land claimed beyond the peaceful border, striped in the claiming region's colour), one path per region (`north`, `east`, `south`, `west`). A border ships only with its region's article.
- `landmarks`: the five painted landmarks at their places on this painting.
- `artwork` (picture and alt text) and `notice` ("concept art, not a canonical map").

The Arohani islands are in the art (four islets in the west sea) but are **not a region**: the map page lists the six region articles, so a seventh clickable shape would have no entry beside it. The islets off the Forbidden Lands count as Forbidden Lands; the two islets off the south-east coast count as the South.

With artwork, the renderer hides the gold coast rings and draws region fills as a light tint until a region is hovered or selected (`.wm-art` in `worldmap.css`).

`docs/map-mockup/build_terrain_map.py` regenerates the picture and `schematic.json` (geometry only; titles, blurbs and article links are read from the existing file). It calls `docs/map-mockup/render_terrain_svg.mjs` (Playwright, so `npm ci` first) to render the SVG and its layer masks. Once you edit the JSON by hand, stop using it: it overwrites the geometry. `docs/map-mockup/build_site_map.py` made the previous map's data; do not run it, and do not run `build_map.py`.

```bash
python3 docs/map-mockup/build_terrain_map.py
```

### Replacing the art

1. Put the original in `art-source/map/`, export a WebP to `public/art/map/world-map.webp` (keep the same ratio, or change `viewBox` and `focus`); `build_terrain_map.py` does this for the SVG.
2. Re-trace in `build_terrain_map.py`: the land and storm masks are found by colour, the region borders, label points and landmark points are lists in art pixels in the script (borders are read from `central-borders-mockup-v3.svg`).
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
