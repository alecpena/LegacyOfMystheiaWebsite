# Review of the first AI map image

**Verdict:** very close for a first try. It matches the layout and the content of every region. The coastline is off by a noticeable margin, so the website's region shapes will not line up with it as they are.

I laid the guide silhouette over the image in red to check: [`map-mockup/art-review-overlay.png`](map-mockup/art-review-overlay.png).

## What matches

- **Size:** 1132 × 1389, which is the right proportions (0.815:1) for the site's map. It needs scaling to 1340 × 1644, or it can be used as it is.
- **Layout:** the island structure matches the guide. There is no text, icons or borders.
- **Forbidden Lands:** the northern third and the northern islands are under storm cloud with a violet glow.
- **Ominous North:** dark, snow-capped mountains with red-brown rock sit just under the clouds.
- **Pristine East:** jungle, rivers, waterfalls and a prominent World Tree.
- **Unforgiving West:** red-brown canyon highlands with a clear lake.
- **Flourishing South:** farmland, harbours and a mountain with an aurora.
- **Central Lands:** rivers converge on a crossroads in the middle, and the biomes blend without hard lines.

## What differs

| Item | Difference |
|---|---|
| Coastline | The generator followed the guide loosely. The island is about 8–10% wider and shifted. The west bulge reaches almost to the left edge, about 25 px outside the guide at 670 px wide (about 35 px at the site's map size in places). |
| Forbidden Lands | The northern mass and the islands became clouds, so there is no visible coast there. The coastline would have to be drawn by judgement along the cloud edge. |
| Camera angle | Closer to top-down (about 70°) than the requested 55–60°. Mountains show relief, but there is little sense of distance, unlike the Runeterra map, which is more tilted with a hazier far edge. |
| Aurora Mountain | Sits near the South–Central border rather than clearly inside the South. |
| Ominous North | Its cities and chasm scars are barely visible. |

## Recommended next step

Use this image as the map artwork and **trace the coastline and region shapes over it** (steps in [`MAP.md`](MAP.md)). The biomes already mark natural borders: orange-brown west, jungle east, dark mountains north, farmland south. That keeps clicking and highlighting aligned with the art. It is a few hours of careful tracing.

If a closer match is wanted first, regenerate with a stronger guide setting, or add this to the prompt: "camera tilted about 50 degrees, far edge hazier". Mention the chasm scars again too. The final image still needs tracing either way.

## What I need

- The image file in `public/art/` at its current size or scaled to 1340 × 1644.
- A decision on the Forbidden Lands coast: trace along the cloud edge, or keep the mockup's northern outline.
