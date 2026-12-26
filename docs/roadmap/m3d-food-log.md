# M3d — Food log (D32, done 2026-12-22)

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

Done. What comes next for food is in `roadmap/food-follow-ups.md`.

Spec: D25, D31, D32, §7 M3d. Kuba's answers are in the plan's §11. Research inputs:

- **Data model**
  - Every food and log entry carries `source` (`label`, `fdc`, `off`, `own`, `estimate`) and a quality; a day total inherits its weakest entry (rule 3). NR
  - Nutrients are copied into each log entry and food edits are versioned, so fixing a food never rewrites past intake. NR
  - Recipes carry a cooked yield weight for batch cooking. NR
  - Each entry carries a time and a meal, grouped by meal, so first and last meal times reach the circadian engine without a separate input (decided 2026-12-19). MF
- **Speed**
  - Recents and favourites per meal and per time of day.
  - Repeat last meal, copy meal, copy day, free quick-add. NR, MF
  - Czech search that ignores missing diacritics ("rohlik" finds "rohlík"), offline. NR
  - Acceptance test: four scripted tasks with a tap budget (search with a non-default amount, re-log a known food, barcode, quick-add). MF
- **Food data** (decided 2026-12-19, D32)
  - Own foods typed from the label (`measured`).
  - A bundled generic subset of USDA FoodData Central (CC0) with Czech names.
  - Optional online Open Food Facts lookup by barcode, cached locally with ODbL attribution (`assumed` until checked). Checked 2026-12-18: about 22,400 products tagged for Czechia, about 76 % with nutrition facts but thin per brand and with entry errors; barcode lookups work from the browser (CORS open, 15 reads/min); anonymous search is often refused, so lookup by barcode only. An "Add to Open Food Facts" link covers missing products.
  - Kalorické Tabulky, MyFitnessPal and FÉR databases: not used or scraped. User entries are licensed to the company and the compiled database is protected by the EU database right (see `research/apps/nutrition-and-recipes.md`). Kuba's own diary can come out through a GDPR data request.
  - NutriDatabáze (ÚZEI, 1,136 Czech foods with Czech and English names): its terms let the registered user use the export file but not pass it on, so it is a local import of Kuba's own download, never bundled (`research/apps/nutrition-and-recipes.md`, "NutriDatabáze terms"). NR
- **Barcode** (D31; `zxing-wasm` approved 2026-12-19)
  - iOS Safari has no working `BarcodeDetector`.
  - `zxing-wasm` (MIT, about 1 MiB), lazy-loaded and self-hosted for offline use, with manual EAN entry as the fallback; approved as a runtime dependency (rule 10). NR
  - After a scan: ingredients, allergens and traces from Open Food Facts as facts, no scores.
- **Not in M3d:** AI photo logging (needs an outside service, D2); recipe import (proposal in `research/recipe-import.md`: paste first, then links fetched by the Pi server).
