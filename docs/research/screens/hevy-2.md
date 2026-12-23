# Hevy, part 2: workout settings, profile, statistics, and the CSV export (S2)

Pictures IMG_5375 to IMG_5394 (20) and `exports/workout_data_hevy.csv`. App checked at
commit `677d400` (code and `docs/roadmap.md`). No loads, dates, body or heart values here.

"Ours" = what the app does today. Verdicts: **adopt**, **adapt**, **skip**.

## The short version

1. **Hevy counts warm-up sets** in volume and in the set total, at least with the settings
   in these pictures. We leave them out, which is right for hard sets.
2. **Hevy multiplies weight by reps as typed.** It does not double dumbbells, and the file has
   no field that says whether a load is per hand or both together.
3. **Only about a quarter of the sets have an RPE.** In our app a set without effort never
   counts as hard, so a body map of the imported history would be nearly empty.
4. **We lose the workout title silently**, and no finished workout remembers its routine. The
   roadmap item "days since each routine" and a "same routine" option both need that link.
5. Best things to take: the folded-workout bar (5383), the source choice for previous values
   (5380), and the week view with a figure and a list under it (5388).

## Questions left by S1

| Question | Answer | Where |
| --- | --- | --- |
| Does the RPE panel open by itself after a tick? | **No** (Kuba, tested). A tick turns green and starts the rest timer. RPE is separate: tap the RPE icon in the row, pick 6 to 10, confirm; confirming also records the set. | Kuba; switch in 5382 |
| Previous values: any workout or same routine? | **From the last workout with that exercise**, filled in by the app. Kuba never set this: it is the default ("Any workout"). "Same Routine" is the other option. | 5380, 5375; Kuba |
| What happens in a superset after a tick? | **It scrolls to the next exercise of the superset** (Kuba, tested). In 5382 the Smart Superset Scrolling switch is off; whether it was still off in the test is not known. | Kuba; 5382 |
| How does a folded workout look? | A floating bar above the tab bar: arrow up, dot, "Rest" with a running mm:ss, the exercise name below, a red bin on the right. What it shows when no rest is running is not shown. | 5383 |
| Where is the plate calculator? | A Calculator button while typing the weight of a barbell exercise. It opens a sheet over the logger, see *Plate calculator*. | 5382; three pictures from Kuba |
| Where is the timer for timed sets? | "Inline Timer": a stopwatch inside each set of duration exercises. Kuba: a basic stopwatch and timer, nothing special, so no picture. | 5382; Kuba |
| Can warm-up sets be left out of volume, sets and statistics? | **Not shown.** There is a "Warm-up Sets" row that opens a page, but the page is not in the pictures. What can be proved: they are counted now (see *Check against the export*). | 5375, 5381 |

## Kuba's answers (2026-12-23)

- **Dumbbells:** the history was logged **both ways**. From now on the agreed convention holds: the
  weight of **one** dumbbell.
- **RPE:** logged only for some exercises, and not meant for warm-up sets.
- **Warm-Up/Cooldown entry:** not a lift. It holds the warm-up exercises done before the first big lift, as a
  note that is ticked off. Wanted in our app: best, the **warm-up exercises themselves**; at least, a note
  to tick before the workout, without reps.
- **Year card:** not needed. **The calendar stays.**

## Screens

### Workout Settings (5375 and 5381 top, 5382 bottom)

- **Way in and out:** a workout was running (5383, a moment later, shows it folded). The tap that
  opens the page is not in my pictures. "Done" at the top right closes it.
- **Rows, in order:** Apple Watch, Wearable Sensor, Sounds, Default Rest Timer (value shown), Previous
  Workout Values (value shown), Warm-up Calculator (PRO), Warm-up Sets. Then switches: Keep Awake
  During Workout (off), Plate Calculator (on), RPE Tracking (on), Smart Superset Scrolling (off),
  Inline Timer (on), Live Personal Record Notification (on).
- **UI worth taking:** the current value in grey next to the arrow, so most rows need no opening;
  one plain sentence under each switch; all logger settings on one page.

Sub-screens:

- **Apple Watch (5376):** connection state with a dot and the last contact, Live Sync switch (both
  directions), troubleshooting button.
- **Wearable Sensor (5377):** one heart-rate sensor at a time, "Connect".
- **Sounds (5378):** timer sound; separate levels for timer, ticking a set, and a live record.
- **Default Rest Timer (5379):** bottom sheet with a wheel: off, then steps of 5 s; "Done". The settings
  list stays visible behind it.
