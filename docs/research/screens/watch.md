# Apple Watch Ultra 2 screens (part S18)

Folder `screenshots/ScreenyAWU2/`, 37 files (35 different pictures and 2 exact copies),
all read on 2026-12-23. No export belongs to this part.

## What is in the folder

| Group | Files | What it shows |
| --- | --- | --- |
| Mirrored frames, 1440x1080 | `snapshot*.jpg`, `10.jpg`–`17.jpg` | Hevy's watch app, one short session from start to summary |
| Wrist photos, 19 December | `IMG_5130`–`IMG_5136` | Hevy's watch app with a real routine |
| Wrist photos, 22 December | `IMG_5678`–`IMG_5689` | AutoSleep's watch app |

The mirrored frames use an English 12-hour clock, the wrist photos a 24-hour one, and the
session in them lasts about a minute. So they look like a demonstration (perhaps frames of
a video), not Kuba's own training. Not confirmed; nothing below depends on it.

No picture shows the watch face, complications or Apple's own apps.

## The frame for all verdicts

Our app is a web app; a logging screen on the watch is not possible (roadmap, *Not
planned*, native-only features). So each feature gets one of:

- **adopt / adapt**: usable in the phone app now,
- **watch later**: only if a native app is ever built (gap-ideas plan §N),
- **skip**.

## Screens and flows

**Hevy, strength session**

1. *Routines*: number of routines, a card per routine with its exercise count, a sync button.
2. *Workout overview*: routine name, elapsed time, "x/y exercises", heart rate and calories.
   One card per exercise with picture, name and "x/y sets"; a green tick when complete.
   A warm-up/cool-down entry sits first as a one-set card with initials for a picture.
3. *Set logger*: exercise name, "Set n/N" (yellow W for a warm-up), a wheel for load
   (0.5 kg steps) and one for reps, the previous result of this set, a large tick, arrows
   to the previous and next set, two page dots (the second page is not shown).
4. *Effort*: arc dial up to 10, one plain sentence for the chosen value, Skip and Done.
5. *Rest*: countdown, progress bar, −15 s and +15 s, the next exercise with set number,
   load and reps, Skip.
6. *Record*: full screen with trophy and confetti, the kind of record, Skip.
7. *Exercise info*: animation with the worked muscle, progress chart (heaviest load with
   its date), a pinned note, numbered how-to steps.
8. *End of the overview*: add exercise, finish, discard.
9. *Add exercise*: search field and a list of recent exercises.
10. *Finish*: if some sets are invalid, "discard and save" or "fix"; if the session differs
    from the routine, "update routine" or "keep original".
11. *Summary*: duration, volume, sets, records, average heart rate, heart-rate line over
    clock time, muscle figure front and back.

**AutoSleep**

1. *Home*: the night is named by both days ("Mon→Tue"). Cards: smart alarm, sleep (time
   and a seven-day change), rings (three values), readiness (one word), summary (a rating
   in percent), lights off.
2. *Below the cards*: the sleep window, time of the last sync with the phone, charging,
   a HomeKit switch.
3. *Summary*: rating, then sleep, quality, average heart rate, deep, awake.
4. *Alarm*: wake time, smart wake, lights off, start sleep.
5. *Set alarm*: hour and minute wheels with "in 12h 25m" under them.
6. *Smart wake*: time window before the alarm, haptic pattern (with "Try it"), early wake
   in light or medium sleep, and a "How it works" text on the same screen.

## Features

State of our logger checked in the source on 2026-12-23 (`Logger.tsx`, `RestTimer.tsx`,
`loggerModel.ts`, `TrainStart.tsx`, `ExerciseDetail.tsx`, `schema/strength.ts`).
"In roadmap" means a row already exists in M3e.

