# Feature matrix: what the market does vs what we have

Date: 2026-12-17; owner decisions of 2026-12-18 marked "approved". Synthesis of the app and source files in this folder
(`apps/*.md`, `macrofactor.md`, `stronger-by-science.md`). One row per
capability. "Seen in" names example apps, not a full census. "Ours" is the
state of `main` after M3c. "Where" points to `docs/roadmap.md`.
The ideas of the open-source reviews (2026-12-24) are in the last section.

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
| Session RPE at finish → sRPE load | Freeletics (per-exercise rating after a workout) | no: no code calculates the load, and the Log form no longer asks for a session RPE (checked 2026-12-24) | fits | M3e; see `repo-merge.md`, contradiction 1 |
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
| Recipe import from URL | Samsung Food, MFP, MacroFactor | no | honest variant: paste ingredients and parse locally; links fetched by Kuba's own server (D28), not a third party (`recipe-import.md`) | 1.2 part 1 |
| Meal planner (lock, regenerate, shuffle, objective) | Eat This Much, Samsung Food | planned D24 | fits; by hand first, generator only if missed (2026-12-25) | 1.2 part 2 |
| Grocery list with pack-size rounding | Samsung Food, Eat This Much | planned D24 | fits; without pack sizes at first (2026-12-25) | 1.2 part 2 |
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

## From the open-source reviews (2026-12-24)

Step 6 of `docs/plans/2026-12-23-repo-search.md`: the ideas of the seven review
files, duplicates merged into one row. Contradictions, the list for the evidence
run, and what to drop are in [`repo-merge.md`](repo-merge.md).

- **Review** gives the file and its idea numbers: **B** [body-and-logging](repos/body-and-logging.md),
  **F** [food-data](repos/food-data.md), **N** [food-databases](repos/food-databases.md),
  **S** [strength](repos/strength.md), **H** [sleep-and-import](repos/sleep-and-import.md),
  **E** [energy-and-body-clock](repos/energy-and-body-clock.md), **C** [climbing-grades](repos/climbing-grades.md),
  **K** [supplements-and-caffeine](repos/supplements-and-caffeine.md) and **L** [food-logging](repos/food-logging.md)
  (parts 1 and 2 of the missed reviews, 2026-12-25), **P** [strength-2](repos/strength-2.md) (part 3),
  **Y** [sync](repos/sync.md) (part 4), **V** [climbing-sessions](repos/climbing-sessions.md) (part 5)
  and **R** [recipes](repos/recipes.md) (part 6).
  The link to the source code is in the review.
- **Verdict:** *adopt*, *adapt*, *own* (our idea, from the review) or *wait*. "**Decided**" = Kuba
  decided it in the review session. The rest is a proposal.
- **Study:** *no*; *convention* (needs only that label); *yes* (a study must be read first, step 7).

### M3g and the Shortcuts spike

| Idea | Verdict | Where | Study | Review |
| --- | --- | --- | --- | --- |
| Goal offset and protein range with a start date, so past days keep their goal | Adapt, **decided** | M3g, v12 | no | B1 |
| Supplement status *taken* or *skipped*; no `form` field | Adopt, **decided** | M3g, v12, commit 11 | no | B2 |
| Optional note on a measuring day; second reading shown after the first | Adopt, **decided** | M3g, v12, commit 7 | no | B3 |
| Inbox safeguards: an empty read is not "no sleep"; *not known* never erases a value; an older message never replaces a newer one | Adopt, the first two **decided** | M3g, commit 14 | no | B4, B5, H14 |
| Time of arrival per night, for "last night received at 07:10" | Adapt, **decided** | M3g, v14, `g-2` | no | B6 |
| Send the last nights again on every run | Already planned, confirmed | M3g | no | B7 |
| A night keeps its parts (naps too) and clock times with their offset | Adapt, **decided** | M3g, commit 13, before v14 | no | H2, H3 |
| Choose one sleep source first, then calculate; the mistakes of FreeReps as test cases | Adopt | M3g commit 14, M3h | no | H4, H5, B18 |
| One dose is logged once, as a food or as a supplement; a convention line and one sentence in the library copy, so the same caffeine cannot count twice | Adapt, **decided** 2026-12-25 | M3g, commit 11a; register line | convention | K6 |
| Say when the typed dose multiplies the usual dose ("2 × the label amount"), under the caffeine figure | Adapt, **decided** 2026-12-25 | M3g, commit 11a | no | K10 |
| No supplement storage change before commit 6: the four models of plan §2 hold | Own, **confirmed** 2026-12-25 | M3g, commit 6 | no | K (opening) |
| Shortcut triggers "alarm stopped" and "app closed" | Adopt | Spike, now | no | H16 |
| State of a metric's data as a type; all "enough data?" limits in one object that gives the reason | Adopt, **decided** | M3g, `g-6`, `t-3` | convention | E18, E19 |
| "How is this computed" sheet | Adopt, **decided**: a short text next to each engine, not the file from `docs/` | M5, `t-8` | no | E17 |
| Period pages: day, week, month with arrows | Adapt, **decided**; tape sites get one chart of the whole history instead | M5, `h-5` | no | E21 |

