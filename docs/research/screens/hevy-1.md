# Hevy, part 1: home, workouts, routines, live logger

Part S1 of `DIGEST-PLAN.md`. Source: `screenshots/Hevy/`, IMG_5341 to IMG_5374 (34 pictures,
Hevy for iPhone, free account, English UI, light theme). Every picture was opened by itself at
full size. Settings, profile and statistics are part S2.

"Our app" means the code on `main` at commit `677d400` (2026-12-22) and `docs/roadmap.md`.
Personal values (loads, dates, heart rate, workout names) are left out on purpose.

Status: done 2026-12-22, all 34 pictures read, compared with the old note.

## 1. Screens

### 1.1 Home feed (5341)

- **What:** a social feed of finished workouts, newest first. One card per workout.
- **Way in and out:** the Home tab. The title has a chevron (a feed switcher, not opened here),
  search and bell on the right. Tapping a card opens Workout Detail (1.2); `···` is a menu.
- **Fields on a card:** user, relative date ("N days ago"), visibility (lock, "Only you"), title,
  time, volume in kg, records (trophy and count, only when there are any), average heart rate, a
  watch icon when logged on the watch; then three exercises as picture + "4 sets <name>", and
  "See 5 more exercises"; like, comment, share.
- **UI details:** a stat with no value is left out, not shown as 0. The set count includes the
  warm-up set (checked against 5344: "4 sets" is W + 3).

### 1.2 Workout Detail (5342 to 5345)

- **What:** one finished workout on one long page.
- **Way in and out:** from a feed card. "Edit Workout" (blue link by the Workout heading) goes to
  the editor; an exercise name goes to Exercise Detail (1.4); the heart-rate block goes to 1.3;
  `···` top right.
- **Fields:** full date and start time, visibility, title, time, volume, sets, average bpm,
  calories; Muscle Split (percent per muscle group, top three, "Show 3 more"); heart-rate chart
  from 0 min to the end; "Logged with Apple Watch"; then every exercise with its sets.
- **Set table:** two columns only: SET and WEIGHT & REPS (load and reps in one cell, "<kg> kg x <reps>"), or SET
  and REPS for reps-only exercises. Warm-up rows show a yellow **W** and do not take a number: the
  first working set is 1. Rows are striped.
- **Superset:** a filled purple "Superset" label above **each** member exercise, not only the first.
- **The same exercise can be in one workout twice** (a warm-up/cooldown entry first and last).

### 1.3 Heart rate of a workout (5346)

- **What:** the heart-rate curve, scrolling sideways, 5 minutes per grid step; below it a Summary
  with average, minimum and maximum bpm and calories as four cards.
- **Way in:** the heart-rate block in Workout Detail. Back only.
- **UI detail worth noting:** under the time axis, grey bars mark when each exercise was done, with
  its picture; short neighbours are merged into one bar with "+1". This needs a time per set.

### 1.4 Exercise Detail, Summary tab (5347 to 5349)

- **What:** one exercise: tabs **Summary, History, How to**. Share and `···` top right.
- **Way in:** any blue exercise name.
- **Fields:** animation with a pause button (none for a custom exercise, which gets a "Custom"
  tag); primary and secondary muscles; chart with the selected value and its date above it
  ("<value> <date>"), a range picker ("Last 3 months"); metric chips; Personal Records as cards to
  swipe sideways ("All time" first), with a `?` help button.
- **Chips depend on the exercise type:** reps-only has "Most Reps (Set)" and "Session Reps";
  weighted has "Heaviest Weight", "One Rep Max", "Best Set…" and more to the right. Records follow:
  "Best Set", "Most Session Reps".
- **"How to log dumbbell exercises"** with a bulb icon, only on the dumbbell exercise: a link to the
  logging convention exactly where the question comes up.
- **Weak points:** 1RM shown to 0.01 kg, with no range and no formula name on the screen, from sets
  of more than ten reps; with a single session the chart is one dot on a stretched axis.

