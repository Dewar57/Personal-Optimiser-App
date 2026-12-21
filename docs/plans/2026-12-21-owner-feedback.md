# Owner feedback after a few days of use (2026-12-21)

Status: **decided 2026-12-21** (Kuba's answers in §9, spec D33). Kuba's
impressions from daily use, mapped onto the spec and the roadmap, with what
each would take. Nothing here is built yet; the work goes into one extra
M3d commit and a new milestone **M3g Log refit** (§10), each with its own
plan before it is built.

## 1. What Kuba said

- **Log tab** should hold only what he has to measure and type himself:
  weight (later from a smart scale), waist and other body measurements,
  the flags (sick, travel, alcohol). Remove:
  - the training section (too general; training is logged in Train);
  - sleep (will come automatically from Apple Health or AutoSleep, through
    Shortcuts or similar);
  - caffeine (should be worked out from the foods and drinks in the food
    log);
  - the intake field (comes from the food log).
- Add **body measurements** beyond the waist (arms, legs and so on), with a
  note on how often to measure.
- Add a **note on what an alcohol unit means**.
- **Supplements** are not covered yet (creatine monohydrate and others).
- **Train tab** is good; it lacks climbing and other sports (swimming,
  running, cycling).
- **Energy tab** is good; the predictions need checking over time, and the
  engines and the literature need a review run (all areas).
- **Settings** good. **Data tab:** the Trenda import is not needed. Hevy
  import, status, backup, export and sync all work.
- UI needs work, acceptable for now.

## 2. Log tab: what goes, and when

The Log tab today (`src/components/log/`) has weight, intake, the
training-day toggle, waist, and a "More" section with sessions, sleep,
caffeine and flags. Each field that goes feeds something, so it can only go
when its replacement works:

| Field | Feeds today | Replacement | Can go |
| --- | --- | --- | --- |
| Intake (kcal) | TDEE (`legacy-ewma-v0`) | Food log, M3d `food-intake-v1` (§4 of the M3d plan already makes the field read-only "from food log" on days with entries) | When M3d ships (commit 5 wires it, commit 8 adds quick add for days without detail) |
| Training sessions (type, minutes, RPE) | sRPE load (spec §3 engines; not shown anywhere yet) | Workouts in Train; climbing sessions (M3f); other sports (§5) | Now; no view uses them |
| Training-day toggle | Training vs rest macro targets and the weekly table's training vs rest averages | Derived from Train: a day with a logged workout or session is a training day (Q1) | With the derivation |
| Sleep onset, wake, quality | Nothing yet; M4 (circadian engine) needs onset and wake | Automatic import (§3) | When an import path works (Q2) |
| Caffeine doses | Nothing yet; M4 caffeine model needs time and mg | Caffeine per food (§4) | When foods carry caffeine (Q2) |

Existing data stays: past `DayLog` values are kept and still read by the
engines; only the form fields go. The `DayLog` schema keeps its fields so
old records and backups stay valid (no migration needed to hide a field).

Spec changes: §3 *Daily log* lists sleep, caffeine, intake and training as
daily-log inputs. They move to their new sources; §3 is amended when this
is planned.

## 3. Sleep and weight without typing

Proposal, needs a spike on Kuba's iPhone before planning:

- AutoSleep and most smart scales write to Apple Health. An iOS Shortcut
  can read sleep and body mass samples from Apple Health and run as a
  personal automation (for example after waking).
- The Shortcut cannot write into the app directly: an iOS home-screen web
  app keeps its own storage, separate from Safari, so opening a URL with
  the data in it would land in Safari, not in the installed app.
- What can work: the Shortcut POSTs the samples to the PocketBase server on
  the Pi (over Tailscale, D28) into an **inbox** collection. The app pulls
  the inbox on sync, validates each item with Zod, turns it into `DayLog`
  readings (`measured`, source `apple-health` or the scale's name), and
  clears it. Validation stays in the client, as D28 requires.
- Limits: the iPhone must be on Tailscale when the Shortcut runs, and iOS
  may ask to confirm some automations. The spike checks both.
- The full Apple Health XML import (1.1 item 1) stays for history and for
  HRV and resting HR.

## 4. Caffeine and alcohol from the food log

- Add optional `caffeineMg` and `alcoholG` per 100 g or 100 ml to the food
  `Nutrients` (M3d model). A food entry already has a time (D32), so each
  coffee or energy drink becomes a timed caffeine dose for the M4 model.
- Caffeine content varies a lot between cups of coffee; values typed by
  Kuba or taken from a label are `measured` (label) or `assumed` (generic
  coffee), and the dose inherits it (rule 3).
- Alcohol: 7 kcal/g counts in intake anyway when drinks are logged as
  foods. The alcohol flag could then be filled from the food log; until
  then it stays a manual number.
- Caffeine tablets or pre-workout go through the supplement log (§6) with a
  caffeine amount, so all caffeine reaches the same model.
- Storage: a schema change to `Nutrients` (rule 9: Dexie version bump and
  migration test). Cheapest while the food tables are still empty, so
  either inside M3d before its UI commits, or right after.

## 5. Train tab: climbing and other sports

- Climbing is M3f (D30), already planned: sessions with sRPE load, a
  logbook, grade pyramid and progress views, after a climbing literature
  pass.
- Swimming, running, cycling: not planned in detail (cardio is 1.1 item 9).
  Proposal: an **activity session** in Train (sport, start time, duration,
  session RPE, optional distance and notes), counted in sRPE load and in
  the training-day derivation. It replaces the Log tab's training section
  with something structured. Later, Apple Health workouts can fill it
  (deduped, 1.1 item 1).

## 6. Supplement log

D16 allows it: "A supplement log (name, dose, time) may come later, with no
efficacy claims unless an evidence level and source are attached." No
recommendations, no claims in copy (rule 7, spec §3 out of scope).

- Supplement library: name, form, dose unit (g, mg, capsule), optional
  caffeine per dose. Daily entries: supplement, dose, time.
- "Taken daily" defaults so creatine is one tap, or ticked automatically
  with a way to mark a missed day.
- One factual note worth showing, once checked in the evidence register:
  creatine increases body water, so a weight rise in the first weeks after
  starting is expected and is not fat gain. The energy view could mark the
  start date on the weight chart. No efficacy claims.

## 7. Body measurements

Answers roadmap open decision 23 ("which sites, and when"): the sites are
Q3, placement is M3g.

- Sites (in cm, left and right where it applies), chosen by Kuba (Q3):
  waist (exists), upper arm, forearm, thigh, calf, chest, shoulders. Hips
  and neck are left out.
- Each site has a short "how to measure" text: landmark, relaxed, tape
  snug but not compressing, same side, two readings and their mean.
- **Frequency notes** (conventions, evidence `low`, to be checked in the
  register): weight daily, the trend does the smoothing; waist weekly;
  limbs, chest, hips and neck every 2 to 4 weeks, because a month's change
  on a slow bulk or cut is about the size of the tape's own error. Measure
  in the morning, after the toilet, before eating and training (a pump
  after training adds to the arms).
- Charts: raw points and the change since the first reading, no ratios or
  body-fat estimates from the tape (none is in the register).
- Storage: a new table or a `measurements` field on `DayLog` (rule 9).
- Goals per site (direction and start value) stay as in the roadmap's
  *Body measurements and goals* row.

## 8. Smaller items

- **Alcohol as drinks, not units** (Q4): Kuba picks drinks with a volume
  and the app works out grams of alcohol (volume × ABV × 0.789 g/ml), shown
  in grams with the drinks listed, so no unit definition is needed. Since
  M3d gets `alcoholG` per food (§4), drinks are logged in the food log
  (generic beer 10° and 12°, wine, spirits seeded with a typical ABV,
  `assumed`; a label value is `measured`), their kcal count in intake, and
  the day's alcohol replaces the manual units field in M3g. Old
  `alcoholUnits` values are kept as they are and shown as units.
- **Trenda import** off the Data tab. The CSV export stays (D4) and is
  renamed "Download CSV". The Energy tab's empty-state text stops pointing
  to the Trenda import. The `trenda-csv` adapter can go with the import
  UI once nothing else uses it; the legacy engine and its golden fixtures
  are not affected. Spec §3 *Data* is amended.
- **Engine and literature review run**: fits after M7 live use, when there
  is enough of Kuba's own data for the M6 backtest. Proposal: one review
  plan per engine (energy, strength, nutrition targets, then circadian),
  each re-reading its register and listing what changed in the literature
  since. Not planned yet.
- **UI**: no change now; a UI pass is its own plan later.

## 9. Decisions (Kuba, 2026-12-21)

| Question | Answer |
| --- | --- |
| Q1 Training day | Derived from Train: a day with a logged workout, climb or other session is a training day. A manual override stays for a planned session not yet logged, so today's targets can switch before training. |
| Q2 When the fields go | Each field goes when its replacement works; until then sleep, caffeine and intake sit collapsed under "Manual fallback". The training session fields go in M3g (nothing reads them). **Changed 2026-12-21: intake, sleep, caffeine and training sessions leave the Log form now**, without a fallback; stored values stay (built with M3d commit 5, PR #55). |
| Q3 Measurement sites | Upper arm and forearm, thigh and calf, chest and shoulders (left and right where it applies), plus the waist. Not hips or neck. |
| Q4 Alcohol | Log drinks, not units (§8). |
| Placement | Caffeine and alcohol per food as an extra M3d commit before its UI commits; the rest in a new milestone M3g after M3d; activity sessions with climbing in M3f. |
| Shortcuts spike | First commit of M3g, on Kuba's iPhone and the Pi (§3). |

## 10. Where the work goes

**M3d, extra commit 2a** (before commit 3, sync of the food tables):
optional `caffeineMg` and `alcoholG` per 100 g or 100 ml in `Nutrients`,
copied into entry snapshots; Dexie version bump and migration test
(rule 9); backup format bump if the backup schema needs it. Day totals for
caffeine (as timed doses) and alcohol come with the food engine (commit 4).

**M3g Log refit** (after M3d; its own plan first):

1. Shortcuts spike: sleep and weight from Apple Health to a PocketBase
   inbox, pulled and validated by the app (§3). Needs Kuba's iPhone.
2. Inbox import, if the spike passes: sleep and weight readings with
   source and quality.
3. Training day derived from Train, with the manual override (Q1);
   (The training session fields are already gone, Q2.)
4. Body measurements: sites, how-to text, frequency notes, charts (§7).
5. Alcohol from food-log drinks replaces the units field (§8).
6. Supplement log (§6).
7. ~~Log tab trim~~: done early, without a manual fallback (Q2).
8. Trenda import removed from the Data tab; CSV export renamed (§8).

**M3f** gains the activity session for other sports (§5), next to climbing
sessions, since both are Train-tab sessions with sRPE load.

**Not placed yet:** the engine and literature review run (after M7) and the
UI pass.
