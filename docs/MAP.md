# The V2 map

`/v2/map` is the public map (phase D). It reads **`src/content/map/schematic.json`**; regions whose article is not in the build are dropped from the
data, as with every other page, so an unpublished region's name and blurb never ship.

## What it does

- **Map view:** select a region (click, tap, or Tab to it and press Enter); a panel shows its tagline, summary, key facts and a link to its page. Esc clears.
  The selection lives in the URL (`/v2/map?region=north`), so a region can be linked to; every region page has an "Open on the map" link.
- **Layers:** Regions (colour fills), Names (labels), Borders (outlines). Toggle them with the chips above the map.
- **List view:** the same six regions as cards, for anyone who prefers not to use a map.
- **Phones:** the map crops to the island and labels become numbered pins; the numbered list under the map carries the names.
- The regions index (`/v2/regions`) and each region page (mini map) use the same renderer (`src/v2/WorldMap.tsx`).

## The placeholder map

The outline is **traced from the author's own sketch** (the earlier mockup with extra landmass drawn in red and the territories in colour). It is labelled
*schematic, not a canonical map*, and the notice is part of the data (`notice`). What it shows:

- the Forbidden Lands fill the north, including a group of islands off the northern coast;
- extra landmass to the north-east, east, west and south, as sketched;
- the Ominous North, Unforgiving West, Pristine East and Flourishing South are drawn as **overlapping territories**, and the Central Lands is the circle where they overlap.

The Compendium calls the whole island Mystheia and says the story centres on its lower half, so the north/south split is a layout choice, not a lore statement.
The map is inspired by Great Britain, but nothing in the shipped data says so: the public build contains no reference to it (a test checks).

`docs/map-mockup/build_map.py` generates both the mockup picture and `schematic.json`:

```bash
python3 docs/map-mockup/build_map.py
```

It overwrites `schematic.json`. Once you edit the JSON by hand (or replace the art), stop using the script.

## Draft 2: larger Forbidden Lands, Arohani islands

`docs/map-mockup/build_map_v2.py` builds a second outline from the author's red sketch (`art-source/map/sketch-v2-forbidden-arohani.webp`) laid over the first outline, which is left as it was.
The Forbidden Lands grow to the north and west and take in the cloud islands beside them; a cluster of islands sits off the north-east; the Arohani islands lie in the west sea. The islet off the Forbidden Lands' west coast counts as Forbidden Lands, not Arohani.
Region borders differ from the first outline in two places: the Ominous North reaches up to the coast at its east end, and the West/South border is one smooth line.
The canvas is **1407 × 1804 px** (ratio 0.78), taller than the first map's 0.815, so new art needs that size. `src/content/map/schematic.json` still holds the first outline.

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
| `regions[].name` | `lines` (the label, one string per line), `sub` (small italic line), `x`/`y`/`anchor` (where it sits), `pin` (a point inside the region), `leader` (draw a line from the label to the pin). |
| `regions[].articleId` | The article the region opens. |
| `regions[].tone`, `dashed`, `blurb` | Colour, dashed outline, one-sentence description (used for the accessible name). |

`npm run validate` checks the shapes, names, outline, artwork alt text and that the file exists.

## Replacing it with approved artwork

1. Supply the artwork at **1340 × 1644 px** (2 × the 670 × 822 `viewBox` currently in `schematic.json`, ratio 0.815; use the `viewBox` in the JSON if it has changed; PNG or JPG, WebP is fine), with the sea included to the edges.
2. Put it in `public/art/` and set `"artwork": { "src": "/art/world-map.webp", "alt": "…" }`.
3. Replace `land` with the real coastline (trace it over the art; it draws the gold outline and clips the regions). It may hold several sub-paths, one per island.
4. Redraw each region's `shape` over the art, and move `name.x/y` and `name.pin` to suit. If the art has its own lettering, turn off the Names layer by default
   or remove the labels you do not want.
5. If the new map's proportions differ, change `viewBox` (and `focus`) to match; the page adapts.
6. Update or remove `notice` once the map is canonical.

Do not add places, distances or scale until they are canon; the map shows only what the Compendium states.

To generate the art with an image AI, see [`MAP-ART-PROMPT.md`](MAP-ART-PROMPT.md) (prompt, size and guide images).
