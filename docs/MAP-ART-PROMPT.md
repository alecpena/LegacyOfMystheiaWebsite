# Prompt for the Mystheia map art

Use this with an image generator to make the terrain map that will replace the placeholder (see [`MAP.md`](MAP.md) for how it is used).
The regions, terrain and landmarks come from the Compendium; anything marked *creative choice* is not canon and can be changed.

## Size

| | |
|---|---|
| Final size | **1340 × 1644 px** (portrait, ratio 0.815:1) |
| Generator size to ask for | **832 × 1024** (SDXL, Flux, most local tools) or `--ar 13:16` (Midjourney), then upscale to 1340 × 1644 |
| ChatGPT / OpenAI images | only 1024 × 1536 portrait: generate it with extra sea above and below, then crop to 0.815:1 |
| Format | PNG or JPG, no text on the image (labels are added by the website) |

## Guide images (recommended)

Generators will not follow a coastline from words alone. Two guides at exactly 1340 × 1644 are in `docs/map-mockup/`:

- `guide-silhouette-1340x1644.png`: white land on black sea. Use it as the **structure / ControlNet (scribble, canny or segmentation)** input, or as the init image for image-to-image at about **0.65 to 0.75 denoise**. In Midjourney, upload it as an image prompt with a low image weight (`--iw 0.5`).
- `guide-regions-1340x1644.png`: flat colours by region, for tools that take a **segmentation or colour reference**. White-grey = the Forbidden Lands, purple = the Ominous North, orange = the Unforgiving West, green = the Pristine East, gold = the Flourishing South, teal circle = the Central Lands.

To regenerate them: `python3 docs/map-mockup/build_guides.py`.

## Main prompt

```text
Vertical fantasy world map of the island continent of Mystheia, seen from high above at an oblique angle, about 55 to 60 degrees over the horizon, like a cinematic video-game lore map. The far (northern) edge is slightly hazier and smaller, the near (southern) edge larger and clearer. Painterly digital concept art, rich three-dimensional terrain relief with soft cast shadows, warm light from the upper left, thin atmospheric haze, a dark moody teal-and-slate ocean with soft clouds and mist drifting at the edges and corners. One large irregular island with a cluster of small islands off its northern coast. No text, no labels, no icons, no borders, no UI, no compass.

Layout, north at the top:

THE FORBIDDEN LANDS, the whole northern third of the island plus the islands off the northern coast: completely shrouded in thick, slow, swirling storm clouds and cold fog. The ground below is barely visible, only hints of dark jagged peaks and a faint cold grey-violet glow under the cloud. Ominous, unknowable.

THE OMINOUS NORTH, a band across the upper middle just below the clouds: harsh dark mountains of black and ash-grey rock with snow on the highest peaks, and cutting through them a huge, unmistakable ABYSSAL CHASM, a vast jagged fissure with cavern mouths opening along its walls, many times larger than any city. Inside it three zones are visible from above: icy blue glaciers, glowing orange magma, and sickly green-violet miasma. A few small fortified cities on the rim with cold blue-white lights.

THE PRISTINE EAST, the large eastern side: dense emerald rainforest and jungle, winding rivers and wetlands, misty grassland at the edges. The colossal ancient WORLD TREE rises from the middle of it, towering over the canopy as large as a mountain range, with a vast network of forest and roots spreading out from it and a soft golden-green glow.

THE UNFORGIVING WEST, the western side: harsh, rugged land in mixed biomes that all meet at one deep, wide, dark-blue CLEAR LAKE in the middle. On one side of the lake, arid desert with sparse dunes; on another, dense green rainforest; on a third, open windswept steppe grassland. Rocky ridges between them, nomadic camps and improvised, scrap-built settlements. It must NOT read as one uniform desert.

THE FLOURISHING SOUTH, the lower third: fertile green and golden farmland, rolling plains, harbours along the coast, orderly cities joined by roads (about seven city-states), and AURORA MOUNTAIN, the tallest peak on the whole island, a huge snow-capped rocky summit that dominates the south, with a bright shimmering aurora above it.

LANDMARK SCALE: the World Tree, Clear Lake, Aurora Mountain and the Abyssal Chasm are drawn far larger than true scale, like landmarks on a lore map, so each one is clearly visible and recognisable at a glance, each roughly a fifth of its region.

THE CENTRAL LANDS, a crossroads in the middle where all four regions meet and overlap: grassland with a river, roads converging on a large trade city, the terrain blending smoothly from desert-brown on the west, to jungle on the east, mountain on the north and farmland on the south. Not a separate region, just where the others meet.

Terrain should change gradually between regions, with no hard lines. Follow the supplied silhouette for the coastline and island shapes.
```

## Negative prompt

For tools that have one (SDXL, Flux with CFG, Leonardo, Midjourney `--no`):

