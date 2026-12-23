# AutoSleep, part 3 of 3: History, Day/Edit, wizard, calibration, export

Part S9 of `DIGEST-PLAN.md`, 2026-12-23. Source: `screenshots/AutoSleep/IMG_5469`–`5491`
(23 pictures, all opened at full size; there is no 5468) and
`exports/AutoSleep-20200101-to-20261221.csv`, plus four pictures of the *Calibrate* screen that Kuba sent in
the chat on 2026-12-23 (not in the folder), and Kuba's answers of that day. No personal values are written here: the numbers
below are counts of nights, or settings.

## In short

1. **How much sleep AutoSleep reports depends on a setting.** The calibration screen shows the same night
   at several detection levels: the lowest gives about half the sleep of the middle ones, the highest
   ones seen give well over an hour more, and start and end move too. So sleep stays `estimated`, and a change of the
   setting can look like a change in sleep.
2. **On a split night, bedtime and wake describe only one part of it.** In the export, 78 of 1,055
   nights have 2 or 3 sessions, and in all 78 the time from bedtime to wake is shorter than the time in bed.
   Such nights must not feed the body-clock estimate as they are.
3. **Bedtime means two things in the export.** On about 30 % of the nights it looks like the moment *Lights Off* was
   pressed; on the others it is the start of sleep that AutoSleep detected. Awake time and efficiency depend on this too, so
   they are not one trend across the years.
4. **The best thing to adopt is the History screen:** one metric at a time, bars for 11 weeks with the
   average of each week, a month calendar under it, and a day panel on tap.
5. **`dayBPM` belongs to the day after the night,** not the day before (tested, trap 5).
6. **The watch changed in February 2025** (Apple Watch 5 to Ultra 2, Kuba). Heart rate, HRV and awake time before and after come from
   different sensors: no baseline or trend across that date without a mark.
7. In one picture the day panel shows another night's graph (5476).

## Screens and flows

### History (5469–5476)

- A row of six icons picks one metric: rating, quality sleep, sleep, in bed at, heart rate, deep sleep.
  The whole screen follows: title, bars, calendar, colours.
- **Bars** for about 11 weeks. Top left the lowest and highest value of that period. Top right two averages: a
  line for the whole period and a box for the week framed in white. Short white dashes mark the average of each week.
- **Calendar** below, weeks from Monday, scrolls over months. Each night is a tile whose height and
  colour follow the metric. For the rating it is four rings and a percentage instead.
- **A night without data is an empty tile** and is left out of the averages. Checked against the export: the
  period average and the framed week's averages (sleep, bedtime) come out the same only when the missing
  nights are skipped.
- A night can miss a single metric: some have a heart rate but no deep sleep. They look exactly like a
  night without the watch (5474).
- Tap on a day: it gets a yellow header and a **panel with three pages** (dots): six coloured tiles with the
  night's values (5475), notes (not opened in the pictures), and the graph of the night (5476). The calendar stays visible above.
- A funnel button floats over the calendar (filter; not opened in the pictures).

Weak points:

- **Bars do not start at zero.** The lowest night always gets about an eighth of the height of the highest,
  so differences look about three times bigger than they are (sleep). Nothing on the screen says so.
- **Another night's graph.** The panel headed 1 December shows the graph of 22 December: bar for bar the
  same as in 5445 and 5478, and at hours that do not fit the bedtime and wake of 1 December. Kuba sees no fault here;
  the picture does not show the reason (perhaps the page was not refreshed yet). For us: the graph in a
  panel carries its own date.
- **The panel does not explain a split night:** the time asleep is longer than the time from bedtime to
  wake (5475). The export confirms two sessions that night.
- **The rating hides the reasons.** A clearly short night still got a percentage in the eighties, and a long night with
  a high heart rate got less than that.
- Colours are the only judgement, and they mean different things per metric (blue is best for deep sleep, grey
  marks the nights with the highest heart rate). There is no legend here.

### Day/Edit (5477–5481)

- One day as a vertical time axis from 21:00, in 15-minute blocks. Left, three "sensor" columns; right, the
  sleep block with heart rate, restlessness (bar length) and a purple edge for deeper sleep.
