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

THE OMINOUS NORTH, a band across the upper middle just below the clouds: harsh dark mountains of black and ash-grey rock with snow on the highest peaks, deep chasm scars in the ground, a few small fortified cities with cold blue-white lights, some advanced and some neglected.

THE PRISTINE EAST, the large eastern side: dense emerald rainforest and jungle, winding rivers and wetlands, misty grassland at the edges, and one colossal ancient World Tree rising above the canopy near its heart with a soft golden-green glow.

THE UNFORGIVING WEST, the western side: rugged, harsh highlands in red-brown and ochre, canyons and dry steppe, scattered improvised settlements, and one clear lake set among the highlands.

THE FLOURISHING SOUTH, the lower third: fertile green and golden farmland, rolling plains, harbours along the coast, orderly cities joined by roads (about seven city-states), and one tall mountain with a faint shimmering aurora above it.

THE CENTRAL LANDS, a crossroads in the middle where all four regions meet and overlap: grassland with a river, roads converging on a large trade city, the terrain blending smoothly from desert-brown on the west, to jungle on the east, mountain on the north and farmland on the south. Not a separate region, just where the others meet.

Terrain should change gradually between regions, with no hard lines. Follow the supplied silhouette for the coastline and island shapes.
```

## Negative prompt

For tools that have one (SDXL, Flux with CFG, Leonardo, Midjourney `--no`):

```text
text, letters, words, labels, captions, watermark, signature, icons, markers, banners, UI, compass, scale bar, grid, political border lines, flat top-down satellite photo, photorealistic aerial photograph, modern buildings, skyscrapers, cropped island, island touching the frame edge, tiny island in a huge empty ocean, neon colours, oversaturated, lens flare, people, ships, dragons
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

*Creative choices, not canon:* mountains, snow and ash tones in the north; red-brown canyon and steppe terrain in the west; the colossal scale of the World Tree; the aurora over Aurora Mountain; the number of small islands.
