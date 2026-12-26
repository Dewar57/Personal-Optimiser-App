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
(`research/apps/hevy-community.md`), **DIG** the digest of Kuba's screenshots,
exports and notes (`research/screens/README.md`; its lines have codes such as
`e-1`, and `research/screens/ideas.md` lists every idea with its place).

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
- Checked on Kuba's iPhone on 2026-12-25, with a real camera and packages; the
  problems found are fixed, and the fixes work there (F1 to F8 in the demo note).

Next (order set by Kuba, 2026-12-23): the search of similar open-source
projects (done), then an evidence run on the ideas that matter (done
2026-12-24 for M3g, M3e and M3f; result in `docs/research/repo-merge.md`),
then the kept ideas go into the milestone plans (step 8 of
`docs/plans/2026-12-23-repo-search.md`; done for M3g part 1 on 2026-12-24), then
building.

The first milestone built after that is M3g, the log refit (D33, below), by
its plan `docs/plans/2026-12-22-m3g.md`, in two parts. The iPhone
checks of M3d and their fixes are done (2026-12-25). **Now:** part 1,
from commit 3 on; its register rows (commit 2) are done; the sync fixes `y-1` to `y-3` come before commit 6. After it a short
design step (decision 52), the faster food
logging (`d-2`, then the small steps `d-17` to `d-20`), then part 2 (the inbox), then M3p. The Shortcuts spike
(plan §6) can run at any time before part 2.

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
| 3 | M3g part 1 (D33) | Log refit: derived training day, dated goals, body measurements, drinks, supplement log, Trenda import removed | L |
| any time | Small fix `e-34` | The logger stops copying last time's RIR; best before many more workouts are logged | XS |
| before M3g commit 6 | Small fix `y-1` to `y-3` | Sync: open forms no longer overwrite a synced change, "needs a newer app" stays visible, the server waits for the right time | S |
| 3a | Design step (decision 52) | The look of the app: colours, type, spacing, tab bar, shared parts; Food tab first, before the food follow-ups. Design for the whole app, with pictures: `plans/2026-12-25-ui-design.md` | S–M |
| 3a | Food follow-ups `d-2`, `d-17` to `d-20` | "+" on recent foods, then small steps without storage | S |
| 3a | Sync check `y-4` | Weekly comparison with the server, repairs missing records; after M3g part 1 | S |
| 3b | M3g part 2 (D33) | Shortcuts inbox: sleep and watch quick logs; only if the spike passes | M |
| 4 | M3p (D35) | Notifications: Web Push from the Pi to the iPhone and the watch | M |
| 5 | M3h (D34) | History import: AutoSleep CSV, then the Apple Health export as daily aggregates; timeline notes | L |
| 6 | M3e part 1 (D29) | Logger additions: one storage step with the updated Hevy importer, programs, set rows, holds, body weight as load | L |
| 6a | M3f part 1 (D30) | Climbing logbook: sessions for climbing and other sports, venues, scales, climbs, routes, simple list | M |
| 6b | M3e part 2 (D29) | Plate and warm-up calculators, existing loads per exercise, body map, exercise pages | M |
| 7 | M3f part 2 (D30) | Climbing: literature pass, progress views, route page, pain log, benchmark tests, warm-up list | L |
| 8 | M3r (D34) | Running: literature pass, runs from Apple Health, pace and distance trends, VO2max and progression suggestions with evidence levels, drills | L |
| 9 | M4 | Circadian engine | L |
| 10 | M5 | Timeline and Today view, weekly review | L |
| 11 | M6 | Energy v1 | L |
| 12 | M7 | Live use (3–4 weeks) | — |
| 13 | 1.1 | Strength planning and analytics, Apple Health import, recovery view, … | XL |
| 14 | 1.2 part 1 | Recipes: steps, portions, import by paste and link, cook mode. May move forward any time after the storage step of `d-5` and `d-6` | L |
| 14a | 1.2 part 2 | Week plan by hand and shopping list; a generator only if missed | L |
| Spike | Local model (D35) | Food text to entries on Kuba's desktop, after M3d | S |
| — | Body measurements and goals | Tape measurements per site go into M3g (D33); goals with a direction and a start value and time to goal as a date range: placement open **[decision]** | M |
| — | Occasional measurements | Lab values (with time of day, fasted or not, lab, unit and its own range; HbA1c in mmol/mol: `b-38`), blood pressure, VO2max test (D35); own small commit group after M3h | M |
| — | Analysis export | One table per day with a data dictionary (D35); any time | S |
| — | Native iPhone and watch app | Deferred 2026-12-21: no paid Apple account, and a rebuild every 7 days is not workable; route kept in the gap-ideas plan §N | L–XL |
| Parallel | Evidence track | Register updates from SBS, MF and the study triage | ongoing |
| Parallel | Content track | Exercise technique notes, glossary | ongoing |

Order set by Kuba: M3s first (sync plan `docs/plans/2026-12-19-m3s-sync.md`,
"before M3d"), then M3d (plan `docs/plans/2026-12-18-m3d.md`, approved
2026-12-19), then M3g (D33, 2026-12-21), M3p (D35) and M3h (D34), with M3r after
M3f. *Decided 2026-12-25:* M3f is split, and its part 1 (the logbook) comes right after
M3e part 1 (`research/repos/climbing-sessions.md`).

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

**Follow-ups from the sync review (decided by Kuba 2026-12-25, `research/repos/sync.md`).** The
design holds. The gaps were found by testing our own code.

- `y-1` **Small fix, before M3g commit 6.** A form that was open while the same record changed on another device asks at *Save*: save mine (the other version goes to the conflict list) or take the other one. Routines, workouts, exercises, settings, food entries; the new forms of M3g from the start. The workout form is filled when *Edit* is tapped, not when the page opens. Text typed in the Log form survives a sync. Foods and recipes refuse to save today; the same two buttons there are a detail for the plan. Look also at what an open form does when the app updates itself
- `y-2` With `y-1`: while records are skipped, "3 records need a newer app" with *Reload* stays, and the mark never says *synced*. A change that waits for the same reason says so
- `y-3` With `y-1`: the server on the Pi starts only when its clock is right. Kuba installs the changed service file once
- `y-4` After M3g part 1: once a week the app compares ids and time stamps with the server and repairs both sides. Also covers a restored server where "Send everything again" was not pressed
- `y-5` Open conflicts go into the JSON backup, with version 5 (M3g commit 6)
- `y-6` Old food entries for `d-5` and `d-6` are filled after a sync, as recipes are recomputed, not in the storage migration. A fill never counts as an edit and never makes a conflict
- `y-7` First commit of M3e part 1: an old record is brought up to date before it is checked. One chain of steps for the database, a backup and sync; `schemaVersion` goes up when a shape changes; finished steps are never edited. Test: one made-up old database, updated in place, restored and received by sync, gives the same records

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
with Kuba's answers: `docs/plans/2026-12-22-m3g.md`, amended 2026-12-24. **Part
1** is items 3 to 6 and 8 plus dated goals and the data state; **part 2** is items
1 and 2. In short:

1. Shortcuts spike on Kuba's iPhone: sleep (AutoSleep) posted to an inbox on
   the Pi. It also checks weight, Time in Daylight, workouts, and a quick log
   started from the watch (gap-ideas plan §W).
2. If it passes: the inbox import of sleep, and the watch quick logs for a
   drink and a supplement. Weight waits until Kuba has a scale that writes to
   Apple Health.
3. Training day derived from Train (`training-day-v1`), with a manual mark; a
   past day without either counts as rest, shown as assumed.
4. Body measurements: waist, chest, shoulders, and left and right upper arm
   (relaxed, and flexed: Kuba, 2026-12-25), forearm, thigh and calf, two readings each; how-to and frequency notes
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

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `g-1` AutoSleep's *Time Asleep* action gives `Start`, `Until` and `Sleep` as display text: no time zone, decimal comma, AM/PM. The Shortcut turns the times into ISO dates with the zone before sending; the parser takes comma and point and rejects what it does not know. The four sleep-bank values are not sent (rule 6). `SleepNight` needs a `sessions` field from the start, `null` when the source does not say
- `g-2` Show how fresh the inbox is: "last night received today at 07:10", or since when nothing came
- `g-3` *(part 1, commit 11a)* Supplement log: *taken*, *skipped* and *not logged* are three different states
- `g-8` *(Kuba, 2026-12-25, D36, part 1, commit 9)* Generic **caffeine** drinks beside the alcoholic ones: espresso, filter coffee, black tea, energy drink and cola from the EFSA serving figures, plus yerba mate by the gram of dry leaf (`caffeineMgPerG`, a filling spread over the session). Green tea and matcha are not seeded, for want of a source. Register: `nutrition.md`, *Conventions: caffeine drinks* and *Conventions: yerba mate*
- `g-9` *(Kuba, 2026-12-25, D36, part 1, commit 11)* A supplement may carry ingredient doses, L-theanine first, so single substances can replace a combined pill such as Madmonq. The dose and its time are logged and shown; nothing about it changes the caffeine curve or the bedtime copy (`circadian.md`). The copy carries its evidence level as the creatine note does
- `g-4` *(approved 2026-12-24, part 1, commit 10a: a button per food, not automatic)* Alcohol: a field in quick add, and grams for the 12 imported NutriDatabáze alcoholic drinks, derived from the energy the macros do not explain (÷ 7 kcal/g). Derived, so `estimated` at most, and for drinks only
- `g-8` *(decided 2026-12-25, part 1, commit 11a; `research/repos/supplements-and-caffeine.md`)* One dose is logged once, as a food **or** as a supplement, never both: a convention line in the register and one sentence in the supplement library, so the same caffeine cannot reach the M4 model twice. Train Libre links the two records and still has to warn in words
- `g-9` *(decided 2026-12-25, part 1, commit 11a)* Say when the typed dose multiplies the usual dose ("2 × the label amount"), under the caffeine figure: the tablet-versus-serving mix-up
- `g-5` Watch quick-log menu: three or four large rows, each with one line of text and one of detail
- `g-7` **Split in two** (Kuba, 2026-12-24, `research/repo-merge.md`): first commits 3–11 with the dated goals and the data state; then the inbox, commits 12–15, after the spike. Commit 16 (tap budget, demo note) closes part 1
- `g-6` *Changed 2026-12-24:* only the data state and the limits stay in M3g; the "how is this computed" sheet moves to M5 as a short text next to each engine, not the file from `docs/` (`research/repo-merge.md`). **Three shared pieces, built with the measurements page** (Kuba, 2026-12-24, from `research/repos/energy-and-body-clock.md`): a "how is this computed" sheet whose technical half loads the matching file in `docs/` so the maths on screen cannot drift from the register (`t-8`); the state of a metric's data as a type — loading, empty, not enough yet, error, ready — with one place that renders each (`t-3`); and every sufficiency threshold in one object that returns the reason, so no screen invents its own. The "not enough yet" text names what is missing and how many days are left, which Train Libre's does not