| Feature | Verdict | Reason |
| --- | --- | --- |
| "x/y sets" and done mark per exercise, "x/y exercises" overall | adopt | We show neither. In roadmap (Hevy watch details), except the overall count. |
| Elapsed time in the header | adopt | We show only the start time. Compute it from the start, so a locked phone does not matter. |
| Next set in the rest bar | adopt | In roadmap. |
| Progress bar on the rest timer | adopt | New and small; readable at a glance, unlike digits alone. |
| ±15 s and skip rest | have | Our bar has ±15 s and Stop. |
| Previous result for each set | adopt | We show one line per exercise. In roadmap (per-row previous value). |
| Warm-up badge | have | W label. |
| Effort values with a sentence | adopt | Our chips are bare numbers. In roadmap. Write our own wording. |
| Effort arc dial | skip | Chips are one tap; a dial is slower on a phone. |
| Full-screen record with confetti | adapt | Keep it quiet: the banner for headline records from the roadmap row. Nothing that must be dismissed. |
| Incomplete sets prompt at finish | adopt | We drop unticked sets silently. In roadmap. |
| Update routine at finish | adopt | We never ask. In roadmap. |
| Finish summary with volume, sets, records | adapt | We show one line without volume. In roadmap (finish summary with session RPE). |
| Muscle figure in the summary | adapt | Once the M3e body map exists, show it for the one session. New use of a planned part. |
| Heart rate in the summary | adapt | Only from Apple's Workout app via M3h, as context next to the session (gap-ideas §W.1). |
| Live heart rate and calories in the header | skip | A web app cannot read them live. Watch calories never feed energy numbers. |
| Pinned note per exercise | adopt | New. Our notes belong to a routine item or to one session; `Exercise` has no note field. A storage change (rule 9). |
| How-to steps | adapt | Content track (technique notes), own text. |
| Animations of exercises | skip | Needs licensed media. A link per exercise is already planned (BG row). |
| Heaviest-load chart | adapt | We chart e1RM only. In roadmap (metric chips). |
| Recent exercises in "add exercise" | adopt | New. Our list is empty until something is typed. |
| Warm-up entry with one tick | adopt | Fits Kuba's wish for warm-up exercises, or at least a note to tick off before the first big lift. Not in the roadmap rows seen. |
| Routine card with exercise count | skip | We list the exercise names, which says more. |
| Sync button | skip | Our sync does not need one on the logger. |
| Night named by both days | adopt | New. Removes the doubt whether a date means the evening or the morning. For every sleep view (M3g, M3h, M5). |
| Seven-day change beside last night | adapt | Against Kuba's own baseline, with the number of nights used. |
| Rings, readiness word, rating in percent | skip | Scores are not planned (rule 6). |
| Night summary as plain rows | adapt | Duration, awake, heart rate with their quality labels; stages with caution, no rating. |
| Time of last sync | adapt | Show how fresh imported data is (M3g inbox). |
| Smart alarm, haptics, lights off, HomeKit | skip | A web app cannot wake anyone on time; AutoSleep already does it. |
| "in 12h 25m" under a time picker | adapt | Show what a chosen time means (for example time left until bedtime). |
| "How it works" under a setting | adopt | Short explanation next to the setting it explains. |

### Added from the old note

From `research/screens/watch-ui.md` on `claude/screens-digest`, each checked against the
pictures.

| Idea | Verdict | Checked |
| --- | --- | --- |
| From the old note: an optional "one set" view on the phone (only the current set, large targets, for chalky hands); the list stays the default | adapt | The layout is in `snapshot9.jpg` and `IMG_5135`. It replaces my "skip" for a one-set screen on the phone, as an option only. |
| From the old note: the rest bar's "next" also crosses into the next exercise | adopt | Our idea; no picture shows that case. |
| From the old note: Skip about as large as Done on the effort prompt, asked in RIR | adopt | `snapshot.jpg`: both buttons are of similar size. |
| From the old note: at "update routine", list what changed, and do not ask when only loads and reps differ | adopt | Our idea; `15.jpg` shows neither. |
| From the old note: on exercise detail, the pinned note comes before progress | adopt | Hevy shows progress first (`snapshot6`, `7`); this turns the order round. |
| From the old note: large two-line rows are the right form for a watch quick-log menu (Shortcuts, gap-ideas §W.3) | adopt | `IMG_5678` shows the form. |
| From the old note: AutoSleep's Lights Off could give time to fall asleep and true time in bed | Kuba's choice | The button and switch are in `IMG_5679` and `IMG_5681`. What it records is **not** shown here. |
| From the old note: a full-screen record hides the rest timer | supports "adapt" above | `snapshot3.jpg` covers the whole screen. |
| From the old note, for a watch app: background tint tells the state, always with a word too | watch later | Mirrored frames: green set, blue rest, red effort, yellow record. The wrist logger is blue, so the set colour is not fixed. |

Dropped from the old note: that Kuba reads exercise notes in the gym (nothing here shows it).

