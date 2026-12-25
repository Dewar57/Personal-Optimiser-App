# Review 3: Liftosaur, MyFit, wger and OpenExerciseDB

Date: 2026-12-24. Plan: `docs/plans/2026-12-23-repo-search.md`, *Review
sessions*, session 3. Questions C1–C5. Research only: no app code, no register
entry, and no exercise data in our repository.

| Project | Version read | Licence | What we may take |
| --- | --- | --- | --- |
| [Liftosaur](https://github.com/astashov/liftosaur) | `dc22be3`, 2026-12-22 | [AGPL-3.0][l-lic] | Ideas only |
| [MyFit](https://github.com/WhyAsh5114/MyFit), set types and progression | `696cd53`, 2026-12-23 | [AGPL-3.0][m-lic] | Ideas only |
| [wger](https://github.com/wger-project/wger), routines and exercises | `d4ce46b`, 2026-12-22 | [AGPL-3.0][w-lic] | Ideas only |
| [wger's phone app](https://github.com/wger-project/flutter), gym mode only | `0c0ff53`, 2026-12-07 | AGPL-3.0 | Ideas only |
| [OpenExerciseDB](https://github.com/rfivesix/OpenExerciseDB) | repository `94d3ba4`; published data `202612201216`, schema 2, 2026-12-20 | [Data CC BY-SA 4.0, code MIT][o-lic] | Allowed with credit and share-alike; not recommended (C4) |

**How sure this is.**

- **Read in the code:** everything, unless marked *(docs)*. No code was run.
- **Counted in the data:** the numbers about OpenExerciseDB and wger's
  exercises. The files stayed in a temporary folder.
- **Our app:** checked in our code on 2026-12-24.
- *Not checked* at the end lists the gaps.

## Summary

1. **OpenExerciseDB is not a safe source for muscles.** Language models assigned
   the muscles of all 1,018 active exercises. No entry names a person who
   checked it. We rejected OpenNutrition for the same reason. It is still a good list
   of names to check ours against.
2. **One small change to our data model covers most of the M3e list.** `e-1`,
   `e-5`, `e-6`, `e-8`, `e-11` and `e-12` look like six features. They are one
   thing: a routine item with several *set lines*.
3. **A finished workout must remember its plan.** Liftosaur and wger store the
   target next to the result of every set. We store neither the target nor the
   routine. This cannot be repaired later for workouts already logged.
4. **The same exercise twice needs an id for the place in the routine**, not only
   for the exercise. wger does this best. Liftosaur does it only halfway.
5. **No project cites a study for its progression rules** (C3). The best design is
   wger's: the next load is calculated from the rule and the logs, and a missing
   value never counts as success.
6. **Nobody has a sourced way to count myo-reps.** MyFit counts a matched set as
   one set ([code][m-count]), without a reason. Ours is now decided the same way
   (below).

### The three ideas that would help most

| # | Idea | Why it helps |
| --- | --- | --- |
| 1 | **Set lines in one routine item, and a finished workout that keeps its plan:** routine, week and day, place of each exercise, and the target of each set | One storage change instead of several. Fixes the bugs in `e-10`, and gives 1.1 what it needs: did the set reach its target? |
| 2 | **Next load as a calculated suggestion** (1.1): from the rule and the logged sets, with the reason in one sentence, accepted or skipped with one tap. An unknown RIR means "no suggestion", never "success" | The plan stays as Kuba wrote it. A corrected old workout corrects the suggestion too |
| 3 | **Show the target and the load you can really build**, with the reason ("target 83.7 kg → 82.5 kg with your plates") | One plate calculator then serves % of max, back-off sets, drops, warm-ups and "+ x kg" (`e-1`, `e-3`, `e-12`, `e-26`) |

### Where our current plan is wrong or too complicated

| Where | Problem | Proposed change |
| --- | --- | --- |
| `repo-search.md`, OpenExerciseDB as "best candidate for `e-23` and the muscle mapping" | The muscles are unreviewed AI output | Use it as a checklist of names only. Corrected in that file |
| M3e, `e-1`, `e-5`, `e-6`, `e-8`, `e-11`, `e-12` as separate lines | Built one by one, they would change the same stored record up to six times | Design one *set line* first, with one migration. Build the screens for it step by step |
| Order in decision 40: `e-9`, `e-10`, `e-1`, … | `e-10` and `e-1` both change the workout and routine records | Do the storage part of both in one commit. The rest of the order can stay |
| `e-10`, "a finished workout keeps neither its routine nor a name" | True, but not enough: the targets are lost too | Also keep the target per set and the routine item per exercise |
| `e-17`, previous values "from any workout or the same routine" | Does not say what happens when an exercise is twice in one routine | First the same place in the routine, then the exercise in any workout |
| Programs with weeks | No problem found. A counter for "next session" is enough | Do not build a calendar as in wger |

### Decided by Kuba, 2026-12-24

The strength items are planned with these in steps 6 and 8 of the search plan.

| Decision | Goes into |
| --- | --- |
| Missing exercises are written by hand with our own muscle mapping. OpenExerciseDB is only a checklist of names | `e-23` |
| A finished workout keeps the routine, its name, week and day, and the target of every set | `e-10`, M3e |
| A myo-rep match set counts as one hard set, mini sets included. This is a convention, not evidence | `e-5`, decision 43 |
| Progression suggests the next load with a reason, and Kuba accepts or skips it. No RIR logged means no suggestion | 1.1, item 0 |
| A load that cannot be built is rounded down; the target stays visible | `e-1`, `e-3`, `e-12`, `e-26` |
| M3e starts with one storage step for set lines, the routine link and the targets. The screens follow in the order `e-9`, `e-10`, `e-1`, `e-11`, `e-13` | M3e, decision 40 |

## Liftosaur

A web and phone app in TypeScript. A program is a text in its own small language,
and the app draws the normal screens from it.

### What it does well, and why it works

- **One exercise line holds several groups of sets.** Each group has its own
  count, reps or range, load in kg or as % of the 1RM, target RPE, rest, label
  and optional timer ([language][l-lang], [types][l-plan]). Top set and back-off, or
  heavy and light, need nothing special. It works because the group is the basic unit,
  and the exercise is only its container.
- **Every set stores plan and result side by side:** planned reps, load, RPE and
  timer next to the completed ones, and also the load before rounding
  ([set][l-types]).
- **The workout is a snapshot.** It keeps program, week, day, notes, pauses, and
  what the progression changed ([history][l-hist]). Editing the program later does
  not change the past.
- **"Next session" is a counter over the days**, not a calendar
  ([code][l-next]). A missed week causes no problem.
- **You see why a load changed.** After the last set, the app shows what will
  change next time, and one tap stops it once *([docs][l-progdoc])*.
- **The load is one you can build.** The solver knows bars, the number of
  plates, stacks, fixed dumbbells and bands, per gym. The target is shown crossed out next
  to the rounded load, and a page explains the difference ([solver][l-solver],
  *[docs][l-gym]*).
- **Changes in a workout stay in that workout** unless you choose to update the
  program *([docs][l-change])*.

### What it does badly, or against our rules

- **Missing counts as zero in the progression** (rule 3). An unlogged RPE becomes
  0, and 0 is below any target. So "RPE was low enough" is true, and the load
  goes up ([comparison][l-cmp], [rule][l-prog]).
- **An invented body weight.** Without a body weight it uses 80 kg
  ([code][l-bw]).
- **e1RM is one number without a range.** With no RPE it assumes RPE 10
  ([code][l-max]). The record in the graph ignores RPE completely
  ([code][l-pr]), so two places can disagree.
- **Every completed set counts in weekly volume**, however easy it was
  ([code][l-vol]). Ours counts RIR 0–4 and shows unknown effort apart.
- **The same exercise twice is only half solved** (C2).
- **Progression rewrites the program text.** The original plan is gone, and
  copied exercises slowly become exceptions.
- **The language is powerful but hard.** Drop sets and real myo-reps need a
  script or a trick with short rests. We should take the model, not the language.
- **Strength or hypertrophy is decided by reps below 8**
  ([settings][l-set]). There is no such border in our register.

### Data model

| Record | Main fields | Notes |
| --- | --- | --- |
| Program | text per week and day | The only source of truth |
| Exercise in the program | label, exercise, equipment, set groups, warm-ups, progression, superset name | Key = label + name + equipment |
| Set group | count, reps or range, AMRAP, load kg or %, RPE, rest, label, timer | |
| Workout | program id and name, week, day, start, end, pauses, notes | |
| Exercise in the workout | exercise, program exercise id, sets, warm-ups, notes, progression state | |
| Set | planned and completed: reps, load, RPE, time; left and right reps | |

### Formulas and constants (leads only)

| What | Value | Source they name | File |
| --- | --- | --- | --- |
| e1RM, default "RTS" | x = 10 − RPE + reps − 1. Up to 2.92: 0.347619x² − 4.60714x + 99.9667 %. Above: −2.64249x + 97.0955 %. From x = 16 an Epley ratio | OpenPowerlifting code, not a study | [code][l-e1rm] |
| e1RM, other choices | Epley, Brzycki, Lombardi | – | [code][l-e1rm] |
| Training max | 0.9 × 1RM | – | [code][l-tm] |
| Warm-up | 5 reps at 30, 50 and 80 % of the first working set; steps are left out for light loads | – | [code][l-warm] |
| Indirect muscles | 0.5 set | – | [code][l-set] |
| Weekly set levels | 4–10, 10–18, 18–30 | Pelland 2024 | [code][l-range] |
| Most sets per session | 11; at least 2 sessions | Remmert 2025 | [code][l-range] |
| Rest | 180 s, warm-up 90 s | – | *[docs][l-resttxt]* |

The two studies are already in our notes (`pelland-2026`, `remmert-2026`). The rest is
habit, not evidence.

## MyFit

A web app for hypertrophy blocks of several weeks. Read here for its set types and
progression.

### What it does well, and why it works

- **The best myo-rep match row.** The first set gives the target. In the next
  sets you add mini sets, and the row counts down: "4 reps left", then "matched"
  ([row][m-sets]). You never do sums at the bar.
- **Mini sets belong to their set** ([model][m-work]). So one matched set stays
  one set in the history, with its parts visible.
- **Editing the split does not change a running block**, because the block has its
  own copy.

### What it does badly, or against our rules

- **The set type belongs to the whole exercise, not to the set** ([types][m-enum]).
  "One heavy set, then two matched sets of another load" is not possible. Our type per
  set is better.
- **Back-off sets have no "% less"**, only a second rep range.
- **The plain myo-rep type has no mini sets at all.** It behaves like straight
  sets.
- **RIR is required.** You cannot say "I don't know" (rule 3).
- **Exercises are matched by name, and the same name twice is not allowed**
  ([code][m-name]).
- **The progression is a black box.** It mixes a formula, a weekly percentage, set
  additions and thresholds, and the user cannot see why ([code][m-util]).
- **Volume is wrong.** Body weight is added once instead of per rep, and reps in
  reserve are counted as done ([code][m-volume]).
- **The rest timer starts again when its component is rebuilt**, and only counts up
  ([code][m-timer]). Ours is safe, because it uses an absolute start time.

### Data model

| Record | Main fields |
| --- | --- |
| Block (mesocycle) | copy of the split, RIR per part of the block, start overload, set limits per muscle |
| Workout | block, day, status (skipped, rest day), body weight |
| Exercise | name, one muscle, set type, rep range, second range for the top set, change per set (kg or %), body-weight fraction |
| Set | reps, load, RIR, skipped, mini sets (reps, load, RIR) |

### Formulas and constants (leads only)

| What | Value | Source they name | File |
| --- | --- | --- | --- |
| Reps and load ("Berger") | exponential, 38.1679 and 0.0262 | The name only | [code][m-berger] |
| Start overload | 2.5 % | – | [code][m-meso] |
| Smallest load step | 5 | – | [code][m-util] |
| Body weight used | pull-up 1, push-up 0.67 | – | in its exercise list |
| Warm-up | 10 to 3 reps at 40 to 80 % of the Epley 1RM, rounded to 2.5 | – | [code][m-warm] |

## wger

A Django server with a web page and a phone app. Session 1 read its measurements; this
part covers routines, logs and exercises.

### What it does well, and why it works

- **The next load is calculated, not saved.** A rule such as "+ 2.5 kg when the
  goal was reached" is replayed over the logs every time ([code][w-calc]). A corrected log
  corrects everything after it, and the routine never changes by itself.
- **A missing value is not a success.** If the rule asks for RIR and none was logged,
  the load stays ([check][w-req]).
- **"All sets" is an explicit choice.** The rule can ask that every planned set
  was logged and reached the top. That is a strict double progression.
- **A log points to its place in the routine**, and stores the target of reps,
  load, RIR and rest next to the result ([log][w-log]). History survives when the
  routine is deleted.

### What it does badly, or against our rules

- **Too many tables.** Each of load, reps, RIR, rest and sets has its own list
  of changes per week, each with a maximum ([configs][w-cfg]). Very flexible, but
  hard to see on one screen.
- **The plan follows the calendar.** Days that wait for a log are a special case
  ([code][w-routine]).
- **The set type is not in the log.** It is lost with the [routine entry][w-entry].
- **Warm-ups count in the statistics**, and only primary muscles do
  ([code][w-stats]).
- **A missing RIR is read as 0** in the e1RM ([code][w-1rm]).
- **16 muscles, without forearms** ([list][w-musc]). It also has no side
  or rear shoulder and no adductors.

### Data model

| Record | Main fields |
| --- | --- |
| Routine | name, start, end, labels for a range of weeks |
| Day | order, rest day, type (normal, EMOM, AMRAP …), "needs logs to go on" |
| Slot | order; more than one exercise means a superset |
| Slot entry | exercise, type (normal, warm-up, drop, myo, partial …), units |
| Change rule | week, value, +, − or replace, kg or %, repeat, condition |
| Log | routine, slot entry, week, session; value and target of reps, load, RIR, rest |

### Formulas and constants (leads only)

e1RM is Brzycki, 36 / (37 − reps − RIR), with no range ([code][w-1rm]). No other
training constant was found.

## OpenExerciseDB

A list of exercises, started from wger's data and extended. It is used by the author's app Train
Libre.

### What it does well, and why it works

- **It says where each field comes from**, with the model and the date
  ([example][o-ex]). That is why we could find the problem below at all.
- **A muscle tree with three levels:** group, muscle, head. Wrist flexors and
  extensors are separate, as in our D29.
- **How to log is part of the exercise:** reps, reps with body weight, time, time with
  load. Useful for our timed holds.
- **Automatic checks find odd entries** ([rules][o-inv], [list][o-out]).

### What it does badly, or against our rules

- **All muscles come from language models** (C4).
- **Too many indirect muscles.** A strength exercise has 1.6 primary and 2.3
  secondary muscles on average. With our 0.5 per indirect set, volume would grow
  without any reason.
- **Two exercises for left and right** in some cases, and duplicates, such as two
  active "Plank" entries.
- **The numbers in its README are old:** 868 exercises there, 1,018 in the data.

### Data model

One file per exercise: status, name, movement, laterality, tracking type, load mode,
equipment, muscles with a role (primary or secondary), origin per field, licence and author.
A field for the share of each muscle exists, but is empty everywhere ([schema][o-schema]). There are no
formulas.

## Answers

### C1. Routine and program model

| | Ours today | Liftosaur | MyFit | wger |
| --- | --- | --- | --- | --- |
| Several set groups per exercise | No: one count, one rep range, one RIR | Yes | No | Only as several slots |
| Alternatives in one slot | No | Not as a free choice; swap in the workout | No | Not found |
| % of a max | No | Yes | No | Not found |
| Back-off as % of the top set | No | With a script | No | Not found |
| Weeks | No | Full weeks, or repeat and reuse | Weekly RIR | Change rules per week |
| Timed block | No | Set timers, also EMOM | No | Day types |
| Per side | No | Yes, left and right reps | No | Not found |
| Myo-rep match | No | Label only | Yes | Type only |

**Proposal for our model.** A routine item keeps its own id and holds a list of set lines.
One line has:

- how many sets, and their type (warm-up, working, drop, myo-rep match)
- the target: a number, a range, AMRAP, failure, seconds or minutes, and "per side"
- the load: none, kg, % of a tested max (with its basis, decision 41), or % less
  than the top set
- RIR from–to, and rest

`e-2` is a list of exercises in the item. Weeks are copies of the lines per week with a "copy last
week" button. No text language, no scripts and no rule tables. Minimum and maximum reps
must then be allowed to be empty; today they are required.

### C2. The same exercise twice, and what a workout keeps

| | Ours today | Liftosaur | MyFit | wger |
| --- | --- | --- | --- | --- |
| Same exercise twice in a day | Allowed, but both get the plan, rest and prefill of the first | Error unless labelled ([check][l-dup]) | Not allowed | Works |
| Link from the log to the place in the plan | None | Exercise + label ([id][l-id]) | Position in the block | Slot entry |
| Previous values | Last workout, by exercise | By exercise; the label is ignored, first entry wins ([code][l-prev]) | By name | By exercise |
| Workout keeps the routine | No, only the draft does | Yes, with name, week and day | Yes | Yes |
| Workout keeps the target of a set | No | Yes | Partly, as a copy of the settings | Yes |

**For us:** the workout gets the routine id, the routine's name at that time, week and day. Each
exercise in it gets the id of its routine item. Each set gets its target. Old workouts
stay empty there, and the app says "not known". Deleting a routine must not touch
workouts. The targets make "planned vs done" possible, and 1.1 needs them.

### C3. Progression rules

| Rule | Who | How | Cites |
| --- | --- | --- | --- |
| Linear | Liftosaur | + load after N successes, − load after M failures | Nothing |
| Double | Liftosaur | All sets reach their reps: one rep more; at the top: more load, back to the lowest reps | Nothing |
| Sum of reps | Liftosaur | More load when all reps together reach a number | Nothing |
| Own script | Liftosaur | Anything | – |
| Conditions per field | wger | + load when reps, RIR … reached, in one or all sets | Nothing |
| Automatic | MyFit | Formula, falling RIR, more sets | A formula name only |

The rules are in the code: [Liftosaur][l-prog], [wger][w-req], [MyFit][m-util]. None of
them is evidence. Our label `low` for 1.1 stays right (`feature-summary.md`). None
has a deload with a source either; ours stays a suggestion.

Liftosaur also compares [22 apps][l-22] *(docs, by the maker of one of them)*. Its most
useful point for us: a user wants to see *why* the load changed.

**For us in 1.1:** wger's calculation with Liftosaur's preview. Strict double
progression: all working sets at the top of the range, within the target RIR. An unknown
effort gives "RIR not logged, no suggestion". The step is the next load that can be built.

### C4. Exercise data

| | Ours today | OpenExerciseDB | wger | free-exercise-db (from `repo-search.md`) |
| --- | --- | --- | --- | --- |
| Exercises | 47 | 1,018 active | 988 online on 2026-12-24 | 897 |
| Licence | our own | CC BY-SA 4.0 | CC BY-SA 3.0 and 4.0, CC0, per entry | Public domain; pictures unclear |
| Who set the muscles | We did, as a stated convention | **Language models** | Contributors | Not checked |
| No muscle at all | 0 | 0 | 129 of 871 (September) | Not counted |
| Forearms | one group, to be split (D29) | flexors, extensors, brachioradialis, and a general value | none | one value |

**Who assigned the muscles in OpenExerciseDB.** Every one of the 1,018 active entries says
"ai": Gemini 3.8 Flash 818, Gemini 3.1 Pro 150, Gemini 3.7 Flash 50. 868 of them carry
the same date, 2026-09-03. No entry names a reviewer. The checks are automatic rules and
a set of 50 exercises that the project calls checked by hand ([one of them][o-gold]).
The project's own text says that a wrong muscle is worse than an empty field
([§11][o-schema]).

**How far it agrees with wger.** I compared 633 strength exercises for which both name a
primary muscle, on our muscle groups (shoulders and back each as one group). In 417 (66 %)
the groups are the same. In 35 (6 %) nothing overlaps. This does not show who is right.
The wger data came from the project's [own copy][o-snap].

**Grip and wrist work.** 56 exercises use the wrist flexors, 15 the extensors. Problems:

- Wrist curls list the extensors as secondary, although they work against the movement.
- Deadlifts and shrugs use only the general forearm value.
- Barbell curls list no forearm at all. Ours count it as indirect.

**Coverage of Kuba's list** (`kuba-notes.md` §3, `ben-galper.md` §4):

- **Found:** Pendlay and T-bar row, trap-bar deadlift, split squats, Smith machine squat and presses, pec
  deck, dumbbell pullover, close-grip pulldown, cable Y-raise, plank, wrist curl and
  extension, reverse curl, plate pinch, dead hang, fingerboard hangs, front and back lever,
  archer pull-up, scapular pull-up.
- **Not found:** rack pull, landmine deadlift, pronation, supination, curls to the thumb side and
  the little-finger side, half lever.

So the exercises that are special for Kuba are the ones that are missing.

**For us:** write the missing exercises by hand, with the mapping already proposed in
`ben-galper.md` §4, and keep the sentence "a convention, not a measurement". About 40 entries are
quick to write. Technique text (`e-23`): 3,977 descriptions there are written by AI, so
do not copy them. Import would also bring share-alike and a list of [248 authors][o-attr].

### C5. Set rows, rest timer and finish screen

| | Ours today | Liftosaur *(mostly docs)* | wger's phone app |
| --- | --- | --- | --- |
| Set row | All rows equal; effort chips on each | Next set large, others folded ([docs][l-screen]) | One page per set ([page][f-dir]) |
| Previous value | One line per exercise | A column you can switch: target, previous, plates, e1RM | List under the form, tap to copy |
| Remove a set | Code exists, no button | Yes | Not checked |
| Rest timer | Absolute time, ± 15 s, beeps, counts past zero; full rest also after a warm-up | Own rest for warm-ups and supersets ([order][l-rest]); small pill with elapsed and target time | Own page with "up next" ([timer][f-timer]) |
| Superset | Rest after the last exercise of the round | Coloured lines, moves to the next exercise ([docs][l-ss]) | Pages in order |
| Timed set | No (planned) | Countdown to get ready, "stop and record", two clocks for two sides ([docs][l-timed]) | Only a unit |
| Unticked sets | Dropped without a word | Asks | – |
| Finish | Minutes, exercises, sets, records | Time, volume, sets, reps, sets per muscle, records ([code][l-fin]) | Duration and volume |

**What this adds to `e-13`–`e-18`:**

- The order for choosing the rest: this set line, then the superset, then the warm-up or
  the normal default.
- A short "get ready" time before a timed hold.
- When a set is done with another load than planned, one quiet line: "80 instead of 85 kg",
  with an offer to use it for the remaining sets.
- Nothing speaks against our list as the default view. A large next set inside the list
  may give most of `e-24` without a second screen.

## Ideas

| # | Idea | Verdict | Reason | Milestone | Study needed | Source |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Several set lines in one routine item | Adopt | Covers six lines of our list with one model | M3e | No | [Liftosaur][l-plan] |
| 2 | Workout keeps routine, name, week, day and item | Adopt | Fixes `e-10`; cannot be added later for old workouts | M3e, first | No | [wger][w-log], [Liftosaur][l-hist] |
| 3 | Target stored next to the result of each set | Adopt | Needed for progression and "planned vs done" | M3e, first | No | [wger][w-log] |
| 4 | Previous values by place in the routine first | Adapt | Liftosaur mixes up the two entries | M3e | No | [Liftosaur][l-prev] |
| 5 | Myo-rep match: mini sets inside the set, "x reps left" | Adopt | Clear and quick; type stays per set | M3e, `e-5` | Only for the counting rule | [MyFit][m-sets] |
| 6 | Target load and buildable load, with the reason | Adopt | One solver for five features | M3e, `e-26` | No | [Liftosaur][l-solver] |
| 7 | Equipment per place (home, gym) | Adapt | Fits `a-5`; start with one set of plates | M3e or later | No | *[Liftosaur][l-gym]* |
| 8 | "Next session" as a counter over the days | Adopt | Simple, no trouble with missed days | M3e | No | [Liftosaur][l-next] |
| 9 | Progression calculated from rule and logs | Adopt | The plan stays unchanged; corrections work backwards | 1.1 | Yes, or label `low` | [wger][w-calc] |
| 10 | Preview of the change with a reason and *Skip* | Adopt | The user keeps control | 1.1 | No | *[Liftosaur][l-progdoc]* |
| 11 | Missing value = condition not met | Adopt | Rule 3 | 1.1 | No | [wger][w-req] |
| 12 | Drop in load after failed sessions | Skip for now | No source; a stall already gives a suggestion | – | Yes | [Liftosaur][l-prog] |
| 13 | Get-ready countdown, two clocks for two sides | Adapt | For holds and hangs; the clocks only if Kuba wants them | M3e | No | *[Liftosaur][l-timed]* |
| 14 | Order for the rest time | Adopt | Solves "no full rest after a warm-up" | M3e, `e-15` | No | [Liftosaur][l-rest] |
| 15 | Large next set inside the list | Adapt | Maybe instead of `e-24` | M3e, `e-13` | No | *[Liftosaur][l-screen]* |
| 16 | Label for ranges of weeks | Adapt | A simple name per week is enough | M3e | No | [wger][w-routine] |
| 17 | Muscles from OpenExerciseDB | Skip | AI, not reviewed | – | – | [schema][o-schema] |
| 18 | Its names as a checklist | Adopt | Finds gaps in our list; copies nothing | M3e, `e-23` | No | [data][o-json] |
| 19 | Load for a swapped exercise from e1RM | Skip; back 2026-12-25 (Kuba, `a-7`) | Guesses from another lift. Show the history of the new one | – | Yes | [Liftosaur][l-swap] |
| 20 | Program as text, scripts | Skip | Too hard for one user, and a lot of code | – | – | [Liftosaur][l-lang] |
| 21 | Change rules per field and week, calendar plan | Skip | Too many parts | – | – | [wger][w-cfg] |
| 22 | More sets each week by itself | Skip | Hidden thresholds, no source | – | Yes | [MyFit][m-util] |
| 23 | Strength or hypertrophy by reps under 8 | Skip | No basis in our register | – | Yes | [Liftosaur][l-set] |

For the evidence run (step 7): the double-progression rule (idea 9; `plotkin-2022` and
`chaves-2024` are already in `kuba-notes.md`), and `bradshaw-2026` for myo-reps. No constant from these projects
should be used.

## Not checked

- **User complaints.** Issues cannot be read from here.
- **The apps on a phone.** The screens of Liftosaur come mostly from its documentation.
- **Whether the "checked by hand" set of OpenExerciseDB was really checked by a person.** The
  files do not say who did it.
- **Which muscle list is right** where OpenExerciseDB and wger differ. My grouping for the
  comparison is my own.
- **The source of Liftosaur's muscle lists.** Not found.
- **Two exercises of Kuba's list** were not searched for: the 1¼ dip, and lowerings joined with
  explosive pull-ups.
- **LiftLog, SwagLift, lifttrace and 17 Fit.** Not part of this session.

<!-- Links: fixed commits -->

[l-lic]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/LICENSE
[l-lang]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/llms/liftoscript.md
[l-types]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/types.ts#L483
[l-plan]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/pages/planner/models/types.ts
[l-dup]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/pages/planner/plannerEvaluator.ts#L77
[l-id]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/models/progress.ts#L2351
[l-swap]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/models/progress.ts#L1897
[l-hist]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/models/history.ts#L136
[l-prev]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/models/history.ts#L571
[l-pr]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/models/history.ts#L691
[l-max]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/models/history.ts#L298
[l-vol]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/models/history.ts#L348
[l-next]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/models/program.ts#L1298
[l-prog]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/pages/planner/models/plannerProgramExercise.ts#L558
[l-cmp]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/liftoscriptEvaluator.ts#L134
[l-e1rm]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/models/weight.ts#L601
[l-tm]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/models/weight.ts#L249
[l-warm]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/models/exercise.ts#L4182
[l-set]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/models/settings.ts#L86
[l-range]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/models/muscleRangePresets.ts
[l-rest]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/models/restTimer.ts
[l-solver]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/models/equipmentLoadSolver.ts
[l-bw]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/models/equipment.ts#L134
[l-gym]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/docs/features/equipment-and-gyms.md
[l-fin]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/src/components/screenFinishDay.tsx
[l-screen]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/docs/features/workout-screen.md
[l-resttxt]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/docs/features/rest-timer.md
[l-change]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/docs/features/changing-a-workout.md
[l-progdoc]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/docs/features/progressions.md
[l-timed]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/docs/features/timed-sets.md
[l-ss]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/docs/features/supersets.md
[l-22]: https://github.com/astashov/liftosaur/blob/dc22be301574775e15634867f7e61c6231a6121b/docs/compare/progressive-overload-apps.md
[m-lic]: https://github.com/WhyAsh5114/MyFit/blob/696cd533f405035c5da25095621ac696c9c2e6c7/LICENSE
[m-enum]: https://github.com/WhyAsh5114/MyFit/blob/696cd533f405035c5da25095621ac696c9c2e6c7/prisma/schema/enums.prisma
[m-work]: https://github.com/WhyAsh5114/MyFit/blob/696cd533f405035c5da25095621ac696c9c2e6c7/prisma/schema/workout.prisma
[m-sets]: https://github.com/WhyAsh5114/MyFit/blob/696cd533f405035c5da25095621ac696c9c2e6c7/src/routes/workouts/manage/exercises/%28components%29/SetsComponent.svelte#L92
[m-util]: https://github.com/WhyAsh5114/MyFit/blob/696cd533f405035c5da25095621ac696c9c2e6c7/src/lib/utils/workoutUtils.ts#L367
[m-berger]: https://github.com/WhyAsh5114/MyFit/blob/696cd533f405035c5da25095621ac696c9c2e6c7/src/lib/utils/workoutUtils.ts#L67
[m-volume]: https://github.com/WhyAsh5114/MyFit/blob/696cd533f405035c5da25095621ac696c9c2e6c7/src/lib/utils/workoutUtils.ts#L7
[m-count]: https://github.com/WhyAsh5114/MyFit/blob/696cd533f405035c5da25095621ac696c9c2e6c7/src/lib/utils/mesocycleUtils.ts#L98
[m-name]: https://github.com/WhyAsh5114/MyFit/blob/696cd533f405035c5da25095621ac696c9c2e6c7/src/routes/workouts/manage/workoutRunes.svelte.ts#L47
[m-timer]: https://github.com/WhyAsh5114/MyFit/blob/696cd533f405035c5da25095621ac696c9c2e6c7/src/routes/workouts/manage/exercises/%28components%29/SetTimerComponent.svelte
[m-warm]: https://github.com/WhyAsh5114/MyFit/blob/696cd533f405035c5da25095621ac696c9c2e6c7/src/routes/workouts/manage/exercises/%28components%29/WarmUpDialog.svelte
[m-meso]: https://github.com/WhyAsh5114/MyFit/blob/696cd533f405035c5da25095621ac696c9c2e6c7/src/routes/mesocycles/manage/mesocycleRunes.svelte.ts#L11
[w-lic]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/LICENSE.txt
[w-entry]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/manager/models/slot_entry.py
[w-req]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/manager/models/slot_entry.py#L382
[w-calc]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/manager/models/slot_entry.py#L419
[w-cfg]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/manager/models/abstract_config.py
[w-routine]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/manager/models/routine.py#L283
[w-stats]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/manager/models/routine.py#L402
[w-log]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/manager/models/log.py#L144
[w-1rm]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/manager/one_rep_max.py
[w-musc]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/exercises/fixtures/muscles.json
[f-dir]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/features/routines/widgets/gym_mode/log_page.dart
[f-timer]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/features/routines/widgets/gym_mode/timer.dart
[o-lic]: https://github.com/rfivesix/OpenExerciseDB/blob/94d3ba401282deaf403f74019a29bd25a548676c/LICENSE.md
[o-attr]: https://github.com/rfivesix/OpenExerciseDB/blob/94d3ba401282deaf403f74019a29bd25a548676c/ATTRIBUTION.md
[o-schema]: https://github.com/rfivesix/OpenExerciseDB/blob/94d3ba401282deaf403f74019a29bd25a548676c/SCHEMA.md
[o-inv]: https://github.com/rfivesix/OpenExerciseDB/blob/94d3ba401282deaf403f74019a29bd25a548676c/schema/invariants.md
[o-out]: https://github.com/rfivesix/OpenExerciseDB/blob/94d3ba401282deaf403f74019a29bd25a548676c/reports/invariant_20_outliers.md
[o-gold]: https://github.com/rfivesix/OpenExerciseDB/blob/94d3ba401282deaf403f74019a29bd25a548676c/test/golden/1004.yaml
[o-ex]: https://github.com/rfivesix/OpenExerciseDB/blob/94d3ba401282deaf403f74019a29bd25a548676c/data/exercises/x-fd202d3479f9.yaml
[o-snap]: https://github.com/rfivesix/OpenExerciseDB/blob/94d3ba401282deaf403f74019a29bd25a548676c/snapshot/wger-2026-09-02.json.gz
[o-json]: https://rfivesix.github.io/OpenExerciseDB/exercises.json