### 1.5 Workout tab: start and my routines (5350)

- **What:** the start screen for training: "Start Empty Workout", then Routines.
- **Way in and out:** the Workout tab. New Routine and Explore as two half-width buttons; a
  folder-plus icon makes a folder; "My Routines (4)" folds with a triangle and shows the count.
- **Routine card:** name, `···`, the exercise names in grey cut to two lines, a full-width blue
  "Start Routine". No sets, no last-done date, no duration.
- **UI details:** starting is one tap from the list. The only filled colour on the screen is the
  start button, so the main action is obvious. Three cards fill the screen.

### 1.6 Routine page (5351 to 5354): my own routine with pinned notes

- **What:** one routine, read-only: name, author, "Start Routine", a chart, then the exercises.
- **Way in and out:** tap a routine card. "Start Routine" opens the live logger, "Edit Routine"
  (blue link by the Exercises heading) the editor, an exercise name its detail; share and `···`.
- **Chart:** range picker "Last 3 months", chips Volume / Reps / Duration. Empty state: an icon and
  "No data in time period", so an empty chart is explained.
- **Fields per exercise:** picture, name, "Custom" tag, "Rest Timer: <min> <s>" (only when set),
  the **pinned note** (clipboard-with-pin icon, grey text, full length, line breaks kept), then the
  set table SET / KG / REPS with yellow W rows and "-" for an empty value.
- **What the pinned notes hold** (Kuba's own, described without the text). The structured rows hold
  only a load and a rep count per set, so the whole prescription is in the note:
  1. sets × rep range and a **RIR range** ("1–2"), not one RIR number;
  2. a **top set plus back-off sets** with a % drop and a different rep range;
  3. a **warm-up ramp** as example loads × reps;
  4. a **condition on the week**: use straps on the working sets, but only on the top set when there
     is no bouldering that week (confirmed by Kuba);
  5. **technique cues** (depth, pause at the contraction);
  6. an **alternative exercise** ("seated or lying");
  7. a **warm-up circuit** of three moves with its own sets, reps per leg and a 30–60 s hold, kept as
     one custom exercise with one set.
- **Weak point:** the rows and the note drift apart. The rows show the numbers of some earlier
  session, the note shows the plan, and nothing compares them.

### 1.7 Explore: programs and ready routines (5355 to 5364)

- **What:** Hevy's own library. Programs (26; filters Level, Goal, Equipment…; card with artwork, name,
  "3 routines"), a "Trainer" card (a generated program), and eight routine categories as tiles: At
  home, Travel, Dumbbells Only, Band, Cardio & HIIT, Gym, Bodyweight, Suspension Band.
- **Way in and out:** "Explore" on the Workout tab; a tile opens a list of whole routines under each
  other (5357 to 5364, one picture per tile); "Save Routine" copies one to My Routines.
- **Fields per routine:** name, description cut to three lines with "see more" (equipment, how to do
  the circuit), exercises as picture, name and "3 sets · 10-12 reps" (just "3 sets" without a range).
- **UI details:** in this compact list a superset is a **coloured bar on the left edge** of each
  member. Several supersets in one routine get different colours (purple, green, red in 5362), so
  neighbouring groups are not confused.
  "3 sets · 10-12 reps" in grey under the name is the most readable plan line in the app.

### 1.8 Live logger (5365 to 5368, end of the page 5374)

- **What:** the workout being logged, all exercises on one scrolling page.
- **Way in and out:** "Start Routine". The chevron down (top left) folds the logger away without
  ending it; "Finish" (blue, top right, always visible) leads to saving; the alarm-clock icon is
  not opened in these pictures.
- **Header, always visible:** title "Log Workout" at the top of the page, replaced by the **running
  duration** once the page is scrolled; under it a thin blue line that grows with the share of
  ticked sets (1 of 19 sets = 5 %, 2 of 19 = 11 %, measured in 5367 and 5368); then a
  "Live Sync Active" row with a green dot, and heart rate and calories from the watch when they come.
