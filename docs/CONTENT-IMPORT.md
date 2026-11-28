# Compendium import

`npm run import:compendium -- <path-to-Compendium.html> [--force] [--dry-run]` generated the seed articles from
*Consolidated Compendium v7.6*. It is a **one-time seeding tool**: after the first run, the JSON files are the source
of truth and are meant to be edited. Re-running refuses to overwrite unless `--force` is passed.

## How it works

1. Evaluates the Compendium's data block (28 sections / 408 entries) with structured stand-ins for its HTML helpers.
2. `scripts/import-map.mjs` maps entries to articles by `section/entry title`. It is the editorial structure:
   which entries become which article, in what order, with which infobox, aliases and relationships.
3. Converts HTML to the archive's inline markup, auto-links the first occurrence of each known term per article,
   and removes author-side commentary (logged in `docs/import-report.md`).
4. Writes every article as `publicationStatus: "review"`.

## What was deliberately left out

- **Part VI (Story & Narrative) and Part VII (Reference/reconciliation/roadmap/glossary):** author-side.
- **Every entry with status `open`:** unresolved questions are not facts.
- **Design/process notes** (project roots, design principles, story seeds, "possible discoveries", templates).
- Technical engineering detail not yet in a seed article (Coupling, Manifestation, Construction & Safety) is listed in the
  report as a candidate for later articles.

`docs/import-report.md` lists, by title only, what was excluded and every sentence the cleaner removed.

## Things only the author can decide

- **Spoilers.** Three sections were flagged `minor` by pattern (deliberate mysteries). No other spoiler judgement was made.
- **Real-world inspiration notes** ("inspired by …", analogies to historical states) are present in the source and in
  several articles; the validator warns about them. Keep them or remove them as an editorial choice.
- **Remaining author-side wording** (about 25 warnings: "is open", version notes, "undecided") must be rewritten
  before those articles can be published.
