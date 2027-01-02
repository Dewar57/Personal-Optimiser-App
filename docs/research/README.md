# Research: apps, MacroFactor, Stronger by Science, literature

Date: 2026-12-17. Plan: `docs/plans/2026-12-17-market-research.md`.
Roadmap built from it: `docs/roadmap.md`.

Input: Kuba's list *Performance Tracker*. It names about 35 apps, 13
MacroFactor pages, 13 Stronger by Science pages, the journals SBS monitors
and about 540 study links from the SBS studies archive. The research was
split into seven parts, then combined into the summaries below.

## Files

| File | Part | What is in it |
| --- | --- | --- |
| `apps/strength-loggers.md` | A1 | Hevy, Strong, Boostcamp, Liftoff, Rep Up, SmartGym, JeFit, Gym Rat, Caliber, Motra, LifeApp, Hevy Dashboard (open source); feature table vs our M3c logger |
| `apps/bodyweight-and-climbing.md` | A2 | Calisteniapp, Thenx, Fitify, Freeletics, Perform; Redpoint, TopLogger, Boulderama; what timed sets need; whether climbing fits our pillars |
| `apps/nutrition-and-recipes.md` | A3 | MyFitnessPal, Kalorické Tabulky, FÉR potravina, Eat This Much, Samsung Food, Supercook, Tasty, My Tefal; food data licences, barcode scanning on iPhone, recipe import |
| `apps/recovery-sleep-health.md` | A4 | AutoSleep, AutoWake, Athlytic, Bevel, HeartWatch, Balance, BodyState, Livity, Don't Die (+ Apple Vitals as reference); what their scores are; honest variants; Apple Health types for the XML import |
| `macrofactor.md` | B | Third review 2026-12-31 (the other 69 articles and 25 product posts, 40 in full: energy, food, habits, supplements as facts, with claims of a second site added 2027-01-02, about 60 studies to check); second review 2026-12-31 (282 help articles, food and training; two drawings in `macrofactor/`); first review: all 13 pages; ~115 articles grouped; their expenditure method vs our `legacy-ewma-v0` with 14 ideas for M6; coaching, food logging, Workouts app, UI language; 29 cited studies (not yet verified) |
| `stronger-by-science.md` | C | Second review 2027-01-01 (61 articles, 29 in full: programming, recovery, nutrition, cardio, material for the technique notes, about 50 studies to check); first review: all 13 pages; rules vs our registers; master lists → primary studies to verify; gaps in our registers |
| `websites-2027-01.md` | — | 2027-01-02: a supplement site (60 chapters, 21 in full) and the Westside Barbell blog (31 articles, 5 in full): how the supplement pages are built, ideas for 1.1, about 60 studies to check; ExRx not read, its muscle questions prepared for a local session |
| `apps-2027-01.md` | — | 2027-01-02: the apps in Train Libre's comparison table. Alpha Progression, Strong, Train Libre's food part, YAZIO, Lifesum, Noom, Cal AI, openGym, LibreFit and FitNotes, with ideas for M3e, food and 1.1; Cronometer, Fitbod, MyFitnessPal, Boostcamp, Caliber, Lose It! and Fud AI not read, their questions prepared for a local session. Also the other repositories of Train Libre's developer |
| `literature/journals.md` | D | The 138 journal entries grouped by field with a quality tier; three PubMed queries for a monthly scan |
| `literature/study-triage.md` | D | The 141 relevant studies of the 497 (A 38, B 103) by app area, design and relevance; abstracts read for 21 of the A list |
| `literature/excluded-studies.md` | D | The other 356 studies with the reason they were excluded (not relevant, or out of scope by the spec) |
| `recipe-import.md` | — | 2026-12-19: recipe import from a link or pasted text, Samsung Food and My Tefal for reference, what Cook4Me support can mean |
| `apps/autosleep.md` | — | 2026-12-21: AutoSleep's metrics and features from its help pages, Apple Watch sleep literature (leads), the CSV export format, AutoSleep CSV against the Apple Health export, and how to get the history in |
| `apps/hevy-community.md` | — | 2026-12-19: five r/Hevy posts Kuba pasted (measurement goals, days since a routine, Liftmap, warm-up rest), Hevy's Apple Watch screens, and Kuba's ideas (watch app, one app or several, logging guide, calendar) |
| `coaching/ben-galper-programs.md` | — | 2026-12-19: structure of Ben Galper's grip and pull-up programs (no tables copied) and what the logger needs to run them |
| `sources-to-review.md` | — | 2026-12-23: Kuba's list of open-source projects and food data sources, with his micronutrient notes; 2027-01-02: three websites and a book, two of them reviewed, his early TDEE page, books and papers that would help |
| `repo-search.md` | — | 2026-12-23: quick check of about 45 open-source projects and open databases, licences, first answers for M3g, proposed picks for the in-depth review |
| `repos/body-and-logging.md` | — | 2026-12-23: in-depth review 1: SparkyFitness and the measurements in wger, with 25 ideas and proposed changes to the M3g plan |
| `repos/food-data.md` | — | 2026-12-23: in-depth review 2: FoodYou, the food databases BLS 4.0 (Germany), FCDB (Denmark), AUSNUT and OpenNutrition: units, unknown values, vitamins and minerals, linking a product to a generic food, 22 ideas |
| `repos/food-databases.md` | — | 2026-12-24: review 2b: thirteen national food databases for vitamins and minerals (version, licence, gaps, origin of values), 50 foods compared, Kuba's usual ones included, whether USDA fits Europe, a ranking and proposed changes to `d-11` |
| `repos/strength.md` | — | 2026-12-24: in-depth review 3: Liftosaur, MyFit, wger and OpenExerciseDB: programs, set types, progression rules, exercise data |
| `repos/sleep-and-import.md` | — | 2026-12-24: in-depth review 4: openhealth, FreeReps and the sleep part of Train Libre: large Apple Health exports, duplicates, split nights, naps and time zones, 24 ideas |
| `repos/energy-and-body-clock.md` | — | 2026-12-24: in-depth review 5: Train Libre's adaptive TDEE and page design, and Arcascope's circadian: the weekly Kalman filter with its backtest, "more data needed" and "how is this computed", the published body-clock models and why they need light we do not have, 38 ideas |
| `repos/climbing-grades.md` | — | 2026-12-24: in-depth review 6: sandbag: which climbing grade scales it has, why its conversions cannot be trusted, five grade tables compared, gym colours, the older Czech sandstone scale, 12 ideas |
| `repos/supplements-and-caffeine.md` | — | 2026-12-25: review 7 (missed reviews, part 1): Train Libre's supplements, SparkyFitness's caffeine curve and HalfLife, for M3g and M4 |
| `repos/food-logging.md` | — | 2026-12-25: review 8 (part 2): food logging in wger, NutriTrace, macrotrackr, waistline and Energize, for the food follow-ups and 1.2 |
| `repos/strength-2.md` | — | 2026-12-25: review 9 (part 3): Train Libre's progression, SparkyFitness's plates and double progression, LiftTrace's program weeks and importers, 34 ideas, and what M3e's storage step has to keep |
| `repos/sync.md` | — | 2026-12-25: review 10 (part 4): sync in wger (PowerSync), LiftLog, FoodYou 4 and LiftTrace against D28; seven gaps in our own sync, all tested, 18 ideas, and what M3g, `d-5`/`d-6` and M3e need first |
| `repos/climbing-sessions.md` | — | 2026-12-25: review 11 (part 5): climbs, sessions, projects and cycles in boardsesh and climbing_notebook against M3f; the planned model holds with four corrections, what is lost if not stored from the first climb, 30 ideas, M3f in two parts, and four additions to M3e's storage step |
| `repos/recipes.md` | — | 2026-12-25: review 12 (part 6): recipes, week plan, shopping list and import in CookTrace, Mealie, Tandoor and recipe-scrapers against 1.2; what today's recipe record lacks, what is lost if not stored early, 40 ideas, 1.2 in two parts, and four fields for the storage step of `d-5` and `d-6` |
| `repo-merge.md` | — | 2026-12-24: the reviews merged: contradictions with the spec and roadmap, the list for the evidence run, dropped ideas, where the plan is too complicated. The kept ideas are in `feature-matrix.md` |
| `screens/README.md` | — | 2026-12-23: digest of Kuba's screenshots, watch photos and data exports, 22 notes; summary, questions, and `screens/ideas.md` with the place of every idea |
| `notes/kuba-notes.md` | — | 2026-12-23: Kuba's own notes on programs, training and diet: 100 claims with a verdict, the programs as structure, new studies (abstracts) |
| `notes/performance-tracker.md` | — | 2026-12-23: check that every app, link and idea of the *Performance Tracker* list was covered |
| `feature-matrix.md` | E | One row per capability: who does it, our state, fit with the spec, where it goes |
| `ui-patterns.md` | E | UI and interaction patterns worth adopting, and the honest variants of market scores |