- **Previous Workout Values (5380):** two options, each with a sentence, tick on the chosen one.

### Plate calculator (three extra pictures from Kuba, not in the folder)

- Sheet over the logger; the weight field being edited stays outlined behind it. Title, then the target weight.
- **Drawing of one end of the bar:** bar weight written on the bar, plates in order with their weight, bigger
  plates drawn taller. Nothing says that the plates are per side.
- **Available Equipment:** a row of round plate chips (25, 20, 15, 10, 5, 2.5 and maybe more, cut off) and a
  row of bars: Standard 20, Short 15, EZ 7.5, No bar 0. With another bar the plates are worked out again.
- **Manage** opens a second page in the same sheet: lists of bars and plates, "+ Custom Bar", "+ Custom Plate".
- Not shown: what happens when the weight cannot be made with the plates, and how many of each you own.

### Folded workout on the Workout tab (5383)

- The tab works normally behind the bar: Start Empty Workout, New Routine, Explore, new folder,
  a collapsible routine group with its count, routine cards (name, exercises cut to two lines,
  "..." menu, Start Routine).
- The bin sits on the bar itself. Whether it asks first is not shown.

### Profile (5384, 5385; both cropped)

- **Top:** bar chart per week, "x hours this week", range menu, chips Duration / Volume / Reps.
- **Dashboard:** year-in-review card, then Statistics, Exercises, Measures, Calendar.
- The dots behind the year review differ between the two pictures, so they are decoration, not data.
- **Workout cards:** user, date, "Only you" lock, "..." menu, title, Time / Volume / Avg bpm, watch icon,
  first three exercises as "n sets, name" with a picture, "See n more exercises", like, comment, share.

### Statistics (5386)

- From Profile > Statistics. "Last 7 days body graph": seven day boxes ending today (dot under today),
  front and back figure, "?" help. No workout in the window, so the figure is grey.
- "Advanced statistics" rows with icon, name and one line: Set count per muscle group (PRO), Muscle
  distribution (Chart), Muscle distribution (Body). The list goes on below the picture; Main exercises
  (5391) is probably one of those rows.

### Muscle distribution, chart (5387)

- Range menu (Last 30 days), "?" and share. Radar with six groups: Back, Chest, Core, Shoulders, Arms,
  Legs. Two series, Current and Previous. The rings have no numbers.
- Four tiles: Workouts, Duration, Volume, Sets, each with the change against the previous period as a
  green arrow.

### Body distribution (5388, 5389, 5390)

- One calendar week, Monday to Sunday, arrows to move (the forward one is grey in the current week).
- Day boxes, front and back figure, then a table Muscle / Sets with a Total row and 20 rows: Abdominals,
  Abductors, Adductors, Biceps, Calves, Cardio, Chest, Forearms, Full Body, Glutes, Hamstrings, Lats,
  Lower Back, Neck, Quadriceps, Shoulders, Traps, Triceps, Upper Back, Other.
- The week title and day boxes stay in place while the table scrolls; the figure scrolls away.
- The week is empty. So the **colour scale, any legend, and how secondary muscles count are not shown**.

### Main exercises (5391)

- Range menu, "?" and share. Exercises sorted by "n times", with picture and arrow.
- "n times" counts **appearances, not workouts**: an exercise done at the start and end of the only
  workout in the period shows as 2.

### Measurements (5392)

- Latest value with its date, range menu, line chart, history list, "+". Only a Weight chip is shown.
- Raw points joined by a straight line across long gaps; no trend.

### Calendar (5393)

- Month menu, share, filter. Two counters: week streak and rest days.
- Trained day = filled circle with the workout title under it; today in blue.

### Apps and AI Plugins (5394)

- Strava, ChatGPT and Claude, each with a paragraph and a connect button. The AI ones can read
  training and save routines to the account. The way in is not shown.

## Features: adopt, adapt or skip

### Live logger (for M3e)

