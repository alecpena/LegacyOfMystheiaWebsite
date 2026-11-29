# V2 UI plan

V2 is a cinematic, region-led interface for the World Archive. It is **additive**: V1 (the wiki-style UI at `/`) stays exactly as it is, and V2 lives under `/v2`. The landing page (`/v2`) is built. This plan covers the rest, starting with the regions.

## 1. Principles

1. **V1 untouched.** Every V2 page has a "Classic layout" link to the same entry in V1. V2 can become the default later (phase E), with V1 kept under `/classic`.
2. **Content is data.** V2 pages are templates that read the existing articles (summary, infobox, sections, relationships). No copy is retyped in V2 code. If canon changes, V2 changes.
3. **Same public/private rules.** V2 reads the same build-time-filtered dataset. Anything not shipped is skipped, never shown as a dead card. Pages degrade gracefully when only a few entries are published.
4. **Canon is always visible.** Provisional sections carry a text+icon chip, never colour alone. Spoiler chips apply as in V1.
5. **Art is a slot.** Hero and card art are placeholder SVG/gradients behind one `art` field per entry, so commissioned illustrations can be dropped in without layout changes.
6. **Accessible by construction.** Real buttons and links, `aria-expanded` on toggles, visible focus, reduced-motion support, list alternatives for every visual (map, graph).

## 2. Page inventory

| Route | Purpose | Template | Reads from | Phase |
|---|---|---|---|---|
| `/v2` | Cinematic landing | built | regions, peoples, forces | ✅ done |
| `/v2/regions` | Region gateway: map + list + comparison table | **Regions index** (mockup) | the four regions' infoboxes, Central Lands, Forbidden Lands | **A** |
| `/v2/regions/:slug` | One region as a destination | **Region page** (mockup) | the region article + everything it links to | **A** |
| `/v2/peoples` | Peoples grouped by region | Index | peoples articles, `peoples-of-mystheia` table | B |
| `/v2/peoples/:slug` | A people | **Profile** (region template, lighter) | people article, relationships | B |
| `/v2/factions` / `:slug` | Identities, orders, organizations | Index + Profile | factions articles | B |
| `/v2/powers` | Ambrosia / Nectar / Ichor hub | Hub (three-column, per-force hue) | arts articles | C |
| `/v2/cosmology` | Nether Realm, Chasmics, five-stage influence scale as a visual | Hub + Profile | cosmology articles, `steps` blocks | D |
| `/v2/history` | Timeline | Timeline | `history-of-mystheia` timeline block | D |
| `/v2/article/:slug` | **Folio reader** for every other entry | Reader | any article | C |
| `/v2/map` | Layered, pannable map (regions, concentrations, influence) | Map | `map/schematic.json` + relationships | D |
| `/v2/search`, `/v2/browse` | Search results and filterable list in V2 styling | Lists | existing search index | C |
| `/v2/*` 404 | Not found | Simple | — | C |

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
2. **Real-world analogies.** The Sovereign States entry pairs each state with a real kingdom ("Venice & Genoa", …). The mockup omits them. Decide whether the public site shows them.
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

## 7. Phasing

| Phase | Deliverable | Exit criteria |
|---|---|---|
| **A: Regions** | Shared blocks, `/v2/regions`, `/v2/regions/:slug` for all six | Works with 0, 1 and all articles published; no dead cards; phone-width OK; leak test extended to V2 data |
| B: Profiles | Peoples and factions indexes + profile template | Reuses A's blocks; relationship-driven |
| C: Reader | `/v2/article/:slug` folio reader, Powers hub, search/browse/404 in V2 style | Every entry reachable in V2 |
| D: Visual hubs | Layered V2 map, cosmology scale, timeline | Map has a list view; graph/timeline have text alternatives |
| E: Cutover | V2 at `/`, V1 at `/classic`, redirects, SEO/social cards | Both UIs tested; no broken links |

## 8. Quality bar for every phase

- Scripted browser run on desktop and phone-width: interactions, anchors, keyboard, no horizontal scroll, no console errors.
- The existing 28 tests plus new tests that V2 pages never render unpublished entries.
- Regression run of the whole V1 suite (V1 must not change).
- Accessibility: keyboard-only pass, focus order, reduced motion. A screen-reader pass and an automated audit remain open items from V1.
- Preview and public builds both checked.

## 9. Decisions needed

1. Phase A as the next build: region index plus all six region pages?
2. Show real-world analogies for the Sovereign States, or omit?
3. Do you want the optional `presentation` / `facets` fields now, or keep config-based for the moment?
4. Is there artwork, or should I keep placeholders and leave art slots?
5. Should "Classic layout" links stay visible permanently, or only until V2 becomes the default?