- **Legend** button slides a key over the lower half, with each label standing on its own column (5480):
  iPhone moved, watch not worn, moving, deeper, lower heart rate, restless.
- A 24-hour dial in the header; its two hands show the top and the bottom of the part you are looking at.
  When you scroll to the end of the block, its heart rate and dip appear in the header (5479).
- Zoom with − and +.
- **Edit** (5481) adds a round tick to every block. Two evening blocks were ticked, and the total grew at once, although
  the sensor column still says "moving" there. The button changes to "Done". Nothing marks the blocks as entered by
  hand and there is no cancel or undo in view.

### Wizard (5482–5486)

Five cards, one question each, with a picture of the watch, a back arrow and page dots. It can be run again from Settings.

| Step | Question | Setting seen |
| --- | --- | --- |
| 1 | How much of the last 24 hours the watch delivered data (a check, not a question) | – |
| 2 | Wear the watch to bed; or, when it is off, take the time off the wrist as sleep | first on, second off |
| 3 | Night hour (14 to 00): the main sleep after it belongs to the next day, sleep before it to the previous day | 21:00 |
| 4 | Quiet time: hours before the night hour when nothing is detected | none, so all 24 hours are watched |
| 5 | Does a touched iPhone mean "awake"? | no |

What this means for the data: the night hour is why a day in the export runs from 21:00 to 21:00. With no
quiet time, an afternoon nap is detected and counted as a second session. With step 2's second switch off, a
night without the watch is missing and not guessed, which is what we want.

### Calibration and settings (5487–5491)

- **Sleep/Wake Calibration (5487):** a list of numbered levels (1 to 8 visible, more below), each with a dial, sleep, start–end and time awake for the
  same last night. You pick the row that looks right. The preview is very good; but the row in use is not
  marked in the picture, and levels 3 to 5 give the same result, so the choice between them is blind.
- **Calibrate, from the Clock tab (chat pictures):** the same idea as tiles, at least ten, and here **the tile in use has a frame**. It is the
  fifth tile. Its result equals levels 3 to 5 of the list, but the tiles are not the same steps as the list (the second tile
  is not in it), so the level number stays unknown.
  - You are told to take the *first* tile that fits, which settles the choice between equal ones.
  - How it works, in AutoSleep's words put shortly: movement and heart rate give an "energy", which is compared with a threshold.
    Calibrating moves that threshold.
  - It says a hand edit reverses the automatic decision and is a last resort; adjusting comes first.
  - Its last visible tiles have an extra session in the evening, while the printed start and end leave it out. This confirms trap 1.
  - The sleep day is spelled out with weekday names: from 21:00 on Monday to 20:59 on Tuesday counts as Tuesday.
- **Settings list (5488, 5489):** wizard, goals, notifications, bedtime reminder, charge reminder, smart alarm, HomeKit, sleep
  stages, wrist temperature, calibration, advanced options; then Trends; then Export with *History* (our CSV) and
  *Actigraphy* (raw movement data, on request by e-mail, for research).
- **HomeKit (5490):** runs home scenes from the watch. On.
- **Sleep stages (5491):** off. Turning them on puts Apple's estimated stages into the graph and the rings, and
  optionally takes "awake" from the stages, **which changes the time asleep**.

## Features: adopt, adapt or skip