| Feature | Verdict | Reason | Ours |
| --- | --- | --- | --- |
| Bar for a folded workout | **adapt** | You can look something up mid-workout and still see the rest. Show it on every tab, with rest time and current exercise. Leave the bin off: too easy to hit. | No. Only "Resume workout" on the Train start page; the rest timer and its beep live inside the logger, so leaving it silences them. Not in the roadmap. |
| Previous values: any workout or same routine | **adapt** | Useful when a heavy and a light day share an exercise. Default stays "any workout". | Only "any" (`previousSets`). "Same routine" needs `routineId` on the finished workout, which is not stored. |
| Default rest timer off | **adopt** | Some people only want it for certain lifts. | No: default is 15 to 900 s. A routine item or an exercise may be 0, but 0 still shows "Rest over". |
| Wheel in 5 s steps | **skip** | Typing seconds is already quick. | Number field |
| Warm-up calculator | **adopt** | Already decided (D29). Hevy's version is not pictured, so no design to take. | No; M3e |
| Warm-up Sets page | **adapt** | A setting for warm-ups makes sense, but for their rest time, not for counting. | Warm-ups are left out of hard sets, records and e1RM. The summary after Finish does count them. Their rest equals working rest; M3e proposes a separate one. |
| Plate calculator button while typing the weight | **adopt** | Right place: shown only when needed. Take the drawing, the bar chips and own bars and plates. Add "per side", and the nearest possible weight if the target cannot be made. | No; M3e. It needs to know which exercises use a bar; the app has no equipment field. |
| Warm-up exercises before the first lift (Kuba's wish) | **adapt** | Hevy has no place for them, so Kuba made a placeholder exercise. Ours: a warm-up block at the start of a routine, each exercise ticked off, reps or seconds optional, outside hard sets, records and e1RM. | No. Not in the roadmap; proposal for M3e, next to the warm-up set generator, which is something else. |
| Tick and RPE as separate steps | **skip** | Our chips are in the row already, so effort takes one tap and no panel. | RIR or RPE chips in the row |
| Stopwatch inside a timed set | **adopt** | Same reason. Store the start time, as the rest timer does. | No timed sets; M3e |
| Superset scrolling | **adopt** | Saves a scroll each round. | Half: focus moves to the next exercise and rest starts after the round, but nothing scrolls. |
| Live record notice | **adapt** | Banner only for big records, as M3e proposes. | The word "record" on the row, no banner or sound |
| Separate sound levels | **adapt** | One on/off for the rest sound is enough; ticks need no sound. | One fixed beep, no setting |
| Keep awake switch | **skip** | On is the sensible default for a logger. | Always on while the logger is open |
| RPE switch | **skip** | Effort decides whether a set is hard, so hiding it would hurt the volume count. | RIR or RPE chips in every row |
| Current value and one sentence per setting | **adopt** | Easy to read. | Partly: short help texts |
| Watch sync, heart-rate sensor | **skip** | Needs a native app (deferred, D35). | No |

### Statistics (for the body map and exercise charts)

| Feature | Verdict | Reason | Ours |
| --- | --- | --- | --- |
| Front and back figure with a table under it | **adopt** | The table makes the figure readable and exact. | Table only (`VolumeTable`, 8 weeks). Body map approved for M3e. |
| One week with arrows, or last 7 days | **adapt** | Keep the week view, and add the average over a chosen window as M3e plans. One week alone jumps too much. | Weeks start Monday, as here |
| Plain set count per muscle | **adapt** | Use hard sets (direct 1, indirect 0.5), and **show sets with no effort next to it**; otherwise an old week looks untrained. | Yes, `strength-volume-v1`, with a "no effort logged" column |
| Hevy's muscle list | **adapt** | We split shoulders in three, which is better. Hevy also has abductors and neck; we have neither. Cardio, Full Body and Other are not muscles. | 17 groups; forearms to be split in M3e |
| Radar chart | **skip** | No scale, six coarse groups, and the shape depends on the order of the axes. | No |
| Current against previous period | **adapt** | Good in the list as "before → now". Neutral colour: more is not always better. | No |
| Tiles: workouts, duration, sets | **adapt** | Fine as facts on a summary. | Per workout only, after Finish |
| Total volume in kg | **skip** for totals | It mixes machines, dumbbells and warm-ups. Within one exercise it can be a chart option (M3e proposal). | No |
| Main exercises list | **adapt** | Good way into exercise charts. Count workouts, not appearances. | Exercise library without counts |
| Weekly bar chart with chips | **adapt** | The chips fit the M3e "metric chips" on exercise detail. | e1RM chart with range only |
| "?" on each statistic | **adopt** | Fits our rule to explain every number. | Text above the table |

### Profile, calendar, others

| Feature | Verdict | Reason | Ours |
| --- | --- | --- | --- |
| Month calendar with the workout title | **adopt** | Shows the rotation at a glance. | No; planned in M5 (one mark per kind of log). The title idea is new, and needs titles stored. |
| Week streak | **skip** | Agreed: facts, no streaks. | No |
| Rest-day counter | **adapt** | As "last done n days ago" per routine (M3e proposal). | No |
| Card with "n sets, name" | **adopt** | More useful than names alone. | History shows the set total and the names |
| Weight chart | **skip** | Ours is better: trend instead of joined raw points. | Yes, Energy |
| Year review, likes, sharing, Strava, AI plugins | **skip** | No social features, no third-party cloud (D2). | No |

## Data fields seen

- **Logger settings:** default rest (off or seconds), previous-values source, plate calculator, RPE, superset
  scrolling, inline timer, live record, keep awake, sound type and three levels, watch sync, sensor.
- **Workout card:** title, date, visibility, duration, volume, average heart rate, source device.
- **Statistics:** period, workouts, duration, volume, sets, sets per muscle, appearances per exercise.
- **Measurement:** kind, value, date.

## The export

### Structure

- One row per set, 14 columns, 1,238 rows, 60 workouts, 90 exercise names. Newest workout first.
- UTF-8 without a byte-order mark. Text in quotes, numbers bare. Line ends are **mixed**: mostly CRLF,
  five plain LF. Our parser handles that.

| Column | Format | Filled |
| --- | --- | --- |
| `title` | text, emoji possible | all |
| `start_time`, `end_time` | `D Mon YYYY, HH:MM`, English month, no seconds, **no time zone** | all |
| `description` | text, for the whole workout | 1 workout |
| `exercise_title` | text, equipment in brackets | all |
| `superset_id` | number from 0, new in each workout | 5 workouts |
| `exercise_notes` | text, repeated on every row of the exercise | 4 exercise blocks of 400 |
| `set_index` | from 0, restarts for each exercise block | all |
| `set_type` | `normal` 87 %, `warmup` 7 %, `dropset` 5 %, `failure` under 1 % | all |
| `weight_kg` | kg, decimal point; empty or 0 without load | 93 % |
| `reps` | whole number | all but 2 |
| `distance_km` | none | **always empty** |
| `duration_seconds` | seconds; often 0 on normal sets, so 0 means nothing | 2 real values |
| `rpe` | 6 to 10; halves appear from 7.5 | 24 % |

**Not in the file:** heart rate, volume, records, rest times, routine or folder, muscles, body
measurements, time zone, and any per-hand marker.

### What our importer does

Read from `parse.ts` and `map.ts`, and checked against the file with my own script. I could not
run the importer itself: Node is not installed on this computer.

| Data | What happens |
| --- | --- |
| Date, start and end time | **Kept**; the time zone is assumed and the preview says so |
| Sets, weight, reps, order | **Kept.** 1,236 of 1,238 sets would be stored |
| Supersets | **Kept** as groups; all five are valid pairs |
| Exercise notes | **Kept** up to 500 characters; a longer one is cut **without a warning** |
| RPE | **Kept**, rounded to halves |
| `normal`, `warmup`, `dropset` | **Changed** to working, warm-up, drop |
| `failure` | **Changed** to working; RIR 0 if there is no RPE (4 of 10). The label itself is lost. |
| Empty weight | **Changed** to 0 |
| Exercise names | **Changed** to a library exercise if the words match: 15 of 90 names, 21 % of the sets. The rest become new exercises **without muscles**, so they count in no muscle until mapped. |
| Timed sets | **Dropped** with a message |
| Description | **Dropped** with a message |
| Distance | Would be dropped with a message; there is none |
| **Workout title** | **Dropped without a message.** It is only used to make the id. There are 23 different titles, among them routine names. |

Smaller points:

- The preview cannot skip an exercise. A "Warm-Up/Cooldown" placeholder (21 sets) would become a
  bodyweight exercise with working sets.
- If the same exercise came twice in a row in one workout, the importer would take the second block for
  duplicates and drop it, with a message. It does not happen in this file.

### Checks

| Question | Answer |
| --- | --- |
| Do the routine's pinned notes appear in `exercise_notes`? | **None are visible.** Only 4 of 400 blocks have a note, each text appears once, and they read like remarks on that day. A pinned note would repeat in every workout. One limit: if the notes were pinned after the last exported workout, the file could not show them. |
| Any note over 500 characters? | **No.** The longest has 50; the description has 28. |
| Exercise twice in one workout? | **Two separate blocks** in their place in the order, `set_index` starting at 0 in each. 10 workouts, always the warm-up/cooldown placeholder. We keep both blocks. The prefill for next time joins them, so each block would start with the sets of both. |
| Share of sets with RPE | **24 %** of all sets, 26 % without warm-ups; 35 of 60 workouts have at least one. |
| Timed sets we would lose | **Yes, 2**, both Plank. The rest of those workouts is kept. |
| Per hand or both together? | **The file cannot say.** Kuba confirmed that **both ways were used**. The numbers fit: in several two-dumbbell exercises the load jumps to about double or half between workouts. |

The last point matters: the agreed convention is the weight of one dumbbell, so mixed loads would give
false records and a false e1RM curve. The import would need "halve these loads" per exercise, better per
workout, and the open M3e item "load convention per exercise" should come before the import.

### Check against the export

The profile card and the 30-day tiles show the same single workout, so its totals can be recomputed:

- Volume matches **exactly** when the warm-up set is counted and dumbbells are **not** doubled. Without the
  warm-up, or with doubling, it does not match.
- The Sets tile equals the number of rows, warm-up and warm-up/cooldown entries included.

## Compared with the old notes

Old: `screens/hevy.md` and the Hevy row of `screens/data-exports.md` on branch `claude/screens-digest`.
Only the parts that touch these 20 pictures and the export.

**Wrong or too strong in the old notes**

| Old note | What the source shows |
| --- | --- |
| The year card is a calendar of dots; "tap a day for the workout name" | The dots differ between 5384 and 5385, so they are decoration. No tap on a day is shown. The real calendar is 5393, with the title already under the day. |
| The RPE pad "opens by itself" after the tick | **Wrong.** Kuba tested it: the tick only starts the rest timer; the pad opens from the RPE icon. |
| Duration is filled on about 9 % of the rows | True for the cells, but nearly all of them are 0. Real durations: 2 sets. |

**Missing in the old notes**

- The importer drops workout titles silently, and finished workouts have no routine link.
- The two timed sets that would be lost, and the 75 exercises that would arrive without muscles.
- Hevy counts warm-ups and does not double dumbbells; dumbbell loads in the file look mixed.
- The Warm-up Sets page exists but was not photographed.
- The folded bar has a bin on it.

**Added from the old note, checked in the source**

- *From the old note:* a home version of a gym routine. Checked in 5385: a workout title marked as "home",
  with dumbbell exercises. **Adapt**, later: a routine variant by equipment (old note: 1.1). Not in our app.
- *From the old note:* a warm-up and cool-down block of drills to tick off. Fits what Kuba asked for, see the feature table.

The rest agrees: RPE share, note share, radar skipped, straight weight line skipped, streaks skipped,
folded bar, previous-values setting, plate button, inline stopwatch.

## Five best screens

1. **IMG_5382**: the logger switches, each explained in a sentence.
2. **IMG_5383**: the folded workout above the tab bar.
3. **IMG_5388**: a week with the figure and the table under it.
4. **IMG_5380**: where previous values come from.
5. **IMG_5393**: the calendar with workout titles.

## All 20 pictures

| Picture | What |
| --- | --- |
| IMG_5375 | Workout Settings, top |
| IMG_5376 | Apple Watch: connection, Live Sync, troubleshooting |
| IMG_5377 | Wearable Sensor: connect a heart-rate sensor |
| IMG_5378 | Sounds: timer sound and three levels |
| IMG_5379 | Default Rest Timer, wheel in a bottom sheet |
| IMG_5380 | Previous Workout Values: any workout or same routine |
| IMG_5381 | Workout Settings, top; same as 5375 |
| IMG_5382 | Workout Settings, bottom: the switches |
| IMG_5383 | Workout tab with the folded workout |
| IMG_5384 | Profile: weekly chart, year review, four buttons (cropped) |
| IMG_5385 | Profile, further down: workout card (cropped) |
| IMG_5386 | Statistics: 7-day figure and list of statistics |
| IMG_5387 | Muscle distribution: radar and four tiles |
| IMG_5388 | Body distribution: week, figure, start of the table |
| IMG_5389 | Body distribution: middle of the table |
| IMG_5390 | Body distribution: end of the table |
| IMG_5391 | Main exercises by number of times |
| IMG_5392 | Measurements: weight chart and history |
| IMG_5393 | Calendar, month view |
| IMG_5394 | Apps and AI Plugins |
