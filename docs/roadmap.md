# Roadmap (proposal)

Status: **proposal, 2026-12-17; owner decisions of 2026-12-18 and
2026-12-19 recorded** (spec D28–D32, see *Decided* below); owner feedback of
2026-12-21 recorded (spec D33 and D34, new milestones **M3g**, **M3h**
and **M3r**); gap review of 2026-12-21 recorded (spec D35, new milestone
**M3p**, plan `docs/plans/2026-12-21-gap-ideas.md`). Built from the market and literature research in
`docs/research/` (plan: `docs/plans/2026-12-17-market-research.md`). It
follows `docs/spec.md`. Milestones M3d–M7 and the 1.1+ list are the
spec's; this file adds what the research suggests for each, and two new
milestones (**M3e** logger additions, **M3f** climbing) that Kuba approved in
content on 2026-12-18; their order is still open. Items marked
**[decision]** need Kuba's answer before they are planned in detail. Every
milestone still gets its own plan in `docs/plans/` and must pass typecheck,
test and lint.

Where it came from: **SL** strength loggers, **BW** bodyweight and
climbing, **NR** nutrition and recipes, **RS** recovery, sleep and health,
**MF** MacroFactor, **SBS** Stronger by Science, **LIT** study triage, **BG**
Ben Galper's programs, **HC** Hevy community posts and Hevy's Apple Watch app
(`research/apps/hevy-community.md`).

## Where we are

Done: M0–M3c (energy engine at legacy parity, storage and imports, daily log
and Energy UI, strength engine, workout logger with routines, supersets,
rest timer and Hevy CSV import). Live on GitHub Pages.

Done (2026-12-20): M3s, self-hosted sync (PRs #14 and #15; demo note
`docs/plans/2026-12-20-m3s-demo.md`):

- `npm run test:server` (11 tests) and `npm run e2e` (3 tests, including
  the sync test) passed against PocketBase 0.43.3 on the desktop.
- The migration is applied on the Pi; nightly backups, the hourly copy to
  the notebook and the nightly restic copy to Backblaze B2 run; the restore
  drill passed (`server/README.md` parts 6–8).
- Sync runs with real data on the iPhone, iPad and notebook.
- The PocketBase zip SHA-256 values are pinned in
  `server/test/pocketbase.ts`, and CI runs the server tests
  (`.github/workflows/server.yml`).
- Still open: desktop Chrome is untested; iOS syncs only while the app is
  open and Tailscale is connected.

