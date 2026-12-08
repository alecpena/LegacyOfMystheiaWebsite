# V2 UI plan

V2 is a cinematic, region-led interface for the World Archive. It is **additive**: V1 (the wiki-style UI at `/`) stays exactly as it is, and V2 lives under `/v2`. The landing page (`/v2`) is built. This plan covers the rest, starting with the regions.

## 1. Principles

1. **V1 untouched.** Every V2 page has a "Classic layout" link to the same entry in V1. V2 can become the default later (phase E), with V1 kept under `/classic`.
2. **Content is data.** V2 pages are templates that read the existing articles (summary, infobox, sections, relationships). No copy is retyped in V2 code. If canon changes, V2 changes.
3. **Same public/private rules.** V2 reads the same build-time-filtered dataset. Anything not shipped is skipped, never shown as a dead card. Pages degrade gracefully when only a few entries are published.
4. **Canon is always visible.** Provisional sections carry a text+icon chip, never colour alone. Spoiler chips apply as in V1.
5. **Art is a slot.** Hero and card art are placeholder SVG/gradients behind one `art` field per entry, so commissioned illustrations can be dropped in without layout changes.
6. **Accessible by construction.** Real buttons and links, `aria-expanded` on toggles, visible focus, reduced-motion support, list alternatives for every visual (map, graph).

7. **Two audiences (decided).** V2 is the **public-facing** experience; V1 (Classic) is the **compendium / bible** and keeps the fuller material, including real-world analogies such as the inspirations behind the Sovereign States. V2 must therefore be able to leave such material out without anyone editing the shared article text (see §6, "audience").

## 2. Page inventory

| Route | Purpose | Template | Reads from | Phase |
|---|---|---|---|---|
| `/v2` | Cinematic landing | built | regions, peoples, forces | ✅ done |
| `/v2/regions` | Region gateway: map + list + comparison table | Regions index | the four regions' infoboxes and facets, Central Lands, Forbidden Lands | ✅ **A built** |
| `/v2/regions/:slug` | One region as a destination | Region page | the region article + everything it links to | ✅ **A built** |
| `/v2/peoples` | Peoples grouped by region, then conditions and bloodlines | Index | region relationships, `peoples-of-mystheia` | ✅ **B built** |
| `/v2/peoples/:slug` | A people | Profile | people article, relationships | ✅ **B built** |
| `/v2/factions` / `:slug` | Identities, orders, organizations | Index + Profile | factions articles | ✅ **B built** |
| `/v2/powers` | Powers and technologies: the three forces, then each discipline | Subject hub | arts articles | ✅ **C built** |
| `/v2/cosmology` | Nether Realm, Chasmics, influence scale | Subject hub (+ reader) | cosmology articles, `steps` blocks | ✅ **C built** |
| `/v2/history` | History | Subject hub (+ reader with the timeline block) | `history-of-mystheia` | ✅ **C built** |
| `/v2/article/:slug` | General reader for every other entry | Reader (the profile layout) | any article | ✅ **C built** |
| `/v2/map` | Layered, pannable map (regions, concentrations, influence) | Map | `map/schematic.json` + relationships | D |
| `/v2/search`, `/v2/browse` | Search results and a filterable list in V2 styling | Lists | existing search index (public audience) | ✅ **C built** |
| `/v2/*` 404 | Not found | Simple | — | ✅ |

## 3. Shared building blocks

Built once in phase A and reused everywhere:

