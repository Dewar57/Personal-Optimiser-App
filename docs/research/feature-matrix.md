# Feature matrix: what the market does vs what we have

Date: 2026-12-17; owner decisions of 2026-12-18 marked "approved". Synthesis of the app and source files in this folder
(`apps/*.md`, `macrofactor.md`, `stronger-by-science.md`). One row per
capability. "Seen in" names example apps, not a full census. "Ours" is the
state of `main` after M3c. "Where" points to `docs/roadmap.md`.

Fit: **fits** = can be built within the spec as is; **decision** = needs an
owner decision (new scope, dependency or spec change); **honest variant** =
the market version conflicts with AGENTS rules, we build the variant named;
**no** = out of scope or impossible for a PWA.

## Strength

| Capability | Seen in | Ours | Fit | Where |
| --- | --- | --- | --- | --- |
| Previous-session prefill, rest timer, supersets | all loggers | yes (M3c) | fits | done |
| Per-set previous value shown next to the inputs | Hevy (PREVIOUS column) | one "Last" line per exercise | fits | M3e |
| Plate calculator | Hevy, Strong (Pro), Boostcamp (limited) | no | approved (D29); fits | M3e |
| Warm-up set generator | Hevy, Strong (Pro) | no | approved (D29); fits (convention) | M3e |
| Body weight as load for pull-ups and dips | Hevy (manual), Hevy Dashboard | no (M3c gap) | approved (D29); fits; uses our weight trend | M3e |
| Timed sets / holds, hold timer | Calisteniapp, Thenx, Fitify, Freeletics | no (M3c gap) | approved (D29); fits; schema bump | M3e |
| Exercise chart metric switcher + best-per-rep-count table | Hevy, Strong | e1RM chart only | fits | M3e |
| PR tiers (headline PR banner vs quiet set records), finish summary | Hevy | single "record" tag | fits | M3e |
| Session RPE at finish → sRPE load | Freeletics (per-exercise rating after a workout) | sRPE in daily log only | fits | M3e |
| Muscle map shaded by weekly hard sets | Hevy, JeFit, Caliber, Motra, MacroFactor Workouts | volume table | approved (D29); honest variant (no "recovery %") | M3e |
| Monthly summary, sortable exercise list | Hevy Dashboard | no | fits | 1.1 |
| Set modifiers (belt, straps, paused, bar type) | rare; SBS argues for it | no | decision | 1.1 |
| Technique notes per exercise | SBS guides, Fitify, JeFit (media) | no | fits (own words, text only) | content track |
| Progression chains for bodyweight skills | Calisteniapp, Thenx | no | fits (convention) | 1.1 |
| Double progression / RIR suggestions, scheduled deloads | Hevy Trainer, SmartGym, Boostcamp, MF Workouts | planned 1.1 | fits as `low` heuristics | 1.1 |
| %1RM routine targets rounded to loadable steps | Boostcamp | no | fits | 1.1 |
| e1RM from rep-to-%1RM tables per exercise (Nuzzo 2024) | none (SBS lead) | Epley/Brzycki range | fits as new algorithmVersion | 1.1 |
| PR noise band (~2 % day-to-day variation in near-max singles) | none (LIT: amdi-2026) | no | decision; new algorithmVersion | 1.1 |
| Strength score, ranks, NSPI, strength standards | Caliber, Liftoff, JeFit, Boostcamp | no | honest variant: e1RM change vs own 8-week baseline | 1.1 |
| Watch app, automatic rep counting | Hevy, Strong, SmartGym, Motra | no | no (PWA) | — |
| Days since each routine was last done | Hevy (2026; requested on r/Hevy) | no | fits | M3e (proposed) |
| Separate warm-up rest, or no automatic timer after warm-ups | requested on r/Hevy | one rest for all set types | fits | M3e (proposed) |
| Next set shown in the rest bar; "2/4 sets" per exercise card | Hevy Apple Watch app | no | fits | M3e (proposed) |
| Finish prompts: unticked sets, "update the routine?" | Hevy Apple Watch app | unticked sets dropped silently | fits | M3e (proposed) |
| Load convention per exercise ("kg per dumbbell", "reps per side") with a how-to-log line | Kuba (2026-12-19) | no | fits | M3e (proposed), content track |
| Social feed, leaderboards, coaching | Hevy, Liftoff, Caliber, JeFit | no | no (D2) | — |

## Nutrition and food

| Capability | Seen in | Ours | Fit | Where |
| --- | --- | --- | --- | --- |
| Food search, recents, favourites, quick-add | all trackers | targets only | fits (D25) | M3d |
| Source + quality per food entry, nutrient snapshot per log entry | none do it well (complaint in MFP, Kalorické Tabulky) | no | fits (rule 3) | M3d |
| Diacritic-insensitive Czech search, offline | Kalorické Tabulky (online) | no | fits | M3d |
| Repeat last meal, copy meal, copy day | MFP, MacroFactor | no | fits | M3d |
| Timestamped entries (timeline) feeding meal times | MacroFactor | no | decision (timeline vs meal buckets) | M3d |
| Barcode scan | MFP (Pro), MacroFactor, Kalorické Tabulky, FÉR | no | approved (D31); library decision (`zxing-wasm`, rule 10) | M3d |
| Generic food database | MFP, MacroFactor, Kalorické Tabulky (proprietary) | no | decision: own + USDA FDC subset + Open Food Facts lookup | M3d |
| Recipes with cooked yield weight | MFP, My Tefal | no | fits | M3d |
| Logging-speed acceptance test (tap budget) | MacroFactor (speed index) | M3c has a tap budget | fits | M3d |
| Recipe import from URL | Samsung Food, MFP, MacroFactor | no | honest variant: paste ingredients and parse locally; links fetched by Kuba's own server (D28), not a third party (`recipe-import.md`) | decision |
| Meal planner (lock, regenerate, shuffle, objective) | Eat This Much, Samsung Food | planned D24 | fits | 1.2 |
| Grocery list with pack-size rounding | Samsung Food, Eat This Much | planned D24 | fits | 1.2 |
| Pantry-based recipe search | Supercook | no | decision | later |
| AI photo / voice logging | MacroFactor, MFP | no | no (needs external service, D2) | — |
| Food "health scores", additive danger ratings | FÉR, Samsung Food | no | honest variant: show facts (ingredients, allergens) | later |