| Feature | Verdict | Why, and where |
| --- | --- | --- |
| Bars for the last weeks with a dash for each week's average | **adopt** | Shows level and spread at once. Sleep charts, M3h |
| Month calendar with one value per night | **adapt** | Goes with the logging calendar planned for M5. Neutral colours, no good/bad traffic lights |
| One metric at a time, the whole screen follows | **adopt** | Simple on a phone; fits separate lines instead of a score (rule 6) |
| Average skips missing nights | **adopt, and say it** | Print "6 of 7 nights" next to it. AutoSleep does not |
| Missing night versus missing metric | **adapt** | Two different marks: "no data" and "not worked out for this night" |
| Day panel under the calendar | **adopt** | Details without losing the month |
| Bars that start above zero, without a note | **skip** | Exaggerates. For durations start at zero; for heart rate use a line or dots, not bars |
| Legend standing on its own columns | **adopt** | Clearer than a list of colours; also for the 24-hour timeline in M5 |
| Raw sensor lanes next to the result | **adapt** | The idea for the "why" panel (M5): show the inputs next to the estimate. We do not have this raw data |
| Dial whose hands show the visible part of the day | **skip** | Nice, but the scroll position already says it |
| Correcting a night by ticking blocks | **adapt** | Two time fields (bedtime, wake) are enough. A corrected night is stored as entered by hand, the imported value is kept, and a later import must not overwrite it |
| Wizard: one question per card | **adapt** | For the few body-clock inputs in M4 (work days, light habits). Not needed elsewhere |
| Step "is the watch delivering data?" | **adopt** | For the inbox: "last night received today at …", or since when nothing came (M3g, M3p) |
| Night hour as the day boundary | **adopt, as data** | Import by wake date (D34). See the boundary case below |
| Time off the wrist counted as sleep | **skip** | A guess that looks like a measurement (rule 3) |
| Preview of every setting on your own last night | **adopt** | Best idea of the settings. For example the caffeine half-life: the same evening at 3, 5 and 7 hours, with the one in use framed, as in *Calibrate* (M4) |
| Rating in percent, rings | **skip** | Composite score (rule 6) |
| Quality sleep, deep sleep | **skip** | AutoSleep's own formulas, already left out by D34 |
| Bedtime reminder | **later** | M3p, off by default. Not seen inside in this part |
| Smart alarm, charge reminder, HomeKit | **skip** | Need a watch app |
| Actigraphy export | **skip** | Only for research institutes |

## The export (CSV)

### Format

- One row per night, 1,055 rows, 36 columns, UTF-8 without a byte mark, line ends `\n`, only the two long dates in
  quotes. Oldest first, no repeated days. The file name says 2020, the first night is 3 January 2022.
- Durations are `HH:MM:SS`; clock times are local, `YYYY-MM-DD HH:MM:SS`, **without a time zone**.

| Columns | Filled (of 1,055) | Note |
| --- | --- | --- |
| `ISO8601` | all | Last second of AutoSleep's day (20:59:59) with the zone offset; one hour off on the five clock-change days. The only column with a zone; the whole file is in one time zone |
| `fromDate`, `toDate` | all | The two dates in English words. Do not parse them |
| `bedtime`, `waketime` | all | Only one session of the night (below) |
| `inBed`, `awake`, `asleep` | all | In bed − awake = asleep, in every row |
| `fellAsleepIn` | 1,054 | Above zero in 317 rows only; **zero means "not known"**, not "at once". In 85 rows it is longer than `awake` |
| `sessions` | all | 1 in 977 nights, 2 in 77, 3 in one |
| `efficiency` | all | Asleep ÷ in bed; 34 split nights differ a little. Work it out ourselves |
| `quality`, `deep` | 1,054 / 1,004 | AutoSleep's formulas; not imported (D34) |
| `sleepBPM`, `wakingBPM`, `dayBPM` | 1,054 / 1,051 / 836 | |
| `sleepHRV`, `hrv` | 1,050 / 658 | `sleepHRV` is the usable series |
| `SpO2Avg`, `SpO2Min`, `SpO2Max` | 518 | Only since February 2025, when the watch changed |
| `respAvg`, `respMin`, `respMax` | 766 | Rare before December 2022 |
| `apnea` | 482 | Only since February 2025, when the watch changed. Disturbances per hour according to AutoSleep's help (from `autosleep.md` in the app repo); the file does not say |
| `tags`, `notes` | 3 / 0 | Tags are only emoji |
| ten `…Avg7` columns | as their source | Mean of the last 7 **recorded** nights, however old they are, not of the last 7 days |

**Not in the export:** the rating, sleep stages, wrist temperature, the detection level, whether a night was corrected
by hand, and the times of the other sessions of a split night.

### Checked against the pictures