### Food follow-ups

| Idea | Verdict | Where | Study | Review |
| --- | --- | --- | --- | --- |
| "+" with the last amount on recent rows; stays on the list with *Undo*, *Save and next*, same meal first, none on new foods | Adapt, **decided** | Right after M3g part 1, `d-2` | no | B8, L1, L2, L3, L4 |
| Basket for several foods: one review screen, one save, scanned foods join | Wait, **decided** 2026-12-25: after some weeks with `d-2` | `d-1` | no | B9, L5, L6 |
| The last such meal as one row on the add screen; "450-120" in the amount field | Adapt, **decided** | After `d-2`, `d-17`, `d-18` | no | L9, L10 |
| Values "as sold" and one serving from Open Food Facts; check a stored food again | Adapt, **decided** | `d-19`, `d-20`, `d-9` | no | L11, L12, L13 |
| Serving name and size on the entry, in one storage step with `d-5` | Adapt, **decided** | After M3p, `d-5`, `d-6` | no | L7 |
| Quarter and half servings | Adapt, **decided** 2026-12-26 | Design step 2, `d-27` | no | L8 |
| Barcode number in the search; frequent foods counted from the log | Adapt; the barcode **decided** | `d-3` | no | L14, L17 |
| Nutrients of one meal; *Undo* and a new time for several entries | Adapt, **decided** | `d-7`, `d-13` | no | L15, L16 |
| BLS foods only when searched, letters such as ß folded, one wrong letter forgiven | Adapt, **decided** | `d-15`, `d-21` | no | L18, L19, L23 |
| Time since the last food, worked out from the log | Adapt, **decided** | `d-22` | no | L29 |
| Saved meals that open into their foods; a share of a meal; planned next to eaten | Adapt, **decided** | 1.2, `m-11`, `m-12` | no | L20, L21, L22 |
| Number of portions or pieces and the source link on a recipe; serving and "weighed or guessed" per ingredient; all in the storage step of `d-5` and `d-6` | Adapt and own, **decided** 2026-12-25 | After M3p, `d-10`, `d-23`, `d-24` | no | B10, R1, R2, R3 |
| Own set of simple food icons | Own (Kuba), **decided** 2026-12-25 | After M3p, `d-25` | no | R40 |
| Keep the known part of an incomplete total as "at least", in recipes too | Adapt, **decided** | `d-5`, `d-11` | no | F1 |
| Fill sugars, saturated fat and salt in old entries whose food is unchanged | Own, **decided** | `d-5` | no | F4 |
| Foods sorted by one nutrient, gaps listed for that nutrient only | Adapt | `d-7` | no | F5 |
| Vitamins and minerals calculated when the page opens, not stored; share of the day's kcal that has data | Own | `d-11` | convention (a limit) | F2, F3 |
| European reference lists (Denmark, NEVO, BLS) with the origin of each value; USDA as fallback, without additions, never for selenium | Adapt, **decided** | `d-11` | no | F6, F7, F9, N1, N2, N3 |
| Link a food to a generic one by hand, for vitamins and minerals only; references of OpenNutrition help to find it | Adapt, **decided** | `d-11` | convention (the quality) | F8, F21 |
| Trace and "below detection" as own states; counted as 0 only when the limit is small | Adapt | `d-11`, script | convention | F10 |
| Script checks: number together with its unit; values more than twice away from another database | Adopt | `d-11`, script | no | F11, N5 |