## Method and limits

- **Sources.**
  - macrofactor.com, strongerbyscience.com, PubMed, Crossref and raw GitHub files were read directly.
  - In the first pass (2026-12-17) most app websites, the App Store, Reddit and Google could not be reached, so those apps were described from web-search results (store listings, help centres, reviews, press).
  - On 2026-12-18 the official sites were allowed and a verification pass checked the claims the roadmap depends on against them. Corrections are marked in the files, for example: the Hevy deload rule is not on Hevy's own pages, Freeletics rates per exercise rather than per session, Boulderama is a spray-wall app, and TopLogger has no user export. Reddit was allowed on 2026-12-19, but Reddit itself refuses this environment; Kuba pasted the posts instead (`apps/hevy-community.md`).
  - Store ratings and prices are as found on those dates. The WHOOP acquisition of Motra and the app's shutdown dates are confirmed on motra.com.
- **No copying (D25).** Products are described in our own words; no text, screenshots, data or branding are copied.
- **Evidence (D26).**
  - MacroFactor and SBS are secondary sources: anything taken from them is `low` until traced to a primary study and verified.
  - Study entries marked "abstract" were checked on PubMed or Crossref. Everything else is "title only, not verified".
  - No evidence level in `docs/evidence/` was changed by this research. The proposed register updates are listed in `docs/roadmap.md` (Evidence track).
