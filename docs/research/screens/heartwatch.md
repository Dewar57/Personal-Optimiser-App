# HeartWatch (part S10)

37 pictures read one by one (IMG_5436–5439 and IMG_5492–5526; there is no 5506
or 5518 in any screenshot folder). Taken 2026-12-22. No personal values recorded.

HeartWatch is an iPhone app by the makers of AutoSleep that shows Apple Health
data: heart rate by context, HRV, sleep, activity, body. One price, no
subscription (its own text). IMG_5436–5439 are a "free sample" of it shown
inside another app of theirs (most likely AutoSleep, from the wording); the rest
is HeartWatch itself. No export screen is among the pictures.

## The most important finding

The sample (IMG_5438, 17:02) and the app (IMG_5522, 17:15) judge the same
morning and give **opposite verdicts**:

- Waking HRV: the same reading is "good" in the sample and "a bit worse" in the
  app, because their 7-day averages differ a lot.
- Waking bpm: a nearly equal reading is "not great" in one and "a bit better" in
  the other, again through the average.
- Cause for bpm: the calendar (IMG_5507) has one day in that week far above the
  rest, probably a reading taken while up and moving. The mean of the seven days
  with it matches the app's average; without it, the sample's. So the sample
  seems to leave it out and the app keeps it (inferred from the arithmetic). The
  HRV line in the app also has one tall spike.

For our app:

- A plain mean of 7 days is not a safe baseline. Use a median or trimmed mean,
  show how many days are in it, and mark days left out with the reason. This
  touches the recovery view (roadmap 1.1 item 2, "7-day mean vs 28-day band")
  and the M5 morning card.
- A one-word verdict hides the method and flips with one bad sample. Skip it.
- "Waking" values need a rule for what counts (still, soon after waking).

## Screens and flows

Three tabs: **Today**, **News**, **Journal**.

- **Today** (IMG_5492–5496): a week strip of day circles on top, then Wellness,
  Activity, Workouts, Notes and Tips. The strip changes metric with the section
  scrolled into view (heart rate, move rings, "--" where there is none). Tiles
  open a detail screen. "Add/Remove tiles" per section.
- **Metric detail, heart** (IMG_5497–5505): header with sparkline, 21-day
  average and a dial; span of day; average and range; definition text; time in
  five zones; chart of every reading; list of every reading with time and
  posture or bed icon. A cursor on the chart follows the list.
- **Metric detail, activity** (IMG_5510–5517): sparkline and goal ring; amount
  to go; habit status; recommended goal with an auto-apply switch; heart rate
  over energy, steps or distance at 1–15 minute buckets.
- **History** (IMG_5507, 5519; most likely the Journal tab): section tabs,
  metric chips, weekly average / 7-day / 21-day trend, period button, chart with
  monthly averages, calendar with a value on each day.
- **News** (IMG_5520–5526): Morning Briefing (sleep time, sleep bpm,
  restfulness; on waking: waking bpm and HRV; yesterday: sedentary bpm, share of
  elevated readings, move and steps against goal) and Fitness Habits (move,
  steps, distance, with a Yesterday / Now / At 22:00 switch).
- **Tile chooser** (IMG_5508, 5509): every metric with a tick.

## Features: adopt, adapt, skip

| Feature | Verdict | Reason |
| --- | --- | --- |
| Morning briefing: last night, waking values, yesterday on one page | adapt (M5 morning card) | the card is planned; take the three time blocks, facts only |
| Sentence "X today, your N-day average is Y" | adopt | states both numbers and the window in plain words |
| Percent change, "a bit better / not great", green and red | skip | rule 6 and neutral colours; see the finding above |
| Sparkline card with baseline line labelled "7D" or "21D" | adopt (recovery view, M5) | the window is visible on the chart |
| Heart rate kept apart by context: sleep, waking, sedentary, daily | adapt | keep each source value under its own name; import sleep and waking (AutoSleep) and resting (Apple); daily and sedentary need raw samples, which M3h does not keep |
| Definition under each metric ("still for at least 5 minutes") | adopt | one line stops mixing up similar numbers |
| Time in five heart-rate zones | skip | the thresholds are not shown anywhere in the pictures |
| Fixed lines at 50 and 100 bpm, "may be a concern" | skip | warning with no source shown; no diagnosis copy |
| Chart of every reading with sleep greyed, activity bars, cursor tied to a list | skip | needs raw samples (D34 keeps daily aggregates) |
| Restfulness percent; "low bpm and no restlessness means deeper sleep" | skip | movement-based reading presented as sleep depth, no validation shown |
| Two trend lines, 7-day over 21-day, with "trending N per day lower as at HH:MM" | adapt (weekly review, M3r trends) | useful and plain; drop the habit status |
| "As at HH:MM" on a value for a day still running | adopt | a partial day is not read as a full one |
| Habit status dial (Relaxing … Overreaching) | skip | method not shown; it is a score |
| Recommended daily goal, applied automatically | skip | today's goals are about twice the 21-day average and far above yesterday's; the "improvement zone" has the same number at both ends |
| "Tomorrow" goal forecast | skip | same reason |
| "Fallen behind? Start a new habit" card | skip | adherence-neutral targets (M5) |
| History: metric chips, day/week/month views, calendar with values | adopt (M5 chart polish and logging calendar) | planned already; a value in the cell is better than a dot |
| Weight drawn as a continuous curve across days with no weigh-in | skip | hides gaps; show raw points and leave gaps visible |
| Workout breakdown by calories, time, load | adapt (M3f, weekly review) | time and load by sport suit sRPE; calories stay out |
| Tile chooser | skip for now | one user; revisit when the Today view has many lines |
| Week strip that follows the section | adapt, low priority (M5) | cheap way to move between days |
| Daily notes under the day | adopt | already planned as timeline notes (M3h) |
| Glucose, ECG tiles | skip | not in our scope; BP sits in occasional measurements |
| Stand hours | skip | no use in any engine |