## Data fields

- Set: exercise, set number and count, type (warm-up), load, reps, previous load and reps,
  effort, done.
- Session: routine, start, elapsed time, exercises done and planned, sets, volume, record
  count, heart rate samples, muscles worked.
- Record: kind (best set volume in the frame), value.
- Exercise: name, picture or initials, muscles, how-to steps, pinned note, heaviest load
  by date.
- Rest: length, remaining, next set.
- Night: two day names, sleep window, asleep, quality time, deep, awake, average heart
  rate, rating, readiness.
- Alarm: time, window length, haptic pattern, early-wake level.
- App state: last sync time, charging.

## UI patterns

- One task per screen; the main action is one large button at the bottom.
- Destructive actions are red and placed last; the safe main action is filled blue.
- Questions at finish are asked only when there is something to decide, with both
  outcomes named on the buttons.
- Optional steps have a visible Skip.
- Green for done; a yellow letter for set type.
- A value is shown with its comparison right beside it (previous set, date of the record).

## Notes for a watch app, if one is ever built

The crown moves the focused wheel (outlined); tick, previous and next are reachable without
scrolling; routines sync from the phone; the rest screen names the next set so the phone
stays in the pocket.

## Five best screens

1. `snapshot2.jpg`: rest timer with progress bar and next set.
2. `snapshot9.jpg`: set logger with previous result.
3. `snapshot.jpg`: effort with a plain-words line.
4. `14.jpg`: invalid sets prompt.
5. `IMG_5678.JPEG`: night named by both days.

## All pictures

| File | Content |
| --- | --- |
| `snapshot.jpg` | Hevy: effort dial at 10 |
| `snapshot2.jpg` | Hevy: rest timer with next set |
| `snapshot2 2.jpg` | exact copy of `snapshot2.jpg` (same hash) |
| `snapshot3.jpg` | Hevy: new record, set volume |
| `snapshot4.jpg` | Hevy: exercise info, top, animation |
| `snapshot5.jpg` | Hevy: workout overview at the start |
| `snapshot6.jpg` | Hevy: exercise info, heaviest load chart |
| `snapshot7.jpg` | Hevy: exercise info, chart end and pinned note |
| `snapshot8.jpg` | Hevy: exercise info, how-to steps |
| `snapshot9.jpg` | Hevy: set logger |
| `snapshot9 2.jpg` | exact copy of `snapshot9.jpg` (same hash) |
| `10.jpg` | Hevy: overview with one exercise done |
| `11.jpg` | Hevy: overview scrolled, later exercises |
| `12.jpg` | Hevy: add, finish, discard |
| `13.jpg` | Hevy: add exercise, search and recent |
| `14.jpg` | Hevy: invalid sets prompt |
| `15.jpg` | Hevy: update routine prompt |
| `16.jpg` | Hevy: summary, numbers |
| `17.jpg` | Hevy: summary, heart-rate line and muscle figure |
| `IMG_5130.JPEG` | Hevy: overview at the start with warm-up card |
| `IMG_5131.JPEG` | Hevy: overview, more exercise cards |
| `IMG_5132.JPEG` | Hevy: add, finish, discard |
| `IMG_5133.JPEG` | Hevy: routines list with sync button |
| `IMG_5135.JPEG` | Hevy: logger, warm-up set |
| `IMG_5136.JPEG` | Hevy: logger, working set |
| `IMG_5678.JPEG` | AutoSleep: home, alarm, sleep, rings |
| `IMG_5679.JPEG` | AutoSleep: readiness, summary, lights off |
| `IMG_5680.JPEG` | AutoSleep: sleep window, sync, charging, HomeKit |
| `IMG_5681.JPEG` | AutoSleep: alarm menu |
| `IMG_5682.JPEG` | AutoSleep: set alarm time |
| `IMG_5683.JPEG` | AutoSleep: smart wake settings |
| `IMG_5684.JPEG` | AutoSleep: haptic pattern picker |
| `IMG_5685.JPEG` | AutoSleep: early wake picker |
| `IMG_5686.JPEG` | AutoSleep: how smart wake works, window |
| `IMG_5687.JPEG` | AutoSleep: how it works, nudges |
| `IMG_5688.JPEG` | AutoSleep: how it works, early wake and haptics |
| `IMG_5689.JPEG` | AutoSleep: night summary rows |
