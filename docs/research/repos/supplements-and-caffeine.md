# Review 7: supplements and caffeine (Train Libre, SparkyFitness, HalfLife)

Date: 2026-12-25. Plan: `docs/plans/2026-12-23-repo-search.md`, *Missed repository
reviews*, part 1. For M3g commits 6, 11 and 11a, and for M4 (§5.3 of the spec).
Research only: no app code, no new dependency, no evidence level changed (D26).

| Project | Commit read | Licence | What we may take |
| --- | --- | --- | --- |
| [Train Libre](https://github.com/rfivesix/train-libre) (supplements, caffeine) | `876cb77`, 2026-12-21 | [GPL-3.0][tl-lic] | Ideas only |
| [SparkyFitness](https://github.com/CodeWithCJ/SparkyFitness) (caffeine card and kinetics) | `8b74db9`, 2026-12-24 | [Own, non-commercial][s-lic] | Ideas only |
| [HalfLife](https://github.com/FPuzeras/HalfLife) (Pebble watch app) | `73ff85f`, 2026-04-16 | [AGPL-3.0][hl-lic] | Ideas only |
| [OpenSupplementDB](https://github.com/rfivesix/OpenSupplementDB) (catalog Train Libre bundles) | `49f04b1`, 2026-12 | [CC BY 4.0 data, MIT code][osdb-lic] | Data reusable with attribution, but see below |

**How sure this is.** Everything below is read in the code at those commits
unless it says *(docs)*. No code was run. Constants are the projects' own
choices: leads, not evidence. *Not checked* at the end lists the gaps.

## What I read and what I did not

**Train Libre** (2 333 files). Main parts: `lib/features/` with 21 feature
folders (workout, diary, supplements, sleep, analytics, statistics, steps,
ai_assistant, depth_scan, health_export, home_widgets, pulse, profile,
settings, sharing, onboarding, exercise_catalog, nutrition_recommendation,
feedback_report, whats_new, app), `lib/data/` (Drift database, schema to v58+),
`lib/core/infrastructure/`, `documentation/features/` (18 files) and
`documentation/user_guide/` (30 files), `test/` (supplement tests).
*Read in code:* `features/supplements/**` (models, schedule, local data source,
catalog, advice, recommendation), `core/infrastructure/caffeine_catalog_resolver.dart`,
the supplement tests, the caffeine line of the drink dialog, the
`supplement_settings_history` queries in the Drift database.
*Read in docs only:* `user_guide/logging_supplements.md`.
*Not read:* workout, sleep, diary UI, analytics, AI assistant, widgets, export,
and everything already covered by reviews 4 and 5
(`repos/sleep-and-import.md`, `repos/energy-and-body-clock.md`).

**SparkyFitness** (9 040 files). Main parts: `SparkyFitnessServer` (API,
services, models, migrations, tests), `SparkyFitnessFrontend` (web),
`SparkyFitnessMobile` (React Native), `SparkyFitnessGarmin`, `SparkyFitnessTag`,
`shared/` (contracts, nutrient maths), `docs/src/features/` (about 50 pages),
`helm`, `docker`, `nix`.
*Read in code:* `shared/src/nutrients/caffeineKinetics.ts`,
`shared/src/medications/{contracts,schedules,adherence}.ts`,
`SparkyFitnessServer/services/caffeineKineticsService.ts`,
`utils/doseInstant.ts`, the two caffeine migrations, the supplement lookup and
Open Food Facts supplement services, the caffeine and supplement tests,
`SparkyFitnessFrontend/src/pages/Diary/CaffeineCard.tsx`,
`SparkyFitnessMobile/src/utils/supplements.ts`.
*Read in docs only:* `docs/src/features/diary/caffeine.md`.
*Not read:* everything review 1 covered (`repos/body-and-logging.md`), and the
cycle, CGM, challenges, coaches, lab, immunization, Garmin and AI parts.

**HalfLife** (31 files, 1 911 lines of source). Main parts: `src/c/modules/`
(caffeine, settings), `src/c/windows/` (main, group, custom), `src/pkjs/`
(phone-side config), `resources/`.
*Read in code:* all of `modules/caffeine.c`, `modules/caffeine.h`,
`modules/settings.c`, and the defaults in `pkjs/config.js`.
*Not read:* the three window files (watch UI only) and `main.c`.

**OpenSupplementDB:** licence files, `README.md` and the repository layout only.
Its catalog records were not read.

## Must anything change in the M3g storage before commit 6?

**No.** The four models in the plan (§2) survive everything these three
projects do, and the one place where Train Libre needed a migration is a
feature our plan deliberately does not have.

| Question | Answer |
| --- | --- |
| Does `Supplement.daily` need a history, as Train Libre's `supplement_settings_history` gives it? | **No.** Train Libre needed it because it shows a plan-versus-taken view and a daily goal per supplement, so a changed plan rewrote the past. Our plan already refuses that view (§4.3: no past day is judged by today's `daily` setting, no streaks, no percentages). The history is the price of a feature we are not building. If that view is ever wanted, the dated-goal pattern of commit 6a does the same job, and the table can be added then |
| Does the entry need a link to a food entry, so a drink and a supplement cannot count the same caffeine twice? | **No, not in storage.** Train Libre links a supplement log to the food or fluid entry that produced it ([`supplement_log.dart`][tl-log]) and still has to warn the user in words not to log the dose twice *(docs)*. A link would not prevent the real case, which is Kuba logging a pre-workout both as a food and as a supplement. What prevents it is a convention and one line of copy (idea 6 below). An optional field can be added later without a schema version, because it is not indexed |
| Is `caffeineMg` on the entry (a snapshot of the dose's caffeine) the right shape? | **Yes.** SparkyFitness arrived at the same answer the hard way: it added a `nutrients_snapshot` to the entry so that later edits to the supplement cannot change past days ([migration][s-supmig]), after first reading the current supplement. We snapshot name, dose, unit and caffeine from the start |
| Do the dose units hold up? | **Yes.** Train Libre's own guide *(docs)* says a serving cannot be converted to a weight, and that old entries keep their unit. Our entry stores its unit, so the same rule falls out. `caffeineMgPerUnit` is the only bridge between a `piece` and a milligram, which is exactly what it is for |

One clarification for **commit 11a**, not a storage change: the caffeine dose a
supplement entry produces should carry the **lower** of the dose quality
(`measured` weighed or counted, `estimated` for a scoop) and the quality of the
label value. Today `caffeineMg` inherits the entry's `quality` alone. A scooped
dose of a labelled powder is `estimated` either way, so this only matters if a
label value is ever marked worse than the dose.

## Summary

1. **Nothing here changes M3g's storage.** The two projects that store more
   than we do store it for features our rules forbid (adherence, scores,
   recommendations).
2. **Our caffeine dose list cannot cross midnight.** `caffeineDoses()` returns
   `{ time: 'HH:mm' | null }` with no date and no zone
   (`src/engines/nutrition/foodMath.ts`). Every one of these three projects
   works on instants, and two of them had to fix bugs that came from not doing
   so. The M4 residual at bedtime needs yesterday evening's doses, so the dose
   type has to grow a date and a zone before `residualCaffeine` is written.
   This is the single most important finding of this part.
3. **"Last coffee by" is a genuinely good idea, and the naive version is
   wrong.** SparkyFitness first computed the cutoff from the whole threshold,
   which made the answer a constant — bedtime minus five hours, the same on a
   dry day as after four coffees. Counting what is already circulating turns it
   into four honest states. Its own comment says so ([`caffeineKinetics.ts`][s-kin]).
4. **An absorption phase exists in open code.** HalfLife models gut-to-blood
   with a second rate constant, so the peak is 30 to 90 minutes after the drink
   instead of at the first sip. It has no citation for any of it ("Citations:
   TBA").
5. **Supplement catalogs are a trap for us.** Train Libre bundles
   OpenSupplementDB, whose own README says the English content is AI-generated
   and not human-reviewed, and builds dosing *recommendations* on top of it
   ([`supplement_recommendation.dart`][tl-reco]). D16 and rule 7 rule both out.

### The three ideas that would help most

| # | Idea | Why it helps |
| --- | --- | --- |
| 1 | **Doses as instants** (date + `HH:mm` + zone), with a 48-hour window | Without it the M4 bedtime residual is wrong on every evening dose, and `c-1`'s half-life preview cannot be drawn |
| 2 | **"Last coffee by" in four states, counting the caffeine already in the body** | Answers the one question Kuba actually asks in the afternoon, and does it without a cutoff rule the register cannot support |
| 3 | **"Back under X mg from HH:mm", solved exactly, and a curve that steps vertically at each dose** | Both are a few lines, and both stop the words and the chart from disagreeing |

### Decided by Kuba, 2026-12-25

| Decision | Goes into |
| --- | --- |
| "Last coffee by" in four states, with the threshold, the assumed dose and the evidence level named on screen (idea 2) | M4, roadmap `c-4` |
| The bedtime threshold becomes a stored setting beside the half-life and the target bedtime — in M4, not in M3g | M4, roadmap `c-5` |
| The six structural ideas (1, 3, 4, 5, 7, 8) are adopted in principle but decided with the M4 plan, not now | M4, roadmap `c-7` |
| The dose-list finding is written down now, so it is not lost between sessions | M4, roadmap `c-6` |
| One dose is logged once, as a food or as a supplement: a convention line and one sentence of copy (idea 6) | M3g commit 11a, roadmap `g-8` |
| Say when the typed dose multiplies the usual dose (idea 10) | M3g commit 11a, roadmap `g-9` |
| A stable code on built-in supplements (idea 9): not wanted | — |
| Everything proposed as *skip* stays out, including the four where the reason was partly my judgement (12, 14, 15, 22) | — |

### Where our current plan looks wrong or too complicated

| Where | Problem | Proposed change |
| --- | --- | --- |
| `caffeineDoses()` (M3d, in `main`) | Day-local `HH:mm`, no date, no zone. Usable for a day total, not for a model that has to look back across midnight | Keep it for the food view; M4 adds a dose type with an instant. One engine, one dose shape (idea 1) |
| Spec §5.3 | `residualCaffeine(doses, halfLifeH, at)` takes one half-life and returns one `Estimate<number>` | Right shape. Add only that the window is bounded (idea 4) and that an untimed dose is left out rather than placed at noon (idea 11) |
| M3g §4.3 | "Caffeine from a supplement becomes a timed dose next to the food log's" | Add the convention that a dose is logged once, as a food or as a supplement, and say it in the library copy (idea 6) |

## Train Libre: supplements and caffeine

A Flutter app with a Drift (SQLite) database, a bundled supplement catalog and
an optional AI assistant.

### What it does well, and why it works

- **A supplement's settings are dated.** `supplement_settings_history` holds
  dose, unit, goal, limit, schedule and visibility with a `created_at`, and the
  day's view joins the newest record on or before that day
  ([`supplement_local_data_source.dart`][tl-ds]). The first edit back-fills a
  record stamped at epoch 0, so everything before the first change reads as "as
  it always was". That is the same shape as our dated goals (M3g §4.5), reached
  independently, and it works because edits are rare.
- **Ties are broken by insertion order.** Two edits in the same second would
  otherwise be ambiguous; the query orders by `created_at` then row id, and a
  test pins it ([test][tl-histtest]). Cheap, and the kind of thing found only
  after it bites.
- **A supplement is recognised by a code, not a name.** `caffeine` and
  `creatine_monohydrate` are canonical codes; the name may be translated. Rows
  that predate the code column fall back to a list of spellings in six
  languages ([`supplement.dart`][tl-sup]). The comment is blunt about why:
  anything that compares names breaks the moment the row is localized.
- **Removing a supplement keeps its settings and its logs** *(docs)*, and
  linking two entries keeps the history and converts nothing.
- **Caffeine from a drink is derived, not typed:** caffeine per 100 ml × ml ÷ 100
  ([`drink_log_flow.dart`][tl-drink]). Editing the drink updates the linked
  caffeine entry.
- **A legacy unit is converted rather than reinterpreted:** a caffeine row that
  was stored in grams still contributes milligrams, with a test for it
  ([test][tl-caftest]).

### What it does badly, or against our rules

- **Caffeine guessed from a product name.** `CaffeineCatalogResolver`
  ([file][tl-caf]) carries a table of 90-odd BLS ids with a caffeine value, and
  under it a cascade of substring rules in German and English: anything with
  "espresso" is 212 mg/100 ml, "coffee" 40, "black tea" 20, "cola" 10, "energy
  drink" 32, "instant coffee powder" 3 000. The file's own header says BLS 4.0
  has no caffeine component at all, so **every one of these numbers was filled
  in by the project**, not measured. For us that is rule 3 twice over: an
  unknown value becomes a plausible number, and its source cannot be traced.
- **Dosing recommendations from a catalog.** `SupplementRecommendation`
  activates a dose template only when advice class, publication status,
  clinical and legal review, jurisdiction and tracking basis all check out
  ([file][tl-reco]) — careful engineering for something D16 forbids outright.
  The catalog's own text is AI-generated and unreviewed *(docs, and
  OpenSupplementDB's README)*.
- **A daily goal and a daily limit per supplement**, which invite an adherence
  reading of the day.
- **Schedules:** daily, weekdays, interval, as-needed ([file][tl-sched]), plus
  catalog templates. More than our `daily` flag needs to be.
- **The catalog download** reaches GitHub releases at run time; the README says
  a public app cannot fetch them while the repository is private. Not our
  problem, but it means the bundled copy can be stale.

### Data model (supplements)

| What | How it is stored | File |
| --- | --- | --- |
| Supplement | id, optional `code`, name, default dose, unit, optional daily goal and limit, notes, built-in flag, tracked flag, overview flag, schedule as JSON | [`supplement.dart`][tl-sup] |
| Its settings over time | `supplement_settings_history`: dose, unit, tracked, overview, goal, limit, schedule, `created_at` | [`supplement_local_data_source.dart`][tl-ds] |
| A dose | supplement id, dose, unit, timestamp, optional `source_food_entry_id`, optional `source_fluid_entry_id`. **No status field: a dose exists or it does not** | [`supplement_log.dart`][tl-log] |
| Schedule | kind (`daily`, `weekdays`, `interval`, `as_needed`), weekday bitmask (Monday = bit 0), interval days, start date; evaluated on local calendar dates | [`supplement_schedule.dart`][tl-sched] |
| Catalog | a separate SQLite file, integrity- and schema-checked before use | [`supplement_catalog.dart`][tl-cat] |

### Formulas and constants (leads only, D26)

| What | Value | File |
| --- | --- | --- |
| Caffeine of a drink | mg = caffeine per 100 ml × ml ÷ 100 | [`drink_log_flow.dart`][tl-drink] |
| Caffeine of named drinks (mg per 100 ml) | espresso 212, ristretto 250, moka 100, cold brew 50, filter coffee 40, instant coffee 35, iced coffee 30, mate 35, black tea 20, green tea 15, white tea 10, iced tea 5, cola 10, cola-orange mix 6.5, energy drink 32, instant coffee powder 3 000 | [`caffeine_catalog_resolver.dart`][tl-caf] |
| Daily caffeine target in the tests | 400 mg | [test][tl-caftest] |
| Legacy unit fix | a dose of 0.125 g counts as 125 mg | [test][tl-caftest] |

**None of these is usable as data.** The per-100 ml values have no stated
source and the resolver's own header explains why they cannot have one. Where
the app needs a caffeine value, ours comes from the food's own label or from a
database row with a source, and stays `null` otherwise.

## SparkyFitness: the caffeine card and the kinetics

### What it does well, and why it works

- **One implementation, two clients.** The maths lives in `shared/`
  ([`caffeineKinetics.ts`][s-kin]); server, web and mobile all call it. The
  comment says why the curve lives there too: "a curve that disagreed with the
  numbers beside it would be worse than no curve."
- **The cutoff counts what is already circulating.** `caffeineCutoff` subtracts
  the projected residual from the threshold and solves for the remaining room,
  and returns one of four states: `anytime`, `by` a time, `passed`, `over`. The
  comment records the bug this replaced, where the answer was always bedtime
  minus five hours.
- **The crossing time is solved, not scanned.** The level only rises at a dose
  and decays between them, so the last crossing lies in the decay after the
  last dose that is itself above the threshold — and the code walks back to find
  that dose, because a 1 mg square of chocolate after a 200 mg coffee otherwise
  reports "never above" ([`thresholdCrossingTime`][s-kin]).
- **The curve steps vertically at a dose.** Each dose instant is sampled, and so
  is the millisecond before it, so the rise does not slope up from whatever grid
  point happened to fall nearby.
- **A dose with no time is marked, per dose.** `resolveDoseInstant`
  ([file][s-doseinst]) takes the entry's own time, else the meal's default time,
  else noon, and returns `isEstimated`. The card draws those doses as hollow
  points and shows an "Estimated times" badge; the comment notes it used to say
  so once for the whole day.
- **The window is bounded and the day is the day on screen.** Doses are read
  from two days before the date through its bedtime; the plot runs from an hour
  before that day's first dose to two hours after bedtime. The comment records
  what happened before: a year-old dose with the window stretched to "now"
  produced about 52 000 points at a 10-minute step and hung the chart.
- **Bedtime before noon belongs to the next calendar day** ([service][s-cafsvc]),
  and there is a midnight and a time-zone test for the maths ([test][s-cafmid]).
- **A dose list is re-sorted by the resolved instant**, because the SQL ordered
  by a coalesced time that put every supplement dose at noon
  ([service][s-cafsvc]).
- **A serving-count warning.** A supplement is entered per serving, so logging
  "2" for a bottle whose serving is two tablets doubles every nutrient; the
  helper reports the multiplication rather than silently scaling
  ([test][s-scale]).
- **An empty day keeps its place** in a user-arranged layout and says "No
  caffeine logged for this day" instead of collapsing.

### What it does badly, or against our rules

- **Four "sleep impact" badges** (minimal / low / moderate / high at 25, 50 and
  100 mg) with green-to-red colours. The 100 mg line is in our register
  (`low`, as a context note); the other two cuts are the project's own, and the
  colours turn an estimate into a verdict. Rule 6 and rule 7.
- **The cutoff assumes a 200 mg dose** by default. The card does say "For a
  200mg dose", which is the honest version, but the headline number reads as
  advice.
- **100 mg is hard-coded as a display constant**, not a setting, while the
  half-life and bedtime are settings.
- **A supplement is a medication row with an `is_supplement` flag** and a JSON
  nutrient blob ([migration][s-supmig]); schedules, stock, snooze, taper and
  adherence come with it. Far more than one user needs, and the adherence part
  is a score (rule 6).
- **A lookup fills a supplement from a barcode**, from the NIH label database
  and Open Food Facts ([lookup][s-look], [OFF][s-off]). Useful in principle;
  the OFF path takes only per-serving values and ignores per-100 g, which is
  right, but the provenance of a contributor-entered value is not marked.

### Data model (caffeine)

| What | How it is stored | File |
| --- | --- | --- |
| Caffeine on a food | `caffeine_mg` as a first-class column on `food_variants`, and snapshotted onto `food_entries` and `meal_foods` at log time; `NULL` means "predates the column", which readers coerce to 0 | [migration][s-cafmig] |
| Caffeine from a supplement | `medications.nutrients` JSON per dose, snapshotted to `medication_entries.nutrients_snapshot` at log time | [migration][s-supmig] |
| A dose, for the model | `{ at: ISO instant, mg, name?, is_estimated? }` | [`caffeineKinetics.ts`][s-kin] |
| Entry status | `taken`, `skipped`, `snoozed`, `prn_taken`, with `taken_at` and name, dose and unit snapshots | [`contracts.ts`][s-medcon] |

Two details worth copying in spirit: the unit is in the column name
(`caffeine_mg`), because there is no unit column; and an update carries the
status, date and schedule the caller had read, and the server answers 409 if
the row moved on ([`contracts.ts`][s-medcon]). Our sync solves the same problem
differently (D28), but the "expected value" check is a cheap guard for a
two-device edit.

### Formulas and constants (leads only, D26)

| What | Value | File |
| --- | --- | --- |
| Residual | mg × 2^(−Δt / t½), summed over doses; a future dose contributes 0 | [`caffeineKinetics.ts`][s-kin] |
| Default half-life | 5 h; allowed 2 to 8 h | same |
| Bedtime threshold | 100 mg, a display constant | same |
| Look-back | 48 h ("older doses contribute under 1 % at any allowed half-life") | same |
| Cutoff | Δt = t½ × log₂(dose ÷ headroom), headroom = threshold − residual at bedtime | same |
| Crossing | Δt = t½ × log₂(level at that dose ÷ threshold) | same |
| Curve step | 10 min, plus each dose instant and the millisecond before it | same |
| Sleep-impact bands | < 25, < 50, < 100, else high | [`CaffeineCard.tsx`][s-card] |
| Default dose for the cutoff | 200 mg | [service][s-cafsvc] |
| Default bedtime | 22:30 | same |
| Untimed dose | entry time → meal default time → 12:00, flagged estimated | [`doseInstant.ts`][s-doseinst] |

Our register already holds 5 h (`assumed`, shown as a range), 400 mg/day
(`high`), 200 mg single dose and the ~100 mg near-bedtime note (`low`)
(`docs/evidence/circadian.md`, `nutrition.md`). So the half-life default, its
range and the 100 mg line agree with what we have; **the 25 and 50 mg cuts and
the 2 to 8 h bounds are theirs alone** and stay out.

## HalfLife (Pebble)

588 lines of C for the model, on a watch, with no phone.

### What it does well, and why it works

- **Absorption is modelled.** Two rate constants, k_a from an absorption
  half-life and k_e from an elimination half-life, so caffeine moves gut →
  blood → cleared and the peak lands 30 to 90 minutes after the drink rather
  than at the first sip ([`caffeine.c`][hl-caf], README).
- **A drink has a duration.** The dose enters at a constant rate over the
  drinking time (5, 15 or 30 minutes by default), so an espresso and a 45-minute
  latte differ. During the drink it reports what is still *pending* in the cup,
  separately from gut and blood.
- **It knows the two rates can collide.** If the two half-lives are equal the
  shared denominator is zero; the code clamps the difference to a minimum and
  the settings page warns to keep at least 10 minutes between them. Honest
  about being a numerical workaround.
- **Peak by scan, then bisection on the sign of the derivative** — 10 coarse
  samples, then 20 bisection steps on an analytic slope, instead of sampling
  minute by minute.
- **"Time to under X mg"** (default 50 mg) by widening the search a day at a
  time, then 16 bisection steps.
- **No background work.** Everything is computed on demand, which is why it
  costs no battery. A lookup table of e^(−kt) at 25-minute steps, with a
  4-term Taylor remainder, replaces the exponential.

### What it does badly, or against our rules

- **No sources at all.** "Citations: TBA" and "The Science for nerds: TBA". The
  README's 2 to 9 h half-life range and the 20-minute absorption half-life have
  no basis given. The default elimination half-life is 300 minutes, which is
  the same 5 h our register calls `assumed`.
- **"Deep Sleep Readiness"** as a name for "time until under 50 mg", and a
  50 mg threshold with nothing behind it. Rule 6 and rule 7.
- **It deletes history.** A drink is dropped from the 32-slot ring buffer once
  its gut plus blood falls under 0.1 mg ([`caffeine.c`][hl-caf]). The log is
  the model's state, so the record goes with it. For us that is a straight
  violation of rule 3's spirit: a logged fact is not disposable.
- **Fixed-point arithmetic with clamps** the author marks himself ("im
  desperate, random clamp", "illiterate user guard"). Fine on a watch with no
  floats to spare; no reason for us to copy any of it.
- **A per-day limit warning** is listed as partly built, with no number stated.

### Data model

One packed struct per drink — start time, dose in mg, drinking duration in
minutes — in a 32-entry ring buffer in watch storage, plus a cached
`{ peak_time, peak_mg, sleep_time }` ([`caffeine.h`][hl-caf-h]). Nothing else.

## How this compares with what our app does today

Checked in our code, not assumed.

| Area | Our app now | These projects |
| --- | --- | --- |
| Caffeine on a food | `nutrients.caffeineMg` per 100 g/ml, 0 to 1 000, nullable and optional; per-entry 0 to 10 000 (`src/storage/schema/food.ts`) | SparkyFitness: a column plus log-time snapshots, `NULL` read as 0. Train Libre: per 100 ml on a drink, else guessed from the name |
| Unknown caffeine | stays `null`; `dayTotals` counts `unknownEntries`, so the total is a stated lower bound (`src/engines/nutrition/foodMath.ts`) | SparkyFitness coerces `NULL` to 0; Train Libre guesses from the name |
| Dose list | `caffeineDoses(entries)` → `{ time: 'HH:mm' \| null, caffeineMg: PresentReading }`, sorted, untimed last; **no date, no zone** | Both use UTC instants; SparkyFitness marks an assumed time per dose |
| Kinetics | **Nothing.** `src/engines/` holds calendar, energy, nutrition, quality and strength only. `residualCaffeine` is spec §5.3, unbuilt, for M4 | SparkyFitness: one compartment, instant absorption. HalfLife: one compartment with first-order absorption and a drinking duration |
| Half-life | register: 5 h `assumed`, shown as a range, `moderate` for the variation (`docs/evidence/circadian.md`) | SparkyFitness 5 h, 2 to 8 h bounds; HalfLife 5 h, "typically 2 to 9 h", both without a source |
| Bedtime guidance | register: residual curve, not a cutoff; ~9 h before bed for a coffee, ~13 h for a pre-workout serving, `moderate`; ~100 mg near bedtime, `low` | SparkyFitness turns the same idea into a live cutoff time; HalfLife into "time to under 50 mg" |
| Supplements | planned (M3g §2): library plus entries with `taken`/`skipped`, snapshots, fixed per-day ids, `caffeineMgPerUnit` | SparkyFitness: medications with schedules, stock, snooze, adherence. Train Libre: catalog, goals, limits, schedules, dated settings |
| Supplement caffeine | planned: becomes a timed dose beside the food log's (§4.3) | Both do the same; Train Libre links the log to the entry it came from and warns against logging twice *(docs)* |

## Ideas

*Study* means the idea carries a rule, constant or health claim and needs a
primary study or the label "convention" before use (step 7). Interface and
data-model ideas do not.

| # | Idea | Verdict | Reason | Milestone | Study | Source |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Doses as instants (date + `HH:mm` + zone), not day-local times | **Adopt** | The bedtime residual needs yesterday's doses. Our current type cannot express them | M4 | No | [`caffeineKinetics.ts`][s-kin] |
| 2 | "Last coffee by" in four states, counting the caffeine already circulating | **Adapt** | Answers the real question; the threshold is our register's 100 mg, stated as context and not as a cutoff, and the dose it assumes is named on screen | M4 | No (the 100 mg line is already registered, `low`) | [`caffeineKinetics.ts`][s-kin] |
| 3 | "Back under X mg from HH:mm", solved exactly, walking back to the last dose above the threshold | **Adopt** | A few lines, no scan, and it does not report "never above" after a late crumb of chocolate | M4 | No | [`caffeineKinetics.ts`][s-kin] |
| 4 | A bounded look-back (48 h) and a plot window tied to the day on screen | **Adopt** | Stops a year-old dose from drawing 52 000 points, which is a bug they had | M4 | No | [`CaffeineCard.tsx`][s-card] |
| 5 | The curve samples each dose instant and the moment before it | **Adopt** | The step belongs at the dose, not at the next grid point | M4 | No | [`caffeineKinetics.ts`][s-kin] |
| 6 | One dose is logged once: as a food or as a supplement, never both; said in the library copy | **Adapt** | Train Libre links the two and still has to warn in words. A convention plus one sentence is cheaper than a link field | M3g 11a (copy), register line | No, a convention | [`supplement_log.dart`][tl-log] |
| 7 | A bedtime before noon belongs to the next calendar day | **Adopt** | Otherwise an evening dose is measured against last night | M4 | No | [service][s-cafsvc] |
| 8 | One shared dose-to-curve function, so the chart and the numbers cannot disagree | **Adopt** as a habit | Our engines are already the single source; this names the rule for the chart too | M4, M5 | No | [`caffeineKinetics.ts`][s-kin] |
| 9 | Recognise a built-in supplement by a stable code, not its name | **Adapt** | Our creatine help text is matched by hand today; a `code` on the library row would be the honest version if more texts come | M3g 11, or later | No | [`supplement.dart`][tl-sup] |
| 10 | Serving-count warning: tell the user when their dose multiplies the label | **Adapt** | Our form has a usual dose and a unit; a "2 × the label" line costs nothing | M3g 11a | No | [test][s-scale] |
| 11 | Untimed dose placed at noon and flagged `estimated` | **Skip** | Rule 3. A dose with no time stays out of the model and is counted as unknown, as `dayTotals` already does. Their own flag exists only because they filled the hole | — | — | [`doseInstant.ts`][s-doseinst] |
| 12 | Dated settings history per supplement | **Skip** for now | Only needed for a plan-versus-taken view we do not build (rule 6). The dated-goal pattern covers it if that ever changes. **My judgement, not a rule** | — | — | [`supplement_local_data_source.dart`][tl-ds] |
| 13 | Break ties in a dated history by insertion order | **Adopt** as a habit | Our `energyGoals` is keyed by date, so a same-day change replaces the earlier one and the question does not arise. Worth keeping in mind for any later history | M3g 6a (already safe) | No | [test][tl-histtest] |
| 14 | An absorption phase and a drinking duration | **Skip**, revisit only with evidence | It would change the shape of the curve and the peak, and neither project cites anything. Our register's 5 h one-compartment model is `assumed` as it is; a second free parameter makes it less honest, not more | — | **Yes**, if ever | [`caffeine.c`][hl-caf] |
| 15 | Peak time and "time to threshold" by bisection | **Adapt** | Useful for `c-1`; our version solves the decay analytically (idea 3) and needs a search only for the peak, if a peak is ever shown | M4 | No | [`caffeine.c`][hl-caf] |
| 16 | Sleep-impact bands (25 / 50 / 100 mg, green to red) | **Skip** | Rule 6: a score in badge form. Two of the three cuts have no source | — | — | [`CaffeineCard.tsx`][s-card] |
| 17 | "Deep Sleep Readiness" / a 50 mg sleep threshold | **Skip** | Rule 7, no source at all | — | — | [`caffeine.c`][hl-caf] |
| 18 | Caffeine guessed from a product name or an unsourced per-100 ml table | **Skip** | Rule 3, and their own header says BLS has no caffeine data, so the numbers were filled in | — | — | [`caffeine_catalog_resolver.dart`][tl-caf] |
| 19 | A supplement catalog with dosing templates | **Skip** | D16 and rule 7; the bundled text is AI-generated and unreviewed | — | — | [`supplement_recommendation.dart`][tl-reco] |
| 20 | Per-supplement daily goal and limit | **Skip** | Invites an adherence reading of the day (rule 6). The 400 mg/day caffeine reference line we already have (D17) is a reference, not a per-supplement goal | — | — | [`supplement.dart`][tl-sup] |
| 21 | Schedules (weekdays, interval, cyclic, taper), snooze, stock | **Skip** | Confirms review 1's call: too much for one user | — | — | [`schedules.ts`][s-sched] |
| 22 | Barcode lookup of a supplement label (NIH DSLD, Open Food Facts per serving) | **Skip** for now | We have barcode scanning for foods (D31) and seven supplements to enter by hand once. Revisit only if the library grows. **My judgement** | — | — | [lookup][s-look] |
| 23 | Drop a dose from storage once it is negligible | **Skip** | It deletes a logged fact | — | — | [`caffeine.c`][hl-caf] |
| 24 | An "expected status / date" check on an update, answered with a conflict | **Adapt**, later | D28 already handles two-device edits; this is a second guard for the supplement log if a conflict ever shows up in use | — | No | [`contracts.ts`][s-medcon] |
| 25 | OpenSupplementDB as a data source | **Skip** | CC BY 4.0 would allow reuse with attribution, but its own README says the English content is AI-generated and unreviewed, and the first release holds seven substances, three of them testosterone esters | — | — | [licence][osdb-lic] |

## Not checked

- **User complaints in the issues.** This session may read only our own
  repository on GitHub. No independent reviews were searched for in this part.
- **How any of the three feels in use.** Nothing was run.
- **OpenSupplementDB's records**, beyond its licence and README.
- **SparkyFitness's mobile caffeine card and its AI caffeine tool**
  (`ai/tools/caffeineKineticsTools.ts`): seen in the file list, not read.
- **Train Libre's supplement hub and dialog UI**, its widget, and its
  `supplement_removal` and `reactive_migration` tests.
- **HalfLife's three watch windows and `main.c`.**
- **Whether any of the caffeine constants has a source we have not found.**
  None of the three repositories cites one; absence of a citation in their code
  is not proof that no study exists.

<!-- Links: fixed commits -->

[tl-lic]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/LICENSE
[tl-sup]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/supplements/domain/models/supplement.dart
[tl-log]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/supplements/domain/models/supplement_log.dart
[tl-sched]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/supplements/domain/models/supplement_schedule.dart
[tl-ds]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/supplements/data/sources/supplement_local_data_source.dart
[tl-cat]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/supplements/catalog/supplement_catalog.dart
[tl-reco]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/supplements/catalog/supplement_recommendation.dart
[tl-caf]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/core/infrastructure/caffeine_catalog_resolver.dart
[tl-drink]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/diary/presentation/dialogs/drink_log_flow.dart
[tl-histtest]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/test/features/supplements/domain/supplement_schedule_history_test.dart
[tl-caftest]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/test/features/supplements/supplement_caffeine_statistics_test.dart
[s-lic]: https://github.com/CodeWithCJ/SparkyFitness/blob/8b74db99fae9de1da802257f9a6d47d58d302a35/LICENSE
[s-kin]: https://github.com/CodeWithCJ/SparkyFitness/blob/8b74db99fae9de1da802257f9a6d47d58d302a35/shared/src/nutrients/caffeineKinetics.ts
[s-card]: https://github.com/CodeWithCJ/SparkyFitness/blob/8b74db99fae9de1da802257f9a6d47d58d302a35/SparkyFitnessFrontend/src/pages/Diary/CaffeineCard.tsx
[s-cafsvc]: https://github.com/CodeWithCJ/SparkyFitness/blob/8b74db99fae9de1da802257f9a6d47d58d302a35/SparkyFitnessServer/services/caffeineKineticsService.ts
[s-doseinst]: https://github.com/CodeWithCJ/SparkyFitness/blob/8b74db99fae9de1da802257f9a6d47d58d302a35/SparkyFitnessServer/utils/doseInstant.ts
[s-cafmid]: https://github.com/CodeWithCJ/SparkyFitness/blob/8b74db99fae9de1da802257f9a6d47d58d302a35/SparkyFitnessServer/tests/caffeineKineticsMidnight.test.ts
[s-cafmig]: https://github.com/CodeWithCJ/SparkyFitness/blob/8b74db99fae9de1da802257f9a6d47d58d302a35/SparkyFitnessServer/db/migrations/20260905150000_add_caffeine_alcohol_water_and_container_links.sql
[s-supmig]: https://github.com/CodeWithCJ/SparkyFitness/blob/8b74db99fae9de1da802257f9a6d47d58d302a35/SparkyFitnessServer/db/migrations/20260710000000_add_supplement_nutrients_to_medications.sql
[s-medcon]: https://github.com/CodeWithCJ/SparkyFitness/blob/8b74db99fae9de1da802257f9a6d47d58d302a35/shared/src/medications/contracts.ts
[s-sched]: https://github.com/CodeWithCJ/SparkyFitness/blob/8b74db99fae9de1da802257f9a6d47d58d302a35/shared/src/medications/schedules.ts
[s-look]: https://github.com/CodeWithCJ/SparkyFitness/blob/8b74db99fae9de1da802257f9a6d47d58d302a35/SparkyFitnessServer/services/supplementLookupService.ts
[s-off]: https://github.com/CodeWithCJ/SparkyFitness/blob/8b74db99fae9de1da802257f9a6d47d58d302a35/SparkyFitnessServer/services/supplementOpenFoodFactsService.ts
[s-scale]: https://github.com/CodeWithCJ/SparkyFitness/blob/8b74db99fae9de1da802257f9a6d47d58d302a35/SparkyFitnessFrontend/src/tests/utils/supplementDoseScaling.test.ts
[hl-lic]: https://github.com/FPuzeras/HalfLife/blob/73ff85fee722fd0a753e0fc2898ff3bfe4d0b791/LICENSE
[hl-caf]: https://github.com/FPuzeras/HalfLife/blob/73ff85fee722fd0a753e0fc2898ff3bfe4d0b791/src/c/modules/caffeine.c
[hl-caf-h]: https://github.com/FPuzeras/HalfLife/blob/73ff85fee722fd0a753e0fc2898ff3bfe4d0b791/src/c/modules/caffeine.h
[osdb-lic]: https://github.com/rfivesix/OpenSupplementDB/blob/49f04b100f3f1d5e50073e753abadbe67783881e/LICENSE.md
