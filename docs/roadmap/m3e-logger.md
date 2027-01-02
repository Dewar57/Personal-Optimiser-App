# M3e — Logger additions (D29, approved 2026-12-18)

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

**From the design (2026-12-25):** the new workout table and keypad, the training load card and the *All* card list come with part 1
(design step 4). The keypad covers the "one set" view (`e-24`), unless the test in the gym says otherwise. Special sets (holds,
partial reps, clusters) and the program editor are not drawn yet; the M3e plan draws them.

**Before part 1:** open decisions 24, 41, 42 and 51. **Before part 2:** 2.

Small, high-value items from the app review. Most are pure functions in
`src/engines/strength/`. Timed sets and body weight as load close gaps
listed in the M3c demo. Approved by Kuba: holds, body weight on pull-ups and
dips, plate calculator, warm-up generator, body map. The rows marked
*(proposed)* are still suggestions.

| Item | Notes | From |
| --- | --- | --- |
| Timed sets / holds | `Exercise.metric: 'reps' \| 'time'`, `durationSec` per set, hold timer with absolute start time, longest-hold records. A hold without a load must be possible, such as pushing against fixed pins *(proposed 2027-01-02)*. Dexie version bump + migration test (rule 9). | BW |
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
- `e-20` Body map: the table under the figure; the chosen week and the average; sets without an effort shown next to it (about three quarters of the Hevy history); "before → now" in neutral colour. *Proposed 2026-12-31 (MF):* a tap on a muscle lists the exercises behind its sets. *Decided 2027-01-02:* the figure is based on the outlines of `react-native-body-highlighter` (MIT), with its licence note in the repo and in the app; no new package. Lats and forearms are separate shapes there already, only side delts are cut out by us (decision 76)
- `e-21` Exercise page: pinned note first, then the metric chips with a range picker and "how to log" at the question; a list of exercises by number of workouts
  - One consistent column order in the tables of this page: now the date is first in the 1RM table and last in the two Records tables (Kuba, 2026-12-26)
- `e-22` Routine page to read before starting: plan line "3 sets · 10–12 reps", notes, last done, sets and e1RM per exercise
- `e-23` Seed exercises missing for Kuba's programs (lists in `kuba-notes.md` §3 and `ben-galper.md` §4), with a proposed muscle mapping for wrist and grip work
- `e-24` Optional "one set" view with large targets for chalky hands; the list stays the default (decision 40)
- `e-25` Before the Hevy history is imported: dumbbell loads were logged both ways, so the import needs "halve these loads" per exercise and workout, and the load convention has to come first; a preview that can skip an exercise; a warning when a long note is cut
- `e-26` Calculators: the plate button sits by the load field of barbell lifts, says "per side", takes own bars and plates, and offers a possible load, rounded to the easier side: less load, or more assistance (Kuba, 2026-12-24). The warm-up ramp may end near 80 % of the working load (two small trials, `low`)
- `e-27` (Kuba, 2026-12-25) Rest time per set line, for example longer after a top set than after back-off sets. Goes into the one storage step of M3e
- `e-28` (Kuba, 2026-12-25) Partial reps next to full reps ("8 + 3"), in the same storage step. A set with partials counts as one hard set and feeds neither e1RM nor rep records (`b-1`)
- `e-29` (Kuba, 2026-12-25) Estimated duration of a routine, shown before it starts; next to the real duration of the last session (`e-18`). *Proposed 2026-12-31 (MF):* once there are some sessions, from Kuba's own pace
- `e-30` (Kuba, 2026-12-25) Restore a deleted workout. Today *Delete workout* has a confirmation and no undo
- `e-31` (Kuba, 2026-12-25) Sticking-point tag on a hard or missed set, so it can be counted, unlike a note
- `e-32` (Kuba, 2026-12-25) More muscle groups than today, on top of the forearm split. The neck is decided (`b-2`), hip abductors or a finer split are open (decision 51); needs a new volume version
- `e-33` (Kuba, 2026-12-25) Warm-up mobility suggested from the routine's muscles, next to Kuba's own list (`e-7`). No source found: a convention, evidence `unknown`, no promise about injuries

**From Kuba's books (chosen by Kuba 2026-12-25; `b-` codes: `roadmap/later.md`, *From the books*):**

- `b-1` Counting of special sets: a set with partials, a myo-rep set with its mini-sets and a whole cluster set each count as 1, a stretch as 0. A convention
- `b-2` Neck becomes a muscle group, in the same migration as the forearm split (Kuba, 2026-12-23)
- `b-3`, `b-4` Effort and reps for each set line, the last set apart from the early ones; reps, load or effort may stay empty; "work up to 3 reps at RPE 9"; AMRAP with an effort cap
- `b-7`, `b-8`, `b-30` Loads as a % (also a range) of any rep max or of a max typed by hand, or of the parent lift's max; say when rounding cancels a step; a guided rep-max test, and Kuba confirms the new max. A planning number, never shown as our e1RM
- `b-10`, `b-13` Clusters, all-partial sets, a loaded stretch after a set; holds with a load, several holds in one set, carries by time
- `b-67` Distance in metres as a set value, for wall walks and carries. *Proposed 2027-01-02:* one trip is one set, with its load, also for a sled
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