- **Summary row, scrolls away:** duration, volume, sets, and a small front/back body figure that
  colours the trained muscles as sets are ticked. **Volume and sets include warm-up sets**, and
  volume is plain load × reps as typed (recomputed from the two ticked sets in 5367 to 5369).
- **Exercise block, top to bottom:** picture, name (link), `⋮` menu; two chips **"Rest: <time>"** or
  "Rest: OFF" and **"Note"** (page-plus icon); the **pinned note** in full, now in black, with the
  pin icon; the set table; "+ Add Set" over the full width.
- **Two kinds of note side by side:** the pinned note comes from the routine and is there every time;
  the "Note" chip adds one for this session only (confirmed by Kuba; the note editor is not in the
  pictures).
- **A pinned note belongs to the place in the routine, not to the exercise:** the same custom exercise
  is first and last in the routine, with a warm-up note at the first place (5365) and a different,
  cooldown note at the last (5374).
- **Set table:** SET, PREVIOUS, KG (with a dumbbell icon), REPS, RPE, ✓. Reps-only exercises drop the
  KG column. One line per set, about 47 pt high; five sets, the note and the exercise head fit on one
  screen.
  - SET: a grey button with the number, or a yellow W. Tapping it is not shown.
  - PREVIOUS: last time's load × reps **for that same row**, grey; "-" when there is none.
  - KG and REPS: input boxes with last time's numbers as **grey placeholders**. Ticking the row
    accepts them; they turn black and bold and the boxes lose their border.
  - RPE: a gauge icon until a value is chosen.
  - ✓: the row turns light green, the button solid green. Rows can be ticked **out of order** (5368:
    a warm-up row is left open and the next set is ticked).
- **Rest timer (5367, 5368):** starts by itself on ✓, as a panel fixed to the **bottom**: a blue line
  that shrinks, the time in very large digits, -15, +15 and a blue "Skip". When the keypad or the RPE
  panel is open it folds to one line above it, so the time never disappears. It also starts after a
  **warm-up** set, with the full working-set rest.
- **RPE panel (5368):** opens in place of the keyboard, over a page that stays visible, with the RPE
  cell outlined in blue: a large value, "Select RPE", "Slide or tap to rate your effort", a strip
  6, 7, 7.5, 8, 8.5, 9, 9.5, 10 (no 6.5), `?` help, a button to close, and a wide green ✓. Here RPE is
  rated **after** the tick, while the rest is running, so it costs no training time.
- **A "+" tab** hangs from the middle of the header when the page is scrolled. It brings back the
  summary row (volume, sets, body figure) without scrolling to the top (from Kuba, not in the
  pictures). It covers the text under it (5367, 5368).
- **End of the page (5374):** "+ Add Exercise" (blue, full width), then "Settings" and
  "Discard Workout" (red text) side by side, below everything else and far from Finish.
- **Weak point:** with long pinned notes the note takes more room than the sets, and there is no sign it can be
  folded: the first ✓ of the second exercise is below the fold (5365).

### 1.9 Exercise menu and reorder (5369, 5370)

- **Menu (`⋮` on an exercise):** a bottom sheet with a grabber: Reorder Exercises, Replace Exercise,
  Add To Superset, Remove Exercise (red, last). Four rare actions, one place, none on the main page.
- **Reorder:** a list of the whole workout with one row per exercise: red minus to remove, picture,
  name, drag handle; one "Done" at the bottom. The same exercise is in the list twice (warm-up first,
  cooldown last).

### 1.10 Replace, superset and add (5371 to 5373)

- **Replace Exercise (5371):** from the exercise menu. Cancel left, Create right; the search field has
  the keyboard open at once; two filters, All Equipment and All Muscles; "Suggested Exercises" = the
  same primary muscle group as the one being replaced. Rows: picture, name, primary muscle, "Custom"
  tag, `i` for the detail. The sets are **not** kept (checked by Kuba in the app).
