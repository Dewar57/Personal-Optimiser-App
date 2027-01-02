# Repository search: candidates and quick check

Date: 2026-12-23. Steps 2 and 3 of `docs/plans/2026-12-23-repo-search.md`.
Questions (A1, B2 …) are the ones in that plan. **This is a quick check, not
a review:** nothing here approves a feature, a dependency or a data source.

**How it was checked.** Web search per area, then shallow copies of 45 public
GitHub repositories. *Depth* says what was read: **C** = README, licence and
some code or docs; **R** = README and licence only. Projects not
on GitHub were read as web pages. Issues (user complaints) cannot be read this
way; that part of the plan needs another route in step 5. Our own words (D25);
constants from other people's code are leads, not evidence (D26).

## What matters most

1. **Two projects overlap with ours more than all others: Train Libre and
   SparkyFitness.** Both combine food, training, weight, sleep and an adaptive
   TDEE, and both explain missing data to the user.
2. **OpenNutrition should not be a data source.** Its own About page says
   language models fill gaps in the nutrient values, and that attribution of
   values is incomplete. We could not tell which values are real (rule 3).
   Its everyday foods do name references, and those are useful (2026-12-24).
3. **The German BLS 4.0 is the better find for micronutrients** (B1, B2):
   7,140 foods, 138 components, free since December 2025, and every value says
   where it comes from (analysed, calculated, literature …). Two projects
   that use it state CC BY 4.0; the licence text itself still has to be read.
4. **Training data: no list is good enough for the muscle mapping.** OpenExerciseDB
   looked best (1,018 exercises, wrist flexors and extensors apart, CC BY-SA 4.0),
   but language models assigned all its muscles and nobody is named as reviewer
   (corrected 2026-12-24, `repos/strength.md`). It helps as a checklist of names.
5. **Sleep rules exist as open code:** Train Libre joins the parts of a split
   night, FreeReps chooses one source per night. That is our problem with
   the 78 split nights (`h-1`), but neither solves it fully. Train Libre does
   **not** compute a sleep regularity index: the function is there and unused
   (corrected 2026-12-24, `repos/sleep-and-import.md`).
6. **No open climbing logbook is worth copying, and no grade table either.**
   sandbag (MIT) names no source for its main tables and turns grades it cannot
   read into the easiest one (corrected 2026-12-24, `repos/climbing-grades.md`).
   Logbook and grade lists stay our own design, from the Redpoint notes.
7. **One project does backtest its TDEE** (corrected 2026-12-24,
   `repos/energy-and-body-clock.md`): Train Libre simulates a world with a known
   true maintenance and weight and scores its estimate week by week in its test
   suite. What no project does is backtest against real data, score a prediction
   of the coming weeks, or check whether the range it shows covers the truth as
   often as it claims. Our M6 plan is stricter only on those three points; the
   harness itself is worth copying.

## Licences: what we may do

Our repository is public and has no licence file.

| Licence | Code | Projects |
| --- | --- | --- |
| MIT, Apache 2.0, Unlicense | May be reused with the notice | openhealth, Flexify, medTimer, circadian, sandbag, FreeReps, recipe-scrapers, ingredient-parser, climbing_notebook, boardsesh, plees-tracker, apple-health-ingester |
| GPL-3.0, AGPL-3.0 | **Ideas only.** Copied code would put our app under the same licence | Train Libre, wger, Trace apps, Liftosaur, LiftLog, MyFit, macrotrackr, FoodYou, waistline, OpenNutriTracker, openScale, openGym, Lyftr, LibreFit, Endurain, Dreeve, OpenAthlete, Mealie, Tandoor (plus Commons Clause), and others |
| Own, non-commercial | **Ideas only** | SparkyFitness (calls itself source-available, not open source) |
| Proprietary | **Nothing to reuse** | mindful-coffee (its repository holds only documents) |

Data has its own licence, separate from the code (table *Open data*).

## Candidates