- `e-34` **Small fix, before M3e, done 2026-12-26:** RIR is never copied from last time. Load and reps still are. Last time's RIR is shown in grey; not tapped means unknown. Changes M3c Q2. The sooner the better, because stored workouts cannot be repaired
- `e-35` The one storage step also keeps: the program run (start, end, place in it), the planned exercise when another was done, how the load was written (on the workout entry), a workout note, the time each set was ticked, and a second number when the two sides differ (one hard set, one rest; `e-8`). The plan checks that reps **and** load can differ per side, because `e-47` reads them
- `e-36` Next session = the one after the latest workout of the run or the latest move by hand. Skipping, repeating a week and jumping are then one action. *(Detail, not asked)*
- `e-37` In a program the set shows this week's target, with last time's values in grey; no load in the program means last time's load. Last time's values come from the same type of set *(this half: detail, not asked)*
- `e-38` The Hevy history is imported after the storage step, with an importer that also keeps holds, distance, titles and descriptions. A second import skips workouts already there. Extends `e-25`
- `e-39` Part 2: existing loads per exercise, optional (plates, a dumbbell row, the steps of a stack); ± and suggestions use only those, empty means as today. *Details, not asked:* the plate search respects how many plates there are and shows the load below and above. *Proposed 2026-12-31 (MF):* a stack is typed as ranges, each with its own step, plus small extra weights on the machine
- `e-40` A mark on a set: stopped by pain, or by the equipment, next to `e-31`; stored in the same storage step. Not counted as a failed set
- `e-41` At the end of a program the app asks: repeat, repeat with more load (`e-3`), or finish. It never starts again by itself
- `e-42` *Details, not asked:* typing `130` gives 1:30; *Copy week* is active only when it would change something; warm-up steps are never under the bar, always climb and round down (conventions)

**From the climbing review (decided by Kuba 2026-12-25, `research/repos/climbing-sessions.md`).** All four belong to the one storage step of part 1:

- `e-43` A hang can carry its **edge depth (mm) and grip type**, both optional, in the workout and in the routine. Records and "last time" compare only the same edge and grip
- `e-44` The workout's start and end can be corrected, with a mark whether they are confirmed. After a forgotten *Finish* the app offers the last ticked set (`e-35`) as the end
- `e-45` The training load takes any session (sport, minutes, session RPE), not only a workout. Time that two sessions share counts once; which RPE counts is a labelled convention for the plan
- `e-46` A program day may have no exercises: climbing, another sport or rest. The counter of the next session (`e-36`) knows it

**Idea from Kuba (2026-12-26), part 2, with the exercise pages:**

- `e-47` **Left and right strength.** Show per exercise when one side is stronger, for example one arm on a one-arm lift. *Details, not asked:* only from sets logged per side (`e-8`, `e-35`), because a barbell lift cannot show it; a plain difference over several sessions, with "no clear difference" as an answer and no score (rule 6). Help to even it out comes in 1.1 (`a-11`)

**From the second MacroFactor review (2026-12-31, proposed, `research/macrofactor.md`), part 1:**

- `e-48` A rest of its own between the left and the right side, apart from the rest after the set; optional. In the one storage step, with `e-8` and `e-27`
- `e-49` Leave out one exercise in one week of a program; the other weeks keep it. Next to skipping a whole session (`e-36`)
- `e-50` A changed target in a program asks once: *this week* or *all weeks*. No more choices than these two

**From the second Stronger by Science review (`research/stronger-by-science.md`, *Second review, result*):**

- `e-51` (Kuba, 2027-01-01: yes) **A range of sets in the plan,** such as 2–4, in routines and programs; one number still works. The lower number is enough, the rest are optional sets, and leaving them out needs no answer at *Finish*. No extra tap in the workout. In the one storage step of part 1
- *Proposed, details of the holds (D29):* total seconds held per exercise next to the longest hold
- *Part 2:* the technique notes for squat, bench press and deadlift stand on the exercise page. They are written just before part 2 ([content track](evidence-and-content.md))

**From the app review (2027-01-02, `research/apps-2027-01.md`), part 1 unless it says otherwise:**

- `e-52` (Kuba, 2027-01-02: yes) **"Does not count",** for a whole workout or one exercise in it, such as an easy day, a day of illness, or a strange machine. One optional line in the `⋮` menu, no question and no extra tap in a normal workout. The sets stay in the history, in the weekly sets and in the training load; they are not "last time"
  and feed no suggestion (1.1). The plan decides about records and the 1RM chart. In the one storage step. The easy weeks of a program (`b-22`) can use the same field
- `e-53` *Proposed:* move the sets of a wrongly picked exercise to the right one, in the workout and later in the history, with *Undo*; it says so when the two exercises do not log the same things
- `e-54` *Proposed, later:* the share of body weight an exercise moves, for push-ups and similar, so that they have a load. A study first; until then no number
- *Proposed, details:* `b-14` fewer warm-up sets when the muscle has already worked today (a convention); `e-11` *failure* says in words what it means: one more rep was tried and missed; `e-16` the picker shows when an exercise was last done, and finds it by parts of its name; `e-21` in the table of best loads, a row that another one with more reps beats is paler;
  `e-22` a small body map on the routine, with the counting of the big one; `e-26` the plates per side stand in the row of the set; `e-36` *partly done* is an outcome of its own; `e-44` a workout typed in afterwards takes no record from a later one, to check in the plan
