# Sources to review: open-source and self-hosted projects, food data

Noted 2026-12-23 from Kuba's list. **Nothing here has been reviewed yet.**
Each source gets its own in-depth pass later: what it offers us, its licence,
and what would fit the spec. Listing a source approves nothing.

Access was checked on 2026-12-23 by requesting the address only. "Opens"
means the server answered; the content was not read, and a page may still
turn out to need JavaScript or a login.

## Links

| # | Link | Note | Access from the cloud session | Reviewed |
| --- | --- | --- | --- | --- |
| 1 | https://github.com/yuhonas/free-exercise-db | — | Blocked (403) | no |
| 2 | https://github.com/wger-project/wger | — | Blocked (403) | no |
| 3 | https://github.com/TraceApps/nutritrace | — | Blocked (403) | no |
| 4 | https://github.com/davidhealey/waistline | — | Blocked (403) | no |
| 5 | https://github.com/CodeWithCJ/SparkyFitness | — | Blocked (403) | no |
| 6 | https://github.com/traceapps/cooktrace | — | Blocked (403) | no |
| 7 | https://github.com/traceapps/lifttrace | — | Blocked (403) | no |
| 8 | https://github.com/maksimowiczm/FoodYou | — | Blocked (403) | no |
| 9 | https://macrotrackr.com/compare/macrofactor | — | Opens | no |
| 10 | https://wiki.openfoodfacts.org/Nutrition_tracking | — | Opens | no |
| 11 | https://17-fit.app/cs | — | Opens | no |
| 12 | https://cz.openfoodfacts.org/ | Czech barcodes | Opens | no |
| 13 | https://world.openfoodfacts.org/data | Data exports | Opens | no |
| 14 | https://www.opennutrition.app/download | Pre-merged dataset | Opens | no |
| 15 | https://www.foodvisor.io/en/ | — | Opens | no |
| 16 | https://fdc.nal.usda.gov/download-datasets | Foundation + SR Legacy | Opens | no |
| 17 | https://codeberg.org/epinez/Energize | — | Refused (429, too many requests) | no |
| 18 | https://f-droid.org/en/packages/org.secuso.privacyfriendlyfoodtracker/ | — | Opens | no |
| 19 | https://github.com/arogan178/macrotrackr | Maybe the source of #9 (same name, not checked) | Blocked (403) | no |
| 20 | https://swagliftapp.cz/ | — | Opens | no |

The GitHub links are blocked because the session's GitHub access covers only
this repository. To review one, attach it to the session first.

## Order of work (Kuba, 2026-12-23)

1. The digest of Kuba's screenshots, exports and notes: done, PR #77
   (`screens/README.md`).
2. The search for more GitHub repositories with similar goals (nutrition,
   weightlifting, training, sleep and the other areas of this project), added
   to the list above.
3. An evidence run on the ideas that matter, then building and testing them.

How the search is done: `docs/plans/2026-12-23-repo-search.md`.

## Micronutrient notes (pasted by Kuba, not verified)

Recorded as given. Figures, licences and claims about MacroFactor need
checking against the sources before anything is built on them.

**Tips**

- Normalize units on ingest: Open Food Facts gives some minerals in grams
  (`sodium_100g`), USDA in mg or mcg. Convert to one canonical unit per 100 g.
- Tell `0` (verified zero) from `null` (not on the label) in the UI, or
  packaged Czech foods make vitamin intake look too low.
- Use EFSA Dietary Reference Values (PRIs/AIs) by age and sex as targets, not
  US RDAs.

**Datasets**

| Dataset | Role | Micronutrients | Licence and format |
| --- | --- | --- | --- |
| USDA FoodData Central (Foundation + SR Legacy) | Whole foods and raw ingredients | Full profile (~60–150 nutrients) | CC0; JSON/CSV, ~12 MB zipped |
| Open Food Facts (API or Czech subset) | Packaged EU/Czech barcodes | Sparse: macros and salt; ~95 % of Czech entries without vitamins and minerals | ODbL; REST API or Parquet/JSONL dump |
| OpenNutrition | Pre-merged baseline (USDA, FRIDA, AUSNUT, branded) | High on generic and merged foods | ODbL; one download |

**Idea:** EU labels require only energy, macros and salt, so pair branded
products with lab-analysed generic foods, as MacroFactor is said to do.

## Where this meets what we already have

- USDA FoodData Central, Open Food Facts barcode lookup and the NutriDatabáze
  import are already decided and in the app (spec D32,
  `docs/plans/2026-12-18-m3d.md`); licences are in
  `apps/nutrition-and-recipes.md`. New for food data: OpenNutrition.
- `null` for missing values is already the rule (AGENTS.md rule 3).
- The tips mention a SQLite `nutrients` table; our store is Dexie (D3).
- Foods hold no vitamins, and no minerals beyond salt, today, and the spec
  and roadmap do not plan them. Adding them needs Kuba's decision, a schema
  version and EFSA entries in the evidence register.
