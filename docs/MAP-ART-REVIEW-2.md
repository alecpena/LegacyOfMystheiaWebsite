# Review of the second AI map image

**Verdict:** yes, this is the one. It is much closer than the first image, and it is good enough to use as the map artwork. The coastline now follows the guide to within a few percent, so only light tracing is needed.

Overlay: [`map-mockup/art-review-overlay-2.png`](map-mockup/art-review-overlay-2.png). Red is the guide silhouette. Green is the island edge I detected in your image. The green speckles inside the island are only my edge detector tripping on dark terrain, not a problem in the art.

## What improved since the first image

| Item | First image | This image |
|---|---|---|
| Coastline | Island 8–10% too wide, shifted left | Within roughly 10–20 px of the guide at 670 px wide (2–3%) almost everywhere. The outer boxes agree: x 28–634 vs 32–636, y 33–798 vs 34–788 |
| Forbidden Lands | Islands became formless clouds | A distinct cloud mass with a readable edge, and all seven northern islands are present and in the right places |
| Ominous North | Dark mountains | Dark mountains with red fissures (reads as chasm scars) and wisps of cloud |
| West bulge | Ran to the frame edge | Now inside the frame and matching the guide closely |
| Pristine East | World Tree, jungle | Same, with the World Tree and a waterfall clearer |
| Corners | Cloud vignette | Same, and it frames the island well |

## What matches the brief

- **Size:** 1132 × 1389 (0.815:1), the site's proportions. It can be used as is or scaled to 1340 × 1644.
- **Forbidden Lands:** the northern third and islands under storm cloud with a violet glow.
- **Unforgiving West:** red-brown canyon highlands with a clear lake.
- **Pristine East:** jungle, rivers and the World Tree.
- **Flourishing South:** farmland, harbours, and the aurora mountain, now clearly in the south.
- **Central Lands:** rivers converging at the crossroads in the middle.
- **Clean image:** no text, icons or borders.

## Remaining differences

- **South coast** sits about 20 px lower than the guide, and the **south-east bay** is deeper. The region shapes will follow the art, not the guide.
- **Camera angle** is still closer to top-down than the Runeterra map, which is more tilted. Mountains do show relief.
- **Cities and roads** are barely visible. This is fine for the site, since labels are added on top.

## Next step

I trace the coastline and the six region shapes over this image, then put it in as the map artwork (steps in [`MAP.md`](MAP.md)).

- **Forbidden Lands:** its coast follows the cloud edge, which is now readable.
- **Regions:** the biome changes mark natural borders, and the Central Lands stays the overlap where the four meet.
- **Result:** clicking and highlighting stay aligned with the art.

Nothing more is needed from you unless you want a different camera tilt, in which case regenerate before I trace.