### 1.2 recipes, week plan and shopping list

| Idea | Verdict | Where | Study | Review |
| --- | --- | --- | --- | --- |
| Recipes and import first, week plan and list second | Own, **decided** 2026-12-25 | 1.2 | no | R4 |
| Original line kept, corrections remembered, unclear ranges and yields asked | Adopt and own, **decided** 2026-12-25 (the original line: proposed) | Part 1, `m-8` | no | R5, R9, R11 |
| "8 of 9 counted" with a reason per gap; lines without an amount or food; Czech and Slovak forms of a line | Adapt | Part 1, `m-8` | convention (spoons, pieces) | R6, R7, R8 |
| Broken recipe data repaired, duplicate link noticed, a route that cannot reach the own network | Adapt | Part 1, `m-13` | no | R10, R12, R13 |
| Steps that point to ingredients by id, groups, total and active time | Adapt | Part 1, `m-1` | no | R14, R15, R16 |
| Several timers stored as an end time; a log of cooks | Adapt, **decided** 2026-12-25 | Part 1, `m-2`, `m-3` | no | R17, R18 |
| Plan by hand first; a planned meal has its own portions; "some time this week" | Adapt and own; the first and last **decided** 2026-12-25 | Part 2, `m-5`, `m-10` | no | R19, R20, R25 |
| List rows that know their planned meal; units side by side; "not today" | Adapt, **decided** 2026-12-25 | Part 2, `m-6` | no | R21, R22, R24 |
| Foods at home unticked in the review; no pack sizes at first | Adopt and own; the second **decided** 2026-12-25 | Part 2, `m-6`, `m-7` | no | R23, R26 |

### M3p and M3h

| Idea | Verdict | Where | Study | Review |
| --- | --- | --- | --- | --- |
| Alert when the inbox stays silent | Adapt | M3p | convention (the hours) | H18 |
| Read Apple's times as moments, then use the zone of that day | Own | M3h, import | no | H1 |
| Own small reader, no library: in a worker with progress and cancel, largest XML file, clean source names | Own and adopt, **decided** | M3h | no | H6, H7, H8, H9 |
| Leave out the unfinished day; importing a newer CSV repairs missed mornings | Adapt | M3h | no | H15, H17 |
| The longest part of a night leads, near parts join it | Adapt | M3h | convention (how near) | H10 |
| Steps and distance: per hour the source with more, then add the hours | Adapt, **decided** | M3h, `h-10` | convention, checked against the Health app | H13 |
| Store the link between our session and the Health workout | Adapt | M3h, `h-9` | no | V18 |
| Clock maths: averages on a circle, signed and wrapped differences, axis cut at noon | Adopt | M3h `h-6`, M4 | no | H19, E25, E26 |

### M3e and 1.1 strength

