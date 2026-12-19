# Roadmap (proposal)

Status: **proposal, 2026-12-17; owner decisions of 2026-12-18 recorded**
(spec D29–D31, see *Decided* below). Built from the market and literature research in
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
**MF** MacroFactor, **SBS** Stronger by Science, **LIT** study triage.

## Where we are

Done: M0–M3c (energy engine at legacy parity, storage and imports, daily log
and Energy UI, strength engine, workout logger with routines, supersets,
rest timer and Hevy CSV import). Live on GitHub Pages.

## Overview

| Order | Milestone | Theme | Size |
| --- | --- | --- | --- |
| 1 | M3d | Food log | L |
| 2 | M3e (D29) | Logger additions: holds, body weight as load, plate and warm-up calculators, body map | M |
| 3 | M3f (D30) | Climbing: sessions, logbook, progress views | L |
| 4 | M4 | Circadian engine | L |
| 5 | M5 | Timeline and Today view | L |
| 6 | M6 | Energy v1 | L |
| 7 | M7 | Live use (3–4 weeks) | — |
| 8 | 1.1 | Strength planning and analytics, Apple Health import, recovery view, … | XL |
| 9 | 1.2 | Meal planner and grocery list | L |
| Parallel | Evidence track | Register updates from SBS, MF and the study triage | ongoing |
| Parallel | Content track | Exercise technique notes, glossary | ongoing |

Kuba chose M3d next (2026-12-18); plan: `docs/plans/2026-12-18-m3d.md`.
The order of M3e and M3f after it is still open **[decision]**.

## M3d — Food log (next)

Spec: D25, §7 M3d, open questions §8. Research inputs:

- **Data model**
  - Every food and log entry carries `source` (`label`, `fdc`, `off`, `own`, `estimate`) and a quality; a day total inherits its weakest entry (rule 3). NR
  - Nutrients are copied into each log entry and food edits are versioned, so fixing a food never rewrites past intake. NR
  - Recipes carry a cooked yield weight for batch cooking. NR
  - Each entry carries a time, so first and last meal times reach the circadian engine without a separate input. MF **[decision: timeline vs meal buckets]**
- **Speed**
  - Recents and favourites per meal and per time of day.
  - Repeat last meal, copy meal, copy day, free quick-add. NR, MF
  - Czech search that ignores missing diacritics ("rohlik" finds "rohlík"), offline. NR
  - Acceptance test: four scripted tasks with a tap budget (search with a non-default amount, re-log a known food, barcode, quick-add). MF
- **Food data** (closes §8). **[decision]**
  - Own foods typed from the label (`measured`).
  - A bundled generic subset of USDA FoodData Central (CC0) with Czech names.
  - Optional online Open Food Facts lookup by barcode, cached locally with ODbL attribution (`assumed` until checked). Checked 2026-12-18: about 22,400 products tagged for Czechia, about 76 % with nutrition facts but thin per brand and with entry errors; barcode lookups work from the browser (CORS open, 15 reads/min); anonymous search is often refused, so lookup by barcode only. An "Add to Open Food Facts" link covers missing products.
  - Kalorické Tabulky, MyFitnessPal and FÉR databases: not used or scraped. User entries are licensed to the company and the compiled database is protected by the EU database right (see `research/apps/nutrition-and-recipes.md`). Kuba's own diary can come out through a GDPR data request.
  - NutriDatabáze (ÚZEI): licence unknown, ask first. NR
- **Barcode** (wanted, D31; library **[decision]**)
  - iOS Safari has no working `BarcodeDetector`.
  - Proposed: `zxing-wasm` (MIT, about 1 MiB), lazy-loaded and self-hosted for offline use, with manual EAN entry as the fallback.
  - It is a new runtime dependency (rule 10). NR
- **Not in M3d:** AI photo logging (needs an outside service, D2); recipe import from a URL (CORS without a backend; 1.2 gets a paste-and-parse variant instead).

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
9. **Reference athlete**: Kuba follows Ben Galper's grip-strength work. If
   Kuba shares his workouts, they become example routines and hangboard
   protocols, labelled as coaching practice (evidence `low` per D26), and
   they guide which grip and finger studies the literature pass looks for.

## M4 — Circadian engine

As in the spec. Research inputs:

- No "best time to train" claim; morning vs evening training made no difference for body composition in xie-2026 (abstract read). Proposed new row in `circadian.md`. LIT
- Caffeine before evening exercise and sleep (al-sowayan-2026) to the D17 register entry. LIT
- Meal times come from timestamped food entries if M3d adopts them. MF
- The SBS journal list has no sleep or chronobiology journals; the monthly literature query B in `research/literature/journals.md` covers them. LIT

## M5 — Timeline and Today view

As in the spec, plus:

- **Morning summary card:** last night's sleep vs the 7 h line, timing vs usual, caffeine residual at bedtime, and (after 1.1 import) HRV and sleeping HR vs baseline. Facts only, each with quality and confidence. RS
- **Sleep ledger:** nightly sleep minus a stated need, value `assumed`. **[decision: 7 h line, own mean, or set by Kuba]** RS
- **"Why" panel and evidence badge** on every top-3 action: key point, level, sources, what is unknown. SBS
- **TDEE provenance badge:** "from equation" → "from your data (n days)". SBS
- **Adherence-neutral targets:** neutral colours on both sides of the target, no payback for past weeks. MF
- **Chart polish:** pale raw dots with a strong trend line, day / week / month toggle, fixed nutrient colours in `chartTheme.ts`, glossary links. MF
- **Quick-actions "+"** (weight, food, workout, caffeine). MF
- **Sleep on the timeline,** stages (after import) behind an "estimated" label. RS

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
1. **Apple Health XML import**
   - Streaming parse.
   - One sleep source per night.
   - HRV recorded during mindfulness sessions excluded.
   - Workouts deduped against logged sessions.
   - Rename `hrvMs` to `hrvSdnnMs` while no real data is stored **[decision]**. RS
2. **Recovery view** (confirmed by Kuba 2026-12-18): HRV (SDNN) and sleeping HR as 7-day mean vs 28-day baseline band, nights-out-of-range count, sample count; "usual range" calendar with a note when two or more metrics are out of range; training load alongside. No composite score. RS
3. N-of-1 experiments (unchanged).
4. Environment time series (unchanged).
5. Insight engine: habit flags vs next-night metrics as candidates, with the false-discovery warning. RS
6. Subjective scales next to the objective lines (BodyState users asked for this). RS
7. Hydration (unchanged).
8. → merged into 0.
9. Cardio: Zone 2 log, VO2max trend; Apple's VO2max labelled as an estimate. RS

## 1.2 — Meals and planner (D24)

- **Planner:** own foods only; lock a meal and regenerate the rest; shuffle one meal; objective switch (least waste / most variety / tightest macros); deterministic seeded engine for tests. NR
- **Grocery list:** in base units with pack-size rounding, aisle grouping and pantry flags. NR
- **Recipe import:** paste the ingredient list and parse it locally. NR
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
- **Injury register:** afonso-2026 (stretching does not prevent injuries). LIT
- **Monthly literature watch:** three saved PubMed queries (in `research/literature/journals.md`), run by hand or as a `tools/` script **[decision]**.

## Content track (parallel)

- Short technique notes per main lift in our own words (what is individual vs what to avoid), with no injury-risk numbers. SBS **[decision]**
- Glossary of estimate terms.

## Not planned (conflicts or impossible)

- **Scores:** readiness, recovery, strain and energy scores; strength scores, ranks and population standards. Rule 6; the honest variants are listed in `research/ui-patterns.md`.
- **Biological age:** D18.
- **Supplement advice:** D16.
- **Social and cloud:** social features, leaderboards, coaching, accounts, sync, AI photo logging, cloud AI chat (D2).
- **Native-only features:** watch apps, widgets, smart alarms, background notifications on iOS.
- **Gym route sync:** no public TopLogger API; Kuba uses TopLogger on its own (D30).

## Decided (2026-12-18)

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

## Open decisions for Kuba

Grouped by when they are needed.

**Before the M3d plan**

1. Food entries on a timeline or in meal buckets?
2. Food data sources: own foods + USDA subset + Open Food Facts (online lookup sends only the barcode)? Ask ÚZEI about NutriDatabáze? See the note on proprietary databases in `research/apps/nutrition-and-recipes.md`.
3. Barcode decoder: `zxing-wasm` (MIT, about 1 MiB, self-hosted) as the new runtime dependency (rule 10)?
4. Food names in Czech only, or Czech and English?
5. Your own diary history in Kalorické Tabulky worth importing (in-app export or a GDPR data request)?
6. Show product facts (ingredients, allergens) after a scan, without a score?

**Before M3e and M3f**

7. Order of M3e and M3f after M3d (M3d chosen first on 2026-12-18).
8. Gym bar and plate set for the plate calculator; a warm-up scheme preference?
9. Which calisthenics skills are you training (for progression chains, 1.1)?
10. Climbing: which grade scales do your gyms use (Font, V, colour circuits)? Boulder only, or also rope?
11. TopLogger has no export: bring your history in through a Strava export or a GDPR request to TopLogger, or start fresh? Do you climb on a Boulderama spray wall?

**Before M5 and M6**

12. Sleep need for the ledger.
13. Weekly or daily target updates.
14. Is it OK that past trend values shift slightly when new weigh-ins arrive?
15. Band around the target weight for maintain mode.

**Before 1.1 and the evidence track**

16. Protein default after reading the new studies.
17. Fat floor: keep 0.8 g/kg or consider SBS's height-based minimum?
18. Bulk rate: keep up to 0.5 %/week, or cap at 0.25 %?
19. PR noise band (stall-v2)?
20. Set modifiers: do you use a belt or straps?
21. Rename `hrvMs` to `hrvSdnnMs` (field exists in storage; needs a migration)?
22. Baseline window for recovery: 28 days or 60 days?
23. Which source writes your sleep to Apple Health?
24. Monthly literature watch: manual or a script?