## Data fields seen

- Heart: bpm per reading with time and posture; daily, sedentary, sleep and
  waking bpm (average, min, max, times); HRV while asleep and on waking (ms);
  share of readings per zone; ECG.
- Sleep: start, end, time asleep, time in bed, restfulness (share of sleep and
  minutes), restless periods.
- Offered as tiles, not shown with data: SpO2 (sleep, daily), respiration,
  temperature, blood pressure am and pm, glucose (waking, daily, sleep).
- Activity: move calories, exercise minutes and stand hours (rings), steps,
  distance, goals, workouts by type with calories, time and load.
- Body: weight, BMI, waist, fat percent, lean mass, fat mass.
- Other: notes per day.

### What this means for our storage

`DayLog.measured` holds only `restingHr` and `hrvMs`
(`src/storage/schema/dayLog.ts`). Sleeping HR is not resting HR, and there is an
HRV for sleep and another on waking. The M3h import needs separate fields (or
its own records) for sleeping and waking values, or they end up under the wrong
name. A storage change (rule 9) for the M3h plan.

All the breakdown of workout types in IMG_5495 shows is "Other", so the type
from Apple Health may not say what a session was. M3h matching should not rely
on it.

## UI patterns

- Dark page, one large coloured heading per block, two tiles per row.
- Ring or dial beside a sparkline in the detail header.
- News as cards: picture, label with change, full sentence, one-word verdict.
- Explainer text above or under a chart with "Learn More".
- Segmented control for chart bucket size; three-way switch for the reference
  time.
- Weak spots to avoid: stock photos behind charts; a history header with dates
  but no years; "Wk. Avg. 0" shown above a chart that has values; a day total at
  the top and a lower total for a shorter window on the same screen, with only
  the chart's times to tell them apart.

## Added from the old note

From `screens/sleep-heart-apple.md` on `claude/screens-digest`; each checked
again in the pictures.

- **Adopt (weight chart):** in the calendar of IMG_5519 a measured day shows its
  number and a filled-in day is a grey box without one. That marks measured
  against filled at a glance (rule 3). The continuous curve above it stays a
  "skip".
- Show the time of a waking reading next to it (IMG_5492, 5504).
- Keep one source per metric: two apps from one maker differ slightly on the
  same morning's waking bpm (IMG_5438, 5522).
- M3h: weight is in Apple Health already (HeartWatch reads it, IMG_5494), so one
  weigh-in may arrive from Health and by hand. Keep one reading per time and
  source.
- Avoid an arrow for "no change": IMG_5522–5523 show a down arrow at 0.0 %.
- Avoid smoothed curves: the sparklines swing past their own points and hide
  where the data stops.
- One difference: the old note said "adopt" for the tile chooser. Here it is
  "skip for now".

## Five best screens

1. IMG_5521 — morning briefing: sentence with value and average.
2. IMG_5504 — sleep detail: times, restfulness, heart rate on one screen.
3. IMG_5507 — history: trend switch and calendar with values.
4. IMG_5524 — 7-day against 21-day line with the time stamp.
5. IMG_5501 — a metric with its definition under it.

## All pictures

- IMG_5436 — sample page: morning briefing, sleep time card with 7-day line.
- IMG_5437 — sample: sleep bpm and sleep HRV cards; "About HeartWatch".
- IMG_5438 — sample: waking bpm and HRV with verdicts.
- IMG_5439 — sample: yesterday's recap (daytime bpm, move); price and privacy.
- IMG_5492 — Today, Wellness tiles and week strip.
- IMG_5493 — Today, Activity: rings and "Tomorrow" tile.
- IMG_5494 — Move, Steps, Distance, Weight tiles.
- IMG_5495 — Workouts, 6-week breakdown.
- IMG_5496 — breakdown switch, Notes, Tips.
- IMG_5497 — Daily bpm detail and zones.
- IMG_5498 — Daily bpm day chart and reading list.
- IMG_5499 — the same, list scrolled.
- IMG_5500 — the same, cursor on a sleep reading.
- IMG_5501 — Sedentary bpm detail with definition.
- IMG_5502 — sedentary explainer with the 50 and 100 lines.
- IMG_5503 — sedentary day chart.
- IMG_5504 — Sleep detail.
- IMG_5505 — sleep heart-rate chart with restlessness bars.
- IMG_5507 — history, Wellness, waking bpm calendar.
- IMG_5508 — tile chooser, wellness metrics.
- IMG_5509 — tile chooser, glucose, ECG, activity tiles.
- IMG_5510 — Move detail, habit status.
- IMG_5511 — Move: auto goal switch, bucket choice.
- IMG_5512 — heart rate over energy.
- IMG_5513 — Steps detail, habit status.
- IMG_5514 — Steps: goal switch and chart text.
- IMG_5515 — heart rate over steps.
- IMG_5516 — Distance detail.
- IMG_5517 — heart rate over distance.
- IMG_5519 — Body history, weight.
- IMG_5520 — News tab home.
- IMG_5521 — Morning Briefing.
- IMG_5522 — On Waking; recap starts.
- IMG_5523 — recap: sedentary, elevated, move and steps goals missed.
- IMG_5524 — Fitness Habits, move.
- IMG_5525 — Fitness Habits, steps.
- IMG_5526 — Fitness Habits, distance.