- `g-10` *(Kuba, 2026-12-25, part 1)* **Freshness line in place of pull-to-refresh.** A quiet "synced 2 min ago" line in the header of the main tabs, tappable to sync, with a spinner while it runs and the reason when the last sync failed. Pull-to-refresh was considered and dropped: sync already runs at start, on becoming visible, 5 s after a change, every 15 min and from "Sync now" (`storage/sync/scheduler.ts`), so the gesture would add no behaviour, and custom touch handling can fire by accident in the gym. The line is what M3p's failure notice reads from

## M3p — Notifications (D35, decided 2026-12-21)

After M3g part 2 (or after the food steps of row 3a if the spike fails; Kuba, 2026-12-24), with its own plan first (gap-ideas plan §2 and §W.2). Web
Push to the app on the Home Screen (iOS 16.4 or later); notifications also
reach the paired watch. Every use is off by default and switched on one by
one.

1. First: sync and backup failures (failed nightly backup, failed inbox
   import, conflicts waiting) and measurement reminders from M3g's frequency
   notes.
2. Later: the morning summary (M5) and caffeine left at bedtime (M4, with the
   model's range).
3. Retest reminders for the M3f benchmark tests were not named; the plan asks.
4. `b-36` A reminder to take progress photos, with a short how-to (same light, place, angle and time of day).
   The app stores no photo (Kuba, 2026-12-23).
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
   phone. Own small reader, no library (Kuba, 2026-12-24). Apple writes every
   time with the offset of the export day: read the moment, then convert it to
   the zone of that day (`research/repos/sleep-and-import.md`).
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

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `h-1` AutoSleep import rules (`research/screens/autosleep-3.md`, "Traps"): bedtime and wake are `estimated` (Kuba, 2026-12-23); keep `sessions`, and the start and end of each part when known (Kuba, 2026-12-24, `research/repos/sleep-and-import.md`), and leave split nights out of chronotype, melatonin and regularity; sleep onset = bedtime + `fellAsleepIn`, where 0 means "not known"; `dayBPM` belongs to the day after the night; do not import the `…Avg7` columns; use the time zone for durations and test both clock changes; an efficiency near 100 % reads "time in bed not known". Tags hold only emoji on 3 nights, so they need no import
- `h-2` Separate fields for sleeping, waking and daytime heart rate and HRV, each with its source. `measured.restingHr` and `hrvMs` hold one number each and would mix them. Show the time of a waking reading; one source per metric
- `h-3` A night can be corrected with two time fields: stored as entered by hand, the imported value kept, never overwritten by a later import. A night can also be left out of averages, with the reason, and stays visible
- `h-4` Breaks in the data as timeline notes: the new watch in February 2025, and every change of AutoSleep's mode or calibration. Baselines restart at a new watch
- `h-5` One metric page as a shared component for sleep, weight, tape sites, TDEE and intake: headline with dates, chart, range, a table (last, 7, previous 7 and 28 days, each with its number of days), one line of definition, sources, then the entries by month with source, quality and edit. *Changed 2026-12-24:* the period pages come in M5, and tape sites get one chart of their whole history (`research/repo-merge.md`). **Frame decided 2026-12-24** (Kuba, `research/repos/energy-and-body-clock.md`): day / week / month chips with arrows and a tappable date, each period its own page, as in Train Libre, *plus* the table and definition above; the Energy screen's four range buttons give way to it. Each metric also declares what its window means — chosen, fixed, capped or all data — so the page can say why it shows this stretch (`h-8`, `h-12`)
- `h-6` Sleep charts: one bar per night on a clock axis with average bedtime and wake; medians per weekday (social jetlag); the shift of bedtime in minutes, no percentage
- `h-7` Month calendar with the value of one metric per day and a day panel under it that carries its own date. "No data", "not worked out for this night" and "filled in" look different
- `h-8` Chart rules for every metric: no line across a gap, no smoothing past the points, duration bars start at zero, missing is never 0, print "6 of 7 nights", find "same weekday" by date
- `h-9` Workouts in Apple Health and in Train or the Hevy import are the same session twice: match by overlapping time; ours stays, Health adds average and maximum heart rate and the source app. Say which one counts. An unknown type stays unknown. *Proposed 2026-12-25:* store the link once a pair is matched; the same for climbing sessions (`research/repos/climbing-sessions.md`)
- `h-10` Steps and distance recorded by both iPhone and watch: per hour the source with more, then add the hours (Kuba, 2026-12-24; a convention), checked against the Health app's daily total on about ten days. One weigh-in per time and source. After the import, compare its dates with MacroFactor's 61 weigh-ins; a small one-time import only if days are missing
- `h-11` A night is named by both days ("Mon → Tue"); the source stands beside the chart and can be switched; an empty SpO₂ or respiration chart says what to switch on in the Watch app
- `h-12` Slow trend page: last 90 days against the last 365 with both averages and the days with data, averages per weekday, and a third state "no clear change"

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
| Session RPE at finish (decided 2026-12-24) | The session RPE (1–10, for the whole session) is stored in M3e's one storage step, and the sRPE load (duration × RPE, 7 and 28 days) is built here, because no code calculates it yet (`research/repo-merge.md`). | BW |
| Load: Apple's effort as a fallback, total plus per area (Kuba, 2026-12-25) | Compared with Apple's own training load (`research/screens/apple-kondice.md`): same arithmetic, but ours states its basis. **Apple's effort rating fills in only a session Kuba never rated**, stored `estimated` with its source, and the load says how many of its sessions rest on an estimated rating; Kuba's own rating always wins. Whether the rating is in the Health export is checked in M3h. **Figures: one total plus one per area** (climbing, lifting, everything else), each saying how many sessions it rests on and hidden below a minimum, as Apple hides a type filter under 6 workouts in 28 days. **Not copied:** a verdict word or target band, an estimated effort that looks rated, all-day load from move calories (M6 item 8), an arrow without a "no clear change" state. The evidence level is shown with the number (`moderate` endurance, `low` lifting and climbing). Needs the active-time rule of M3f item 5b, so a lift day is not scored as skiing hours. | DIG |
| From Ben Galper's programs (approved 2026-12-19) | % of a tested max in routine items (on system load for pull-ups and dips, showing the added or assisting load); time on / time off per rep; eccentric tempo; eccentric + concentric reps in one set; drop sets with a % drop; tutorial link per exercise. Needs list: `research/coaching/ben-galper-programs.md`. | BG |
| Programs as multi-week blocks (approved 2026-12-19) | Weeks × days with week-specific prescriptions and "next session" on the Train tab. In M3e (D29 amended). | BG |
| Forearm flexors and extensors (approved 2026-12-19) | `forearms` split in two for the body map and volume; `MuscleGroup` change with a migration. | BG |
| Days since each routine *(proposed)* | "Last done 12 days ago" on each routine card, from the workouts' `routineId`; answers "what is next" in a rotation. | HC |
| Warm-up rest *(proposed)* | A rest setting for warm-up sets (default: no automatic timer, or a short one), next to the D27 rest rules. | HC |
| Logger details from Hevy's watch app *(proposed)* | Next set in the rest bar ("Next: Bench, set 2/4: 100 kg × 12"); "2/4 sets" and a done mark per exercise card; effort values with plain-words labels; at finish, a prompt for unticked sets (now dropped silently) and "update the routine with today's changes?". | HC |
| Load convention per exercise *(proposed)* | `perImplement` / `total` / `perSide`, shown in the load field ("kg per dumbbell", "reps per side"), with a one-line how-to-log text per seeded exercise (content track). Proposed conventions in `research/apps/hevy-community.md` §4. | HC |
| `e-1` Set groups in one item (approved 2026-12-23) | Several set lines per exercise, each with its own count, reps, RIR and load; heavy pair + lighter set; top set + back-off sets as a % less than the top set just done, rounded to loadable plates. | DIG |
| `e-2` Alternatives in one slot (approved 2026-12-23) | Two or more exercises listed, one picked in the session; records stay separate. | DIG |
| `e-3` Repeat a block with more load (approved 2026-12-23) | At the end of a block offer "repeat with + x kg", typed by Kuba, rounded to loadable plates. | DIG |
| `e-4` Added load to assistance inside one exercise (approved 2026-12-23) | A signed load on body weight. | DIG |
| `e-5` Myo-rep match sets (approved 2026-12-23) | A set type or tag. One matched set counts as one hard set, a convention (decision 43); the basis text says that this may be too low (Kuba, 2026-12-24). | DIG |
| `e-6` Timed block (approved 2026-12-23) | A block with minutes ("abs 10 minutes"); *proposed:* the next item starts by itself when a timed item ends, as a setting. | DIG |
| `e-7` Warm-up list (approved 2026-12-23) | Kuba's own moves with optional reps or seconds, ticked off before the first lift; outside hard sets, records and e1RM. Not the warm-up *set* generator. *Proposed:* the same list for a cool-down at the end. | DIG |
| `e-8` Reps per side (approved 2026-12-23) | In a plan and in the logger, for reps and holds. | DIG |

The test for the approved rows: each type of workout in Kuba's old programs can be
typed in as a routine or program and logged without writing the plan into a note
(`research/notes/kuba-notes.md` §3, last table).

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `e-9` Notes that can be written: an input for the pinned note in the routine editor (today there is none) with its line breaks kept, a second note for today only, long notes folded to two or three lines, and a lasting cue per exercise
- `e-10` Fixes found in the code: one exercise twice in a routine gets the wrong plan, rest and prefill; a finished workout keeps neither its routine nor a name (needed by *Days since each routine*; storage change, rule 9), and the Hevy import drops the title without a message; an extra set cannot be removed; the first working set after a warm-up is numbered 2
- `e-11` RIR as a range, and rep targets *number*, *range*, *AMRAP* (stop before a failed rep) and *failure*
- `e-12` Details for % of a tested max: which exercise's max, its date, load and handle; the basis per set line, `system` or `added` (decision 41); over 100 % allowed; a max test as a session step; target and rounded load both shown; one or two drops, as % or kg; show what changed since last week; offer a retest at the end; never add a deload
- `e-13` Set rows: one line per set with the previous value of that same row; last time's numbers in grey until ticked; a green done row; effort chips only on the active or just-ticked set, with a plain sentence and a *Skip* as large as *Done*; for holds, previous time × load
- `e-14` Header with the running time, "x/y sets" and "x/y exercises"; Finish far from Discard; on every other tab a bar with the current exercise and the rest time. Today the rest beep stops when you leave the logger
- `e-15` Rest bar near the thumb with a shrinking line and the next set, also across exercises; rest can be off and can be changed on the exercise; no full rest after a warm-up set; one switch for the sound
- `e-16` Exercise menu for rare actions: replace (same muscle first, keeps the number of sets), reorder on a short list, superset with any exercise. Supersets get a colour and a letter, and the list scrolls to the next member. The picker shows recent exercises, filters by muscle and can create one
- `e-17` Setting: previous values from any workout (default) or from the same routine
- `e-18` Finish: name, duration, sets without warm-ups, records, sets per muscle of this session, session RPE; a choice for unticked sets; "update the routine?" lists what changed and is not asked when only loads and reps differ. The history list shows name, duration and "n sets, exercise". Records stay quiet, nothing to dismiss
- `e-19` Engine rules: sets with a hold, a long lowering, joined lowerings or a pause do not feed e1RM, and the reason is shown; lowerings never become a record; a week full of grip work says that its count is not comparable with the 10-set line
- `e-20` Body map: the table under the figure; the chosen week and the average; sets without an effort shown next to it (about three quarters of the Hevy history); "before → now" in neutral colour
- `e-21` Exercise page: pinned note first, then the metric chips with a range picker and "how to log" at the question; a list of exercises by number of workouts
- `e-22` Routine page to read before starting: plan line "3 sets · 10–12 reps", notes, last done, sets and e1RM per exercise
- `e-23` Seed exercises missing for Kuba's programs (lists in `kuba-notes.md` §3 and `ben-galper.md` §4), with a proposed muscle mapping for wrist and grip work
- `e-24` Optional "one set" view with large targets for chalky hands; the list stays the default (decision 40)
- `e-25` Before the Hevy history is imported: dumbbell loads were logged both ways, so the import needs "halve these loads" per exercise and workout, and the load convention has to come first; a preview that can skip an exercise; a warning when a long note is cut
- `e-26` Calculators: the plate button sits by the load field of barbell lifts, says "per side", takes own bars and plates, and offers a possible load, rounded to the easier side: less load, or more assistance (Kuba, 2026-12-24). The warm-up ramp may end near 80 % of the working load (two small trials, `low`)
- `e-27` (Kuba, 2026-12-25) Rest time per set line, for example longer after a top set than after back-off sets. Goes into the one storage step of M3e
- `e-28` (Kuba, 2026-12-25) Partial reps next to full reps ("8 + 3"), in the same storage step. A set with partials counts as one hard set and feeds neither e1RM nor rep records (`b-1`)
- `e-29` (Kuba, 2026-12-25) Estimated duration of a routine, shown before it starts; next to the real duration of the last session (`e-18`)
- `e-30` (Kuba, 2026-12-25) Restore a deleted workout. Today *Delete workout* has a confirmation and no undo
- `e-31` (Kuba, 2026-12-25) Sticking-point tag on a hard or missed set, so it can be counted, unlike a note
- `e-32` (Kuba, 2026-12-25) More muscle groups than today, on top of the forearm split. The neck is decided (`b-2`), hip abductors or a finer split are open (decision 51); needs a new volume version
- `e-33` (Kuba, 2026-12-25) Warm-up mobility suggested from the routine's muscles, next to Kuba's own list (`e-7`). No source found: a convention, evidence `unknown`, no promise about injuries

**From Kuba's books (chosen by Kuba 2026-12-25; `b-` codes in *From the books* below):**

- `b-1` Counting of special sets: a set with partials, a myo-rep set with its mini-sets and a whole cluster set each count as 1, a stretch as 0. A convention
- `b-2` Neck becomes a muscle group, in the same migration as the forearm split (Kuba, 2026-12-23)
- `b-3`, `b-4` Effort and reps for each set line, the last set apart from the early ones; reps, load or effort may stay empty; "work up to 3 reps at RPE 9"; AMRAP with an effort cap
- `b-7`, `b-8`, `b-30` Loads as a % (also a range) of any rep max or of a max typed by hand, or of the parent lift's max; say when rounding cancels a step; a guided rep-max test, and Kuba confirms the new max. A planning number, never shown as our e1RM
- `b-10`, `b-13` Clusters, all-partial sets, a loaded stretch after a set; holds with a load, several holds in one set, carries by time
- `b-67` Distance in metres as a set value, for wall walks and carries
- `b-14`, `b-15` Number of warm-up sets per exercise with a few ramps to choose from (all conventions); warm-up lists with sets, reps or seconds and side, picked by type of day
- `b-16` Substitutes per exercise in order of preference, swapped for today or for the block; the prescription stays. Meets `a-7`
- `b-18`, `b-19` A cycle of any length, by order and not by weekday; one template for several weeks, or two that alternate
- `b-22` A program's own easy, test or intro week is followed and marked. The app schedules none itself
- `b-24` Exercises marked as mobility or activation stay out of hard sets, records and "sets without effort"
- `b-25` Library: high-bar and low-bar squat, sumo deadlift, the exercises missing for his programs, other names for a lift, a movement tag
- `b-26`, `b-27` *Details for the plan, not asked:* one rest number for the timer, a range stays text, no rest inside a superset; rare set shapes stay a note

**From the second strength review (decided by Kuba 2026-12-25, `research/repos/strength-2.md`):**

M3e is built **in two parts**. *Part 1:* first sync learns to read old records (`y-7`, 2026-12-25), then the storage step with the updated Hevy importer, programs, set rows, holds
and the finish screen. *Part 2:* plate and warm-up calculators, existing loads, body map, exercise pages. The M3e plan
sorts every line above into one of them and updates the spec (D29, §4). Until part 2, loads calculated in part 1
(% of max, back-off, drops) are rounded with today's load step, to the easier side.

- `e-34` **Small fix, before M3e:** RIR is never copied from last time. Load and reps still are. Last time's RIR is shown in grey; not tapped means unknown. Changes M3c Q2. The sooner the better, because stored workouts cannot be repaired
- `e-35` The one storage step also keeps: the program run (start, end, place in it), the planned exercise when another was done, how the load was written (on the workout entry), a workout note, the time each set was ticked, and a second number when the two sides differ (one hard set, one rest; `e-8`)
- `e-36` Next session = the one after the latest workout of the run or the latest move by hand. Skipping, repeating a week and jumping are then one action. *(Detail, not asked)*
- `e-37` In a program the set shows this week's target, with last time's values in grey; no load in the program means last time's load. Last time's values come from the same type of set *(this half: detail, not asked)*
- `e-38` The Hevy history is imported after the storage step, with an importer that also keeps holds, distance, titles and descriptions. A second import skips workouts already there. Extends `e-25`
- `e-39` Part 2: existing loads per exercise, optional (plates, a dumbbell row, the steps of a stack); ± and suggestions use only those, empty means as today. *Details, not asked:* the plate search respects how many plates there are and shows the load below and above
- `e-40` A mark on a set: stopped by pain, or by the equipment, next to `e-31`; stored in the same storage step. Not counted as a failed set
- `e-41` At the end of a program the app asks: repeat, repeat with more load (`e-3`), or finish. It never starts again by itself
- `e-42` *Details, not asked:* typing `130` gives 1:30; *Copy week* is active only when it would change something; warm-up steps are never under the bar, always climb and round down (conventions)

**From the climbing review (decided by Kuba 2026-12-25, `research/repos/climbing-sessions.md`).** All four belong to the one storage step of part 1:

- `e-43` A hang can carry its **edge depth (mm) and grip type**, both optional, in the workout and in the routine. Records and "last time" compare only the same edge and grip
- `e-44` The workout's start and end can be corrected, with a mark whether they are confirmed. After a forgotten *Finish* the app offers the last ticked set (`e-35`) as the end
- `e-45` The training load takes any session (sport, minutes, session RPE), not only a workout. Time that two sessions share counts once; which RPE counts is a labelled convention for the plan
- `e-46` A program day may have no exercises: climbing, another sport or rest. The counter of the next session (`e-36`) knows it

## M3f — Climbing (D30, approved 2026-12-18)

**Built in two parts (Kuba, 2026-12-25, `research/repos/climbing-sessions.md`).** *Part 1*, right after M3e part 1, because climbs that
are not logged are lost: sessions, venues, scales, climbs, routes, shoes and a simple list (items 2, 3, 3b, 5b, 12, `f-1` to `f-3`, `f-5`,
`f-7` to `f-12`). *Part 2*, after the literature pass (item 1): views, rough range, pain log, benchmark tests, warm-up list (items 4, 5, 10, 11,
`f-4`, `f-6`, `f-13`, `b-31` to `b-35`). Part 1 waits for no study. The M3f plan updates the spec (D30, §3), which still names an
ordinal index and an existing load.

Climbing is Kuba's main sport. Design inputs from
`research/apps/bodyweight-and-climbing.md` (TopLogger, Redpoint, Boulderama):

1. **Climbing literature pass first.** Finger strength and hangboard
   training, grip and pulling strength, common injuries (finger pulleys,
   shoulder), session load. None of the 497 SBS-archive studies is about
   climbing (`research/literature/study-triage.md`), so this is a new
   search; results go into a new register `docs/evidence/climbing.md`.
2. **Climbing session** as a training type with duration × session RPE
   (sRPE load, spec §3), so climbing counts in training load next to
   lifting. *Decided 2026-12-24:* the load is only in the spec so far;
   M3e builds it, M3f and M5 (`t-10`) use it (`research/repo-merge.md`).
3. **Logbook**: each climb with the grade in its own scale (Font, V, UIAA,
   French or the gym's colour circuit) plus an ordinal index for charts;
   style (boulder / lead / top rope); attempts; send or not; optional
   gym, wall angle and hold-type tags.
4. **Views**: grade pyramid, best sends over time (e.g. top 10 in the last
   60 days), sessions per week. One chart per scale; boulder and rope never
   mix. Another scale is shown only as a rough range with its sources, as a
   hint, never in a chart or record (Kuba, 2026-12-24,
   `research/repos/climbing-grades.md`). Charts are conventions, not physiology.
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
   *Rules added 2026-12-25* (Kuba; the defaults are conventions, not
   physiology):
   - **Sports** also include skiing, snowboarding, paragliding and yard work
     (such as splitting logs). A hike up to a launch is its own session.
   - **Active time** is an optional field next to the total time, for sports
     with long breaks (ski lifts). The load uses it when it is known, else the
     total time, and says which one it used.
   - **"Counts as training"** is a switch per session with a default per sport:
     on for skiing, snowboarding and log splitting, off for paragliding and
     light yard work. Only sessions with it on make the day a training day.
     This narrows D33, where every logged session does, so the M3f plan amends
     D33 and `training-day-v1` (rule 4). The load counts every session.
   - **Yard work** counts in the load, never as strength sets or e1RM. An
     optional "grip/forearms tired" tag on any session is shown next to the
     next climbing session, as a note and not as advice.
   - **Watch:** sessions are recorded in Apple's Workout app ("Other" where
     there is no type) and matched by M3h items 2 and 7. Watch calories are
     never added to the TDEE.
   - **To check:** whether the watch's 1–10 effort rating is in the Health
     export and can prefill the session RPE; the paragliding study
     (Wilkes 2017, about 1.7 MET in flight, 4 pilots; only the abstract seen)
     before any register entry cites it.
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

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `f-1` Grade scales: a default per venue first (Kuba's gyms differ, colours or grades), then per discipline; own scales as an ordered list of labels with a colour and an optional Font range as a rough guide; sample grades under each scale name. Start with Font, V, UIAA, French and own; no Saxon. **Decided 2026-12-24** (`research/repos/climbing-grades.md`): a colour's range is what the gym says, or "not known", or Kuba's guess marked as one. *Proposed there:* a grade's place in its scale is worked out, never stored; a used label is hidden, not deleted; changed colours make a new scale
- `f-2` Session form, the same for new and edited: venue (last used first), start and end, default discipline, session RPE, note, shoes. The duration is the span of the session. A prefilled time counts as not confirmed until touched
- `f-3` *(Changed 2026-12-25: `f-7` replaces the project mark, `f-8` the three facts)* Climb form: two big buttons, *sent* and *not sent*, none preset; then the grade, opened at the last one used; the rest optional, also after the climb. Store three facts (sent, first try, repeat) plus tries, time, an optional project mark, and the scale and grade text with every climb. Boulder, lead and top rope per climb, room for more
- `f-4` Views: top sent, top attempted and top flash as three facts; sessions under month headings with a count
- `f-5` Anything detected or imported can be hidden or corrected
- `f-6` A short warm-up list at the start of a session, sharing e-7, behind a link. Its content waits for the literature pass

**From the climbing review (decided by Kuba 2026-12-25 unless a line says otherwise, `research/repos/climbing-sessions.md`):**

- `f-7` **Route record**, optional: venue, sector, name or short description, discipline, grade, project yes or no, gone since. Climbs of several sessions point to it. Never needed for logging; a climb can become a route later. *Proposed:* the climb keeps its own copy of the grade, so a new grade never changes the past
- `f-8` The form asks **what came before today: new, tried, sent, or not known**. The app works out flash, repeat and flash rate. One entry holds the tries up to and including the send; a lap after it is a new entry. Empty tries mean "not counted", never 1
- `f-9` *Proposed:* **one kind of session** for climbing and the other sports of item 5b, with session RPE and confirmed times; the climbs are stored inside it. Every climb belongs to a session, and the length never comes from the climbs
- `f-10` **Kuba's idea:** a session starts with *bouldering or rope* and *indoors or outdoors*, and the form shows only the matching fields. One tap switches a single climb; an evening with both is one session. Venues: gym, LED board (board and angle), spray wall, outdoors (crag, sector, conditions such as dry or damp, typed). No partner, no number of pitches
- `f-11` Climbs logged live get their time by themselves; typed later, the time stays empty and the order is kept *(proposed)*. A forgotten end: the app offers the last climb, not confirmed until tapped
- `f-12` Optional under "more": top reached with rests (rope), felt easier or harder than the grade. *Proposed:* time since the last try on the live screen, without a target
- `f-13` *Proposed, part 2:* a route page ("sent on day 4 after 23 tries"), a list "tried, not sent" per venue, gone routes hidden and never deleted; the pyramid counts climbs, never tries
- *Not wanted:* guided blocks, "climb later" list, stars, session goal, on-sight, sessions found from gaps, import from board apps

**From Kuba's books (chosen by Kuba 2026-12-25; `b-` codes in *From the books* below):**

- `b-31`, `b-32` Pain 0–10 during the session and about 24 h later, with optional trigger, side and the load where it starts; "worse, same or better than last time" next to the last load. Any limit is a labelled convention
- `b-34` Self-tests chosen by Kuba among the benchmark tests (knee-to-wall in cm, heel raises per side), with a retest date. Never a diagnosis
- `b-35` Passive, active and stronger active hang as separate exercises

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

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `r-1` Interval session types as a starting list for the literature pass and the drills library; running cadence as a plain number if the export has it
- `r-2` Compare with own earlier runs on the same route, once routes are imported
- `r-3` Time in heart-rate zones, labelled as Apple's estimate, with the limits used stored; heart-rate-reserve zones are looked at in the literature pass
- `r-4` The literature pass looks again at the cardio and sprint studies excluded before running had a milestone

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

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `c-4` *(D36)* The caffeine timeline names the source of every dose (drink, supplement, mate filling) with its quality, and draws a theanine dose as its own mark next to the curve, never inside it. A mate filling is spread evenly over the session, which the chart says; the measured shape is front-loaded
- `c-1` Preview a setting on Kuba's own last evening, for example caffeine left at a half-life of 3, 5 and 7 hours, with the one in use framed
- `c-2` The few inputs of the engine asked one per card
- `c-3` A bedtime from the usual wake time minus the chosen sleep need, both `assumed`, starting from real recent bedtimes; the latest bedtime for 7 hours; "in 7 h 20 min" under a chosen time

**From part 1 of the missed repository reviews (2026-12-25,
`research/repos/supplements-and-caffeine.md`; Kuba's decisions the same day):**

- `c-4` *(decided)* "Last coffee by" in four states — any time, by HH:mm, too late for another, already over — computed from the room left under the bedtime threshold **after** the caffeine already in the body. The naive version, which uses the whole threshold, makes the answer a constant (bedtime minus five hours on every day, dry or not). The threshold, the dose it assumes and the evidence level are named on screen, so it reads as arithmetic and not as a cutoff rule (register: ~100 mg near bedtime, `low`)
- `c-5` *(decided)* The bedtime threshold becomes a stored setting beside the caffeine half-life and the target bedtime, all three together in M4, not in M3g
- `c-6` **Before `residualCaffeine` is written:** our `caffeineDoses()` returns `{ time: 'HH:mm' | null }` with no date and no time zone (`src/engines/nutrition/foodMath.ts`), so it cannot look back across midnight and the bedtime residual would miss every evening dose. The dose type grows a date and a zone in M4
- `c-7` *(deferred to the M4 plan, Kuba 2026-12-25)* The other structural points of that review: a bounded look-back (48 h), a plot window tied to the day on screen rather than to "now", the threshold crossing solved analytically instead of scanned, a curve sampled at each dose instant and the moment before it, and a bedtime before noon counted as the next calendar day
- Not adopted, with the reason: an absorption phase and a peak time (no source for the absorption half-life in any of the three projects), sleep-impact bands and a "sleep readiness" number (rule 6, and two of the three cuts have no source), caffeine guessed from a product name (rule 3), supplement dosing templates and catalogs (D16)

## M5 — Timeline and Today view

**Layout on the iPad and the notebook** (Kuba, 2026-12-25): one adapting layout,
never a phone build and a desktop build. The content cap (`#root`, 50 rem,
centred) is already in; this milestone adds the wide-screen part, because the
24h timeline and the weekly review are what need the width:

- Two columns only where a page is already a list and a detail: history and the
  workout, the food day and the amount screen, a measurement chart and its
  table. Everything else stays one column at every width.
- Container queries on those pages, not media queries on the app, so one
  component tree and one set of tests serve both.
- The 44 px touch targets stay at every width (they cost nothing with a mouse
  and matter on the iPad), and the tap budget is still measured on the phone.
- Not planned: phone-only navigation, a separate route tree, or a desktop-only
  screen.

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

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `t-1` Today cards: name, age of the last value, one value, small chart, arrow to the metric page (h-5). An old value looks old; "as at 17:00" on a day still running. A small fixed set first, choosing and ordering later
- `t-2` Morning card in sentences: "6 h 50 min, your 7-day average is 7 h 05 min", in blocks for the night, on waking and yesterday. The baseline is a median or trimmed mean with its number of days, days left out named; computed once, with its time. No verdict word
- `t-3` "More data needed" everywhere an engine cannot answer yet: what is missing and how many days are left
- `t-4` Quick-actions "+": few big entries chosen by Kuba, the best guess for the time of day nearest the thumb
- `t-5` Logging calendar with the workout's name on the day and a grid per year for gaps; a week strip marked *logged / incomplete / nothing*
- `t-6` The week as a grid (7 days × kcal, protein, fat, carbohydrate) with logged or remaining; energy written as a sum, eaten − burned = difference; macros per day as bars. This also answers "why did the scale move"
- `t-7` Nutrient bars with a tick for the target and a shaded zone for a range
- `t-8` A "how is this computed" sheet for TDEE, targets, e1RM and load: formula, inputs, link to edit them, evidence level, range. Short help next to the setting it explains; tips can be hidden, with where to turn them back on
- `t-9` Weekly review: "before → now" in neutral colour, a 7-day over a 28-day line, averages per weekday, time and load by sport
- `t-10` Training load, 7 days against 28: both numbers, per sport plus a sum labelled a convention (Kuba, 2026-12-24), from a minimum number of sessions, days left until it can be shown; no verdict word
- `t-11` Sleep ledger in hours against the stated need, with the number of nights

**From Kuba's books (chosen by Kuba 2026-12-25; `b-` codes in *From the books* below):**

- `b-39` Weight, waist and strength over a month, side by side, next to the goal
- `b-40`, `b-41`, `b-43` Hard training, short sleep and a deficit shown together as facts (after the sleep studies are read); one change at a time; steps against Kuba's own usual level
- `b-42` A target is a band, for example ±10 % for energy and protein (a convention); no text asks to make up for yesterday
- `b-65` An easier session offered after poor sleep, and rest when unwell. It names the facts behind it, uses no readiness score (rule 6), and Kuba decides. Evidence `unknown` until a source is read
- `b-66` A walk or a light session suggested between hard days, without a claim that it speeds recovery. Evidence `unknown`

## M6 — Energy v1

The MF review maps their published method onto spec §6. Every formula change
is a new `algorithmVersion` with a changelog entry (rule 4), side by side
with v0 (rule 5).

1. **Backtest harness first** (`tools/`): 30-day weight-change prediction error and day-to-day stability of the estimate, on the golden fixtures and later on Kuba's export (kept out of the repo, D22). Constants are chosen on that frontier. **Extended 2026-12-24** (`research/repos/energy-and-body-clock.md`, review 5): add a simulated world with a known true maintenance and weight, scored week by week with named metrics (error half-life, settling week, overshoot, crossings of the truth, recovery weeks after a water spike, a refeed, an illness or a run of sparse logging), and — which no reviewed project does — a check that the truth falls inside the stated range as often as the range claims.
2. **Missing intake:** use logged days only; hold the estimate below 4 of 7 logged days; never start from a missing value (§6.1, §6.6).
3. **Calendar-day regression window (14–28 days) with a range** (§6.3, §6.5). **Kuba, 2026-12-24:** items 2, 3 and `n-1` are three descriptions of what one scalar filter does (review 5). Build both behind one interface — the regression with an explicit hold, and a filter whose observation is that regression — and let item 1's numbers choose. Whichever wins, a window refreshed more often than its own length makes consecutive estimates share their data: say so in the range or step the window by its length. *Changed 2026-12-24:* the harness also picks the window, 14, 21 or 28 days (`research/repo-merge.md`).
4. **Partial-logging flag:** a day under 50 % of the week's other logged days is offered to Kuba as "incomplete" and becomes missing if confirmed.
5. **Robust weight update for water spikes** (§6.2).
6. **Symmetric energy density:** if 7700 kcal/kg is revisited, use the same value for gain and loss; it stays `assumed`.
7. **Goal ETA as a date range,** labelled `assumed`; weekly check-in **[decision: weekly vs daily target updates]**.
8. **Wearable workout calories** (later Apple Health) never feed TDEE as `measured`; smartwatch calories during lifting disagree with lab measurement (yun-2026). LIT
9. **Weigh-ins outside the morning routine** (Kuba, 2026-12-20): wake times vary (6:00 to 11:00), and some days only a later weigh-in is possible. The rule stays "morning, after toilet" (spec §3): a state, not a clock time. Until this is built, a day without a morning weigh-in is left empty rather than logged later. Proposal: an optional per-day mark "not a morning weigh-in" (a `Reading` source or a flag); the trend then skips or down-weights that weight. Weight would be the backtest harness's (item 1) test of the effect. A new `algorithmVersion` (rule 4). **[decision]**
10. **Data sufficiency for `ewma-v1`** (from the external review, 2026-12-20): show what the estimate rests on: days recorded, days with complete intake, imputed days, weight coverage. Confidence comes from those numbers, not from a record count alone. `legacy-ewma-v0` and its 28-record rule stay as they are (rule 5).

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `n-1` A held TDEE looks held: date of the last update, its own mark in the chart, a range that grows with the age of the data, the reason in words. Kuba decided on 2026-12-23 that this waits for M6. The backtest compares 3, 4 and 5 logged days of 7
- `n-2` Missing data never reads as "0 kcal", "balance" or "at target"; words follow the rounded number; incomplete days stay out or are marked
- `n-3` Trend over calendar days: gaps filled on a straight line, capped in length, marked, and kept out of confidence. Filling plus factor 0.1 per day reproduces MacroFactor's simple trend, a private test case for `ewma-v1`. If past values may move (decision 12), the TDEE of a day keeps the value it used
- `n-4` Weekly check-in (decision 11): short steps shown only when needed, then the new targets with one sentence and the reason per change, *accept* or *not this week*; a quiet badge when one is due. After a long gap the targets are held and it says what is missing
- `n-5` *Decided 2026-12-24:* only accepted weekly targets are stored, one record per week (`research/repo-merge.md`). Before: store the targets, TDEE, weight and goal that were used on a day (`TargetSnapshot`; storage change). Today a changed goal rewrites old days (decision 46)
- `n-6` Body goals with a history (wanted by Kuba, 2026-12-23): target weight, start, rate in % of body weight, end date as a range; *closed* and *reached* are different; the effect on kcal is shown while choosing, next to own averages. Placement: decision 45
- `n-7` Weight changes over 7, 14, 30 and 90 days, a weekly rate over three weeks, steps per month towards the goal, a 30-day projection as a range; energy from the rate is `assumed`
- `n-8` A fixed TDEE for illness or travel, shown as `assumed`, and a start date that leaves old, poor data out
- `n-9` A starting target from Mifflin–St Jeor with ±10 %, labelled "from equation", until there is a TDEE
- `n-10` A comparison view of two algorithm versions, the new one marked experimental, instead of a choice
- `n-11` Suspicious days listed once a week for confirmation (item 4)
- `n-12` (Kuba, 2026-12-25) An option for who sets the targets: the app, the app and Kuba together, or Kuba alone. The weekly check-in (`n-4`) has to follow it; details in the M6 plan
- `n-13` (Kuba, 2026-12-25) Look at whether targets should differ on very hard days. Exercise never goes into the food log as negative kcal: the TDEE already contains the usual training (`research/repos/food-logging.md`, idea 28)

**From Kuba's books (chosen by Kuba 2026-12-25; `b-` codes in *From the books* below):**

- `b-44` Before a target changes: is the goal moving, is strength moving, were enough days logged? The reason is stored with the change (widens `n-4`)
- `b-45` An option for about 20 % less carbohydrate on rest days, so the day's energy falls too; off by default, in a deficit or at maintenance only. A convention
- `b-46`, `b-47` Goal picker that explains recomposition and also shows a goal as % of maintenance; the way back to maintenance as a visible phase
- `b-68` A mode without a food log for busy weeks, with only the weight trend. The TDEE is held (`n-1`) and intake stays missing

## Food follow-ups (`d-2` and `d-17` to `d-20` right after M3g part 1; then **[decision 44]**)

Small steps after M3d, from the screens digest (2026-12-23). Proposed unless a line says
otherwise. Lines marked *L* were decided by Kuba on 2026-12-25, from the review of five food
apps (`research/repos/food-logging.md`); *R* the same day, from the review of recipes
(`research/repos/recipes.md`).

**Order** (Kuba, 2026-12-25): `d-2` → `d-17` to `d-20` and the barcode part of `d-3`, none with a
storage change → M3g part 2 and M3p → one storage step with `d-5` and `d-6`, and with the
fields of `d-10`, `d-23`, `d-24` and `d-25` → the rest, open.

- `d-1` Pick several foods, then log them together (Kuba prefers it, 2026-12-23); optional, so one food stays as quick as now. *L:* waits. Decided after some weeks with `d-2`, which saves about the same taps. If built: one review screen with a total, last amounts, one save for all, and a scanned food joins it
- `d-2` Recent rows show the last amount with its kcal and macros, and a "+" logs it without opening the food. *L:* the list stays open and offers *Undo*; *Save and next* on the amount screen goes back to the list; the last amount from the same meal comes first; no "+" on a food never logged
- `d-3` Search field on the day view; *most frequent* next to *recent*, counted per meal; try search at the bottom on the iPhone. *L:* a barcode number typed or pasted into the search finds the food
- `d-4` Day view: kcal and protein in each meal heading, a "+" on every meal, "back to today", a thin totals line while scrolling
- `d-5` Day totals for sugars, saturated fat and salt (wanted by Kuba, 2026-12-23); storage change. Older entries are filled when their food was not edited since, the others stay "not known"; recipes with a gap show "at least" (decided 2026-12-23, `research/repos/food-data.md`)
- `d-6` Entries show the serving used, "piece (150 g)"; new optional field. *L:* in one storage step with `d-5`. The entry keeps the serving's name and the size of one; the count comes from the amount. Half servings are possible (changes M3d Q37). Old entries are filled when the food is unchanged and exactly one serving fits. The filling happens after a sync, not in the migration (`y-6`, Kuba, 2026-12-25)
- `d-7` Tap a nutrient to see the day's foods sorted by how much they gave, unknown ones listed too. *L:* also for one meal, from the kcal in its heading (`d-4`)
- `d-8` Amount screen: the day after this entry for energy and protein, the three values of d-5, favourite. Quick add shows the energy summed from the macros
- `d-9` A food shows its barcode and the date its values were last checked. *L:* "check again" compares it with Open Food Facts, and Kuba accepts each changed value
- `d-10` Recipes that make N portions, next to weighing (wanted by Kuba, 2026-12-23), with values per portion; create and log in one go. *R:* the number and its word ("portions", "pieces") go into the storage step of `d-5` and `d-6`
- `d-11` Vitamins and minerals on their own page with the share of kcal that has data, no targets (agreed 2026-12-23 as a second step). Decided 2026-12-24 (`research/repos/food-databases.md`): European values first, from the Danish, Dutch (NEVO) and German (BLS) databases, in that order; which of the three stay is decided later; USDA only for starter foods without a European match, never for selenium, enriched foods in the version without additions. Ten nutrients on top, the rest behind "show all"; no iodine for now. Foods can be linked by hand to a similar one (decided 2026-12-23, `research/repos/food-data.md`)
- `d-12` "Nothing eaten" as an optional mark, small and out of the way (Kuba, 2026-12-23)
- `d-13` Later: move, copy or delete several entries, or change their time, each with *Undo* (*L*); duplicate a food; split a logged recipe into its foods and save a meal as a recipe; enter kcal and get the amount; ingredients text on own foods; own dishes grouped by restaurant; salt from sodium for 14 imported foods
- `d-14` For the local-model spike (D35): text of up to 500 characters, result reviewed first; a photographed label only on Kuba's own machine, confirmed by hand
- `d-15` (Kuba, 2026-12-25) Foods of the German BLS in the food search, with translated names. BLS brings English names of its own; Czech ones would be ours. Own foods stay first; the errata are handled before the import; CC BY 4.0 asks us to name the source and our changes. Needs its own plan and a line in spec D32. *L:* BLS foods show only when searched, below the own foods, not in the library list; the search folds ß, æ, ø and ł
- `d-16` (Kuba, 2026-12-25) EFSA reference values next to the vitamins and minerals, as a step after `d-11`, whose first version has none. The values go into the evidence register first
- `d-17` *L* The last such meal as one row on the add screen: "Breakfast yesterday · 4 foods · 520 kcal · Add". Uses the copy that exists
- `d-18` *L* The amount field takes "450-120", a jar weighed before and after
- `d-19` *L* The barcode lookup reads the values "as sold". Today most products that also have values "as prepared" come back empty (six of seven tested 2026-12-25). If only prepared values exist, the app says so
- `d-20` *L* One serving from Open Food Facts as a chip, next to the whole package
- `d-21` *L* The search forgives one wrong letter, only when nothing else is found; with `d-15`
- `d-22` *L* Time since the last food, worked out from the entries that have a time. No timer, goal, streak or health claim
- `d-23` *R* The source link of a recipe as its own field, in the storage step of `d-5` and `d-6`. Until then the link and "for 4" fit in the recipe's note
- `d-24` *R* `d-6` for recipe ingredients too: serving name, size of one, and weighed, serving or guess, in the same storage step. The recipe editor gets the serving chips. Old ingredients stay "not known"
- `d-25` *R* An own set of simple icons for foods, as in MacroFactor (whose icons may not be used). First step: look for a set with a free licence, or draw one. The icon's name is one optional field, in the same storage step
- `d-26` (wanted by Kuba, 2026-12-25) Read a nutrition label from a photo, as MacroFactor does. *Proposed:* first a field for text that the iPhone read from the label (Live Text, which lists Czech), sorted into the nutrient fields by our own code and checked by hand before saving; no new dependency, and the photo never reaches the app. If that is too clumsy, text recognition inside the app (a new dependency, rule 10) or the model of `d-14`. *First test, 2026-12-25 (Pilos Camembert, Czech and Slovak, dim light, iPhone 14 Pro):* all nine numbers came out right and in the order of the label. What the reader has to take: the number on the line after its name, empty lines, names in two languages, a name split over two lines, lost diacritics ("Bilkoviny"), wrong letters ("z tono cukry")
- `b-59` (Kuba, 2026-12-25, from his books) Household measures next to grams, `estimated`; "raw", "dry" or "cooked" in a food's name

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

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `a-1` Recovery view: each value against its own baseline on one "usual range" band, the window and the number of nights written on it; median or trimmed mean; wrist temperature as a difference from the baseline; no "from yesterday" for HRV
- `a-2` Subjective scale with a plain scale, no artwork
- `a-3` One night with at most two lines at once, switched by small tiles; stages marked "estimated"
- `a-4` Hydration from the drinks in the food log, no second list
- `a-5` A home and a gym version of the same routine, by equipment
- `a-6` Planning help: average logged RIR beside the target, sets per muscle inside the routine editor, a note when the load step is what blocks progress, a lower prefill after a long break, a last set to failure that adjusts the next load, an occasional check of the RIR estimate
- `a-7` (Kuba, 2026-12-25) A suggested load for a swapped exercise, from the old one, as a weight or a range (`low`, or a convention). Kuba will test it in the gym; how it is calibrated on his own logs is worked out in the 1.1 plan. Nothing is suggested without enough data
- `a-8` (Kuba, 2026-12-25) More weight is suggested only when **all** working sets reach the top of the range at the target RIR or easier; each set has its own next target. `low` until studies are read (`research/repos/strength-2.md`, *Proposed rule*)
- `a-9` (Kuba, 2026-12-25) When the next existing load is a big jump, first some reps more than the range. What counts as big is a convention
- `a-10` (Kuba, 2026-12-25) "The same load felt harder" as one plain fact in the stall help (`b-50`); no score. A study first

**From Kuba's books (chosen by Kuba 2026-12-25; `b-` codes in *From the books* below):**

- `b-48`, `b-49` Progression rules stored with the exercise or program, always a suggestion with its reason; a check of the effort estimate after a set to failure
- `b-50`, `b-51` Stall help that first asks whether Kuba is tired, with an easy week he can edit; own weekly sets next to progress per muscle
- `b-52`, `b-53` Lighter starting loads after about a month off (numbers from one author); a shorter version of a workout
- `b-54`, `b-55` Ladders of variations with a "move up when" rule; set marks for belt, sleeves, wraps, straps and paused reps (decision 18)
- `b-64` "How sore do you feel?" in the morning, one or two days after a workout (Kuba, 2026-12-23). Shown next to that workout; it changes nothing until studies are read. Open: which day, whole body or per muscle, the scale

## 1.2 — Meals and planner (D24)

**In two parts** (Kuba, 2026-12-25, `research/repos/recipes.md`). *Part 1, recipes:* fields and steps, paste import, the spike with
Kuba's links, link import, cook mode (`m-1` to `m-4`, `m-8`, `m-9`, `m-13`, `b-56`, `b-57`). It may move forward any time after the storage step of `d-5` and `d-6`.
*Part 2, week plan and shopping list:* the rest. The plan is made by hand first; the generator below comes only if it is
missed in use. The 1.2 plan updates spec D24. Lines marked *R* were decided in that review. Plan, list, things at home and the log of cooks are own
tables; a planned meal is never a food entry.

- **Planner:** (generator, only if missed) own foods only; lock a meal and regenerate the rest; shuffle one meal; objective switch (least waste / most variety / tightest macros); deterministic seeded engine for tests. NR
- **Grocery list:** in base units, aisle grouping and pantry flags. No pack-size rounding in the first version (*R*). NR
- **Recipe import:** in part 1; see `research/recipe-import.md` (paste first, then links through the Pi server; Cook4Me only as manual-mode steps). NR
- **Cook mode:** wake lock and step timers. NR

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `m-1` Recipe fields: steps as a list with optional headers, reorder, one total time, source link, a short note per ingredient, "dry" or "cooked" in the food's name, an optional cooker step with setting and time
- `m-2` Cook mode: one step per screen in large type, "n of N", ingredients one tap away, timers from a step. Ingredients per step only when set by hand. *R:* several timers at once, stored as an end time so they survive a sleeping phone; a sound on a locked iPhone needs M3p
- `m-3` After cooking: ask for the cooked weight, offer to log a portion, keep a note for next time. *R:* a log of cooks with date, portions, cooked weight and note
- `m-4` A portion stepper rescales the ingredients, and the shopping list uses the same number
- `m-5` Week plan: days with recipes, single foods or a note (energy unknown, not 0); move, remove, lock; add from the recipe; copy an earlier week; energy and protein against the target; one tap turns a planned meal into an entry
- `m-6` Shopping list: the same food merged and scaled, a review before adding with the count on the button, shop sections, free text, recent items. *R:* each row knows its planned meal and portions, so a changed or dropped meal corrects the list and ticked rows stay; amounts that cannot be converted stand side by side ("2 pcs + 150 g"); "not today" on a row
- `m-7` A short list of what is at home; staples count as present but keep their nutrients; filter own recipes by "one ingredient missing", ingredient, meal and time
- `m-8` Import: one row per ingredient beside its original line, a matched food stays `assumed` until confirmed, spoons and pieces converted to g or ml, lines easy to delete, nothing saved before the review. *R:* the original line is kept; corrections are remembered and can be deleted; an unclear range or yield is asked. Proposed: a line without an amount or a food stays as "not counted", with the reason; the reader copes with the Czech and Slovak forms listed in the review
- `m-9` A few own tags; a variant is a copy
- `m-10` *R* A meal planned for "some time this week", without a day. This is also the queue of recipes seen by name in Samsung Food
- `m-11` (Kuba, 2026-12-25) Saved meals: "my breakfast" opens into its foods when it is logged; a recipe stays one entry with a cooked weight
- `m-12` (Kuba, 2026-12-25) Log a share of a planned or copied meal, such as 80 %; a meal heading shows planned and eaten kcal (widens `m-5`)
- `m-13` (proposed) Link import: repair broken recipe data before giving up; say when a link is already in the library; the Pi's route takes only HTML, with a size and time limit, and refuses private and Tailscale addresses, also after a redirect

**From Kuba's books (chosen by Kuba 2026-12-25; `b-` codes in *From the books* below):**

- `b-56` Active and total time, yield in pieces, season, a base dish with variations (widens `m-1`)
- `b-57` On import: flag a printed kcal far from ours, ask raw or cooked, never take a diet label from the source (widens `m-8`)
- `b-58` Planner: swaps at equal energy, portion sizes, cooking days, meals out, Czech season

## Export and native app

From the screens digest (2026-12-23), proposed:

- `x-1` Analysis export: one tap for everything plus groups, one sentence on what is inside, no identity data
- `x-2` (Kuba, 2026-12-25) "Delete all data". It must offer an export first and, with sync on, say clearly whether it empties this device or all of them. *Detail:* and how many changes are not sent yet
- `w-1` Native app, if ever built: log a climb, grade and result with the Action button; one task per screen; height detection with the altimeter that can be hidden or corrected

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
- **From Kuba's own notes** (`research/notes/kuba-notes.md` §7 and §8, 2026-12-23; abstracts
  read, nothing added to a register yet): deload trials (coleman-2024, pancar-2026), sets per
  session (remmert-2026), warm-up near the working load (ribeiro-2020, viveiros-2024),
  carbohydrate as the remainder (henselmans-2022, -2026), cardio next to lifting
  (schumann-2022, steele-2021, milanovic-2015), exercise order and split (nunes-2021,
  ramos-campo-2024), myo-reps (bradshaw-2026), protein (tagawa-2022).
- **Climbing pass, from Ben Galper's programs** (`research/screens/ben-galper.md` §6 and §8):
  carry-over of gym grip work, dose of static holds, overloaded lowerings with elbow and
  shoulder load, extensor work.
- **Monthly literature watch:** three saved PubMed queries (in `research/literature/journals.md`), run by hand or as a `tools/` script **[decision]**.

- **From Kuba's books** (`b-61`): the claims to check are listed in the private library repo, `notes/books/README.md`.
  First those that a chosen line waits for: short sleep in a deficit (`b-40`), soreness (`b-64`), pain limits (`b-32`),
  the knee-to-wall test (`b-34`), and easy sessions or walks as recovery (`b-65`, `b-66`).

## Content track (parallel)

- Short technique notes per main lift in our own words (what is individual vs what to avoid), with no injury-risk numbers. SBS **[decision]**
- Glossary of estimate terms.

- `b-60` One layout for technique notes: what is individual (stance, grip, depth) and what to check. *Not asked, from the books.*

## Deferred, no milestone

From the review-fixes plan §7; each comes back only when its condition is met:

- **Property-based tests:** would need a new dependency (fast-check), so Kuba approves it first (rule 10). Ask when an engine would clearly benefit.
- **Licence:** only needed if the code is meant for reuse by others.

## From the books (2026-12-23, chosen 2026-12-25)

The digest of Kuba's books proposed 64 lines, `b-1` to `b-64`, and nine questions. They stood only in his private library
repo (`notes/books/roadmap-proposal.md`, with the full text of each code) and were missing here until 2026-12-25.
Kuba chose in groups; the chosen lines are in the milestones above. The programs are paid and stay out of this repo.
`b-65` to `b-68` are ideas that the book notes had dropped or advised against, and Kuba brought in.

**Offered and not chosen; comes back only if Kuba asks:** a total to reach and back-off rules (`b-5`, `b-9`), targets from
an earlier set (`b-6`), full tempo (`b-11`), clock sets (`b-12`), a free-choice slot (`b-17`), a program that bends (`b-20`),
add-on sessions and the program view (`b-21`, `b-23`), bands as a level (`b-28`), effort help text (`b-29`), warning signs per
area (`b-33`), a meal or symptom note (`b-37`), a food-and-symptom test, a morning and evening checklist, energy moved
between days, neck and hips as tape sites, a program with fewer days, a depth mark, mood or hunger per meal, skinfold,
counting portions, a movement-pattern view.

Only if program sheets are ever imported: Excel turned rep ranges into dates in them (`b-63`).
The book notes also skipped 108 ideas themselves, with the reasons there. Kuba was asked about five of them (flexed arm and
glutes as tape sites, depth mark, mood or hunger per meal, skinfold, counting portions); the rest are unsafe or unsupported
advice, content we may not copy, or defaults that our registers contradict, and a few small tags.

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
| Kalorické Tabulky import dropped (2026-12-25) | No import is built (M3d Q9 closed): Kuba does not use the app, prefers MacroFactor, and will use neither once this app is finished. Its one-day `.xls` export format is recorded as reference only | `research/apps/nutrition-and-recipes.md` |
| Caffeine sources and supplement ingredients (2026-12-25) | Generic caffeine drinks from the EFSA servings; yerba mate per gram of dry leaf, a filling spread over the session; supplement ingredient doses (L-theanine) shown beside the caffeine curve and never inside it | spec D36, `evidence/nutrition.md`, `evidence/circadian.md` |
| Log refit (2026-12-21) | Log keeps self-measured values; training day derived from Train with an override; sleep and weight via a Shortcuts inbox (spike); caffeine and alcohol from foods; drinks, not units; measurement sites; supplement log; Trenda import removed; new milestone M3g | spec D33, `plans/2026-12-21-owner-feedback.md` |
| History import and training areas (2026-12-21) | AutoSleep CSV and Apple Health history before M4 (M3h); AutoSleep values kept as listed; climbing logbook everywhere; running milestone M3r after M3f | spec D34, `research/apps/autosleep.md` |
| Recipe import strategy (2026-12-19) | Paste first, then links fetched by the Pi; Cook4Me only as manual-mode steps | `research/recipe-import.md` |
| Gap review (2026-12-21) | Web Push as M3p (failures and measurement reminders first, each use off by default); gap items §1–§14 adopted; local model spike after M3d; native app deferred | spec D35, `plans/2026-12-21-gap-ideas.md` |
| Screens digest (2026-12-23) | AutoSleep's bedtime and wake are `estimated`; M3e covers every workout type of Kuba's old programs (`e-1` to `e-8`); the date on the TDEE headline waits for M6; food: several foods at once, totals for sugars, saturated fat and salt, then more nutrients, portions next to weighing, optional "nothing eaten" mark; body goals with a history; no progress photos; no sandstone grades; no morning Breathe session | spec D29 (amended), `research/screens/README.md` |

## Open decisions for Kuba

Grouped by when they are needed. The M3d questions were answered on
2026-12-19 (plan §11); the list was renumbered then.

**Before M3e and M3f**

1. *Decided 2026-12-25:* M3e part 1, M3f part 1 (logbook), M3e part 2, M3f part 2 (`research/repos/climbing-sessions.md`).
2. Gym bar and plate set for the plate calculator; a warm-up scheme preference?
3. Which calisthenics skills are you training (for progression chains, 1.1)?
4. Climbing: which grade scales do your gyms and crags use (Font, V, French, UIAA, colour circuits)? *Answered 2026-12-21 (D34): rope too (top rope), outdoor as well, logbook in every venue.* *Partly answered 2026-12-23:* the gyms differ, some use colours and some grades; no Saxon scale. *2026-12-24:* start with Font, V, UIAA, French and own scales (`research/repos/climbing-grades.md`). Still open: which gym uses which, the order of its colours, and whether it publishes a range for them.
5. TopLogger has no export: bring your history in through a Strava export or a GDPR request to TopLogger, or start fresh? *2026-12-25:* Kuba also climbs on LED boards and spray walls, and brings nothing in from a board app. Open: TopLogger, which boards, and whether their grades are Font or V.
6. *Decided 2026-12-19:* split `forearms` into flexors and extensors (D29 amended).
7. *Decided 2026-12-19:* multi-week programs go in M3e (D29 amended).

**Recipes and food history**

8. *Decided:* the strategy on 2026-12-19 (paste first, then links through the Pi, Cook4Me as manual-mode steps); the place on 2026-12-25: part 1 of 1.2, which may move forward after the storage step of `d-5` and `d-6` (`research/repos/recipes.md`).
9. Your Kalorické Tabulky diary: a GDPR data-portability request, then an import adapter (kept as a suggestion, 2026-12-19).

**Before M5 and M6**

10. Sleep need for the ledger.
11. *Decided 2026-12-24* (`research/repos/energy-and-body-clock.md`): weekly.
    One observation per due week on a fixed check-in weekday, the window frozen
    for that week, and the pre-update prior stored so a refresh inside the week
    is not a second update. Targets move once a week (`n-4`). *Changed the same
    day* (`research/repo-merge.md`): the harness picks the window (14, 21 or 28 days),
    and the prior is not stored, because the weeks are replayed from the logs.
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
18. Set modifiers: do you use a belt or straps? *Straps: yes, answered 2026-12-22.* The belt is open.
19. Rename `hrvMs` to `hrvSdnnMs` (field exists in storage; needs a migration)?
20. Baseline window for recovery: 28 days or 60 days?
21. Which source writes your sleep to Apple Health? (The M3g spike checks; the
    inbox takes AutoSleep, decided 2026-12-22.)
22. Monthly literature watch: manual or a script?

**From the Hevy posts and Kuba's ideas (2026-12-19)**

23. *Answered 2026-12-21 (D33):* sites are waist, upper arm, forearm,
    thigh, calf, chest and shoulders, in M3g; the flexed upper arm added 2026-12-25. Still open: where goals per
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
33. Benchmark tests: which tests, and how often? (Before M3f part 2.)
34. *Decided 2026-12-21:* occasional measurements are their own small commit
    group after M3h, not part of M3g (D35).
35. *Decided 2026-12-21:* spike food-text parsing on the desktop after M3d.
36. Analysis export (adopted, D35): which columns? Proposed: weight trend,
    intake, protein, sRPE load, sleep, daylight minutes, caffeine at bedtime,
    pain, flags, annotation categories.
37. Sharing with friends: when? (Then accounts on the Pi and an app lock.)
38. *Decided 2026-12-21:* the Action button menu has a favourite drink with
    its time, "supplement taken" and "climbing session started".
39. *Decided 2026-12-21:* use a climbing type in Apple's Workout app if it
    offers one, otherwise *Other*; the M3g spike checks which.

**From the screens digest (2026-12-23, `research/screens/README.md`)**

40. *Partly decided 2026-12-24* (`research/repos/strength.md`): M3e starts with one storage
    step (set lines, routine link, set targets), then `e-9`, `e-10`, `e-1`, `e-11`, `e-13`.
    *Decided 2026-12-25* (`research/repos/strength-2.md`): M3e in two parts, and what the
    storage step also keeps (`e-35`). Open: is the "one set" view (`e-24`) wanted?
41. "% of max" on pull-ups in Ben Galper's program: of the added weight, or of body weight
    plus added weight? The pages do not say. Proposed: store the basis per set line.
42. Do his explosive pulls carry the same load as the lowerings? The linked video may show it.
43. *Decided 2026-12-24:* a myo-rep match set counts as one hard set, mini sets included; a
    stated convention, not evidence (`research/repos/strength.md`).
44. *Partly decided 2026-12-23:* `d-2` and then `d-1` are built right after M3g (*2026-12-24:* after its part 1, before part 2). *Decided
    2026-12-24:* the sources and nutrients of `d-11`
    (`research/repos/food-databases.md`). *Decided 2026-12-25*
    (`research/repos/food-logging.md`): `d-1` waits; after `d-2` come `d-17` to `d-20`, and
    `d-5` with `d-6` as one storage step after M3p, with four small recipe and
    food fields (`research/repos/recipes.md`). Open: the order of the rest, and `d-1`
    after some weeks with `d-2`.
45. Body goals with a history (`n-6`): in M6 or earlier?
46. *Decided 2026-12-23:* past days keep the goal they had then. M3g stores the goal offset
    and protein range with a start date (`research/repos/body-and-logging.md`, E2; plan §4.5, commit 6a).
    *Decided 2026-12-24:* no daily `TargetSnapshot` (`n-5`); only accepted weekly targets
    are stored.
47. A second MacroFactor export for the food-by-food log, or leave it behind (proposed)?
48. A test before M3h: switch AutoSleep's mode, export one week again and compare. Does the
    export follow the mode for old nights?
49. Use *Lights Off* in the evening to get the time to fall asleep (proposed: no)?
50. *Decided 2026-12-24:* the list of review ideas to drop is accepted, and a goal change
    counts at once (`research/repo-merge.md`, *Review of steps 6 and 7*).
    *Changed 2026-12-25:* Kuba went through the dropped ideas in groups; what came back is in
    `research/repo-merge.md`, *Second look at the dropped ideas*.
51. Which muscle groups should be added (`e-32`)? *Neck: decided 2026-12-23* (`b-2`). Open: hip
    abductors, or a finer split of the ones we have? (Before the M3e storage step.)
52. *Decided 2026-12-25:* the look of the app gets a short design step after M3g part 1, before
    the food follow-ups, because `d-2` to `d-4` rebuild the same screens: colours, type,
    spacing, the tab bar and shared parts, tried on the Food tab first. The wide-screen layout
    and the Today screen stay in M5.
    *Changed the same day* (`plans/2026-12-25-ui-design.md` §9): Log becomes a simple Today in this
    step; its actions and the 24h timeline stay in M5. The metric page (`h-5`) and "how is this
    computed" (`t-8`) come before M3h. Sleep gets its own tab once there is data. No global "+"
    (replaces `t-4`); a "+" on every meal and card instead. *2026-12-26:* themes are part of this
    step: white, beige, grey or black, a colour per area from a fixed set, neon, and a theme for the
    iPhone's red filter (§5 there); so are hiding and moving cards (§3) and a new app icon (§11).