20 nights shown in 5469–5474 (30 November to 21 December) against the CSV, five values each: sleep, quality,
bedtime and deep sleep all match. The heart rate differs by 1 in two nights, both exact halves (rounding).

### Coverage

| Year | Nights | Note |
| --- | --- | --- |
| 2022 | 288 | |
| 2023 | 175 | gaps of 52 and 41 nights |
| 2024 | 73 | ends in May; the next night is 18 February 2025 (284 missing) |
| 2025 | 245 | |
| 2026 | 274 | to 21 December |

Also 156 single missing nights. So "five years" is about 58 % of the nights, and an average over 7 or 28 days needs
the number of nights printed next to it.

### Traps for the import (M3h) and the inbox (M3g)

1. **Split nights.** Bedtime and wake cover less than 80 % of the time in bed in 37 of the 78 nights, and less than half
   in 5. So the session shown is not always the longest one. The rule is not visible in the pictures or the file.
   → Store `sessions` from the start. The `SleepNight` draft in the M3g plan has no such field. With more than one
   session: use the time asleep, but keep bedtime and wake out of the chronotype and melatonin estimate
   (D21) and out of regularity, and say so on the night.
2. **Clock changes.** On the two one-session nights where wake minus bedtime does not equal the time in bed, the clock changed,
   and the difference is exactly one hour. → Work out durations with the time zone, or take them from
   the duration columns. A test for both changes belongs in the fixture.
3. **Two kinds of bedtime.** In 317 nights `fellAsleepIn` is above zero, and in 313 of those the bedtime is exact to the second; among the
   other 738 nights that happens twice. This fits the help page, which says the value is filled only with *Lights Off*
   (`autosleep.md`), so there the bedtime is a button press and sleep starts later. Such nights are the majority
   in most months from June 2022 to July 2023, common in January 2024 and February to May 2025, and rare
   since August 2025. Kuba remembers one regular period but not its dates.
   → For the body-clock estimate use sleep onset = bedtime + `fellAsleepIn`, and keep the value, with 0 stored as missing.
   → Awake time and efficiency per night only, no trend across years: nights with an awake time of exactly 0 went from 14 %
   (2023) to 61 % (2026).
4. **The edge of the day.** One short sleep started after 21:00 and still stands on the same date, not the next one. The wake
   date equals the date in `ISO8601` in all rows and never repeats, so the wake date is a safe key.
5. **`dayBPM` is the day after.** It is empty in all 218 nights with no recorded next night, and in only one of the 837
   others. So it is worked out from waking until the next sleep. To compare a night with the day before it, take
   `dayBPM` from the previous row. It also arrives a day late: the inbox cannot send it in the morning.
   `hrv` is empty in 397 rows. Empty stays missing, never 0.
6. **Do not import `…Avg7`:** after a gap they mix nights from before and after it. Work out our own over calendar days.
7. **Two unmarked breaks.** The new watch (February 2025) and a changed calibration (Kuba: it was changed, date
   unknown). The file shows neither. → The watch change becomes a timeline note (D35), and the 28-day baselines of the
   recovery view start again there. A drift in sleep or awake time may be the calibration.
8. **Which sleep mode is in the file?** (S8 asked.) The file has no mode column. All signs point to AutoSleep's own mode for every
   night: `quality` is filled in all but one, the time asleep is in whole minutes in all but two, there are no
   stage columns, and 20 recent nights equal the pictures taken in AutoSleep mode. Not proven for the old nights, since
   AutoSleep redraws past nights when the mode changes (S8). A test: switch the mode, export one week again, compare.

## Data fields for our model

Night: wake date, time zone, bedtime, wake, `sessions`, in bed, asleep, awake, source, "corrected by hand" (ours).
Heart and breathing (M3h): sleeping, waking and day heart rate, sleep HRV, HRV, SpO2 (3), respiration (3), breathing disturbances.
Worth typing in once, as timeline notes (D35): the new watch in February 2025, and from now on every change of the
calibration or the sleep mode. AutoSleep does not export them.

## Compared with the old notes