- **Add To Superset (5372):** a bottom sheet, "Superset <exercise> with...", listing every exercise of
  the workout with the current one already ticked. Any exercise can be picked, not only the next one.
- **Add Exercise (5373):** the same picker, with "Recent Exercises" before anything is typed.

## 2. Data fields seen

| Where | Fields |
| --- | --- |
| Workout | title, date and start time, duration, volume (kg), sets, records, average / min / max bpm, bpm curve, calories, logged on watch, visibility |
| Exercise in a workout | exercise, superset group, rest time or OFF, pinned note, note, sets in order |
| Set | type (number or W; other types not in these pictures), load kg, reps, RPE 6 to 10, ticked; a time per exercise (from the bars in 5346) |
| Routine | name, author, folder, exercises; per exercise: rest or OFF, pinned note, rows with type, kg, reps or a rep range |
| Exercise | name, animation or initials, primary and secondary muscles, equipment (in the name and the filter), custom flag, weighted or reps-only |

## 3. Features: adopt, adapt or skip

"Have" is checked in the code; file names are under `src/`. "Roadmap" = `docs/roadmap.md`, M3e table
unless said otherwise. Nothing here is a decision; order and scope are Kuba's.

### 3.1 Notes and routines (most important for M3e)

| Feature | Verdict | Reason | Our app today |
| --- | --- | --- | --- |
| Pinned note per place in the routine, shown in full in the logger | **Adopt, first** | It carries the whole plan; without it Kuba's routines cannot be moved over | **Half.** The field exists (`RoutineItem.note`, 500 characters), is copied into the workout and shown in the logger. But **no screen lets you write it**: `Routines.tsx` has no note input. Line breaks are lost, because the note is a plain `<p>`. Not in the roadmap |
| Second note for today only | **Adopt** | "Grip slipped" belongs to one day, the plan to every day | **No.** `WorkoutEntry` has one `note`, already filled by the routine's note, and the logger cannot edit it. Needs a second field or: pinned text read from the routine, `note` kept for today |
| Fold a long pinned note | **Adapt** | Hevy's weak point: the note pushes the sets off the screen. Show two or three lines, tap for all | No |
| RIR as a range | **Adopt** | Kuba writes "1–2" | No. One `targetRir` |
| Top set plus back-off sets | **Adapt** | Hevy keeps it only as text. Better as groups in one item: count, rep range, RIR, "−15 % of the top set". *From the old note:* the reference is the set just done, rounded to loadable plates | No. One rep range per item. The roadmap has drop sets with a % drop, not back-off sets with their own rep range |
| Warm-up rows in the routine | **Adapt** | Build them with the M3e warm-up generator; Kuba's notes show the wanted shape: rising load, falling reps | Rows can be set to W while logging; a routine cannot plan them. Generator: roadmap |
| Holds and "per leg" in a plan | **Adopt** | The warm-up and cooldown include holds given as a range of seconds, some per leg | No. Timed sets are in the roadmap; a duration **range** and "per side" are not spelled out there |
| Same exercise twice in one routine | **Adopt (fix)** | The routine and the workout that can be seen in full both start with a warm-up entry and end with the same exercise as cooldown (5370, 5343 to 5345) | **Allowed but wrong:** see 4.1 |
| Condition on the week (climbing or not) | **Skip as logic, keep as text** | A rule engine for one sentence is too much; M3f could later show "no climbing this week" next to the note | No |
| Plan line "3 sets · 10-12 reps" under the name | **Adopt** | Shorter to read than ours | Similar: "Plan: 3 × 10–12 @ RIR 2" in the logger, "name 3×10–12" in one run-on line in Routines |
| Routine page to read before starting | **Adapt** | Useful for the notes and "last done"; the volume chart is not. *From the old note:* sets and e1RM per exercise would be the useful trend | No. Only a list and an editor |
| One-tap start from a card | Have | | `TrainStart.tsx`, as a small button with grey exercise names |
| Last done per routine | **Adopt** (Hevy does not have it here) | Answers "what is next" in a rotation of four | Roadmap *(proposed)*, but see 4.2 |
| Warm-up and cooldown as a checklist block *(from the old note)* | **Adopt** | Checked in 5351 and 5374: several moves with reps or seconds per side, forced into one exercise with one set. A block of items ticked as one, outside volume, records and e1RM; Hevy makes meaningless rep records from it (5347) | No |
| Home and gym version of the same day *(from the old note)* | Adapt, later | Checked in 5341 and 5350: a logged home version of a gym routine, with dumbbells in place of the barbell. Replace (3.2) covers a single exercise | No |
| Folders | Skip | Four routines | No; archive exists |
| Explore library, Trainer | Skip | Ready-made plans of others; Kuba has his own, and programs come in M3e | Programs: roadmap |