*Conflicts* are with the spec or the AGENTS rules.

### Whole-app projects

| Project | Licence | Last commit | Stack | What it has that we lack | Conflicts | Depth |
| --- | --- | --- | --- | --- | --- | --- |
| [Train Libre](https://github.com/rfivesix/train-libre) | GPL-3.0 | 2026-12-21 | Flutter, offline first | Weekly Kalman filter for TDEE with a range, history of its own noise, and a "prediction only" week when data is missing; joined split nights, spread of mid-sleep (not a regularity index); progression rules in plain words; supplement stack with weekdays; every method documented with its limits | Sleep score, recovery model, 7700 kcal/kg fixed | C |
| [SparkyFitness](https://github.com/CodeWithCJ/SparkyFitness) | non-commercial | 2026-12-23 | TypeScript, PostgreSQL | TDEE with the states *learning, adaptive, held, fading, fallback*; day marks *complete*, *none* and *partial* per food, drinks, medication and supplements; caffeine curve and "last coffee" time; plate inventory; double progression | Scores, blood alcohol, cycle module, AI | C |
| [FreeReps](https://github.com/meltforce/freereps) | MIT | 2026-12-22 | Go server, iOS app | Apple Health, Hevy and Alpha Progression in one store; source priority against duplicates, one source per night; a public log of its import mistakes; free iOS app with a Shortcuts action; correlations with a time lag; usual-range band | Oura scores shown; needs PostgreSQL with TimescaleDB | C |

### Food and nutrition (B)

| Project | Licence | Last commit | What to look at | Depth |
| --- | --- | --- | --- | --- |
| [FoodYou](https://github.com/maksimowiczm/FoodYou) | GPL-3.0 | 2026-06-27 | Nutrient value type *complete* / *incomplete*: a sum with one unknown stays marked incomplete, and incomplete foods are listed (B1, `d-7`). Uses the Swiss database | C |
| [OpenNutriTracker](https://github.com/simonoppowa/OpenNutriTracker) | GPL-3.0 | 2026-11-09 | Screen with every source cited; ten micronutrients with optional reference bars; AI may name food but never supply numbers (useful for the D35 spike) | R |
| [NutriTrace](https://github.com/TraceApps/nutritrace) | AGPL-3.0 | 2026-10-11 | Importers for MyFitnessPal, Cronometer, Lose It, Waistline; data-quality signals for OFF and USDA; TDEE by regression over 35 days | C |
| [macrotrackr](https://github.com/arogan178/macrotrackr) | AGPL-3.0 | 2026-12-17 | Small readable TDEE: 21 days, needs 14 complete days and 3 weigh-ins, otherwise says what is missing (`t-3`); targets change only when accepted (`n-4`). It is the source of macrotrackr.com | C |
| [waistline](https://github.com/davidhealey/waistline) | GPL-3.0 | 2026-10-21 | Older, simple; links a CIQUAL food list | R |
| [LibreLog](https://github.com/longestmt/librelog) | GPL-3.0 | 2026-10-22 | Building one meal from search, scans and saved foods without losing the draft (`d-1`) | R |
| [Energize](https://codeberg.org/epinez/Energize) | not read | not read | Macros and micronutrients, several databases | page only |
| [Privacy Friendly Food Tracker](https://f-droid.org/en/packages/org.secuso.privacyfriendlyfoodtracker/) | GPL-3.0+ | 2025-07 (release) | Basic calorie log, nothing we lack | page only |

### Strength (C)

| Project | Licence | Last commit | What to look at | Depth |
| --- | --- | --- | --- | --- |
| [Liftosaur](https://github.com/astashov/liftosaur) | AGPL-3.0 | 2026-12-22 | The richest program model: a text language for sets, ranges, RPE, AMRAP, drop and myo-rep sets, weeks and progression rules. A PWA in TypeScript. Its docs hold a hands-on test of progression in 22 apps (by the maker of one of them) | C |
| [MyFit](https://github.com/WhyAsh5114/MyFit) | AGPL-3.0 | 2026-12-23 | Set types that match our list `e-1`, `e-5`: top set with back-offs, drop, down, myo-reps, myo-rep match | C |
| [LiftTrace](https://github.com/TraceApps/lifttrace) | AGPL-3.0 | 2026-10-16 | Program weeks that advance by sessions or by calendar, and repeating a week (`e-3`); importers for Hevy, Strong, FitNotes, Jefit | C |
| [wger](https://github.com/wger-project/wger) | AGPL-3.0 | 2026-12-22 | Exercise and measurement model, many contributors | C |
| [LiftLog](https://github.com/LiamMorrow/LiftLog) | AGPL-3.0 | 2026-12-01 | Overload rules; stored data with stepwise migrations | R |
| [Flexify](https://github.com/brandonp2412/Flexify) | MIT | 2026-12-23 | Simple offline logger | R |
| [openGym](https://github.com/DuarteSantos8/openGym) | AGPL-3.0 | 2026-12-13 | Body map per session; moving a session to another day | R |
| [Lyftr](https://github.com/Cawlumm/lyftr), [LibreFit](https://github.com/LibreFitOrg/LibreFit), [GymRoutines](https://github.com/noahjutz/GymRoutines) | AGPL, GPL, GPL | 2026-12, 2026-12, 2023-08 | Nothing we lack at this depth | R |

### Body, supplements, caffeine, sleep, body clock (A, D)

| Project | Licence | Last commit | What to look at | Depth |
| --- | --- | --- | --- | --- |
| [circadian](https://github.com/Arcascope/circadian) | MIT | 2025-09-12 | Published body-clock models (Forger 1999, Hannay 2019, Jewett 1999, St Hilaire 2007, Skeldon 2023), an unfinished sleep model, phase and circular-time tools. **Corrected 2026-12-24** (`repos/energy-and-body-clock.md`): every model needs lux per timestep, which D20 rules out for us; its sample data cannot serve as fixtures (all-zero wake column, dates stripped, a person's actigraphy); and it has no caffeine model. The circular-time helpers are the reusable part | C |
| [openhealth](https://github.com/jonnonz1/openhealth) | MIT | 2026-07-10 | Apple Health export read in the browser as a stream, in TypeScript (D1). Uses the packages `saxes` and `fflate`; we need neither (measured, `repos/sleep-and-import.md`). It cuts nights at 06:00 and reads clock times with the wrong offset: do not copy its rules | C |
| [medTimer](https://github.com/Futsch1/medTimer) | MIT | 2026-12-22 | Dose events have states such as *taken* and *skipped* (`g-3`) | C |
| [openScale](https://github.com/oliexdev/openScale) | GPL-3.0 | 2026-12-23 | Body metrics and Bluetooth scales, for when Kuba buys one | R |
| [apple-health-ingester](https://github.com/irvinlim/apple-health-ingester) | MIT | 2026-10-18 | Receives data from the paid part of the *Health Auto Export* app: a fallback if the Shortcuts spike fails | R |
| [HalfLife](https://github.com/FPuzeras/HalfLife) | AGPL-3.0 | 2026-04-16 | Caffeine with an absorption phase and drinking time | R |
| [mindful-coffee](https://github.com/aloth/mindful-coffee), [plees-tracker](https://github.com/vmiklos/plees-tracker) | proprietary, MIT | 2026-12 | Little for us | R |

### Climbing and running (F)

| Project | Licence | Last commit | What to look at | Depth |
| --- | --- | --- | --- | --- |
| [sandbag](https://github.com/OpenBeta/sandbag) | MIT | 2026-10-05 | TypeScript grade tables for Font, V, French, UIAA, YDS, Saxon and more (`f-1`). **Corrected 2026-12-24** (`repos/climbing-grades.md`): ideas only. The tables name no source, common spellings such as Font `6A` or `5+` give the easiest grade, and no conversion says that it is rough | C |
| [boardsesh](https://github.com/boardsesh/boardsesh) | Apache 2.0 | 2026-12-24 | Sessions started by hand or worked out from climbs close in time (`f-2`); for LED boards | C |
| [climbing_notebook](https://github.com/diericx/climbing_notebook) | Apache 2.0 | 2026-12-13 | Weekly cycles chained into programs; notes per project | R |
| [OpenAthlete](https://github.com/openathleteorg/openathlete) | AGPL-3.0 | 2026-12-23 | Training load from heart rate, critical power, zones | C |
| [Dreeve](https://github.com/dreeveapp/dreeve) | AGPL-3.0 | 2026-12-23 | Successor of *Statistics for Strava*; reads Apple Health; time per intensity | R |
| [Endurain](https://github.com/endurain-project/endurain) | AGPL-3.0 | 2026-12-23 | General activity log with GPX, TCX and FIT files | R |

Fitness, fatigue and "form" numbers in these apps fall under rule 6.

### Recipes (G3)

| Project | Licence | Last commit | What to look at | Depth |
| --- | --- | --- | --- | --- |
| [recipe-scrapers](https://github.com/hhursev/recipe-scrapers) | MIT | 2026-12-07 | Reads recipes from links; supports albert.cz and the Slovak kuchynalidla.sk among others. Python, so it could run on the Pi | C |
| [CookTrace](https://github.com/TraceApps/cooktrace) | AGPL-3.0 | 2026-10-22 | Cook mode, pantry, shopping list by aisle | R |
| [Mealie](https://github.com/mealie-recipes/mealie), [Tandoor](https://github.com/TandoorRecipes/recipes) | AGPL-3.0; Tandoor adds Commons Clause | 2026-12-23 | Planner and shopping list | R |
| [ingredient-parser](https://github.com/strangetom/ingredient-parser) | MIT | 2026-12-19 | English only, so no help with Czech recipes | C |

Also copied and set aside: OpenHealthSuite/diary (basic food diary),
statistics-for-strava (moved to Dreeve). **Could not be opened:** Ascently (a
climbing log; its page shows an empty repository) and tdeetracker (Kalman TDEE;
not reachable on GitHub).

## Open data

| Data | Licence | Size | Verdict |
| --- | --- | --- | --- |
| [BLS 4.0](https://blsdb.de/bls), Germany | CC BY 4.0, **confirmed** on the [download page](https://blsdb.de/download) (`repos/food-data.md`; [DOI](https://doi.org/10.25826/Data20251217-134202-0)) | 7,140 foods, 138 components | **Best candidate for `d-11`.** Foods close to Czech ones, origin given per value. Unlike NutriDatabáze it may be bundled, but it needs cleaning first (errata, incomplete totals) |
| [Swiss database](https://naehrwertdaten.ch/en/) 7.1 | Free with the source named; an older legal page asks for permission to reproduce | 1,246 foods | Reserve |
| [CIQUAL](https://ciqual.anses.fr/) 2025, France | Open data; licence of the 2025 version not read | 3,484 foods | Reserve |
| [Danish database](https://fcdb.fooddata.dk/search) 6.1 (before: Frida) | [CC BY 4.0](https://doi.org/10.11583/DTU.32312844) | Not counted | **Strong candidate for `d-11`** next to BLS: a reference for every value, with iodine and selenium; some values are old (`repos/food-data.md`) |
| [AUSNUT 2023](https://www.foodstandards.gov.au/science-data/food-nutrient-databases/ausnut), Australia | CC BY 4.0 (website) | 3,741 foods, 58 nutrients | Cross-check at most: half are recipes, no gaps shown |
| [OpenNutrition](https://www.opennutrition.app/about) 2025.1 | ODbL | 326,759 foods, 96 % packaged US products | **Use its references, not its numbers:** 64 % of the everyday foods name their databases, but a model mixes them and fills gaps |
| USDA FDC, Open Food Facts, NutriDatabáze | — | — | Already in the app |
| [OpenExerciseDB](https://github.com/rfivesix/OpenExerciseDB) | CC BY-SA 4.0 | 1,018 active exercises, 59 muscle values in use | **Not for the muscle mapping:** assigned by language models, not reviewed (`repos/strength.md`, C4). A checklist of names for `e-23`. Share-alike |
| [free-exercise-db](https://github.com/yuhonas/free-exercise-db) | Text public domain; **pictures unclear** | 897 exercises, 17 muscles | Names and instructions only. 25 forearm exercises, but one value for the whole forearm |
| [exercemus](https://github.com/exercemus/exercises), [exercises.json](https://github.com/wrkout/exercises.json) | Mixed; public domain | 872; not counted | Older relatives of the two above |
| [sandbag](https://github.com/OpenBeta/sandbag) grade tables | MIT, no share-alike | 108 rows each for boulders and routes, 17 KB | **Leave out:** no source for the main columns; the rough range Kuba wants gets its own table with named sources (`repos/climbing-grades.md`) |
| [flutter_body_highlighter](https://github.com/rfivesix/flutter_body_highlighter), added 2027-01-02 | MIT | Front and back, 21 areas | **Base of the body map, decided** (`e-20`, decision 76); lats, side delts and the split forearm are drawn by us (`apps-2027-01.md`) |
| [OpenSupplementDB](https://github.com/rfivesix/OpenSupplementDB) | CC BY 4.0 | 40 substances | **Leave out:** text written by AI and not reviewed; efficacy claims are out of scope (D16) |

## First answers for M3g (A)

From the data models read so far; to be confirmed in step 5.

- **A1 Measurements.** SparkyFitness stores one waist, neck and hip value, and
  own categories for the rest. wger has free categories; each value keeps its
  source, an outside id that must be unique per source, and the unit it was
  typed in. Neither has left and right or two readings. Our plan is more
  exact, and nothing seen speaks against it.
- **A2 Supplements.** Our snapshot of name, dose and unit is also what
  SparkyFitness does. Two things are missing in our plan: a *skipped* state
  (medTimer; `g-3`), and a mark "none today", which SparkyFitness keeps per
  day for food, drinks, medication and supplements. **Worth deciding before
  Dexie v12.** The same mark would cover "nothing eaten" (`d-12`).
- **A3 Alcohol.** Grams per drink with a time, flagged when estimated, as we
  plan. The blood-alcohol curve is not for us.
- **A4 Inbox.** Use an outside id per source against duplicates (wger); file
  a night under the day it ends (FreeReps, as in D34); keep all sources and
  choose one by priority when reading (FreeReps). Answered in
  `repos/body-and-logging.md` and `repos/sleep-and-import.md`.

## How the open trackers estimate TDEE (E1, read in the code 2026-12-23)

All use: mean intake − weight change per day × kcal per kg. Constants are the
projects' own choices, not evidence (D26).

| Project | Window | Weight trend | kcal/kg | Needs | Missing data |
| --- | --- | --- | --- | --- | --- |
| Ours, `legacy-ewma-v0` | last 7 records | EWMA 0.1 | 7700 | 8 records | missing intake imputed (spec §6.1) |
| macrotrackr, `shared/expenditure.ts` | 21 days | EWMA 0.1 per day, first against last | 7700 | 14 complete days, 3 weigh-ins, 14-day span | day skipped; says what is missing |
| NutriTrace, `server/lib/adaptive-tdee.js` | 35 days | linear fit | 7700 | 21 days with intake and weight | weight interpolated, days without food skipped |
| SparkyFitness, `utils/adaptiveTdeeStability.ts` | 28 days, then a 28-day mean | linear fit; intake weighted to match it | 6000 | 14 food days, 2 weigh-ins 14 days apart | held 14 days, then fades to a formula in 7; capped at ±500 kcal from the formula |
| Train Libre, `documentation/features/bayesian_tdee_estimator.md` | 14 calendar days, ending the day before the check-in weekday, once a week | EWMA 0.35, then a line over the real day offsets | 7700 | a weight trend and one day with a positive intake | Kalman filter: prediction only, the range (±1 posterior SD) grows. Days marked incomplete in the diary are left out before the average (read in the code 2026-12-24, `repos/energy-and-body-clock.md`) |

- OpenNutriTracker, wger and waistline use a formula only.
- NutriTrace fits over the index of the valid days, not the calendar, so gaps
  seem to make the weight change look faster. Compare spec §6.5.
- SparkyFitness gives a reason for 6000 (water and glycogen in short windows).
  A question for the evidence run; do not adopt it before that.
- No backtest was found in these four at this depth. **Corrected 2026-12-24:**
  Train Libre has one in its tests, against a simulated truth
  (`repos/energy-and-body-clock.md`).
- Idea for `ewma-v1`: linear fit over 21–28 calendar days, no imputed intake, a
  range that grows without data, and a visible "held" state; backtest against
  the current method.

## Commercial apps worth a look

New ones that the digest did not cover, from their own pages:

| App | Why | Limits |
| --- | --- | --- |
| [Cronometer](https://cronometer.com/features/index.html) | Up to 95 nutrients: the reference for showing micronutrients | The page does not say how gaps are shown |
| [Alpha Progression](https://alphaprogression.com/en) | Weight and rep suggestions, RIR, deloads, gym profiles, plate calculator, free CSV export | Cites no sources on its page |
| [Crimpd](https://www.crimpd.com/) | Climbing training with a hangboard timer, one-sided sets, workload; free base level | Not a logbook first |
| [Timeshifter](https://www.timeshifter.com/the-science) | Shows how to give light and caffeine advice by the clock, for M4 | Jet lag and shift work; no sources on the page read |
| [17 Fit](https://17-fit.app/cs) | In Czech: 24 vitamins and minerals, kitchen scale, import from MyFitnessPal and Yazio | Calorie need "by formula for now", no source |
| [SwagLift](https://swagliftapp.cz/) | Czech training app with joint angles from video, plan import from text | **Starts on 11 January 2027**; claims without sources |

Foodvisor's page and MH Physique's page could not be read from here. RP
Hypertrophy is covered in the Liftosaur comparison.

## Proposed picks for the in-depth review (step 4, Kuba decides)

| # | Project | For | Questions |
| --- | --- | --- | --- |
| 1 | SparkyFitness | M3g first, then food and M6 | A1–A4, B4, E1, E2 |
| 2 | Train Libre | M3h, M4, M6 | D2, E1, C3, G2 |
| 3 | wger with OpenExerciseDB | M3g, M3e | A1, C1, C4 |
| 4 | Liftosaur (with the set types of MyFit) | M3e | C1, C2, C3, C5 |
| 5 | FoodYou and BLS 4.0 | food follow-ups | B1, B2, B3 |
| 6 | openhealth and FreeReps | M3h, inbox | A4, D1 |
| 7 | circadian | M4 | D3 |
| 8 | sandbag | M3f | F1 |

Recommended order: 1 and the measurement part of 3 first, because M3g waits
for them. Then 5, 4, 6, 2, 7, 8. Running (F3) and recipes (G3) wait until
their milestones are near.

## Not answered yet

- B3 (branded product linked to a generic food), F2 (climb model), F3 (runs)
  and G1 (sync conflicts) need the in-depth step.
- User complaints: not read for any project.
- Nothing left on food data. (CIQUAL 2025 is CC BY 4.0: `repos/food-databases.md`. BLS 4.0
  and B3: answered in `repos/food-data.md`.)
- The Open Food Facts wiki page *Nutrition tracking* blocks automated reading.
  Kuba could paste its list of apps.