- **App identities.** Kuba confirmed the ambiguous names on 2026-12-18 and the sections were rewritten from the official sites: Balance is the meditation app (The Mind Company), BodyState, Livity, Motra and LifeApp are the apps he linked, Boulderama is a Czech spray-wall app (boulderama.cz), and Perform was a discontinued running app that matched music tempo to cadence (not identified further). Rep Up is still uncertain.

## Ten findings that matter most

1. **The market sells scores; we sell baselines.**
   - Readiness, recovery %, strain, strength scores and ranks are everywhere, and none of the apps reviewed publishes a validation.
   - The useful inputs (overnight HRV, sleeping HR, sleep duration, e1RM) can be shown on their own against Kuba's own baseline. That is our differentiator, not a gap (`ui-patterns.md` §3).
2. **MacroFactor's expenditure method is ours, done more carefully.** Their published version history maps onto our known issues (spec §6). M6 should begin with their evaluation method: a backtest of 30-day prediction error and stability.
3. **Missing and half-logged intake is the largest real-world TDEE error.** Use logged days only, hold the estimate when fewer than 4 of 7 days are logged, and flag likely partial days for confirmation.
4. **Food data quality is the top complaint in every food tracker.**
   - Every food and log entry should carry a source and quality from day one of M3d.
   - Data we may use: own foods, USDA FDC (CC0) and Open Food Facts (ODbL). Kalorické Tabulky and FÉR are proprietary. NutriDatabáze may be used by its registered user but not passed on, so it is a local import of Kuba's own download (2026-12-19).
5. **Barcode scanning on iPhone needs a WebAssembly decoder.** Safari has no usable `BarcodeDetector`. This is a dependency decision.
6. **Food logging speed comes from repetition:** repeat or copy meal and day, plus recents. Search matters less. Timestamped entries also give the circadian engine its meal times.
7. **The logger's remaining gaps are small and cheap:** timed holds, body weight as load (from our own weight trend, which no competitor has), plate and warm-up calculators, metric chips, PR tiers.
8. **1.1 progression rules now have located primary studies:** Plotkin, Chaves, Coleman, Bell, Zhang, Hickmott, plus ferrari and kassiano 2026. Rest (mohan-2026) and failure (vasconcelos, pang) findings support our current defaults.
9. **Protein:** SBS now argues for about 2.0 g/kg (or more), the top of our 1.6–2.0 range. The primary studies need reading before any change.
10. **The SBS journal list misses sleep, chronobiology and energy-balance journals,** which M4 and M6 depend on. `literature/journals.md` adds a query for them.

## Open questions

The consolidated list of owner decisions is at the end of
`docs/roadmap.md`. Each source file also ends with its own open questions.