| Idea | Verdict | Where | Study | Review |
| --- | --- | --- | --- | --- |
| Training load: minutes × session RPE, 7 and 28 days, with the session RPE stored on the workout | **Decided** | M3e; used by M3f, M5 | yes | `repo-merge.md`, 1 |
| One storage step: several set lines per routine item; the workout keeps routine, name, week, day and place; the target stored with each set | Adopt, **decided** | M3e, first; `e-1`, `e-10`, `e-12` | no | S1, S2, S3 |
| Previous values from the same place in the routine first, then from any workout | Adapt | M3e, `e-17` | no | S4 |
| Myo-rep match: mini sets inside one set, counted as one hard set | Adopt, **decided** | M3e, `e-5` | yes, for the counting | S5 |
| Target load and the load that can be built, with the reason; one solver for all | Adopt, **decided**: round to the easier side | M3e, `e-26` | no | S6 |
| "Next session" as a counter over the days, with a simple name per week | Adopt | M3e | no | S8, S16 |
| Fixed order for the rest time, no full rest after a warm-up | Adopt | M3e, `e-15` | no | S14 |
| Next set shown large inside the list; get-ready countdown for holds | Adapt | M3e, `e-13` | no | S13, S15 |
| Names of OpenExerciseDB as a checklist, our own muscle mapping | Adopt, **decided** | M3e, `e-23` | no | S18 |
| Next load calculated from the rule and the logs, shown with its reason, accepted or skipped; unknown RIR gives no suggestion | Adopt, **decided** | 1.1, item 0 | yes, or label `low` | S9, S10, S11 |
| Equipment per place (home, gym) | Wait: start with one set of plates | after M3e, `a-5` | no | S7 |
| RIR never copied from last time | Own, **decided** 2026-12-25 | small fix before M3e, `e-34` | no | P8 |
| The storage step also keeps the program run, the planned exercise, how the load was written, a workout note, the time of each set, and both sides | Adopt, **decided** 2026-12-25 | M3e part 1, `e-35` | no | P1, P3 to P7 |
| Next session after the latest workout or the latest move by hand | Adapt | M3e part 1, `e-36` | no | P2 |
| In a program this week's target wins, last time's values in grey | Adopt, **decided** 2026-12-25 | M3e part 1, `e-37` | no | P9, P10 |
| Hevy history after the storage step, with an importer that keeps holds, titles and descriptions | Own, **decided** 2026-12-25 | M3e part 1, `e-38` | no | P11 |
| Existing loads per exercise; a plate search that respects the number of plates | Adapt, **decided** 2026-12-25 | M3e part 2, `e-39` | no | P12, P13 |
| Mark "stopped by pain or gear"; a question at the end of a program | Adopt, **decided** 2026-12-25 | M3e part 1, `e-40`, `e-41` | no | P16, P21 |
| Warm-up rows that always climb, `130` for 1:30, *Copy week* only when it changes something | Adopt | M3e, `e-42` | convention | P14, P15, P17 |
| Edge depth and grip type of a hang | Own, **decided** 2026-12-25 | M3e part 1, `e-43` | no | V15 |
| Times of a workout can be corrected and confirmed; the last ticked set is offered as the end | Adapt, **decided** 2026-12-25 | M3e part 1, `e-44` | convention | V7 |
| Load from any session, shared time counts once | Own, **decided** 2026-12-25 | M3e part 1, `e-45` | convention | V16 |
| Program day without exercises: climbing, other sport, rest | Adapt, **decided** 2026-12-25 | M3e part 1, `e-46` | no | V17 |
| More weight only when all working sets reach the top at the target RIR | Adopt, **decided** 2026-12-25 | 1.1, `a-8` | yes, or label `low` | P19 |
| More reps before a big jump in load | Adapt, **decided** 2026-12-25 | 1.1, `a-9` | convention | P20 |
| "The same load felt harder" as a fact in the stall help | Adapt, **decided** 2026-12-25 | 1.1, `a-10` | yes | P22 |

### M3f climbing

