# Landing hero: image generation prompts

Slot: `landingHero` in `src/content/site.json`. Specs: `docs/IMAGE-SPECS.md`.
Keep the original generations in this folder; export the finished WebP/AVIF to `public/art/site/`.

## Shared style notes

- Match the region art in `art-source/regions/`: detailed anime-style illustration with stained-glass leading, crisp linework, luminous colour.
- Darker than the regions: dusk or twilight, not bright daytime. The title, subtitle and button sit over the middle of the image.
- Palette: deep teal-green and near-black shadows, one warm gold glow, cream highlights. This matches the gold button and cream title.
- **No text, letters, logos, banners with writing or watermarks.**

## Desktop: 2880 x 1500 (1.92:1)

```
Wide panoramic establishing shot of a vast fantasy world at dusk, seen from a high vantage point. Layered
receding ridges, forested valleys and rivers fade into atmospheric haze toward the horizon. A single warm
golden moon (or low sun) glows in the lower right third, casting soft rim light over the land. Tiny distant
landmarks along the horizon, too small to read as scenes: a colossal glowing world tree, white stained-glass
spires, a northern citadel silhouette. Dark foreground silhouettes of cliffs and leaves frame the bottom
corners. Drifting golden motes in the air. Anime fantasy illustration with delicate stained-glass leading in
the clouds and sky, rich luminous colour, deep teal-green and near-black shadows with gold highlights. Calm,
low-contrast, softly hazy centre of the frame; darkest at the very top and bottom edges. Cinematic, serene,
a sense of an unexplored world waiting to be discovered. No text, no letters, no watermark, no characters
in the centre.
```

Composition checklist:

- Focal glow in the lower right third, inside the safe area (x 245-2635, y 250-1250).
- Centre (roughly the middle third across, 35-75% down) soft and low-contrast: no bright detail behind the title.
- Top strip (nav bar) and bottom strip (scroll cue, dark fade) kept quiet and dark.
- Make the art fill the whole canvas; edges can be cropped on laptops.

## Mobile: 1200 x 2600 (6:13), a separate composition, not a crop

```
Tall vertical fantasy landscape at dusk, looking out over a vast world. The upper two thirds are soft,
dark, hazy sky and distant ridges with very low contrast (text will sit over them). A single warm golden moon
glows low on the horizon about 70% of the way down, with a glowing world tree and pale spires in silhouette
beside it. Layered misty valleys and a winding river lead the eye down; dark cliff and foliage silhouettes frame
the bottom corners. Drifting golden motes. Anime fantasy illustration with delicate stained-glass leading in
the clouds, deep teal-green and near-black shadows with gold highlights. Serene, cinematic, the feeling of an
undiscovered world. No text, no letters, no watermark.
```

Composition checklist:

- Focal element 65-80% of the way down, inside the central 85% width and 80% height.
- Upper two thirds soft and low-contrast.

## Export

- Generate at or above the master size, then resize or upscale to exactly 2880 x 1500 and 1200 x 2600.
- Export as WebP or AVIF (sRGB). Desktop under about 400 KB, mobile under about 200 KB.
- Save to `public/art/site/` (for example `landing-hero.webp` and `landing-hero-mobile.webp`) and set `src`, `mobileSrc` and `alt` on `landingHero` in `src/content/site.json`.
- Use the templates in `docs/image-templates/` (`landing-header-desktop-2880x1500.png`, `landing-header-mobile-1200x2600.png`) to check the safe areas.

## Variants to try

- **Single iconic subject:** replace the horizon landmarks with one large subject, such as the world tree or a lone citadel. More dramatic, but favours one region.
- **Night sky with a figure:** a small cloaked figure at the bottom right looking over the land. Keep the figure out of the centre text area.