Done (2026-12-21): the review fixes, `docs/plans/2026-12-20-review-fixes.md`
(all 24 commits of its §10, PRs #16 to #42):

- Docs and CI: README privacy wording; actions on the Node 24 majors, pinned
  to SHAs; Playwright and the server tests run in CI (commits 2–5).
- Every `Estimate` carries `evidence` separate from `confidence`, and every
  range a `rangeKind`; e1RM evidence depends on validated or extended
  exercise (commits 6–8).
- The code was audited against the evidence registers, and reviews now check
  that too (AGENTS.md); the fourteen findings (plan §9 F1–F14) are fixed
  (commits 9–24). The TDEE evidence is now `low`; goal presets are labelled in
  kcal/day; the kcal target is an `Estimate`; legacy constants are labelled as
  conventions.
- Current versions: `legacy-ewma-v0`, `e1rm-v6`, `nutrition-targets-v6`,
  `strength-volume-v1`, `stall-v1`.
- Left out on purpose: the items in the plan's §7, which say when to revisit
  each, and the unread or unverified sources in its §9 (evidence track).

Done (2026-12-22): M3d, the food log (`docs/plans/2026-12-18-m3d.md`, all
commits of its §10, PRs #45 to #73; demo note
`docs/plans/2026-12-22-m3d-demo.md`):

- Food tab with search, recents, quick add, copying, a food and recipe library,
  352 USDA foods, the NutriDatabáze import, and barcodes with an Open Food
  Facts lookup.
- Logged totals feed the TDEE (`food-intake-v1`).
- The tap budget (3 to 5 taps per task) is tested, and two of its tasks also in
  the production build, offline.
- Still open: the demo note's checks on the iPhone. The scanner has not been
  tried with a real camera or package.

Next: M3g, the log refit (D33, below), by its plan
`docs/plans/2026-12-22-m3g.md`. First Kuba's iPhone checks of M3d and the
Shortcuts spike (plan §6). The register rows (commit 2) are done.

Feedback from daily use (2026-12-21, `docs/plans/2026-12-21-owner-feedback.md`,
spec D33): the Log tab keeps only what Kuba measures himself; training,
sleep, caffeine and intake move to their own sources; body measurements, a
supplement log and the Trenda import removal go into a new milestone M3g
after M3d. Then M3h imports the sleep and Apple Health history before
M4 (D34; analysis in `docs/research/apps/autosleep.md`), and running gets
its own milestone M3r after climbing.

Gap review (2026-12-21, spec D35): notifications through Web Push get their
own milestone M3p right after M3g; the other gap items are added to the
milestones below; a local model is spiked after M3d.

## Overview

| Order | Milestone | Theme | Size |
| --- | --- | --- | --- |
| 1 | M3s (D28) | Self-hosted sync on Kuba's Pi | L |
| 2 | M3d (D32) | Food log | L |
| 3 | M3g (D33) | Log refit: Shortcuts spike, derived training day, body measurements, drinks, supplement log, Trenda import removed | L |
| 4 | M3p (D35) | Notifications: Web Push from the Pi to the iPhone and the watch | M |
| 5 | M3h (D34) | History import: AutoSleep CSV, then the Apple Health export as daily aggregates; timeline notes | L |
| 6 | M3e (D29) | Logger additions: holds, body weight as load, plate and warm-up calculators, body map | M |
| 7 | M3f (D30) | Climbing: sessions, logbook, progress views, pain log, benchmark tests | L |
| 8 | M3r (D34) | Running: literature pass, runs from Apple Health, pace and distance trends, VO2max and progression suggestions with evidence levels, drills | L |
| 9 | M4 | Circadian engine | L |
| 10 | M5 | Timeline and Today view, weekly review | L |
| 11 | M6 | Energy v1 | L |
| 12 | M7 | Live use (3–4 weeks) | — |
| 13 | 1.1 | Strength planning and analytics, Apple Health import, recovery view, … | XL |
| 14 | 1.2 | Meal planner and grocery list | L |
| Spike | Local model (D35) | Food text to entries on Kuba's desktop, after M3d | S |
| — | Recipe import | Paste, then link import through the Pi server; strategy agreed 2026-12-19, placement open **[decision]** | M |
| — | Body measurements and goals | Tape measurements per site go into M3g (D33); goals with a direction and a start value and time to goal as a date range: placement open **[decision]** | M |
| — | Occasional measurements | Lab values, blood pressure, VO2max test (D35); own small commit group after M3h | M |
| — | Analysis export | One table per day with a data dictionary (D35); any time | S |
| — | Native iPhone and watch app | Deferred 2026-12-21: no paid Apple account, and a rebuild every 7 days is not workable; route kept in the gap-ideas plan §N | L–XL |
| Parallel | Evidence track | Register updates from SBS, MF and the study triage | ongoing |
| Parallel | Content track | Exercise technique notes, glossary | ongoing |

Order set by Kuba: M3s first (sync plan `docs/plans/2026-12-19-m3s-sync.md`,
"before M3d"), then M3d (plan `docs/plans/2026-12-18-m3d.md`, approved
2026-12-19), then M3g (D33, 2026-12-21), M3p (D35) and M3h (D34), with M3r after
M3f. The order of M3e and M3f is still open
**[decision]**.

## M3s — Self-hosted sync (D28, done 2026-12-20)

Kuba's plan (2026-12-19): IndexedDB stays primary on every device; a
PocketBase server on his Raspberry Pi, reachable only over Tailscale,
relays changes and keeps a copy; record-level last-write-wins with a
conflict list; nightly backups off the Pi. Commit 1 is a spike on Kuba's
iPhone and desktop browsers (can the Pages origin call the Tailscale host?),
so it needs Kuba's devices. Takes Dexie schema v4, so M3d becomes v5 and
its tables are synced.

Done on 2026-12-19: the Pi setup guide (`server/README.md`, parts 1–5:
Raspberry Pi OS, Tailscale, PocketBase as a service, `tailscale serve`) and
the probe for the spike (Data → Sync server check). The spike passed on
Kuba's devices the same day (plan §12), so the app stays on GitHub Pages.
All commits merged on 2026-12-20 (PRs #11, #12, #14 and #15); the Pi,
backups and restore drill are set up and sync runs with real data (see
*Where we are*).

Deferred: field-level merge. Record-level last-write-wins was chosen on
purpose (sync plan Q2), and the losing side is kept, not dropped. Revisit if
conflicts show up in daily use (review-fixes plan §7).

## M3d — Food log (D32, done 2026-12-22)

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

## M3g — Log refit (D33, decided 2026-12-21)

From Kuba's feedback after a few days of use; details and answers in
`docs/plans/2026-12-21-owner-feedback.md` (§9 decisions, §10 commits). Plan
with Kuba's answers: `docs/plans/2026-12-22-m3g.md`. In short:

1. Shortcuts spike on Kuba's iPhone: sleep (AutoSleep) posted to an inbox on
   the Pi. It also checks weight, Time in Daylight, workouts, and a quick log
   started from the watch (gap-ideas plan §W).
2. If it passes: the inbox import of sleep, and the watch quick logs for a
   drink and a supplement. Weight waits until Kuba has a scale that writes to
   Apple Health.
3. Training day derived from Train (`training-day-v1`), with a manual mark; a
   past day without either counts as rest, shown as assumed.
4. Body measurements: waist, chest, shoulders, and left and right upper arm,
   forearm, thigh and calf, two readings each; how-to and frequency notes
   labelled as conventions.
5. Alcohol from drinks in the food log, in grams, replacing units; generic
   drinks added to the library.
6. Supplement log (D16: no efficacy claims), one tap a day.
7. Done early (2026-12-21): intake, sleep, caffeine and training sessions
   left the Log form, without a manual fallback.
8. Trenda import removed from the Data tab; the CSV export stays and takes its
   kcal from the food log.

The timeline notes (D35) moved to M3h (plan §5).

The caffeine and alcohol fields per food are M3d commit 2a, while the food
tables are still empty.

## M3p — Notifications (D35, decided 2026-12-21)

Right after M3g, with its own plan first (gap-ideas plan §2 and §W.2). Web
Push to the app on the Home Screen (iOS 16.4 or later); notifications also
reach the paired watch. Every use is off by default and switched on one by
one.

1. First: sync and backup failures (failed nightly backup, failed inbox
   import, conflicts waiting) and measurement reminders from M3g's frequency
   notes.
2. Later: the morning summary (M5) and caffeine left at bedtime (M4, with the
   model's range).
3. Retest reminders for the M3f benchmark tests were not named; the plan asks.
4. Not a rest timer: push delivery has no timing guarantee.

The sender runs on the Pi. It needs payload encryption (RFC 8291) and VAPID
signing, which PocketBase's JavaScript hooks may not provide, so a Go build
or a small separate service is likely; the plan picks one, and a library
needs approval (rule 10).

## M3h — History import (D34, decided 2026-12-21)

Analysis: `docs/research/apps/autosleep.md` (§6 CSV format, §7 the route).
Its own plan comes first.

1. **AutoSleep CSV import** (Kuba's five years): bedtime, wake, in bed,
   asleep, awake, fell asleep in, sessions; sleep, waking and day BPM; both
   HRV columns; SpO2, respiration, breathing disturbances; tags as notes.
   The day is the wake date. Idempotent by wake date and source; synthetic
   fixture only (D22).
2. **Apple Health export**, read on the notebook or Mac: streaming unzip
   and XML parse, kept as daily aggregates (steps, distance, resting and
   walking HR, HRV per night, weight, VO2max, workouts with type, start,
   duration, distance). No raw heart-rate samples. Sync carries it to the
   phone. Parser dependency, if any, needs approval (rule 10).
3. **One sleep source per night** (AutoSleep before Apple unless Kuba picks
   otherwise), and dedupe of workouts against logged sessions.
4. The M3g Shortcuts inbox then keeps it current day by day, if its spike
   passes.
5. **Time in Daylight** (D35), kept as minutes before solar noon, noon to
   sunset and after sunset; a low value is a floor, since a covered watch
   misses light. History starts in September 2023 at the earliest.
6. **Sleeping wrist temperature** (D35), only against Kuba's own baseline.
7. **Workouts from Apple's Workout app** (D35) matched to Train and activity
   sessions; the watch's start and end give the `measured` duration for sRPE
   load, so nothing is counted twice. Active calories never feed TDEE as
   `measured`.
8. **Timeline notes** (D35; moved here from M3g on 2026-12-22, M3g plan §5):
   an `Annotation` record, a point or a range, shown on every time chart; some
   come by themselves (supplement start, goal-mode change, program block, runs
   of sick or travel flags). Storage change (rule 9), synced. Its own commit
   group.

Breathing disturbances are shown as a number, without AHI bands or apnea
wording (D34). The evidence track verifies the Apple Watch sleep studies,
Windred 2024 and Phillips 2017 before M4 and M5 use them.

## M3e — Logger additions (D29, approved 2026-12-18)

Small, high-value items from the app review. Most are pure functions in
`src/engines/strength/`. Timed sets and body weight as load close gaps
listed in the M3c demo. Approved by Kuba: holds, body weight on pull-ups and
dips, plate calculator, warm-up generator, body map. The rows marked
*(proposed)* are still suggestions.

| Item | Notes | From |
| --- | --- | --- |
| Timed sets / holds | `Exercise.metric: 'reps' \| 'time'`, `durationSec` per set, hold timer with absolute start time, longest-hold records. Dexie version bump + migration test (rule 9). | BW |
| Body weight as load for pull-ups / dips | Load = trend weight that day (+ added load, − assistance), quality `estimated`; enables e1RM and volume for these lifts. | SL, BW |
| Plate calculator | Bar weight and plate inventory in settings; plates per side. | SL |
| Warm-up set generator | Percentage ramp to first working set, rounded via the plate calculator; labelled a convention. | SL |
| Body map | Front/back figure shaded by average weekly hard sets over a chosen window (direct 1, indirect 0.5), per-muscle bar list with the ≥ 10 sets/week reference line; no recovery colours. Design reference: MacroFactor Workouts "Set Levels" (`research/ui-patterns.md` §6). | SL, MF |
| Exercise detail metric chips *(proposed)* | e1RM range, heaviest load, best set volume, session volume, total reps; best-load-per-rep-count table. Keep the range band. | SL |
| PR tiers, per-row previous value, finish summary *(proposed)* | Banner for headline PRs only; quiet set records (medal on the row); a grey previous "load × reps" per set row, as in Hevy; finish summary with session RPE prompt. | SL |
| Session RPE at finish *(proposed)* | Completes sRPE load (duration × RPE) for logged workouts. | BW |
| From Ben Galper's programs (approved 2026-12-19) | % of a tested max in routine items (on system load for pull-ups and dips, showing the added or assisting load); time on / time off per rep; eccentric tempo; eccentric + concentric reps in one set; drop sets with a % drop; tutorial link per exercise. Needs list: `research/coaching/ben-galper-programs.md`. | BG |
| Programs as multi-week blocks (approved 2026-12-19) | Weeks × days with week-specific prescriptions and "next session" on the Train tab. In M3e (D29 amended). | BG |
| Forearm flexors and extensors (approved 2026-12-19) | `forearms` split in two for the body map and volume; `MuscleGroup` change with a migration. | BG |
| Days since each routine *(proposed)* | "Last done 12 days ago" on each routine card, from the workouts' `routineId`; answers "what is next" in a rotation. | HC |
| Warm-up rest *(proposed)* | A rest setting for warm-up sets (default: no automatic timer, or a short one), next to the D27 rest rules. | HC |
| Logger details from Hevy's watch app *(proposed)* | Next set in the rest bar ("Next: Bench, set 2/4: 100 kg × 12"); "2/4 sets" and a done mark per exercise card; effort values with plain-words labels; at finish, a prompt for unticked sets (now dropped silently) and "update the routine with today's changes?". | HC |
| Load convention per exercise *(proposed)* | `perImplement` / `total` / `perSide`, shown in the load field ("kg per dumbbell", "reps per side"), with a one-line how-to-log text per seeded exercise (content track). Proposed conventions in `research/apps/hevy-community.md` §4. | HC |

## M3f — Climbing (D30, approved 2026-12-18)

Climbing is Kuba's main sport. Design inputs from
`research/apps/bodyweight-and-climbing.md` (TopLogger, Redpoint, Boulderama):

1. **Climbing literature pass first.** Finger strength and hangboard
   training, grip and pulling strength, common injuries (finger pulleys,
   shoulder), session load. None of the 497 SBS-archive studies is about
   climbing (`research/literature/study-triage.md`), so this is a new
   search; results go into a new register `docs/evidence/climbing.md`.
2. **Climbing session** as a training type with duration × session RPE
   (existing sRPE load), so climbing counts in training load next to
   lifting.
3. **Logbook**: each climb with the grade in its own scale (Font, V, UIAA,
   French or the gym's colour circuit) plus an ordinal index for charts;
   style (boulder / lead / top rope); attempts; send or not; optional
   gym, wall angle and hold-type tags.
4. **Views**: grade pyramid, best sends over time (e.g. top 10 in the last
   60 days), sessions per week. Grade conversions between scales are
   approximate and shown as such; charts are conventions, not physiology.
5. **Hangboard and finger training** via the M3e timed sets (hang time +
   added or assisting load), so they share the hold model.
3b. **Every venue** (D34, 2026-12-21): the logbook is kept everywhere,
   TopLogger gyms included (one complete history in the app), and also for
   other gyms, outdoor crags (crag, sector, route name, French or UIAA
   grade) and top rope, lead and boulder.
5b. **Activity sessions for other sports** (D33): swimming, running,
   cycling and others as a Train session (sport, start, duration, session
   RPE, optional distance), counted in sRPE load and the training-day
   derivation, built next to climbing sessions.
6. **TopLogger**: no sync; Kuba uses it on its own. TopLogger has no
   user export or public API (checked 2026-12-18). It does push sessions to
   Strava automatically, so history could come in through a Strava account
   export, or through a GDPR data request to TopLogger. Either needs one real
   file checked before an import adapter is planned. **[decision]**
7. **Spray wall**: Boulderama (boulderama.cz) is a Czech spray-wall app
   (holds marked on a wall photo, ascents and attempts logged). If Kuba
   climbs on a Boulderama wall, the logbook needs a "spray wall / board"
   venue type; no export is documented.
8. **What TopLogger already does** (flash, on-sight, red-point, tries,
   zones, top-N average, flash rate, grade pyramid, grade conversion) sets
   the bar for the logbook views; our addition is the link to training
   load, strength, sleep and energy.
9. **Reference athlete**: Kuba follows Ben Galper's grip-strength work and
   sent two of his programs (grip, pull-up) on 2026-12-19. They are paid
   programs, so only their structure is recorded
   (`research/coaching/ben-galper-programs.md`); Kuba enters them as his own
   routines. Coaching practice, evidence `low` (D26). The note lists the
   questions they raise for the literature pass (grip-training transfer,
   isometric holds, eccentric overload, forearm and elbow injury).

10. **Pain log** (D35, gap-ideas plan §3), after the literature pass adds the
    pulley and elbow sources; register warning-sign copy, no diagnosis and no
    return dates.
11. **Benchmark tests** (D35, §5): Kuba's own protocols with a retest
    interval, run as sessions; results against the first one and relative to
    trend body weight (`estimated`).
12. **Climbing shoes** (D35, §9): sessions per pair and a resole date.

## M3r — Running (D34, decided 2026-12-21)

Kuba's ideas (2026-12-21): a VO2max trainer, a running assistant that
suggests how to improve pace and distance, and running drills. Widens 1.1
item 9 (Zone 2 log, VO2max trend) into its own milestone after M3f.

1. **Running literature pass first**, into a new register
   `docs/evidence/running.md`: VO2max interval training, weekly distance and
   pace progression (the "10 % rule" needs checking, not assuming), injury
   risk, running economy and drills.
2. **Runs** from the Apple Health workouts of M3h (distance, duration,
   pace, heart rate; routes later), plus the M3f activity session for runs
   without a watch.
3. **Trends:** pace at a given heart rate, weekly distance, longest run,
   Apple's VO2max labelled as Apple's estimate.
4. **Suggestions** with their evidence level and the data they rest on, as
   rule 7 and the M5 recommendation fields ask; no "optimal" claims.
5. **Drills library** (content track): what each drill is for, in our own
   words, with its evidence level.
6. **Gear and tests** (D35): kilometres per pair of running shoes (any wear
   limit labelled a convention); a lab VO2max test next to Apple's estimate.

## M4 — Circadian engine

As in the spec. Research inputs:

- No "best time to train" claim; morning vs evening training made no difference for body composition in xie-2026 (abstract read). Proposed new row in `circadian.md`. LIT
- Caffeine before evening exercise and sleep (al-sowayan-2026) to the D17 register entry. LIT
- Meal times come from timestamped food entries if M3d adopts them. MF
- The SBS journal list has no sleep or chronobiology journals; the monthly literature query B in `research/literature/journals.md` covers them. LIT
- Make sunrise and sunset nullable in the `solarTimes` type (polar day and night), even though they do not occur at Kuba's latitude, and test daylight-saving days (review-fixes plan §7).
- Trip mode, engine side (D35): a new location entry when the phone's time
  zone changes; light-timing suggestions only after the evidence track adds
  them.

## M5 — Timeline and Today view

As in the spec, plus:

- **Recommendation fields to weigh when M5 is planned** (from the external
  review, 2026-12-20; ideas for the M5 plan, not decisions): why it matters
  today, evidence level, personal confidence, the data it rests on, effort
  for the user, expiry, and how conflicting goals are handled (for example
  a deficit against recovery from a hard week).

- **Morning summary card:** last night's sleep vs the 7 h line, timing vs usual, caffeine residual at bedtime, and (after 1.1 import) HRV and sleeping HR vs baseline. Facts only, each with quality and confidence. RS
- **Sleep ledger:** nightly sleep minus a stated need, value `assumed`. **[decision: 7 h line, own mean, or set by Kuba]** RS
- **"Why" panel and evidence badge** on every top-3 action: key point, level, sources, what is unknown. SBS
- **TDEE provenance badge:** "from equation" → "from your data (n days)". SBS
- **Adherence-neutral targets:** neutral colours on both sides of the target, no payback for past weeks. MF
- **Chart polish:** pale raw dots with a strong trend line, day / week / month toggle, fixed nutrient colours in `chartTheme.ts`, glossary links. MF
- **Quick-actions "+"** (weight, food, workout, caffeine). MF
- **Logging calendar:** a month view with one mark per kind of log on each day (food, workout, weight), as Kuba asked on 2026-12-19; facts, no streaks (agreed). MF, HC
- **Sleep on the timeline,** stages (after import) behind an "estimated" label. RS
- **Weekly review across all areas** (D35, gap-ideas plan §10): one row per
  area with its data coverage, the top-3 actions, a note; no overall score.
- **Dieting while training hard** (D35, §6): a descriptive flag inside
  "conflicting goals", after the evidence track; no energy availability number.
- **Trip mode on the timeline** (D35, §14): body clock against local time.
- **Protein per meal** (D35, §13): a fact in the day view after M3d, with the
  register's evidence level, no per-meal target.

## M6 — Energy v1

The MF review maps their published method onto spec §6. Every formula change
is a new `algorithmVersion` with a changelog entry (rule 4), side by side
with v0 (rule 5).

1. **Backtest harness first** (`tools/`): 30-day weight-change prediction error and day-to-day stability of the estimate, on the golden fixtures and later on Kuba's export (kept out of the repo, D22). Constants are chosen on that frontier.
2. **Missing intake:** use logged days only; hold the estimate below 4 of 7 logged days; never start from a missing value (§6.1, §6.6).
3. **Calendar-day regression window (14–28 days) with a range** (§6.3, §6.5).
4. **Partial-logging flag:** a day under 50 % of the week's other logged days is offered to Kuba as "incomplete" and becomes missing if confirmed.
5. **Robust weight update for water spikes** (§6.2).
6. **Symmetric energy density:** if 7700 kcal/kg is revisited, use the same value for gain and loss; it stays `assumed`.
7. **Goal ETA as a date range,** labelled `assumed`; weekly check-in **[decision: weekly vs daily target updates]**.
8. **Wearable workout calories** (later Apple Health) never feed TDEE as `measured`; smartwatch calories during lifting disagree with lab measurement (yun-2026). LIT
9. **Weigh-ins outside the morning routine** (Kuba, 2026-12-20): wake times vary (6:00 to 11:00), and some days only a later weigh-in is possible. The rule stays "morning, after toilet" (spec §3): a state, not a clock time. Until this is built, a day without a morning weigh-in is left empty rather than logged later. Proposal: an optional per-day mark "not a morning weigh-in" (a `Reading` source or a flag); the trend then skips or down-weights that weight. Weight would be the backtest harness's (item 1) test of the effect. A new `algorithmVersion` (rule 4). **[decision]**
10. **Data sufficiency for `ewma-v1`** (from the external review, 2026-12-20): show what the estimate rests on: days recorded, days with complete intake, imputed days, weight coverage. Confidence comes from those numbers, not from a record count alone. `legacy-ewma-v0` and its 28-record rule stay as they are (rule 5).

## M7 — Live use

Unchanged: 3–4 weeks of own data. Use it to run the M6 backtest on real
data and to answer the open questions below that need data.

## 1.1 — order proposed from the research

The spec's list stays; the research adds detail and suggests this order.

0. **Strength planning and analytics** (spec item 0/8)
   - Double (rep-range) progression and RIR-based next-session suggestions, labelled `low`. SL, BW, MF
   - Deloads only as a suggestion after a stall or on request; no calendar rule.
   - %1RM / RIR routine targets rounded to loadable steps. SL
   - Progression chains for bodyweight skills. BW
   - e1RM v2 candidate from rep-to-%1RM data per exercise (Nuzzo 2024), side by side. SBS
   - PR noise band (~2 % day-to-day variation, amdi-2026) as `stall-v2`. LIT **[decision]**
   - Monthly summary; own-baseline strength trend in place of scores (the muscle map moved to M3e). SL
   - Set modifiers (belt, straps, paused, bar type). SBS **[decision]**
1. **Apple Health XML import** (the history import moved to M3h, D34; what is left here: HRV RMSSD from beat timings, routes, anything M3h left out)
   - Streaming parse.
   - One sleep source per night.
   - HRV recorded during mindfulness sessions excluded.
   - Workouts deduped against logged sessions.
   - Rename `hrvMs` to `hrvSdnnMs` while no real data is stored **[decision]**. RS
   - Change history: when a value was recorded (`recordedAt`) versus when it was imported (`importedAt`); it matters once imports from other sources arrive (review-fixes plan §7).
2. **Recovery view** (confirmed by Kuba 2026-12-18): HRV (SDNN) and sleeping HR as 7-day mean vs 28-day baseline band, nights-out-of-range count, sample count; "usual range" calendar with a note when two or more metrics are out of range; training load alongside. No composite score. RS
3. N-of-1 experiments (unchanged).
4. Environment time series (unchanged).
5. Insight engine: habit flags vs next-night metrics as candidates, with the false-discovery warning. RS
6. Subjective scales next to the objective lines (BodyState users asked for this). RS
7. Hydration (unchanged).
8. → merged into 0.
9. Cardio: Zone 2 log, VO2max trend; Apple's VO2max labelled as an estimate. RS Running moved to M3r (D34).

## 1.2 — Meals and planner (D24)

- **Planner:** own foods only; lock a meal and regenerate the rest; shuffle one meal; objective switch (least waste / most variety / tightest macros); deterministic seeded engine for tests. NR
- **Grocery list:** in base units with pack-size rounding, aisle grouping and pantry flags. NR
- **Recipe import:** may come earlier as its own milestone; see `research/recipe-import.md` (paste first, then links through the Pi server; Cook4Me only as manual-mode steps). NR
- **Cook mode:** wake lock and step timers. NR

## Evidence track (parallel, no app code)

Verify per `docs/evidence/README.md` before any level changes:

- **Strength register:**
  - amdi, ferrari, kassiano, mohan (rest could go from low to moderate after a full-text read), vasconcelos, pang, mcmahon. LIT
  - SBS leads for 1.1 planning: Plotkin 2022, Chaves 2024 (progression), Coleman 2024, Bell 2023 (deloads), Zhang 2021, Hickmott 2022 (autoregulation), Nuzzo 2024 (e1RM). SBS
- **Nutrition register:**
  - zhang, verdi, siervo, almeida, lopez-gil. LIT
  - Protein update: Tagawa 2020, Nunes 2022, Refalo 2025. SBS now puts the point of maximal gains nearer 2.0 g/kg, the top of our default range. **[decision after reading]**
  - Diet breaks: Poon 2025. SBS
  - The 29 studies MacroFactor cites. MF
- **Gap review (D35):**
  - Low energy availability in men who train (triage rows 374 and 36, plus a
    search).
  - Test-retest reliability of finger-strength tests (with the climbing pass).
  - Light timing for time-zone changes.
- **Injury register:** afonso-2026 (stretching does not prevent injuries). LIT
- **Sources the code relies on that are unread or unverified** (review-fixes plan §9; no level changes until read):
  - epley-1985: the citation could not be verified. Used for the e1RM point value (a convention since `e1rm-v6`) and range.
  - brzycki-1993: citation verified, not read. Used for the e1RM range.
  - reynolds-2006: abstract only, so it is not known whether Epley and Brzycki were among the equations tested. Behind the `moderate` e1RM evidence for bench and leg press.
  - A source that validates trend-based TDEE estimation: none found. The TDEE evidence is `low` until one is read.
  - hall-chow-2013: a letter with no abstract. Nothing in the code relies on it directly; 7700 kcal/kg rests on hall-2011.
  - watson-2015: the one-page consensus statement itself is not read. For the M4 sleep reference line.
  - grzegorzewski-2021: the figures with the pooled half-life values are not read. For the M4 caffeine default (5 h, stays `unknown`).
  - nuckols-2025: title and summary only. Nothing in the code.
- **Monthly literature watch:** three saved PubMed queries (in `research/literature/journals.md`), run by hand or as a `tools/` script **[decision]**.

## Content track (parallel)

- Short technique notes per main lift in our own words (what is individual vs what to avoid), with no injury-risk numbers. SBS **[decision]**
- Glossary of estimate terms.

## Deferred, no milestone

From the review-fixes plan §7; each comes back only when its condition is met:

- **Property-based tests:** would need a new dependency (fast-check), so Kuba approves it first (rule 10). Ask when an engine would clearly benefit.
- **Licence:** only needed if the code is meant for reuse by others.

## Not planned (conflicts or impossible)

- **Scores:** readiness, recovery, strain and energy scores; strength scores, ranks and population standards. Rule 6; the honest variants are listed in `research/ui-patterns.md`.
- **Biological age:** D18.
- **Supplement advice:** D16.
- **Social and third-party cloud:** social features, leaderboards, coaching, third-party accounts and cloud sync, AI photo logging, cloud AI chat (D2). Sync through Kuba's own server is planned (D28). A local model on Kuba's own desktop over Tailscale is not third-party cloud (D35; spike after M3d).
- **Cooker control:** the Tefal Cook4Me Connect talks only to Tefal's app over Bluetooth, and iOS web apps have no Web Bluetooth; recipes can carry manual-mode steps instead (`research/recipe-import.md`).
- **Native-only features:** a logging app on the watch, a rest timer that
  buzzes on time, Live Activities, widgets, background sync and direct
  HealthKit reads need a native iPhone app. That needs the paid Apple
  Developer Program or signing again every 7 days; deferred (2026-12-21),
  route kept in `docs/plans/2026-12-21-gap-ideas.md` §N. The watch is used
  through Apple's Workout app, Apple Health and Shortcuts instead (§W).
  Notifications do not need a native app: Home Screen web apps support Web
  Push since iOS 16.4 (M3p).
- **Gym route sync:** no public TopLogger API; Kuba uses TopLogger on its own (D30).

## Decided (2026-12-18 and 2026-12-19)

| Topic | Decision | Recorded in |
| --- | --- | --- |
| Timed holds | Yes, in M3e | spec D29 |
| Body weight as load for pull-ups and dips | Yes, from the trend weight | spec D29 |
| Plate calculator, warm-up generator | Yes | spec D29 |
| Body map | Yes, shaded by hard sets, no recovery colours | spec D29 |
| Climbing | Yes: sessions, logbook and progress views; TopLogger stays separate | spec D30 |
| Barcode scanning | Yes, in M3d; library settled in the M3d plan | spec D31 |
| Recovery view | Yes (already 1.1 item 2), as separate baseline-relative lines | spec §3 1.1 list |
| App identities | Perform = running app with music tempo matched to BPM (discontinued); Balance = meditation app; BodyState, Livity, Motra, LifeApp, Boulderama per Kuba's links | `research/apps/*` |
| Study list | Cut to the relevant studies; the rest listed with the reason in `research/literature/excluded-studies.md` | `research/literature/` |
| Sync (2026-12-19) | Own PocketBase server on the Pi over Tailscale; M3s before M3d | spec D28, `plans/2026-12-19-m3s-sync.md` |
| Food log (2026-12-19) | Times and meals; complete unless marked; Czech names with optional English; snapshots; USDA starter set, NutriDatabáze local import, Open Food Facts barcode lookup with product facts; `zxing-wasm` approved | spec D32, `plans/2026-12-18-m3d.md` §11 |
| Logger, from Ben Galper's programs (2026-12-19) | Multi-week programs in M3e; forearms split into flexors and extensors | spec D29 (amended) |
| Log refit (2026-12-21) | Log keeps self-measured values; training day derived from Train with an override; sleep and weight via a Shortcuts inbox (spike); caffeine and alcohol from foods; drinks, not units; measurement sites; supplement log; Trenda import removed; new milestone M3g | spec D33, `plans/2026-12-21-owner-feedback.md` |
| History import and training areas (2026-12-21) | AutoSleep CSV and Apple Health history before M4 (M3h); AutoSleep values kept as listed; climbing logbook everywhere; running milestone M3r after M3f | spec D34, `research/apps/autosleep.md` |
| Recipe import strategy (2026-12-19) | Paste first, then links fetched by the Pi; Cook4Me only as manual-mode steps | `research/recipe-import.md` |
| Gap review (2026-12-21) | Web Push as M3p (failures and measurement reminders first, each use off by default); gap items §1–§14 adopted; local model spike after M3d; native app deferred | spec D35, `plans/2026-12-21-gap-ideas.md` |

## Open decisions for Kuba

Grouped by when they are needed. The M3d questions were answered on
2026-12-19 (plan §11); the list was renumbered then.

**Before M3e and M3f**

1. Order of M3e and M3f after M3s, M3d and M3g.
2. Gym bar and plate set for the plate calculator; a warm-up scheme preference?
3. Which calisthenics skills are you training (for progression chains, 1.1)?
4. Climbing: which grade scales do your gyms and crags use (Font, V, French, UIAA, colour circuits)? *Answered 2026-12-21 (D34): rope too (top rope), outdoor as well, logbook in every venue.*
5. TopLogger has no export: bring your history in through a Strava export or a GDPR request to TopLogger, or start fresh? Do you climb on a Boulderama spray wall?
6. *Decided 2026-12-19:* split `forearms` into flexors and extensors (D29 amended).
7. *Decided 2026-12-19:* multi-week programs go in M3e (D29 amended).

**Recipes and food history**

8. *Strategy agreed 2026-12-19* (paste first, then links through the Pi, Cook4Me as manual-mode steps; Kuba can create his own recipes in the Tefal app). Still open: its own milestone after M3d, or part of 1.2?
9. Your Kalorické Tabulky diary: a GDPR data-portability request, then an import adapter (kept as a suggestion, 2026-12-19).

**Before M5 and M6**

10. Sleep need for the ledger.
11. Weekly or daily target updates.
12. Is it OK that past trend values shift slightly when new weigh-ins arrive?
13. Band around the target weight for maintain mode.

**Before 1.1 and the evidence track**

14. Protein default after reading the new studies.
15. Fat floor: keep 0.8 g/kg or consider SBS's height-based minimum?
16. Bulk rate: keep up to 0.5 %/week, or cap at 0.25 %?
    - Related (review-fixes plan §9 F1, open since 2026-12-20): offer the
      goal presets as % of body weight per week instead of fixed kcal
      offsets? The register gives a cut of 0.5–1 %/week (default near
      0.7 %) and a bulk of 0.25–0.5 %/week (`nutrition.md`, goal-rate
      presets, `low`); at 80 kg the −1100 kcal preset is about 1.25 %/week.
17. PR noise band (stall-v2)?
18. Set modifiers: do you use a belt or straps?
19. Rename `hrvMs` to `hrvSdnnMs` (field exists in storage; needs a migration)?
20. Baseline window for recovery: 28 days or 60 days?
21. Which source writes your sleep to Apple Health? (The M3g spike checks; the
    inbox takes AutoSleep, decided 2026-12-22.)
22. Monthly literature watch: manual or a script?

**From the Hevy posts and Kuba's ideas (2026-12-19)**

23. *Answered 2026-12-21 (D33):* sites are waist, upper arm, forearm,
    thigh, calf, chest and shoulders, in M3g. Still open: where goals per
    site go.
24. *Decided 2026-12-19:* logging conventions as proposed, with the bar
    included for barbells (`research/apps/hevy-community.md` §4). Still
    open: plate-loaded machines (recommended: plates only).
25. *Answered 2026-12-19:* Kuba has a Mac, so a native watch app is
    possible after M3s. *Deferred 2026-12-21* (D35): see 29.
26. *Decided 2026-12-19:* one app.
27. *Decided 2026-12-19:* Google Takeout is not relevant; not used.

**From Kuba (2026-12-20)**

28. Weigh-ins at irregular times (M6 item 9): add a per-day "not a morning
    weigh-in" mark, and should the trend skip such weights or down-weight
    them? Built with M6, or earlier as a logging field only?

**From the gap review (2026-12-21, `docs/plans/2026-12-21-gap-ideas.md`)**

29. Ask VUT whether it has an Apple Developer team under the education fee
    waiver (the only free route to a native app without weekly re-signing)?
    *Not now (2026-12-21).* Kuba does not want a yearly fee. The paid program
    is 99 USD a year with no one-time option, and TestFlight builds expire
    after 90 days; Kuba would reconsider only a one-time cost.
30. *Decided 2026-12-21:* Web Push, as M3p (D35).
31. *Decided 2026-12-21:* timeline notes, with the automatic categories as
    proposed (D35). *Moved from M3g to M3h 2026-12-22* (M3g plan §5).
32. *Decided 2026-12-21:* pain log in M3f, body areas as proposed (D35).
33. Benchmark tests: which tests, and how often? (Before M3f.)
34. *Decided 2026-12-21:* occasional measurements are their own small commit
    group after M3h, not part of M3g (D35).
35. *Decided 2026-12-21:* spike food-text parsing on the desktop after M3d.
36. Analysis export (adopted, D35): which columns? Proposed: weight trend,
    intake, protein, sRPE load, sleep, daylight minutes, caffeine at bedtime,
    pain, flags, annotation categories.
37. Sharing with friends: when? (Then accounts on the Pi and an app lock.)

**From the screenshots and exports (2026-12-22, `research/screens/README.md`)**

38. AutoSleep's bedtime and wake as `estimated` instead of `measured`, and which
    mode and calibration level is set? (Before M3h; recommended: `estimated`.)
39. Import MacroFactor's old weigh-ins and complete food days once? (M3h,
    optional.)
40. M3e: RIR range, back-off sets as a % of the top set, a warm-up checklist and
    a "one set" view in the Logger: which of them, and in what order?
38. *Decided 2026-12-21:* the Action button menu has a favourite drink with
    its time, "supplement taken" and "climbing session started".
39. *Decided 2026-12-21:* use a climbing type in Apple's Workout app if it
    offers one, otherwise *Other*; the M3g spike checks which.