### 3.2 Live logger

| Feature | Verdict | Reason | Our app today |
| --- | --- | --- | --- |
| Previous value on each row | **Adopt** | Compares set 2 with set 2 | One line above the sets ("Last (date): …"). Per row: roadmap *(proposed)* |
| Last time's numbers as grey placeholders | **Adapt** | Grey = suggested, black = done; no doubt what is logged | Rows are prefilled the same way, but in the same colour as typed values; done rows are only dimmed |
| One line per set | **Adapt** | Five sets on one screen | No. Every set takes at least two lines: load and reps with − / + buttons, then the effort chips (`.set-line` in `index.html`). The − / + buttons are worth keeping (no keyboard) |
| Effort in one cell, panel opened on demand | **Adapt** | 6 or 9 chips on every row are most of our row height. Show chips only for the active or just-ticked set | Chips always on every row |
| Rating effort while the rest runs | **Adopt** | Costs no time | Possible (chips work after ✓), but the focus frame has already moved to the next set |
| Green row and ✓ when done | **Adopt** | Readable from a distance | "✓ done" and 75 % opacity |
| Rest panel fixed at the bottom, shrinking line, large digits | **Adapt** | Near the thumb; the line is readable without reading digits | Have the timer (−15 s, +15 s, Stop, keeps counting over zero, survives a reload), at the **top**, without a line |
| Rest OFF per exercise | **Adopt** | Warm-up and cooldown need none | No. 0 s is accepted, but the timer still opens and counts "Rest over +0:01…" (`completeSet` always starts it) |
| Rest shown and changed on the exercise | **Adopt** | One tap in the logger | No. Only in the exercise and in the routine |
| Full rest after a warm-up set | Skip | Hevy's weak point | Same in our app; a warm-up rest is in the roadmap *(proposed)* |
| Header with running time, share of sets done and Finish | **Adopt** | Always answers "how far am I" | "started 16:50" only; Finish only at the bottom |
| Volume in kg, live | Skip | Counts warm-ups, says nothing across exercises; we count hard sets | Not shown, on purpose |
| Body figure, live | Adapt, later | Nice, not needed while lifting; reuse the M3e body map on the finish screen | Body map: roadmap |
| Live heart rate, calories, watch sync | Skip | Needs a native app; workout calories never feed TDEE (M6 item 8) | Not planned |
| Exercise menu (`⋮`) | **Adopt** | Four rare actions out of the way | Up to six buttons under every exercise |
| Replace exercise, suggestions by muscle | **Adopt**, better than Hevy | Machine is taken; also covers "seated or lying". Hevy drops the sets; ours should keep the number of sets and the plan, and prefill loads from the new exercise's own history | No. Remove, add at the end, move up |
| Reorder on a list of names | **Adapt** | One short list; ↑ ↓ buttons there are enough, no drag library | ↑ ↓ on each long exercise block |
| Superset with any exercise | **Adapt** | Pick from the list, then move it next to the first; keeps our rule that supersets are neighbours (D27) | "Superset with next" only |
| Superset colours per group | **Adopt** | Two supersets in a row look like one. *From the old note:* add a letter (A, B), so it does not rest on colour alone | One colour for all, a left bar |
| Recent exercises and a muscle filter in the picker | **Adopt** | Add without typing | No. Empty until something is typed, first 8 matches |
| Create an exercise from the picker | **Adopt** | A new machine should not mean leaving the workout | A link to the Exercises page |
| Equipment filter | Skip for now | We have no equipment field | No |
| Discard away from Finish | **Adopt** | Prevents a wrong tap | Side by side, with a second tap to confirm |

