# Review 9: strength, second part (Train Libre, SparkyFitness, LiftTrace)

Date: 2026-12-25. Plan: `docs/plans/2026-12-23-repo-search.md`, *Missed repository
reviews*, part 3. For M3e and 1.1. Research only: no app code, no new dependency, no
evidence level changed (D26). The first strength review is [`strength.md`](strength.md);
what it settled is not repeated here.

| Project | Commit read | Licence | What we may take |
| --- | --- | --- | --- |
| [Train Libre](https://github.com/rfivesix/train-libre), training part | `876cb77`, 2026-12-21 | [GPL-3.0][t-lic] | Ideas only |
| [SparkyFitness](https://github.com/CodeWithCJ/SparkyFitness), strength part | `715a9eb`, 2026-12-25 | [Its own, non-commercial][s-lic] | Ideas only |
| [LiftTrace](https://github.com/TraceApps/lifttrace) | `641cfa0`, 2026-10-16 | [AGPL-3.0][l-lic] | Ideas only |

**How sure this is.** Everything is read in the code at those commits unless it says *(docs)*. None of their code
was run. Their constants are their own choices: leads, not evidence. Our app was checked in the code of this branch.
The gaps are under *Not checked*.

## First: should M3e's one storage step change?

**Yes, with a few small additions. The design itself holds.** All three projects support its core: several set
lines per exercise, a workout that keeps its plan, and the target next to the result.

These facts are lost if a workout is logged without them, so they belong in the step:

| # | Add | Why | Seen in |
| --- | --- | --- | --- |
| 1 | **A program run:** start, end, and the place in it. A workout stores the run, not only week and day | "Week 2, day 1" is not unique once a week or a whole program is repeated. `e-3` (repeat with more load) needs exactly that | Train Libre has runs. LiftTrace does not, and a second run starts at the end of the program |
| 2 | **The planned exercise**, when another one was done | `e-2`, `b-16` and `a-7` all swap exercises. Without it nobody can later tell a swap from an extra exercise | Train Libre |
| 3 | **How the load was written** (per dumbbell, total, per side) on the workout entry, not only on the exercise | If only the exercise knows it, changing the setting gives all old workouts a new meaning | SparkyFitness |
| 4 | **A note for the whole workout** | Our Hevy import drops the workout description today, and says so | All three |
| 5 | **Reps of each side** when they differ, in one set (`e-8`) | Then it stays one hard set, and one rest | LiftTrace (one set); SparkyFitness uses two |
| 6 | **When a set was ticked** (optional) | Gives the real rest and a better estimate of the duration (`e-29`). Costs no tap | SparkyFitness |

**What can wait for 1.1:** progression rules, and where a suggestion came from (rule, version, reason). There are no
suggestions before 1.1, so nothing is lost. SparkyFitness also added such fields step by step, later.
A list of possible loads per exercise is a setting and can also come later.

**Three things around the step matter as much as the step:**

1. **The app stores an effort Kuba never gave.** A new row copies last time's RIR as well
   ([`prefillSets`](../../../src/components/train/loggerModel.ts)), and one tap on ✓ saves it. A copied RIR looks
   the same as a real one. This was our own choice in M3c (Q2), but it breaks "no RIR logged means no suggestion"
   (2026-12-24) and makes hard sets look better known than they are. It needs no storage change, only a decision,
   and **the sooner the better: old workouts cannot be repaired.**
2. **Import the Hevy history after the step, not before.** Our importer skips a workout that is already there
   ([`map.ts`](../../../src/adapters/hevy-csv/map.ts)). Holds, titles and descriptions that are dropped now would
   not come in with a second import. `e-25` already says "the load convention first"; it should say "the whole step,
   and an importer that uses it".
3. **In a program, this week's target must win over last time's values.** Today last time always wins over the
   routine. With weeks that differ, the logger would offer last week's load. LiftTrace solved this with a rule for programs.

## Summary

1. **Train Libre has the best thinking, but not in the app.** Its repository has three progression engines. Only the
   simplest one is used. It looks at one set per exercise.
2. **SparkyFitness has the best tools:** plates, warm-ups, drops, machine stacks. Its double progression checks
   every set, but it ignores effort and fills gaps with default values.
3. **LiftTrace shows the simplest way to do weeks:** calculate the current week from finished sessions, and let the
   user set another week by hand. Its details show what to avoid.
4. **Nobody gives a source for the progression rule itself**, as in the first review (C3).
5. **Our Hevy importer is stricter than all of theirs.** We need no importer from them.

### The three ideas that would help most

| # | Idea | Why it helps |
| --- | --- | --- |
| 1 | **Program run with a place that Kuba can move** (M3e) | One rule covers the next session, skipping a day, repeating a week, and doing the whole program again |
| 2 | **Effort only when Kuba taps it**, last time's value in grey (now or M3e) | Keeps RIR honest. Volume, e1RM and every suggestion in 1.1 depend on it |
| 3 | **The loads that exist for this exercise** (M3e, 1.1): plates, a dumbbell row, or a stack | Today ± uses one step for every exercise. A suggestion of 42.5 kg on a stack with 40 and 45 is useless |

### Where our current plan is wrong or too complicated

| Where | Problem | Proposed change |
| --- | --- | --- |
| M3e storage: "routine, name, week and day" | Not enough when something is repeated | Add the run (row 1 above) |
| M3c Q2, prefill of load, reps **and effort** | The app answers a question for Kuba | Load and reps stay prefilled, effort does not |
| Prefill: last time beats the plan | Wrong inside a program | Target first; last time's values in grey next to it |
| `e-25`, import after the load convention | Too early still | After the whole storage step and the importer's update |
| **M3e as one milestone** | It has grown to about 60 lines. LiftTrace planned a smaller list as several releases *(docs)* | Two parts, as with M3g. Part 1: storage step, programs, set rows, holds. Part 2: calculators, body map, detail pages |
| Programs: history of edits | Train Libre keeps every version of a plan. Our workouts keep their own targets, so this is not needed | Do not build it |

### Decided by Kuba, 2026-12-25

| Decision | Goes into |
| --- | --- |
| RIR is never copied from last time; last time's value is shown in grey. A small fix soon, not only in M3e (idea 8) | `e-34` |
| The storage step also keeps the program run, the planned exercise, how the load was written, a workout note, and the time each set was ticked (ideas 1, 3, 4, 5, 7) | `e-35` |
| One set with two numbers when the sides differ; one hard set, one rest (idea 6) | `e-35`, `e-8` |
| In a program the set shows this week's target, last time's values in grey (idea 9) | `e-37` |
| **M3e in two parts** (idea 18): 1 storage step, programs, set rows, holds; 2 calculators, body map, exercise pages | M3e |
| Existing loads per exercise, optional, with the plate calculator (idea 12) | `e-39` |
| The Hevy history comes in after the storage step, with an updated importer (idea 11) | `e-38` |
| More weight only when **all** working sets reach the top at the target RIR or easier (idea 19) | `a-8` |
| More reps before a big jump; a mark for "stopped by pain or gear"; "the same load felt harder"; a question at the end of a program (ideas 20, 21, 22, 16) | `a-9`, `e-40`, `a-10`, `e-41` |
| Confirmed as skipped: ideas 23 to 34 | — |

**Not asked, because they are only details of something already chosen:** ideas 2, 10, 13, 14, 15 and 17 (`e-36`, `e-37`,
`e-39`, `e-42`). They can be refused in the M3e plan.

## What I read and what I did not

The list was written before reading. The last column says where the reading ended differently.

| Project | Section | Planned | Result |
| --- | --- | --- | --- |
| Train Libre | Progression: engines and the service that calls them | Code | Read |
| | Models of routine, set and log; load; position of a set | Code | Read |
| | Manual plans; tables for routines, logs and plans | Code | Read |
| | e1RM, records | Code | Read. Weekly volume: *docs* |
| | Workout import and name matching | Code | Read |
| | Tests of the engines | Code | **Only listed** |
| | Its documents on progression, plans, recovery, smart workouts | Docs | Read |
| | Live screens | No | Only the part that saves a set |
| | Curated programs, exercise catalog, photos, sharing, widgets, heart rate | No | Not read: native interface, other people's programs, or covered in C4 |
| | Food, energy, sleep, supplements | No | Reviews 4, 5 and 7 |
| SparkyFitness | Progression, plates, warm-ups, drops, stacks, load, easy-week advice, feedback | Code | Read, **their tests only in part** |
| | Tables for plates, machines, sides, set times; the order of a plan | Code | Read |
| | Volume, trends, plan builder | Constants | Read. Trends only in part |
| | Hevy sync and CSV history import | Code | Hevy read; CSV: the browser part read, **the server part only searched** |
| | Program files (sharing) | Code | First part of the schema |
| | Documents for the strength pages | Docs | Read |
| | Running, cycling, intervals, watch, phone screens | No | M3r, or native interface. The page on run programs was read for its "skip" rule |
| | Food, body, caffeine, supplements | No | Reviews 1 and 7 |
| LiftTrace | Weeks, program routes, editor for weeks, start of a planned workout | Code | Read |
| | Tables; volume, e1RM, warm-ups, plates, muscles, recovery colours | Code | Read |
| | Importers: Hevy, Strong, FitNotes, Jefit and their route | Code | Read |
| | Import tests | Code | **Only listed** |
| | Training plan, changelog, roadmap, architecture | Docs | The training items; the rest by keyword |
| | Merging of workouts, sync | Code | **Not read.** Part 4 (sync) can use it |
| | Garmin import, coaching, AI, radio, login, photos, Wear OS | No | Out of scope (D2), or no Garmin |

## Train Libre

A Flutter app for training, food and sleep, without a server.

### What it does well, and why it works

- **The set keeps the prescription and the result.** Target reps, load, RIR, who set the target, whether the user changed
  it, and which exercise was replaced ([`SetLogs`][t-db]). So "planned or done" can be answered for any old set.
- **A plan and its runs are separate.** Starting a plan creates a new run with its own start, end and place, and the
  user picks "continue" or "start again" ([repository][t-plan], [tables][t-dbplan]). Two runs never mix.
- **A plan can be a sequence of 1 to 14 days**, rest days included. A missed day waits ([model][t-planm]). This fits
  `b-18`, a cycle of any length.
- **What the user types always wins**, even when a suggestion arrives late ([view model][t-live]). Suggestions are off
  until switched on *(docs)*.
- **Body weight is never guessed backwards.** The load of a pull-up uses the last weigh-in before that day; without
  one it stays unknown ([`set_load.dart`][t-load]). This matches rule 3.
- **Previous values never cross set types.** A working set is compared with a working set at the same place, not with
  a warm-up ([position][t-pos]). Ours takes the row with the same number, whatever its type.
- **The unused engine has the best rules:** all working sets must reach the top before a raise; no suggestion after 21
  days off ([v2][t-dp]); no evidence from a swapped exercise or from a set stopped by pain or by the equipment
  ([contract][t-contract]); if the next load is more than 10 % heavier, first go two reps over the range ([v1.5][t-v15]).

### What it does badly, or against our rules

- **The engine in use looks at the first working set only** ([service][t-svc], [engine][t-simple]). Set 1 reaches the
  top, set 3 collapses, and the load still goes up.
- **Inside a range the RIR is ignored.** A set to failure and an easy set count the same.
- **Ticking an empty row fills in values:** the target load, or 0; the middle of the rep range, or 0
  ([use case][t-log]). Against rule 3. The mark "filled in automatically" is removed when a suggestion is ticked.
- **e1RM ignores effort and shows no range** ([`set_load.dart`][t-e1rm]).
- **Recovery as a score of 0 to 100** with invented constants *(docs, [model][t-rec])*. Against rule 6; settled before.
- **Two unused engines and three generations of rules** make it hard to see what the app does.

### Formulas and constants (leads only)

| What | Value | File |
| --- | --- | --- |
| Double progression, first set | in the range: same load, +1 rep; at the top: one step up, back to the bottom; below: load from e1RM | [engine][t-simple] |
| Next set in the same workout | e1RM of the set just done × 0.95, up to 0.99 at RIR 4 | [engine][t-later] |
| Steps | barbell 2.5 kg from 20; dumbbell 2 from 2; machine 5 from 5; cable 2.5 from 2.5 | [models][t-inc] |
| e1RM | Brzycki, 36 ÷ (37 − reps), 1 to 12 reps | [`set_load.dart`][t-e1rm] |
| Stall (unused) | three sessions in a row below the range | [v1.5][t-stall] |

### Import

It reads Hevy and Strong files by their column names, and any other table with a guess
([import manager][t-imp]). It keeps holds, distance, rest rows, notes per exercise and the workout note. It asks
for the unit when the file does not say. Unsure names go to a review screen ([matcher][t-match]). Weak point: an unknown set type becomes a normal
set without a word ([code][t-type]).

## SparkyFitness, strength part

A self-hosted web and phone app for almost everything.

### What it does well, and why it works

- **Every set has its own next target.** Each set aims one rep higher than last time, up to the top. When all sets are at the top,
  the load goes up ([code][s-climb]). That is easier to follow than one number for the exercise.
- **Failed sessions are counted from the history, never stored** ([code][s-miss]). A corrected workout corrects the count.
- **The plate calculator looks for the best set of plates, not the first one.** Taking the heaviest plate first fails
  with few plates: 30 kg per side from one pair of 20 and two pairs of 15. It gives the nearest load below **and** above
  ([code][s-plate]), and knows bars and collars.
- **Loads that exist on a machine** are typed as ranges, for example 4 to 24 by 4, then 29 to 109 by 5
  ([code][s-stack]). A raise goes up to the next one, a warm-up goes down ([docs][s-mdoc]).
- **Warm-ups never climb over the working load.** No step under the empty bar, steps that do not climb are dropped
  ([code][s-warm]).
- **How a load was written changes only volume**, not e1RM or records, and each entry keeps its own copy
  ([migration][s-side]).
- **Order instead of weekdays.** They built weekday plans first, added plans by order later and made those the default
  ([migration][s-seqsql]). Good support for our counter.
- **Its easy-week advice shows the reasons**, and stays quiet when last week was already light ([code][s-deload]).

### What it does badly, or against our rules

- **Double progression ignores RPE and RIR on purpose** ([engine][s-prog]). Our decision is the opposite.
- **Missing settings become 8 reps or a range of 8 to 12** without a word ([types][s-types]). Against rule 3.
- **A set without effort counts as hard** ([code][s-vol]). We show those apart.
- **The easy-week advice adds hidden points.** Two points give the advice. Against rule 6. Its own comment says that the evidence is thin.
- **"Too hard" or "pain" cuts the load by 10 %** ([code][s-adapt]), without a source.
- **Body weight before the first weigh-in is taken from a later one** ([code][s-bw]).
- **The Hevy sync writes a note of its own** when there is none ([code][s-hevy]).
- **A plan by order cannot skip a day** ([code][s-seq]). Only its run programs can, with *Skip*, *Start over* and
  *Choose a different workout* ([docs][s-runs]). Those three are what we want.

### Data model

| What | How it is stored | File |
| --- | --- | --- |
| Set | type, reps, load, time, distance, rest, RPE, RIR, side (left, right, both), start and end time | [side][s-side], [start][s-start] |
| Plates | one record per person: bars, plates in pairs, collars | [migration][s-plates] |
| Machine | name, number, seat notes, stack; linked from the exercise in a routine | [migration][s-machine] |
| Progression | on the exercise in a routine, not on the exercise itself | [types][s-types] |

### Formulas and constants (leads only)

| What | Value | File |
| --- | --- | --- |
| Double progression | 8 to 12, +1 rep per set | [types][s-types] |
| Cut after missed sessions | off by default; 5 % for double progression, else 10 % | [types][s-types] |
| Last set as many as possible | at a chosen number of reps, the step is doubled | [code][s-amrap] |
| Warm-up | 40 % × 5, 60 % × 5, 80 % × 3, 60 s rest | [code][s-warm] |
| Drops | three drops of 20 %, each from the unrounded value | [code][s-drop] |
| Hard set | RIR up to 4 or RPE from 6; secondary muscles 0.5 | [code][s-vol] |
| Two dumbbells, two sides | volume × 2 | [code][s-load] |

## LiftTrace

A self-hosted training log with an Android app and coaching.

### Program weeks and repeating a week

- **The current week is calculated:** finished sessions ÷ sessions per week, or days since the start
  ([`programWeek.js`][l-week]). Nothing can get out of step.
- **Repeating a week is a bookmark.** The user sets the week; the app remembers how many sessions were done at that
  moment and counts on from there ([route][l-cursor]).
- **The week is written on the workout** ([code][l-stamp]), so the diary stays right later.
- **Weeks are easy to write:** fill week 1, copy it to the next, change what differs. *Copy* is active only when it
  would change something ([editor][l-edit]).
- **In a program the plan wins over last time's values** ([code][l-specs]).
- **After the last week:** stay there, or start again from week 1.

**What to avoid:**

- **Sets and weeks do not fit together.** An exercise with a target for each set ignores the weeks completely
  ([code][l-specs]), because the weeks hold only one value for all sets ([code][l-resolve]). In our plan a week is a
  full copy with its own set lines, so this cannot happen. Good reason to keep it that way.
- **Counting is too rough.** The same day done twice counts as two sessions ([count][l-count]), so the week can end
  with a day never done. A skipped day cannot be marked.
- **No second run.** Starting a finished program again keeps the old start date, so it opens at the last week.
- **Starting again by itself** after the last week hides that the program ended.

**Our version, simpler than all three:** *the next session is the one after the latest event in this run.* An event
is a finished workout of the run, or a move by hand ("go to week 2, day 1"). Skipping, repeating a week and jumping are then
the same action. If a workout is deleted, the place corrects itself.

### Importers

| Source | Good | Bad |
| --- | --- | --- |
| [Hevy][l-hevy] | Holds, supersets, title, description | **Warm-ups and drops become normal sets**; the type survives only as text in a note. An exercise done twice is merged into one |
| [Strong][l-strong] | Reads old and new columns, unit per row | Reads only files with semicolons. Two workouts with one name on one day are merged |
| [FitNotes][l-fit] | Finds the date order (day or month first) from the whole file | A date that fits both is read as day first, without a warning |
| [Jefit][l-jefit] | Finds columns by similar names | Always as rep sets |

All four split the file into lines before looking at quotes ([code][l-csv]), so a note with a line break destroys rows. The name
match drops "(Dumbbell)" and accepts part of a name ([code][l-match]). The preview shows only names that were **not**
found ([route][l-route]), so a wrong match stays hidden. A FitNotes user got 74.6 kg as 33.84 kg because of a unit in
its own column *(comment in the code)*.

**Ours avoids all of these:** it keeps the set type, keeps an exercise done twice apart, reads quotes correctly, shows
each match before saving, and saves all or nothing. What ours still drops: holds, distance, title and description.

### The rest, briefly

- Good: typing `130` for 1:30 ([code][l-dur]). Turning an exercise into "time" never changes old sets ([code][l-type]).
- Bad: plates without a limit and heaviest first ([code][l-plates]). A hint to add 2.5 kg to every exercise when all
  sets reach the lower end of the range ([code][l-nudge]). Muscles coloured by hours, 24, 48 and 72, without a source
  ([code][l-fresh]).
- Its plan for a progression engine *(docs, not built)* says two things we agree with: count misses from the history, and
  give each target one sentence with the reason. It also wants loads "you can pick up", because a home user was told to
  use 30 lb dumbbells they do not own ([docs][l-plan]).

| Formula or constant (leads only) | Value | File |
| --- | --- | --- |
| e1RM | Epley, load × (1 + reps ÷ 30), effort ignored | [code][l-1rm] |
| Warm-up | bar × 8, 50 % × 5, 70 % × 3, 85 % × 2 | [code][l-warm] |
| Volume | pair of dumbbells × 2; one side at a time: left + right reps | [code][l-vol] |
| Secondary muscles | 0.4 of a set | [code][l-muscle] |

## Compared with our app today

| Topic | Ours, checked in the code | Best of the three |
| --- | --- | --- |
| What a workout keeps | Exercises and sets. No routine, name, target or note ([schema](../../../src/storage/schema/strength.ts)) | Train Libre |
| Prefill | Load, reps, type and effort of the same row last time ([`loggerModel.ts`](../../../src/components/train/loggerModel.ts)) | Train Libre by set type; LiftTrace in programs |
| Load step | One step for all exercises, in the settings | SparkyFitness, per machine |
| Plates, warm-ups, programs, progression | Not built (M3e, 1.1) | SparkyFitness for tools, Train Libre for runs |
| First workout with an exercise | Sets records without celebrating ([`records.ts`](../../../src/engines/strength/records.ts)) | The same in Train Libre |
| Sets without effort | Counted apart, never assumed hard ([`volume.ts`](../../../src/engines/strength/volume.ts)) | Ours |
| e1RM | Uses effort, shows a range and confidence | Ours |
| Hevy import | See above | Ours, except for what it drops |

## Proposed rule for the 1.1 plan

Double progression, as a draft. Evidence stays `low` until the study run.

1. All sets of a set line at the top of the range, each with a logged RIR at the target or easier: next existing load, back to the bottom.
2. Otherwise: same load, one more rep where there is room.
3. A set without RIR: no suggestion, and the app says why.
4. Not counted: warm-ups, drops, partials, a swapped exercise, a set stopped by pain or by the equipment.
5. If the next existing load is a big jump: first go over the range by some reps. What counts as big is a convention.
6. Everything is calculated from the logs. Nothing is stored except what Kuba accepted.

## Not checked

- **User complaints:** GitHub issues cannot be read from here. Only issue numbers in code comments and changelogs were seen.
- **How the screens feel.** No app was run.
- **Tests:** mostly only their names, see the table above.
- **LiftTrace's workout merge** and its sync. Useful for part 4.
- **SparkyFitness:** the server half of the CSV history import, and the second half of the program file.
- **Real export files** of Strong, FitNotes and Jefit. What the importers do badly is read from their code, not tried.
- **Studies:** none was read for this review.

## Ideas

"Settled" means Kuba decided it before; the row only adds detail.

| # | Idea | Verdict | Reason | Milestone | Study needed | Source |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | A program run with a start, an end and a place | Adopt | Repeats and second runs stay apart | M3e, storage step | No | [Train Libre][t-plan] |
| 2 | Next session = after the latest workout or the latest move by hand | Adapt | One rule for skip, repeat and jump | M3e | No | [LiftTrace][l-week], [SparkyFitness][s-runs] |
| 3 | Planned exercise kept when another was done | Adopt | Needed for `e-2`, `b-16`, `a-7` | M3e, storage step | No | [Train Libre][t-db] |
| 4 | How the load was written, copied to the entry | Adopt | A changed setting must not change the past | M3e, storage step | No | [SparkyFitness][s-side] |
| 5 | A note for the workout; title and description from Hevy | Adopt | Dropped today | M3e, storage step | No | [Train Libre][t-imp] |
| 6 | Left and right reps inside one set | Adapt | One hard set, one rest | M3e, `e-8` | No | [LiftTrace][l-vol] |
| 7 | Time when a set was ticked | Adapt | Real rest, better duration; no extra tap | M3e, storage step | No | [SparkyFitness][s-start] |
| 8 | Effort is never copied from last time | Own | "Unknown" must stay unknown | Before or in M3e | No | our code |
| 9 | In a program the target wins over last time | Adopt | Last week's load would be wrong | M3e, `e-13`, `e-17` | No | [LiftTrace][l-specs] |
| 10 | Last time's values from the same set type | Adopt | A warm-up is no example for a working set | M3e, `e-13` | No | [Train Libre][t-pos] |
| 11 | Hevy history only after the storage step and with an updated importer | Own | A second import skips what is there | M3e, `e-25` | No | our code |
| 12 | Existing loads per exercise: plates, dumbbell row, stack | Adapt | ± and suggestions use loads that exist | M3e part 2, `e-26`; used in 1.1 | No | [SparkyFitness][s-stack] |
| 13 | Plate search that respects the number of plates; show below and above | Adopt | Heaviest first can fail. Rounding to the easier side is settled | M3e, `e-26` | No | [SparkyFitness][s-plate] |
| 14 | Warm-ups: not under the bar, drop steps that do not climb, round down | Adopt | Small rules that prevent silly rows | M3e, `b-14` | Convention | [SparkyFitness][s-warm] |
| 15 | Typing `130` for 1:30 | Adopt | Fast for holds | M3e, holds | No | [LiftTrace][l-dur] |
| 16 | At the end of a program: ask (repeat, repeat with more load, finish) | Adapt | Never start again by itself; joins `e-3` | M3e | No | [LiftTrace][l-week] |
| 17 | *Copy week* only when something would change | Adopt | Shows at once if two weeks differ | M3e, programs | No | [LiftTrace][l-edit] |
| 18 | M3e in two parts | Own | About 60 lines is too much for one milestone | M3e | No | – |
| 19 | All sets must reach the top, each with its own target | Adopt | One good set is not enough | 1.1 | Yes, or label `low` | [SparkyFitness][s-climb] |
| 20 | Big jump to the next load: first more reps | Adapt | Common with dumbbells and stacks; meets `a-6` | 1.1 | Convention | [Train Libre][t-v15] |
| 21 | Swapped, or stopped by pain or equipment: not counted | Adopt | A stopped set is not a failed one. Tag next to `e-31` | tag M3e, rule 1.1 | No | [Train Libre][t-contract] |
| 22 | "The same load felt harder" as one reason in the stall help | Adapt | A fact from the log, no score; meets `b-50` | 1.1 | Yes | [SparkyFitness][s-deload] |
| 23 | Easy-week advice from added points | Skip | A hidden score (rule 6). `b-50` is chosen | – | – | [SparkyFitness][s-deload] |
| 24 | Next set calculated from the set just done | Skip | The 5 % per set has no source. Back-off sets in % (`e-1`) cover the main use | – | Yes | [Train Libre][t-later] |
| 25 | Load −10 % after "too hard" or "pain" | Skip | No source; pain needs a person, not a formula | – | Yes | [SparkyFitness][s-adapt] |
| 26 | Double step after a strong last set | Skip | One set decides a lot. My judgement | – | Yes | [SparkyFitness][s-amrap] |
| 27 | Goal as total reps over all sets | Skip for now | Useful for pull-ups, but a second rule. My judgement | – | Convention | [SparkyFitness][s-prog] |
| 28 | List of machines with number, seat and photo | Skip | The pinned note (`e-9`) can hold the seat. My judgement | – | No | [SparkyFitness][s-machine] |
| 29 | Spoken guidance | Skip | More settings; sound and countdown exist. My judgement | – | No | *[SparkyFitness][s-guided]* |
| 30 | Program as a file to share | Skip | One user; the backup keeps programs | – | No | [SparkyFitness][s-file] |
| 31 | All versions of a program | Skip | Workouts keep their own targets | – | No | [Train Libre][t-plan] |
| 32 | Importers for Strong, FitNotes and Jefit | Skip | Kuba's history is in Hevy | – | No | [LiftTrace][l-strong] |
| 33 | *Replace* for workouts already imported | Skip | Not needed if 11 is kept; could overwrite edits | – | No | [LiftTrace][l-route] |
| 34 | One set per side as two rows | Skip | Doubles hard sets unless every count knows about it | – | No | [SparkyFitness][s-side] |

**Not asked, settled before:** recovery scores and colours, streaks, load cuts after failed sessions (S12), calendar
plans (S21), a lighter start after a break (`b-52`), suggestions that can be accepted or skipped.

For the study run: idea 19 with `plotkin-2022` and `chaves-2024` (already in `kuba-notes.md`), and idea 22. None of
the constants above should be used.

[t-lic]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/LICENSE
[t-svc]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/workout/domain/services/workout_progression_service.dart#L74
[t-simple]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/workout/domain/progression/simple_progression_engine.dart#L13
[t-later]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/workout/domain/progression/simple_progression_engine.dart#L139
[t-dp]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/workout/domain/progression/double_progression_engine.dart#L93
[t-v15]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/workout/domain/progression/progression_v15.dart#L292
[t-stall]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/workout/domain/progression/progression_v15.dart#L330
[t-inc]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/workout/domain/progression/progression_models.dart#L60
[t-contract]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/workout/domain/progression/progression_contract.dart
[t-db]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/data/drift_database.dart#L475
[t-dbplan]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/data/drift_database.dart#L1050
[t-plan]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/workout/data/manual_training_plan_repository.dart#L217
[t-planm]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/workout/domain/models/manual_training_plan.dart
[t-load]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/workout/domain/classification/set_load.dart#L40
[t-e1rm]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/workout/domain/classification/set_load.dart#L138
[t-pos]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/workout/domain/classification/workout_set_position.dart#L36
[t-live]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/workout/presentation/live_workout_view_model.dart#L1091
[t-imp]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/core/infrastructure/import_manager.dart#L111
[t-type]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/core/infrastructure/import_manager.dart#L542
[t-match]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/workout/data/workout_exercise_matcher.dart#L33
[t-log]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/workout/domain/log_workout_set_use_case.dart
[t-rec]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/documentation/features/muscle_recovery_model.md
[s-lic]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/LICENSE
[s-prog]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/shared/src/utils/progressionEngine.ts#L300
[s-miss]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/shared/src/utils/progressionEngine.ts#L545
[s-climb]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/shared/src/utils/progressionEngine.ts#L591
[s-amrap]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/shared/src/utils/progressionEngine.ts#L223
[s-types]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/shared/src/types/progression.ts#L33
[s-plate]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/shared/src/utils/plateCalculator.ts#L334
[s-warm]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/shared/src/utils/warmupSets.ts#L30
[s-drop]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/shared/src/utils/dropSetCalculator.ts#L23
[s-stack]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/shared/src/utils/machineWeightStack.ts#L15
[s-load]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/shared/src/utils/exerciseLoad.ts#L51
[s-bw]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/shared/src/utils/exerciseLoad.ts#L146
[s-side]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/SparkyFitnessServer/db/migrations/20261118120000_add_set_side_and_load_convention.sql
[s-start]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/SparkyFitnessServer/db/migrations/20261112120000_add_exercise_entry_set_started_at.sql
[s-machine]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/SparkyFitnessServer/db/migrations/20261206120000_create_gym_machines.sql
[s-plates]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/SparkyFitnessServer/db/migrations/20261024100000_create_plate_inventories.sql
[s-seq]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/SparkyFitnessServer/services/workoutPlanProgression.ts#L37
[s-seqsql]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/SparkyFitnessServer/db/migrations/20260921140000_add_sequential_workout_plan_mode.sql
[s-deload]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/shared/src/utils/deloadSuggestion.ts#L34
[s-adapt]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/shared/src/utils/adaptiveCoaching.ts#L62
[s-vol]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/shared/src/utils/muscleVolume.ts#L62
[s-hevy]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/SparkyFitnessServer/integrations/hevy/hevyDataProcessor.ts#L326
[s-file]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/shared/src/schemas/api/WorkoutPrograms.api.zod.ts
[s-runs]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/docs/src/features/exercises/training-programs.md
[s-mdoc]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/docs/src/features/exercises/gym-machines.md
[s-guided]: https://github.com/CodeWithCJ/SparkyFitness/blob/715a9eb006ddcb237a513de0ec24f7f372552aea/docs/src/features/exercises/guided-workouts.md
[l-lic]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/LICENSE
[l-week]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/lib/programWeek.js#L22
[l-count]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/routes/programs.js#L152
[l-cursor]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/routes/programs.js#L301
[l-resolve]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/routes/Diary.svelte#L1190
[l-specs]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/routes/Diary.svelte#L1255
[l-stamp]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/routes/Diary.svelte#L1362
[l-edit]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/routes/WorkoutEditor.svelte#L584
[l-csv]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/lib/workout-import/common.js#L45
[l-match]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/lib/workout-import/common.js#L88
[l-hevy]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/lib/workout-import/hevy.js#L81
[l-strong]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/lib/workout-import/strong.js
[l-fit]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/lib/workout-import/fitnotes.js#L118
[l-jefit]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/lib/workout-import/jefit.js
[l-route]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/routes/workout-import.js#L72
[l-vol]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/lib/workout.js#L196
[l-warm]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/lib/workout.js#L488
[l-dur]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/lib/workout.js#L132
[l-1rm]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/lib/workout.js#L290
[l-type]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/lib/workout.js#L94
[l-plates]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/components/diary/GymTools.svelte#L25
[l-nudge]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/components/diary/ExerciseCard.svelte#L140
[l-muscle]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/lib/muscle-load.js#L12
[l-fresh]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/lib/muscle-recovery.js#L26
[l-plan]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/docs/plans/training-depth-plan.md#L209