Old notes: `screens/sleep-heart-apple.md` and `screens/data-exports.md` (branch `claude/screens-digest`), and
`research/apps/autosleep.md` in the app repo. Read only after this note was written.

Taken over, checked in the source:

- *Fell asleep in* needs *Lights Off* (from the old note): the export fits, trap 3.
- An efficiency near 100 % means "time in bed not known", not a perfect night (from the old note): among nights with
  `fellAsleepIn` = 0, 414 of 737 have at least 99.5 %; among the others 18 of 317.
- `hrv` and `sleepHRV` differ on most nights (from `autosleep.md`): equal in only 31 of 656, and `hrv` is higher about as
  often as lower. So `hrv` is not simply the higher value. Use `sleepHRV` only.

Taken over, **not visible in this part's sources**: some languages may export with semicolons; naps count
from 30 minutes (both from AutoSleep's help, `autosleep.md`).

To correct in `autosleep.md` when M3h is planned:

- §3 calls bedtime and wake `measured`. Kuba decided on 2026-12-23: `estimated`.
- §3, row *Sessions*, should add trap 1: on a split night the times belong to one session only.
- §6 says the clock part of `ISO8601` varies with time zones. In this file it changes only on clock-change days.
- §7 speaks of five years of nights: it is 1,055 of 1,814 days, with long gaps.

Nothing in the old notes about these pictures was wrong. New here: split nights, the two kinds of bedtime, the day of `dayBPM`, the
clock changes, the window of `…Avg7`, the check against the pictures, the History screen in detail.
The old notes' points on other pictures belong to S7 and S8.

## Kuba's answers (2026-12-23)

1. *Lights Off:* used regularly for a time, dates not certain. The months are in trap 3.
2. *Calibration:* it was changed at some point; the tile in use is described under *Calibrate* above.
3. *Watch:* Ultra 2 since February 2025, Apple Watch 5 before.
4. *Edit in 5481:* only to show the feature, unticked again. Nothing to correct in the data.

Still open, small: whether the export follows the sleep mode for old nights (trap 8, needs the test).

## UI patterns worth keeping

- Frame of the chosen week on the bar chart, with the average of that week printed beside the overall one.
- Legend labels standing on the columns they explain.
- The effect of a setting shown on your own last night before you choose it.
- Details in a panel with pages under the calendar.

## Five best screens

1. `IMG_5469.PNG` – sleep: bars, weekly averages and calendar
2. `IMG_5487.PNG` – calibration levels previewed on the same night
3. `IMG_5475.PNG` – day panel under the calendar
4. `IMG_5480.PNG` – legend standing on its columns
5. `IMG_5478.PNG` – night with the sensor lanes beside the result

## All pictures

| File | What it shows |
| --- | --- |
| 5469 | History, sleep: bars and calendar |
| 5470 | History, rating: four rings and a percentage per night |
| 5471 | History, quality sleep |
| 5472 | History, in bed at |
| 5473 | History, heart rate; grey for the highest nights |
| 5474 | History, deep sleep; some nights empty though they have other values |
| 5475 | Day panel, page 1: six tiles |
| 5476 | Day panel for 1 December, page 3: graph, the same as that of 22 December |
| 5477 | Day/Edit, evening: sensor columns, start of the sleep block |
| 5478 | Day/Edit, the night |
| 5479 | Day/Edit, end of the block and the afternoon; heart rate and dip in the header |
| 5480 | Day/Edit with the legend open |
| 5481 | Edit mode with two evening blocks ticked |
| 5482 | Wizard 1: watch data over the last 24 hours |
| 5483 | Wizard 2: watch worn to bed or not |
| 5484 | Wizard 3: night hour |
| 5485 | Wizard 4: quiet time |
| 5486 | Wizard 5: use the iPhone as a sign of being awake |
| 5487 | Sleep/Wake Calibration |
| 5488 | Settings, Configure |
| 5489 | Settings, Explore and Export |
| 5490 | HomeKit |
| 5491 | Sleep stages |
| chat 1–4 | *Calibrate* from the Clock tab: tiles, tile in use framed, notes on Day/Edit, sleep day, Lights Off, how it works |