### 3.3 Workout detail, history, exercise detail

| Feature | Verdict | Reason | Our app today |
| --- | --- | --- | --- |
| Name, duration and records in the history list | **Adopt** | "Which session was this" at a glance | Date, start time, sets, exercise names. No name: see 4.2 |
| W not numbered, first working set = 1 | **Adopt** | Set numbers match the plan "3 ×" | No. The logger and the history number by position, so after one warm-up the first working set is "2" |
| Set count without warm-ups | Have, better than Hevy | | History counts working and drop sets. The finish screen counts all ticked sets, warm-ups too: make both the same |
| Muscle split of one workout | **Adapt** | As sets per muscle, not percent | Only per week (`VolumeTable.tsx`) |
| Time bar per exercise under a heart-rate curve | Skip the curve | No raw heart rate is kept (M3h) | No. A stored time per ticked set would also give real rest times, and cannot be added afterwards: worth a thought in M3e |
| Metric chips and a range picker | **Adopt** | One chart, several questions | e1RM chart only; chips are in the roadmap *(proposed)*, a range picker is not |
| "How to log dumbbell exercises" | **Adopt** | Per hand or both is the most common doubt. *From the old note:* the pictures do not say which way Kuba typed the dumbbell loads, so check the import once per exercise | No. Load convention: roadmap *(proposed)* |
| 1RM as one number to 0.01 kg | Skip | False precision | Have better: range, confidence, evidence |
| Animations | Skip | Someone else's artwork; a tutorial link is already approved | No |
| Feed, likes, comments, sharing | Skip | Social features are not planned | No |

## 4. What this shows about our app

Found while checking the code, read but not run.

1. **One exercise twice in a routine is mixed up.** `planText` and `restSecFor` look the item up by
   exercise id and always get the first one, so the cooldown shows the warm-up's plan and rest.
   `previousSets` joins the sets of both places, so the cooldown's first row is prefilled from the
   warm-up. The pinned note itself is right, because it is copied by position. The routine
   in 5370 has exactly this shape.
2. **A finished workout does not know its routine.** The draft has `routineId`, but `workoutFromDraft`
   drops it and `WorkoutSchema` has no such field and no name. The roadmap's "days since each routine,
   from the workouts' `routineId`" therefore needs a storage change first (rule 9). The Hevy import
   uses the workout title only for the id and does not keep it.
3. **A set cannot be removed in the logger.** `removeSet` exists in `loggerModel.ts` but no button
   calls it. An extra row can only be left unticked.

**Suggested order for M3e, from these pictures:** notes that can be written and read (3.1, first two
rows), the fixes from 4.1 and 4.2, one-line rows with the previous value, then the exercise menu with
Replace. The calculators and the body map do not depend on any of it.

## 5. Answered by Kuba (2026-12-22)

1. Straps: in a week without bouldering, only on the top set. The number of sets does not change. This
   also bears on roadmap question 18 (belt or straps): straps, yes.
2. The "+" tab under the logger's header shows the summary row: volume, sets, body figure.
3. "Note" in the logger is for the session; the note per exercise is written when creating the routine.
4. Replace Exercise does not keep the sets.

Nothing is left open in this part.

## 6. Compared with the old note

Old note: `docs/research/screens/hevy.md` on branch `claude/screens-digest`. Read only after sections 1
to 5 were written. What was taken from it is marked "from the old note" above, each checked in the
picture named there.

**Where the old note was wrong or claimed too much**

