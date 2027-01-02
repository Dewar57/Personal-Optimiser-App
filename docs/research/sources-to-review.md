# Sources to review: open-source and self-hosted projects, food data

Noted 2026-12-23 from Kuba's list. A **quick check** of them, with the
projects found by the search, is in `repo-search.md`. None has had its in-depth
review yet. Listing a source approves nothing.

Access was checked on 2026-12-23 by requesting the address only. "Opens"
means the server answered; the content was not read, and a page may still
turn out to need JavaScript or a login.

## Links

| # | Link | Note | Access from the cloud session | Reviewed |
| --- | --- | --- | --- | --- |
| 1 | https://github.com/yuhonas/free-exercise-db | — | Page blocked, code readable | quick check |
| 2 | https://github.com/wger-project/wger | — | Page blocked, code readable | quick check |
| 3 | https://github.com/TraceApps/nutritrace | — | Page blocked, code readable | quick check |
| 4 | https://github.com/davidhealey/waistline | — | Page blocked, code readable | quick check |
| 5 | https://github.com/CodeWithCJ/SparkyFitness | — | Page blocked, code readable | quick check |
| 6 | https://github.com/traceapps/cooktrace | — | Page blocked, code readable | quick check |
| 7 | https://github.com/traceapps/lifttrace | — | Page blocked, code readable | quick check |
| 8 | https://github.com/maksimowiczm/FoodYou | — | Page blocked, code readable | quick check |
| 9 | https://macrotrackr.com/compare/macrofactor | — | Opens | quick check |
| 10 | https://wiki.openfoodfacts.org/Nutrition_tracking | — | Opens | blocked for bots |
| 11 | https://17-fit.app/cs | — | Opens | quick check |
| 12 | https://cz.openfoodfacts.org/ | Czech barcodes | Opens | already used in the app |
| 13 | https://world.openfoodfacts.org/data | Data exports | Opens | quick check |
| 14 | https://www.opennutrition.app/download | Pre-merged dataset | Opens | quick check |
| 15 | https://www.foodvisor.io/en/ | — | Opens | page needs JavaScript |
| 16 | https://fdc.nal.usda.gov/download-datasets | Foundation + SR Legacy | Opens | already used in the app |
| 17 | https://codeberg.org/epinez/Energize | — | Opens (429 at first) | quick check |
| 18 | https://f-droid.org/en/packages/org.secuso.privacyfriendlyfoodtracker/ | — | Opens | quick check |
| 19 | https://github.com/arogan178/macrotrackr | The source of #9 | Page blocked, code readable | quick check |
| 20 | https://swagliftapp.cz/ | — | Opens | quick check |

The GitHub pages are blocked in the cloud session, but public repositories can
be copied read-only with `git clone`, so the code can be read. Issues cannot.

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

## Websites and a book, noted 2027-01-02

From Kuba. **Reviewed 2027-01-02: rows 21 and 23,** result in [`websites-2027-01.md`](websites-2027-01.md). **Waiting: rows 22 and 24,** for the local session on Kuba's computer after the app review (roadmap, line 21).
Before reading, check each site's `robots.txt` and terms. If a site does not want AI programs, ask Kuba first, in the options window, for all such sites at once (his answer of 2027-01-01).

| # | Source | What it is for | What to watch |
| --- | --- | --- | --- |
| 21 | https://the-other-side-of-the-supplement.xerxesw.chatgpt.site/ | Supplements (`x-6`, decision 61) | Reviewed. The author is named, profession and method are not stated. No advice to take a supplement (D16); every claim is `low` until its study is read |
| 22 | https://exrx.net/ | Exercise library: muscles per exercise, names, variations (`b-25`, `e-23`, `e-32`) | Waiting: the site does not let programs in. Kuba opens the pages himself; the list and the questions are prepared. Ideas and checks only, no texts, pictures or data (D25) |
| 23 | https://www.westside-barbell.com/blogs/the-blog | Strength methods, special exercises, conditioning (1.1) | Reviewed, 31 picked articles. Coaches' experience from powerlifting, and a shop |
| 24 | Thomas Kurz, *Science of Sports Training: How to Plan and Control Training for Peak Performance*, 2nd ed., Stadion, 2001 | Planning of a season, several sports side by side (M3f, M3r, 1.1) | A book of 2001, so older than most studies in our register. Waiting: the file is too large for GitHub, so it is read on Kuba's computer. Notes go to the private library |

## An early TDEE page of Kuba's, looked at 2027-01-02

A single web page from about mid-2026, in pounds: weight and kcal per day, a smoothed trend, and a TDEE from the last 7 entries. Both files Kuba sent are the same. **Nothing to take over.** The app has every part of it in a better form:

- It has the faults listed in spec §6: missing kcal are filled with a median (and with 2000 at the start), and it counts entries instead of days.
- Its smoothing makes the TDEE read too low at the start of a cut. Tested with an invented person (true TDEE 2500, eats 2000, no noise): 2165 kcal on day 8, 2340 on day 15, 2463 on day 29. The same fault was found in the old engine and led to `tdee-regression-v2` (D38).
- What was right from the start: blank kcal allowed, the trend above the single weight, and "need n more days" instead of a number. All three are in the app.

## Books and papers that would help

Asked by Kuba on 2027-01-02. **No book is the last word on all our areas.** A book is a secondary source (D26): it gives an overview and leads, and the level comes from the studies. Editions checked on the web on 2027-01-02.

| Order | What | For | Note |
| --- | --- | --- | --- |
| 1 | **Full texts of the papers our rules rest on.** About 97 entries of the registers say *Read: abstract* | Everything | Worth more than any book. Many are free and can be read without Kuba. Not free in Europe PMC, so a PDF from Kuba would help: pelland-2026 (weekly sets), robinson-2024 (effort), halperin-2022 (RIR), Bosquet 2013 (breaks), Kubo 2019 (squat) |
| 2 | Schoenfeld, *Science and Development of Muscle Hypertrophy*, 3rd ed., Human Kinetics, copyright 2027 (release announced for 2026-10-23) | Training, 1.1 | The best single book on muscle growth; every claim has its study. Take the 3rd edition, not the 2nd |
| 3 | Burke, Deakin, Minehan, *Clinical Sports Nutrition*, 6th ed., McGraw-Hill, 2021 | Food, M6, supplements | The standard work on sports nutrition |
| 4 | Haff, Triplett (eds.), *Essentials of Strength Training and Conditioning*, 5th ed., Human Kinetics, 2026 | Technique notes, tests, planning | Wide and solid, less deep than 2 |
| 5 | Helms, Morgan, Valdez, *The Muscle and Strength Pyramids* (Training, Nutrition), 2nd ed., 2019 | 1.1, M6 | Practical and honest about evidence; overlaps with what we have read |
| Later | One book each for climbing (before M3f part 2) and running (before M3r) | M3f, M3r | Chosen with their reading passes |