- **`V2Shell`**: nav (transparent over hero, solid on scroll), search, mobile menu, footer, preview banner. Extracted from the landing page.
- **`EntryHero`**: tone gradient + art slot, breadcrumb, eyebrow, title, lede, canon chip, action buttons.
- **`FactStrip`**: the overlapping bar of facts, from the infobox (5 on desktop, 2-column grid on phones).
- **`SectionTabs`**: sticky in-page nav with scroll-spy (the same logic as V1's table of contents).
- **`EntryCard` / `CardGrid`**: with canon chip.
- **`MiniMap`**: the schematic with one region highlighted, plus an "Open map" link.
- **`Constellation`**: a relationship graph with a list alternative for screen readers and phones.
- **`CompareTable`**: scrollable table with a coloured row marker.
- **`RegionStrip`**: "keep exploring" cards with previous/next.

## 4. The region page (phase A)

### Section order and where each section's data comes from

| Section | Reads from | Notes |
|---|---|---|
| Hero | title, summary, canon, type; identity from infobox | Buttons: Open on the map, Classic layout |
| Fact strip | the region's infobox rows | Whatever rows exist; none are invented |
| Overview | the region article's Overview section | Plus "Tendencies" (strengths and flaws) from Mystheia's *Regional virtues and flaws* entry |
| Mini map | map data | Hidden if the map isn't in the build |
| Peoples | `inhabited_by` relationships | Card per people: role (predominant / minority), summary, canon |
| States / places | articles linked as `part_of` / `located_in` or listed in `relatedEntryIds` | South: the Sovereign States and Diamach Republic. Other regions: only what exists |
| Powers & craft | the Ambrosia concentration row and the regional Latticecraft row | Craft row is provisional and says so |
| Connections | all `relationships` | Constellation, with list fallback |
| Other regions | the other region articles | Previous/next |

Sections with no data are **omitted**, never padded. A region with little content gets a shorter page and the existing "short entry" notice.

### Thin-content reality check

| Region | Material today | Page shape |
|---|---|---|
| South | peoples, 7 states, republic, concentration, craft, identity | Full page (the mockup) |
| West | Kalaia (clans), Arohani, Freefolks, Orichalloy, concentration, craft | Near-full |
| East | Xoyari, Porceelies, Verdants, Ardenglades, concentration, craft | Near-full |
| North | Voracins, Wargrams, Imperials, Requiemzirkel, concentration, craft | Near-full |
| Central Lands | one overview entry, cultural-blending link | Short (notice shown) |
| Forbidden Lands | one overview entry | Short (notice shown) |

### Per-region variation (from the existing tone tokens)

South gold + sun and mountains; West copper + dunes; East green + World Tree; North violet + peaks; Central teal; Forbidden mist-grey. Art is swappable per region.

## 5. Content work this depends on

These are editorial, not engineering, and they gate what V2 can honestly show:

1. **Author-side wording.** The South overview still contains "Final state names remain open…". V2 must not display it, and the V1 validator already blocks publishing it. A rewrite pass is needed on ~25 flagged passages.
2. **Real-world analogies (decided: Classic only).** The Sovereign States entry pairs each state with a real kingdom ("Venice & Genoa", …). V1 keeps these; V2 omits them. This needs a way to mark such text as Classic-only (see §6, "audience") rather than deleting it.
3. **Craft tradition and tendencies are extracted from tables/entries today.** If you want them editable, add optional structured fields (see §6) instead of parsing prose.
4. **Region taglines.** The landing page uses each region's summary. A one-line tagline per region would read better; I would draft them from established text for approval.
5. **Art.** Region heroes, peoples portraits and the map need commissioned or chosen artwork. Everything works with placeholders until then.

## 6. Optional data additions (small, backward compatible)

Only if you want V2-specific control. Without them V2 uses `src/v2/config.ts` and the existing fields:

```json
"presentation": { "tone": "south", "heroArt": "/art/south.webp", "tagline": "…" },
"facets": [{ "id": "latticecraft-tradition", "label": "Latticecraft tradition", "value": "Inscribed", "canonStatus": "provisional" }]
```

The validator would check `tone` against the known set and require alt text for any art.

**`audience` (recommended, follows from the V1/V2 decision).** An optional marker on a section, block or list item, so one source can serve both UIs:

```json
{ "type": "paragraph", "text": "…(Venice & Genoa)…", "audience": "classic" }
```

Values: omitted/`all` (both UIs), `classic` (V1 only). V2 filters out `classic` content at render time. For the Sovereign States list, the real-world parentheticals would be split from the descriptions so V2 shows "Bellacorte: coastal, the strongest navy" and V1 shows the full text. The leak test would be extended so `classic` content never appears in V2 output.

## 7. Art specifications

No artwork exists yet, so everything uses placeholders. These are the recommended master sizes, derived from the layouts in the mockups. Deliver masters at 2x the largest display size; the build can produce smaller sizes later.

| Use | Display (desktop) | Ratio | Master size | Notes |
|---|---|---|---|---|
| Landing header | full width × up to 900 | 1.92:1 | **2880 × 1500** | Slot: `landingHero` in `src/content/site.json`. |
| Page header (region, people, faction, entry) | full width × 610 | 3:1 | **2880 × 960** | Cropped per screen; safe area and the screen-by-screen table are in `docs/IMAGE-SPECS.md`. Bottom quarter stays quiet. |
| Mobile headers | 390 × 660 (page), 390 × 844 (landing) | 3:5 / 6:13 | **1200 × 2000** / **1200 × 2600** | Art-directed crops, not automatic crops of the desktop image. |
| Region cards (landing) | 190–450 × 520 | 4:5 portrait | 1200 × 1500 | The same image is shown very narrow and wide: keep the subject in the **centre 40%** horizontally. |
| Peoples cards | ~320 × 170 | 16:9 | 1280 × 720 | Bottom fades to the card colour; keep faces/subject in the upper 60%. |
| Region page people cards | ~200 × 230 | 4:5 portrait | 1200 × 1500 | Can reuse the portrait master from the profile. |
| People / faction **profile portrait** | ~480 × 600 | 4:5 portrait | 1200 × 1500 | |
| Article hero (V1 `heroImage`, V2 reader) | 1120 × ~270–630 | 16:9 | 1600 × 900 | |
| Gallery images | 3-up grid | 3:2 | 1500 × 1000 | Each needs alt text and an optional caption. |
| Social share image (Open Graph) | 1200 × 630 | 1.91:1 | 1200 × 630 | One per region and one default. |
| World map artwork | pan/zoom viewport | 1:1 | 4096 × 4096 | Needs the canonical map and approved coordinates; to be tiled later if file size demands it. |

Rules for all art:

- **No text baked into images.** Titles, labels and fact strips are live text (accessibility, translation, contrast).
- **Alt text is required** (the validator already enforces it for image blocks; it would extend to hero/card art).
- **Format and weight:** AVIF or WebP with a JPEG fallback, sRGB. Targets: desktop hero ≤ 400 KB, mobile hero ≤ 200 KB, cards ≤ 120 KB. Provide 1x and 2x widths for `srcset`.
- **Overlays:** the UI adds dark gradients under text, so leave the lower third quiet rather than relying on the image for contrast.
- **Tone:** each region keeps its colour identity (South gold, West copper, East green, North violet, Central teal, Forbidden mist-grey) so the art and the interface tint agree.
- **Placeholders stay valid:** if an image is missing, the gradient + SVG fallback renders as today.

## 8. Phasing

| Phase | Deliverable | Exit criteria |
|---|---|---|
| **A: Regions** ✅ | Shared blocks, `/v2/regions`, `/v2/regions/:slug` for all six, plus `audience`, `presentation`, `facets` | Works with 0, 1 and all articles published; no dead cards; phone-width OK; leak test extended to V2 data |
| B: Profiles ✅ | Peoples and factions indexes + profile template (also the base for the general reader) | Reuses A's blocks; relationship-driven |
| C: Reader ✅ | `/v2/article/:slug` reader, subject hubs, search and browse in V2 style | Every entry reachable in V2 |
| D: Visual hubs | Layered V2 map, cosmology scale, timeline | Map has a list view; graph/timeline have text alternatives |
| E: Cutover | V2 at `/`, V1 at `/classic`, redirects, SEO/social cards | Both UIs tested; no broken links |

## 9. Quality bar for every phase

- Scripted browser run on desktop and phone-width: interactions, anchors, keyboard, no horizontal scroll, no console errors.
- The existing 28 tests plus new tests that V2 pages never render unpublished entries.
- Regression run of the whole V1 suite (V1 must not change).
- Accessibility: keyboard-only pass, focus order, reduced motion. A screen-reader pass and an automated audit remain open items from V1.
- Preview and public builds both checked.

## 10. Phase A: what was built

- Shared V2 frame (`V2Shell`) and blocks (`EntryHero`, `FactStrip`, `SectionTabs`, `MiniMap`, `Constellation`, `RegionStrip`) in `src/v2/`; the landing page now uses the same shell.
- Routes: `/v2/regions`, `/v2/regions/:slug` (six regions), and a V2 not-found page for any other `/v2/*`.
- Content fields added: `presentation` (tone, placeholder art, tagline, real hero art), `facets` (strengths, flaws and Latticecraft tradition on the four regions), and `{{classic|…}}` inline spans for Classic-only text. The real-world analogies and a few author notes are now tagged this way; V1 shows them, V2 hides them (including in V2 search).
- Validation covers the new fields; a test asserts that none of the real-world analogy terms are visible in the public view of any article, and that the Classic view still has them.
- Links from V2 to entries that have no V2 page yet (peoples, factions, arts) open the Classic (V1) article.

**Honest limits**

- `audience` is a presentation filter, not a security boundary: V1 and V2 ship in one bundle, so Classic-only text is still present in the JavaScript. It is fine for editorial choices like the analogies; it must never be used for unpublished or secret material (that is what `publicationStatus` is for).
- `npm run import:compendium -- --force` would overwrite hand edits such as `presentation`, `facets` and `{{classic|…}}` spans. It is a one-time seeding tool.
- Region taglines are not written yet, so heroes show the entry summary.

## 11. Profile layout and image slots

Profile pages use three columns on wide screens (about 1500px and up): a sticky **On this page** list on the left, the text in
the middle, and an **image column** on the right (portrait 4:5, gallery 3:2, plus a guide panel). Below about 1500px the
side list folds back into the tab bar and the image column stays on the right; below 900px everything stacks. The image
column always exists: preview builds show labelled slots (what to place, size, field name) so it is clear where artwork
goes, and public builds hide empty slots. Real images replace slots automatically, open in a lightbox, and the portrait also
appears on index cards. Sizes live in one place (`src/v2/imageSlots.ts`) and in `public/art/README.md`.

## 12. V1 is private; the public site is V2 only (decided)

- **V1 (Classic) is the author-facing compendium** and is available only in dev and preview builds. **A public build is V2-only**: `/` redirects
  to `/v2`, every V1 URL shows the V2 not-found page, and the V1 pages are not part of the bundle.
- **Classic-only text is removed from the data** in public builds (not merely hidden), and author notes tagged Classic-only no longer block publishing.
- **No V2 link may lead to V1 in a public build.** Entries without a V2 page yet are shown unlinked (inline links become plain text, cards become
  non-clickable, graph nodes are static, search skips them), and the Map, Browse, "Classic layout" and "See all results" links are hidden.
- **Consequence for the roadmap:** a public site is only fully navigable once every entry has a V2 page. Phase C (a general reader for the
  arts, cosmology and history entries, the Powers hub, and search and browse in V2) and phase D (the V2 map) are now the gate to launch.
- **Region pages use the same three-column layout** as profiles (sticky "On this page" with the mini map on the left, all sections in the centre,
  image column on the right with a region-specific portrait hint).

## 13. Phase B: what was built

- `/v2/peoples` (grouped by the region that names each people, with predominant/minority roles, then two groups no region owns: "Exceptional beings" (Exalted, Draconoblesse), "Beings from another world" (Chasmics, Theraxi, Musteri) and "Afflictions" (Wights, the Infected, the Cursed), configured in `BEYOND_GROUPS`) and `/v2/factions` (regional identities, groups and orders, organizations), each with a "go deeper" link to the Classic overview.
- A shared profile page for every people and faction (`/v2/peoples/:slug`, `/v2/factions/:slug`): hero, fact strip, tabs, **every section of the article** in the V2 style (with Provisional chips), home-region cards, a connections graph and a "keep exploring" strip. This is the template the general reader (phase C) will reuse.
- `ProseBlocks` renders all block types in the V2 dark style, `PeopleCard` / `EntryCard` are shared, and V2 links now go to V2 profiles wherever one exists (landing, region pages, search).
- `presentation` (tone and placeholder art) added to the ten peoples and ten factions.
- **Author-side wording is now Classic-only.** The 19 remaining "is open", version-note and Naming Bible passages were tagged `{{classic|…}}`: V1 shows them, V2 hides them. A test fails if any author-side wording is visible in V2's view of any article.
- Draft region taglines are in `docs/V2-TAGLINES.md`, awaiting approval (not applied).

## 14. Phase C: what was built

- **General reader** (`/v2/article/:slug`) for every entry without a dedicated page: the arts, cosmology, history, the world overviews and the
  overview entries. It uses the same three-column layout, image column and lightbox as profiles (the shared `EntryView`). Regions, peoples and
  factions are redirected to their own pages so each entry has one address.
- **Subject hubs:** `/v2/powers` (the three forces, then the disciplines), `/v2/cosmology`, `/v2/history`; the regions index gains "More about the world".
- **Search and browse in V2:** `/v2/search?q=` (highlighted matches; never matches Classic-only text) and `/v2/browse` (filter by keyword, subject, type and canon
  status, kept in the URL). The header search now finds every entry and links to the V2 pages.
- **Four new tones** (Ambrosia blue, Nectar crimson, Ichor violet, Nether) and two placeholder scenes (orbs, rift) for the arts and cosmology entries;
  `presentation` added to the remaining 25 articles.
- **Header images:** the correct master sizes (2880 × 960 page header, 2880 × 1500 landing header, with mobile masters), the screen-by-screen crop
  numbers and template images are in `docs/IMAGE-SPECS.md` and `docs/image-templates/`. The landing header gained a slot (`landingHero` in `src/content/site.json`),
  and preview builds show a note with the size in each empty header.
- **Result:** with every article published, a public build crawls to **59 V2 pages** with no link leaving V2, no dead link, and no Classic-only text.
- **Still to come at the time:** the V2 map (phase D), built afterwards (see §15).

## 15. Phase D: what was built

- **`/v2/map`:** the Great Britain-shaped schematic (north = Forbidden Lands, lower half = the four regions around the Central Lands), selectable by mouse, touch or keyboard,
  with a detail panel, a shareable `?region=` link, **layers** (Regions, Names, Borders), a **list view**, and numbered pins on phones. Map is in the public navigation.
- **Map shape update:** the outline was redrawn from the author's sketch (extra landmass N-E, E, W and S, islands off the north coast, overlapping territories meeting in the Central Lands); shapes can now be smooth paths. The generator is `docs/map-mockup/build_map.py`.
- **One renderer** (`src/v2/WorldMap.tsx`) now draws the map page, the regions index and the region pages' mini maps; map data is `src/content/map/schematic.json`
  (polygon/circle shapes clipped to the land, labels with leader lines, optional `artwork`). Details and the art swap-in steps are in `docs/MAP.md`.
- The map notice states it is a schematic, not canonical. Regions whose article is not published are dropped from the shipped data (leak-tested).
- **Editorial catch:** "roughly the size of Great Britain" in the Mystheia entry was a real-world analogy that had not been tagged, so it appeared in V2. It is now `{{classic|…}}`
  (V1 keeps it); a new advisory lint flags real-world size comparisons, and infobox rows left empty by the strip are dropped.

## 16. Decisions

**Settled**

- V2 is the public interface; **V1 (Classic) is private** (author-facing compendium, dev and preview builds only). See §12.
- V2 omits real-world analogies and author notes; V1 keeps them as `{{classic|…}}` text, which public builds strip from the data.
- No artwork yet: pages have an always-present image column and a header-image note in preview builds; the sizes, safe areas and templates
  are in `docs/IMAGE-SPECS.md`.
- The six region taglines are approved and applied.
- Phases A (regions), B (peoples and factions) and C (general reader, subject hubs, search and browse) are built.

- Phase D (the map) is built on the placeholder silhouette.
- The Forbidden Lands summary now follows the Compendium wording (closest to the Ominous North, origin of the Porceelies).
- An **editorial pass** (spoiler judgement, analogy and author-note tagging for new text, choosing what to publish) happens **before launch**. There is no launch date yet.
- No map art or coordinates exist yet. The map is based on Great Britain, so a **mockup** is kept in `docs/map-mockup/` (`mystheia-map-mockup.svg`, a PNG preview and the generator `build_map.py`): the Forbidden Lands fill the northern half; the lower half holds the Ominous North, the Unforgiving West, the Pristine East and the Flourishing South around the Central Lands. It is a hand-simplified silhouette and labelled "not a canonical map". Canon note: the Compendium calls the whole island Mystheia and says the story centres on its lower half, with the Forbidden Lands as a notable territory, so the northern/southern labels are a layout choice, not a lore statement.

**Remaining phases**

1. **Map art (when available):** swap in the approved outline, region shapes and artwork (`docs/MAP.md`).
2. **Launch preparation** (no date set): serve V2 at the site root rather than `/v2`; page titles, descriptions, social cards (1200 × 630), sitemap and robots; an accessibility audit (keyboard, screen reader, contrast); performance and an image pipeline once artwork arrives; hosting, CI and a deploy; optional privacy-friendly analytics.
3. **Editorial pass and publishing:** review each entry, promote with `npm run set-status`, then build publicly.
4. **Artwork:** page and landing headers, portraits and galleries to the sizes in `docs/IMAGE-SPECS.md`.
5. **Deferred content:** Characters, Calamities and Greater Chasmics (no canon yet), a timeline page, and an authoring workflow beyond JSON files.