1. **Pinned notes are not "half done, only today's note is missing".** In our app the routine's note
   cannot be written either: there is no input for it in the routine editor.
2. **The climbing condition is the other way round.** The old note says fewer sets in a week **with**
   bouldering. The text (5353) speaks of a week **without** it, and about straps, not the number of
   sets (confirmed by Kuba, section 5).
3. **The RPE strip is not in half steps from 6 to 10.** 6.5 is missing (5368).
4. **"The RPE pad opens by itself after the ✓" is not shown** by 5368, only that it is open on a ticked
   set while the rest runs. The settings pictures (S2) may settle it.

**What the old note did not have**

- The pinned note belongs to the place in the routine, not to the exercise.
- One exercise twice in a workout, and what our logger does with it (4.1).
- Finished workouts lose their routine (4.2), so "days since each routine" needs a storage change.
- Rest OFF, grey placeholders, the header with time and share of sets done, warm-ups counted in volume
  and sets, W rows not numbered, Create in the picker.

**Left for S2**, because the old note takes them from pictures 5375 to 5394: collapsed workout bar,
previous values from the same routine, superset scrolling, plate button in the keyboard, inline
stopwatch, calendar and statistics.

## 7. All 34 pictures

| Picture | What it shows |
| --- | --- |
| 5341 | Home feed: two workout cards |
| 5342 | Workout Detail, top: stats, muscle split, start of the heart-rate chart |
| 5343 | Workout Detail: heart-rate chart, "Edit Workout", first two exercises |
| 5344 | Workout Detail: set tables with a W row and numbered sets |
| 5345 | Workout Detail: two exercises with a Superset label, cooldown entry |
| 5346 | Heart rate of the workout, with bars per exercise and a summary |
| 5347 | Exercise Detail of a custom reps-only exercise |
| 5348 | Exercise Detail of a library reps-only exercise, with animation |
| 5349 | Exercise Detail of a dumbbell exercise: 1RM chip, "How to log dumbbell exercises" |
| 5350 | Workout tab: start empty, New Routine, Explore, routine cards |
| 5351 | Routine page, top: Start Routine, empty chart, chips, first pinned note |
| 5352 | Routine page: warm-up entry, then a barbell exercise with rest and pinned note |
| 5353 | Routine page: long pinned note with top set and back-off sets, W and numbered rows |
| 5354 | Routine page: two machine exercises with rep range and RIR range in the notes |
| 5355 | Explore, top: programs with filters |
| 5356 | Explore, lower part: Trainer card and eight routine categories |
| 5357 | At Home routines |
| 5358 | Travel routines: a circuit with superset bars and rep ranges |
| 5359 | Dumbbell Only routines |
| 5360 | Band routines |
| 5361 | Cardio & HIIT routines: a circuit by time or RPE |
| 5362 | Gym routines: three supersets in three colours |
| 5363 | Bodyweight routines |
| 5364 | Suspension Band routines |
| 5365 | Live logger just started: header, summary row, warm-up entry with pinned note |
| 5366 | Live logger: one exercise with pinned note and five open sets |
| 5367 | Live logger: first set ticked, large rest timer at the bottom |
| 5368 | Live logger: RPE panel with the rest timer folded to one line |
| 5369 | Exercise menu: reorder, replace, add to superset, remove |
| 5370 | Reorder list of the whole workout |
| 5371 | Replace Exercise with suggestions |
| 5372 | Superset picker |
| 5373 | Add Exercise with recent exercises |
| 5374 | End of the logger: cooldown note, Add Exercise, Settings, Discard, rest timer |

## 8. Five best screens

1. **IMG_5366**: the set table. Previous, load, reps, effort and ✓ on one line, note above.
2. **IMG_5368**: effort rated while the rest runs, timer still visible.
3. **IMG_5353**: a pinned note that shows what our routine model must be able to hold.
4. **IMG_5367**: done row in green, rest timer near the thumb.
5. **IMG_5370**: reorder as a short list, with the same exercise first and last.