| Idea | Verdict | Where | Study | Review |
| --- | --- | --- | --- | --- |
| A scale is an ordered list; picker and charts use the same list; one chart per scale; "between two grades" allowed | Adapt, **decided** | M3f, `f-1`, `f-3`, `f-4` | convention | C1, C5, C6, C7 |
| A gym colour may carry a Font range: "the gym says", "my guess" or not known | Own, **decided** | M3f, `f-1` | no | C2 |
| An unreadable grade stays not known; a test reads every grade back | Own | M3f | no | C3, C4 |
| Another scale as a rough range, only as a hint | Adapt, **decided** | M3f part 2 | read 2026-12-24: `low` | C8 |
| M3f in two parts, the logbook right after M3e part 1 | Own, **decided** 2026-12-25 | M3f | no | V19 |
| Route record that climbs of several sessions point to; a project is a route with a mark | Adapt, **decided** 2026-12-25 | M3f part 1, `f-7` | no | V1, V9 |
| New, tried or sent before; one entry up to the send; empty tries mean "not counted" | Adapt and own, **decided** 2026-12-25 | M3f part 1, `f-8` | no | V2, V3, V4 |
| One kind of session for climbing and other sports; every climb belongs to one | Own | M3f part 1, `f-9` | no | V6, V8 |
| Bouldering or rope, indoors or outdoors first; only the matching fields | Own (Kuba), **decided** 2026-12-25 | M3f part 1, `f-10` | no | V30 |
| A time only when it is real; a forgotten end is offered, not assumed | Adapt, the end **decided** 2026-12-25 | M3f part 1, `f-11` | convention | V5, V7 |
| Top reached with rests; felt easier or harder; time since the last try | Adapt, the first two **decided** 2026-12-25 | M3f part 1, `f-12` | no | V13, V14 |
| Route page, "tried, not sent", a pyramid that counts climbs and not tries | Adapt | M3f part 2, `f-13` | no | V10, V11, V12 |

### M4 and M5

| Idea | Verdict | Where | Study | Review |
| --- | --- | --- | --- | --- |
| Model tests by property: move the schedule by N hours, the phase moves by N | Adapt | M4 | no | E27 |
| An implausible result gives `null` with a reason | Adapt | M4 | no | E28 |
| "Last coffee by" in four states (any time / by HH:mm / too late for another / already over), counting the caffeine already in the body; the threshold, the assumed dose and the evidence level named on screen | Adapt, **decided** 2026-12-25 | M4 | no (100 mg is registered, `low`) | K2 |
| The bedtime threshold as a stored setting beside the half-life and the target bedtime | Adopt, **decided** 2026-12-25 | M4 settings, not M3g | no | K2 |
| Our `caffeineDoses()` carries no date and no zone, so it cannot cross midnight: the dose type changes in M4 | Own, **noted** 2026-12-25 | M4 | no | K1 |
| Doses as instants, a 48 h look-back, the window tied to the day on screen, the threshold crossing solved exactly, a curve that steps at each dose, a bedtime before noon counted as the next day | Adopt, **deferred to the M4 plan** (Kuba, 2026-12-25) | M4 | no | K1, K3, K4, K5, K7 |
| Each metric declares its window: chosen, fixed, capped or all data | Adapt | M5, `h-8`, `h-12` | no | E20 |
| Say what a range is not; name the cause in every warning | Adopt | M5, M6 | no | E22, E24 |
| Regularity of sleep as a plain number | Wait | M5 | yes | H20 |

### M6 energy

| Idea | Verdict | Where | Study | Review |
| --- | --- | --- | --- | --- |
| Simulated world with a known truth, named measures, event scenarios, and a check that the range holds the truth as often as it claims | Adopt and own, **decided** | M6, first commit | no | E3, E4, E5, E6 |
| One observation per week on a fixed day, targets move weekly; the harness picks the window | Adopt, **decided** | M6, `n-4` | no | E1 |
| Store the estimate from before the update | **Dropped by Kuba 2026-12-24:** the weeks are replayed from the logs | — | no | E2 |
| Regression over real calendar days with a hold, against a filter that uses it as its observation; the harness chooses | Adopt, **decided** | M6, items 1–3, `n-1` | convention (noise, cap); yes for the window length | E7, E8, E9, E10, B15 |
| A real 0 kcal day counts, set by the "nothing eaten" mark | Own and adapt | M6, `d-12` | no, a test in the harness | B11, B12 |
| Say when the energy per kilogram seems wrong for this person | Adopt | M6 | yes, for the wording | E13 |
| Energy per kilogram other than 7700 | Wait | M6, item 6 | yes | B16 |
| Keep the accepted weekly recommendation with its version; clear noise history on an algorithm change | Adapt | M6, `n-5` | no | E15, E16 |
| After a goal change: wider range; limit how fast targets move | Wait for the harness | M6 | yes for water, else convention | E11, E14 |
| Confirm a goal change after some days | **Dropped by Kuba 2026-12-24:** it counts at once | — | no | E12 |
| Plateau rule | Wait | M6 | yes | B17 |
| Targets on very hard days: look at it in the plan; never exercise as negative kcal in the food log | Wait, **decided** | M6, `n-13` | yes, if it changes a target | L28 |

