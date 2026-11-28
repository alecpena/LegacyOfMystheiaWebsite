# Plan coverage

How the build maps to *World Archive Plan v1.0*. ✅ done · 🟡 partial · ⏳ deliberately deferred.

| Plan | Status | Notes |
|---|---|---|
| §1–2 Vision, audience, scope | ✅ | Reader-facing encyclopedia only; no accounts, comments, or novel reader. |
| §3 Information architecture | 🟡 | World, Peoples, Factions, Arts, History, Cosmology populated. **Characters** and **Stories** are defined but empty (no source canon) and hidden from navigation. History has one overview article. |
| §4 Article shell & templates | 🟡 | One shared shell with typed blocks, infobox, TOC, related, backlinks. Type-specific field *templates* (region, people, faction…) are captured as infobox + sections but not enforced by schema; the plan says to add them after the shared experience is stable (§16.5). |
| §5 Expandable nav, search, routing, links, breadcrumbs, TOC, infobox, related, responsive | ✅ | All ten "required for first release" items. |
| §5 Map | 🟡 | Selectable regions + list alternative + detail panel linking to articles. Marker filters and location previews deferred (no confirmed locations/coordinates). It is a labelled **schematic**, not canon. |
| §5 Timeline | ⏳ | Phase 3. Compendium offers only a provisional ordered outline, shown as a timeline block on *History of Mystheia*. |
| §5 Backlinks, relationship panels, tags/category filters | ✅ / 🟡 | Backlinks, relationship-driven *Connections* panel and Browse filters (subject/type/canon, URL-shareable) built. Tag filtering not exposed yet. |
| §6 Visual system | ✅ | Plan tokens implemented in `tokens.css`; muted/gold *text* tokens were darkened for contrast on parchment. |
| §7 Governance | ✅ | Publication, canon and spoiler fields are separate; enforced at build time; validated; leak-tested. |
| §8 Data model | ✅ | JSON records match the plan's shape, plus section-level canon/spoiler, `featured`, `stub`. Relationship types from the plan are supported. |
| §9 Stack | 🟡 | React + TS + Vite + React Router + Lucide as planned. Styling uses CSS tokens instead of Tailwind (the plan allows either). ASP.NET/MariaDB deferred to Phase 4. |
| §10 Search | ✅ / ⏳ | Client-side over title, aliases, summary, category, tags and body; diacritic-insensitive; keyboard navigable; excerpts; empty-state suggestions. Typo tolerance, synonyms, server search deferred. |
| §11 Accessibility | 🟡 | Landmarks, skip link, focus rings, combobox pattern, reduced motion, canon not by colour alone, table scroll regions, drawer Esc/focus handling. **Not yet done:** screen-reader testing, automated audit (axe), real-device testing. |
| §11 Performance | 🟡 | ~105 kB gzipped JS, ~6 kB CSS, no images yet. Core Web Vitals not measured. |
| §11 QA | ✅ | Schema, link, navigation, placeholder and publish-rule validation; 28 unit/integration tests; scripted browser run over all pages and every internal link. |
| §12 Phases 0–2 | ✅ | |
| §12 Phase 3 | 🟡 | Backlinks, relationship navigation, filters done. Full map, timeline, galleries, improved search pending. |
| §12 Phases 4–5 | ⏳ | Backend, authoring UI, revisions, analytics, SEO/social cards, monitoring. |
| §13 MVP checklist | ✅ | All 13 items are met by the build. The last (no invented facts) depends on author review of imported text. |
| §14 Seed content | 🟡 | Every seed item with source canon exists. Missing for lack of canon: *One or two established characters*. Plan-listed *Calamities* and *Greater Chasmics* are not in Compendium v7.6; *Veyra* was retired for *Ambrosia* (kept as search alias). |