```text
text, letters, words, labels, captions, watermark, signature, icons, markers, banners, UI, compass, scale bar, grid, political border lines, uniform desert, sand dunes everywhere, tiny landmarks, flat top-down satellite photo, photorealistic aerial photograph, modern buildings, skyscrapers, cropped island, island touching the frame edge, tiny island in a huge empty ocean, neon colours, oversaturated, lens flare, people, ships, dragons
```

## Midjourney one-liner

```text
/imagine prompt: <image URL of guide-silhouette> fantasy world map of the island continent of Mystheia, oblique high-angle aerial view, painterly concept art, 3D terrain relief, dark teal stormy ocean with mist at the edges, north third shrouded in thick swirling storm clouds with a faint violet glow, harsh dark snow-capped mountains below the clouds, emerald rainforest with a colossal glowing World Tree in the east, red-brown ochre canyon highlands with one clear lake in the west, fertile farmland and harbours with one aurora-lit mountain in the south, grassland crossroads with a river and a trade city in the centre, small islands off the north coast, no text --ar 13:16 --style raw --iw 0.5 --s 250 --no text, labels, icons, borders, UI
```

## Tips

- **Generate a few, then choose:** the clouded north, the World Tree and the central crossroads are the details that most often go missing. Re-run with that sentence repeated or moved to the front.
- **If the island fills the frame too much:** add "wide margin of open ocean around the island" or reduce the image weight.
- **Keep the north cloud-covered for now.** When the Forbidden Lands are canon, the same prompt works with the first paragraph of its section replaced.
- **When you have a result:** put it in `public/art/` and send it to me. I trace the real coastline and the region shapes over it (steps in [`MAP.md`](MAP.md)), so the regions stay clickable.

## Where the terrain comes from

Canon: the Pristine East's rainforest, jungle, wetlands, grassland and the World Tree; the Ominous North's constant dangerous phenomena and the Abyssal Chasm, with uneven development; the Flourishing South's developed infrastructure, trade and about seven Sovereign States, with Aurora Mountain; the Unforgiving West's harsh land, nomadic and clan settlements and Clear Lake; the Central Lands as a crossroads where the four regions meet; the Forbidden Lands as the territory closest to the Ominous North.

*Creative choices, not canon:* snow and ash tones in the north; the exact look of the chasm's three zones (the Compendium says it is a cavern network with icy, magma and necrotic-miasma regions); rocky ridges and nomadic camps in the west; the colossal scale of the landmarks; the aurora over Aurora Mountain; the number of small islands.

*Canon for the four landmarks (Sources and Concentrations of Ambrosia):* the World Tree is a vast living centre tied to an extensive forest network; Aurora Mountain is a rocky peak and the highest point in Mystheia from sea level; Clear Lake is a deep lake that borders desert, rainforest and steppe; the Abyssal Chasm is a cavern network with icy, magma and necrotic-miasma regions, resource-rich and dangerous.

## Fixing the second image without starting over

If the overall picture is right and only parts need work, use **inpainting** with the masks in `docs/map-mockup/masks/` (1132 × 1389, white = repaint, soft edges; `preview-masks.png` shows where they sit). Use the same seed or a denoise of about 0.55 to 0.7 so the rest stays intact. The masks are placed by eye and can be trimmed; the west mask clips a little sea at its top-left corner.

| Mask | Fix | Prompt |
|---|---|---|
| `west-biome-1132x1389.png` | The West reads as desert | `harsh rugged land in mixed biomes meeting at a deep dark-blue lake: arid desert with sparse dunes on one side, dense green rainforest on another, open windswept steppe grassland on a third, rocky ridges, nomadic camps and scrap-built settlements, oblique aerial painterly fantasy map, not a uniform desert` |
| `north-mountains-1132x1389.png` plus `landmark-abyssal-chasm-1132x1389.png` | The Chasm is missing | `a huge jagged abyssal chasm cutting through dark snow-capped mountains, vast fissure with cavern mouths along its walls, icy blue glaciers, glowing orange magma and sickly green-violet miasma inside, fortified cities with cold lights on the rim, oblique aerial painterly fantasy map` |
| `landmark-clear-lake-1132x1389.png` | Lake too small | `a deep wide dark-blue lake at the centre of rugged land, desert shore, rainforest shore and steppe shore, oblique aerial painterly fantasy map` |
| `landmark-world-tree-1132x1389.png` | Tree too small | `a colossal ancient world tree towering over a rainforest canopy, as large as a mountain range, a golden-green glow, a network of forest and roots spreading out, oblique aerial painterly fantasy map` |
| `landmark-aurora-mountain-1132x1389.png` | Mountain too small | `the tallest mountain on the island, a huge snow-capped rocky peak dominating the farmland around it, a bright shimmering aurora above the summit, oblique aerial painterly fantasy map` |

Run them one at a time, starting with the Chasm and the West.