### Sync and storage steps

| Idea | Verdict | Where | Study | Review |
| --- | --- | --- | --- | --- |
| A form asks at *Save* when the record changed on another device meanwhile | Own, **decided** 2026-12-25 | small fix before M3g commit 6, `y-1` | no | Y1 |
| "Needs a newer app" stays visible while records are skipped | Adapt, **decided** 2026-12-25 | with `y-1`, `y-2` | no | Y2 |
| The server waits for the right time after a start | Own, **decided** 2026-12-25 | with `y-1`, `y-3` | no | Y4 |
| Weekly comparison of ids and time stamps with the server, repairing both ways | Adapt, **decided** 2026-12-25 | after M3g part 1, `y-4` | no | Y3 |
| Open conflicts in the JSON backup | Own, **decided** 2026-12-25 | M3g commit 6, `y-5` | no | Y8 |
| Old food entries filled after a sync, not in the migration | Adapt, **decided** 2026-12-25 | with `d-5` and `d-6`, `y-6` | no | Y5 |
| Old records brought up to date before they are checked; one old database tested on three ways | Adapt, **decided** 2026-12-25 | first commit of M3e part 1, `y-7` | no | Y6, Y7, Y10 |

### Later, or only a habit

| Idea | Verdict | Study | Review |
| --- | --- | --- | --- |
| Soft limits: warn, do not refuse. Never tighten a stored limit later | Adapt, as a habit | convention | B13, B14 |
| Entry keeps all recipe ingredients; order and hide nutrients | Wait | no | F13, F16 |
| Uncertainty or grade per nutrient; one sentence in three widths | Wait: more text than help today | convention | N4, N6, E23 |
| Swiss database; EFSA's European database when it can be downloaded | Reserve | no | F17, N10 |
| Iodine from Czech studies | Wait | yes | N9 |
| FreeReps app as the sender, if the spike fails | Reserve | no | H21 |

The dropped ideas are listed with their reasons in [`repo-merge.md`](repo-merge.md).
Kuba accepted that list on 2026-12-24 and brought some of it back on 2026-12-25 (*Second look at the dropped ideas* there).

## App review, planned

**Done 2027-01-02:** [`apps-2027-01.md`](apps-2027-01.md). Seven apps, Cronometer and Fitbod among them, do not want programs to read their sites and wait for the local session (roadmap, line 21).

**Kuba's answers of 2027-01-01:** food and training get the same depth. If a site does not want AI programs to read it, ask each time, for several sites at once.

Decided by Kuba on 2026-12-31: a docs commit only, no code, in a session of its own, after the second reviews of MacroFactor and Stronger by Science and before the food storage step.

**Where to look:** the table in the section *Compare* of trainlibre.com (reviewed there 2026-10-21). It is only a list of places to look: one of the compared apps made it, and "not documented" does not mean missing. Each claim is checked at the app's
own help pages.

- **In depth:** Alpha Progression, Fitbod, Cronometer, and the gaps in Strong, Boostcamp, Caliber and MyFitnessPal. The start is in [`apps/strength-loggers.md`](apps/strength-loggers.md) and [`apps/nutrition-and-recipes.md`](apps/nutrition-and-recipes.md).
- **A short check, a few lines each:** YAZIO, Lose It!, Lifesum, Noom, Cal AI, Fud AI, openGym, LibreFit, FitNotes.
- **Train Libre:** only what is new since commit 876cb77 (2026-12-21), and its food part, which no review covers. GPL-3.0, so ideas only.
- **Reviewed already:** Hevy, MacroFactor and wger. MacroFactor was reviewed a second time on 2026-12-31 (`macrofactor.md`).

**Result:** the ideas compared with what we have and plan, each as adopt, adapt or skip, with a code in the roadmap file of its milestone. In our own words, no copied texts, pictures or code. Out of scope stays out: AI photo logging, social features,
readiness scores.