## Energy and coaching

| Capability | Seen in | Ours | Fit | Where |
| --- | --- | --- | --- | --- |
| Adaptive TDEE from weight trend + intake | MacroFactor | `legacy-ewma-v0` | fits | done |
| Backtest harness (30-day prediction error + stability) | MacroFactor (method) | no | fits (tools/) | M6 |
| Missing intake not imputed; hold below 4/7 logged days | MacroFactor V2/V3 | known issue §6.1/§6.6 | fits, new version | M6 |
| Calendar-day window with range | MacroFactor | known issue §6.3/§6.5 | fits, new version | M6 |
| Partial-logging day flag with user confirmation | MacroFactor | no | fits | M6 |
| Robust weight update for water spikes | MacroFactor | known issue §6.2 | fits, new version | M6 |
| Wearable workout calories kept out of TDEE as `measured` | (Apple Health import; LIT: yun-2026) | n/a | fits | M6 |
| Adherence-neutral targets, no red numbers | MacroFactor | partly | fits | M5 |
| TDEE provenance badge (equation → observed) | SBS diet guide model | no | fits | M5 |
| Goal ETA | MacroFactor (single date) | no | honest variant: date range labelled `assumed` | M6 |
| Weekly check-in | MacroFactor | weekly table | decision (weekly vs daily target updates) | M6 |

## Sleep, recovery, circadian

| Capability | Seen in | Ours | Fit | Where |
| --- | --- | --- | --- | --- |
| Apple Health import (sleep, HRV, RHR, workouts, weight) | all recovery apps (HealthKit) | planned 1.1 item 1 | fits (XML, streaming) | 1.1 |
| HRV / sleeping HR vs personal baseline | Athlytic, Bevel, BodyState, Livity, Apple Vitals | planned 1.1 item 2 | confirmed by Kuba; honest variant (no composite score) | 1.1 |
| Morning summary card | AutoSleep, Athlytic, Bevel | Today view M5 | fits (facts only) | M5 |
| Sleep bank / ledger | AutoSleep, Livity | no | fits (need value `assumed`) | M5 |
| "Usual range" calendar, note when ≥ 2 metrics out of range | Apple Vitals, Livity | no | fits | 1.1 |
| Sleep on 24h timeline, stages behind "estimated" | AutoSleep, HeartWatch | timeline planned M5 | fits | M5 |
| Readiness / recovery / strain / energy scores | Athlytic, Bevel, BodyState, Livity, Perform | no | honest variant | — |
| Biological age, speed of ageing | Don't Die | no | no (D18) | — |
| Smart alarm, widgets, complications | AutoWake, AutoSleep, Bevel | no | no (native only) | — |
| AI chat over own data | Bevel, Livity | no | decision (conflicts with D2 unless on-device) | — |

## Climbing

| Capability | Seen in | Ours | Fit | Where |
| --- | --- | --- | --- | --- |
| Climbing as a training type with duration × RPE | Redpoint (HealthKit workouts) | `other` type only | approved (D30) | M3f |
| Climbing logbook (grades, sends, attempts, pyramid) | TopLogger, Redpoint | no | approved (D30) | M3f |
| Gym route sync | TopLogger | no | no (no public API) | — |

## Cross-cutting

| Capability | Seen in | Ours | Fit | Where |
| --- | --- | --- | --- | --- |
| "Why" panel with evidence badge on every recommendation | SBS research-review format | evidence levels exist | fits | M5 |
| Nutrient colour system, raw dots vs strong trend line | MacroFactor | partly (`chartTheme.ts`) | fits | M5 |
| Day / week / month aggregation toggle on charts | MacroFactor, Hevy | no | fits | M5 |
| Energy balance written out (intake − TDEE = difference) with expenditure band | MacroFactor | weekly table | fits (band = our range) | M5 |
| Quick-actions "+" button | MacroFactor | no | fits | M5 |
| Data-completeness calendar (logged / missing per day) | MacroFactor habit dot grids, Hevy year in review; asked for by Kuba 2026-12-19 (food, workout, weight per day) | no | fits (rule 3; not a streak) | M5 |
| Body measurement goals (per site, remaining, progress, time to goal) | requested on r/Hevy | waist only, no goals | honest variant: goal direction, start value, ETA as a date range (`assumed`), no overall % | **[decision]** |
| Glossary for estimate terms | none (MacroFactor jargon complaint) | no | fits | M5 |
| Monthly literature watch | SBS (internal process) | no | fits (tools/) | evidence track |
| Notifications / reminders | all | no | no in 1.0 (out of scope) | — |
