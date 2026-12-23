# Apple Kondice (Fitness), iPhone app: part S11

29 pictures, IMG_5527–5555, taken 2026-12-22, all read one by one. Czech UI, dark theme.
No health values are recorded here.

What our app has today (repo read 2026-12-23): strength logger, routines, Hevy CSV import.
No Apple Health import, no steps or activity data, no session effort, no computed training
load. The spec (§3) defines load as duration × session RPE with 7-day and 28-day sums and
no "optimal ratio" claim.

## Screens and flows

Three bottom tabs: Summary, Workouts, Sharing.

**Summary** (5527–5528): activity rings card (move kcal, exercise minutes, stand hours, each
as value/goal); steps and distance cards with hourly bars; last workout with the icon of
the app that wrote it; award card; trends grid; training load card; night vitals line;
"edit summary" and "show all categories".

**Day view** (5529–5530): week strip of mini rings, calendar and share buttons, large rings;
per ring an hourly chart and a goal +/- button; total energy; inactive hours, steps,
distance, floors; "change goals", "pause rings"; apps that can fill the rings.

**Metric detail** (5531–5532): day / week / month / year switch, total, bar chart, "show all
data". The distance screen's button still says "steps" (a slip in Apple's app).

**Workout detail** (5533–5534): name, duration, date, start and end, source app (Hevy);
workout time, active and total kcal, average heart rate; effort rating ("add effort" when
empty); heart rate chart coloured by zone; time in 5 zones with each zone's limits and an
"approximate" note; heart rate in the minutes after the workout. On the workout shown,
total kcal equals active kcal.

**Trends** (5535–5536, 5540–5547):
- List grouped into "keep it up", "worth a look" and "more data needed". Arrow up, down or
  flat, a rate per day or per hour, and for a falling one a sentence of advice.
- Rule, written under the list: last 90 days against last 365 days; same or better = up.
- Metrics: stand hours, distance, cardio fitness (VO2max), stand minutes per hour, move
  energy, exercise minutes, walking pace, running pace.
- Detail: arrow, rate, one sentence; one year of weekly bars with the last 90 days coloured
  and both averages as labelled dotted lines; weekday averages (year next to 90 days); goal
  closed on X of 365 and Y of 90 days; plain definition and "learn more".
- Weeks without data stay empty. A locked trend says what unlocks it (one walk or run a
  week for half a year). Walking pace still draws its bars, dimmed.

**All categories** (5537): rings, steps, exercise, training load, trends, awards, running,
cycling, swimming, hiking, walking, mindfulness.

**Training load** (5538–5539, 5548):
- Filter chips (all workouts, one workout type, all day), a verdict word, percent of 7-day
  against 28-day load, a dot per day against a moving baseline line.
- Under it the night vitals strip: 5 markers (heart, breathing, temperature, oxygen, sleep)
  inside a band, one word.
- Then recent rated workouts, or for "all day" the last 7 days of rings.
- Before enough data: "more data needed, N days left".
- Method sheet: load comes from duration and the effort rating; some workout types get an
  estimated effort that can be changed, others need it typed; a type filter appears after 6
  workouts of that type in 28 days; "all day" uses move calories, from workouts or not.

**Workouts tab** (5549–5555): a large card per activity with play, music and goal buttons.
Activity setup: music row; chips (all, goals, custom, pacer, route race); quick start; time,
distance or calorie goal; interval presets and own workouts (400 m and 800 m repeats, mile
repeats, hill repeats, tempo run, sprints, run-walk, speed pyramid); pacer (distance and
target time); race a route (needs the same route run twice); "+" to add.

## Features: adopt, adapt, skip

| Feature | Verdict | Reason |
| --- | --- | --- |
| Load = duration × effort, 7 days against 28 | adopt | Same model as spec §3. Ours has no input for it yet (see below). |
| Method sheet behind an "i" button | adopt | Says in plain words what goes into the number; fits the "why" panel. |
| "More data needed, N days left" | adopt | Honest about data sufficiency; also for TDEE and recovery baselines. |
| Percent difference and daily chart against a baseline | adapt | Show both numbers and the difference; no verdict word and no target band. |
| Load per activity type (lifting, climbing) | adapt | Useful for M3f: climbing and lifting apart and together. Needs a minimum number of sessions, as here. |
| All-day load from calories | skip | Wearable calories are not `measured` (roadmap M6 item 8). |
| Effort rating on each workout | adopt | Ask at finish. Already "proposed" in M3e. |
| Trend: 90 days against 365 | adapt | A slow view next to our short ones, for weight, sleep, steps, load, strength. Show both averages and the number of days with data. |
| Arrow only | skip | On one screen the arrow is up while the text says the average is starting to fall. Numbers first. |
| Advice with a target number, praise or nudging by name | skip | Not evidence-based and not neutral on both sides of a target. |
| Weekday averages | adapt | Cheap and informative for steps, intake and sleep. |
| Weeks without data left empty | adopt | Same as our missing-data rule. |
| Locked metric states its unlock condition | adopt | Better than an empty chart. |
| Rings, goal streaks, awards | skip | Gamified goals; roadmap rules out streaks and scores. |
| Pause rings | skip | No rings. Our sick and travel flags already cover the context. |
| Time in heart rate zones | adapt | For M3r and 1.1 cardio (Zone 2). Label zones as Apple's estimate and keep the limits used with each workout. |
| Heart rate after the workout | skip for now | Needs raw samples, which M3h does not keep. |
| Source app on a workout | adopt | Needed to match Apple Health workouts to Hevy imports without counting twice. |
| Stand hours, stand minutes, floors | skip | No use in our engines. |
| Starting and recording cardio | skip | The watch does it; a web app cannot. We import. |
| Interval presets | adapt | A starting list of session types for the M3r literature pass and drills library. |
| Pacer, race your own route | adapt later | M3r: compare against own earlier runs on one route, once routes are imported. |
| Sharing tab | skip | No social features. |

## Data fields

- Per day: active energy and its goal, exercise minutes, stand hours, inactive hours, steps,
  walking and running distance, floors, minutes on the feet per hour.
- Per workout: type, name, date, start, end, duration, source app, active and total energy,
  average heart rate, effort rating, heart rate series, time in each zone, zone limits,
  heart rate afterwards.
- Longer series: VO2max estimate (outdoor walks and runs; says it is for adults), walking
  pace, running pace.
- Night: heart rate, breathing rate, temperature, oxygen, sleep duration.

## Consequences for our plans

1. **Training load has no input.** `WorkoutSchema` has no session effort and nothing
   computes sRPE load; the day log's `training[]` with RPE is no longer on the Log form. The
   M3e item "session RPE at finish" is what makes spec §3 load, and M3f's "existing sRPE
   load", possible.
2. **M3h workout record.** The roadmap lists type, start, duration, distance. M3r ("pace at a
   given heart rate") and M3h's "context next to the session" also need average and maximum
   heart rate; keep the source app too. Check in the real export whether Apple's effort
   rating is there.
3. Third-party workouts (Hevy) are in Apple Health with their start and end, so M3h must
   match them to the Hevy CSV history.

## Added from the old note (checked against the pictures)

- **"No clear change" state** (from the old note): Apple's arrow points up when the two
  averages are the same (rule under IMG_5536). Our trend needs a third state.
- **Which record wins** (from the old note): when a Health workout and a logged session
  overlap (Hevy, IMG_5533), ours stays and Health may only add heart rate and energy.
- **Climbing type** (from the old note): none is visible in these pictures. The category
  list has none, and the Workouts tab is only seen from the top (IMG_5549), so the M3g
  spike still has to check.

## UI patterns

One colour per metric everywhere; very large number with a small unit; cards that open a
detail; period switch as a segmented control; filter chips with the value inside the chip;
two averages drawn on one long chart; recent window coloured and the rest grey; definition
text at the bottom of each detail; band with dots for "within your usual range".

## Five best screens

- IMG_5539: load chart with baseline, percent and night vitals.
- IMG_5548: the method sheet.
- IMG_5545: trend detail with year, weekday and goal-count views.
- IMG_5534: heart rate chart and zone table.
- IMG_5536: trend list footer with the rule and the locked states.

## All pictures

| Picture | What |
| --- | --- |
| IMG_5527 | Summary: rings, steps, distance, last workout, award, trends top |
| IMG_5528 | Summary: trends grid, training load card, night vitals |
| IMG_5529 | Day view: rings, move and exercise hourly charts |
| IMG_5530 | Day view: stand hours, steps, distance, floors, goal buttons |
| IMG_5531 | Steps, day chart |
| IMG_5532 | Walking distance, day chart |
| IMG_5533 | Workout detail: summary numbers, effort empty |
| IMG_5534 | Workout detail: heart rate chart, 5 zones, after-workout chart |
| IMG_5535 | Trends list: keep it up, worth a look |
| IMG_5536 | Trends list: more data needed, the 90/365 rule |
| IMG_5537 | All categories |
| IMG_5538 | Training load, all workouts: more data needed |
| IMG_5539 | Training load, all day: verdict, percent, baseline chart |
| IMG_5540 | Stand trend detail |
| IMG_5541 | Distance trend detail |
| IMG_5542 | Cardio fitness trend detail, gaps |
| IMG_5543 | Stand minutes trend detail |
| IMG_5544 | Move energy trend detail |
| IMG_5545 | Exercise minutes trend detail |
| IMG_5546 | Walking pace, locked, dimmed bars |
| IMG_5547 | Running pace, locked, empty |
| IMG_5548 | About training load |
| IMG_5549 | Workouts tab: activity cards |
| IMG_5550 | Outdoor walk setup: goals |
| IMG_5551 | Outdoor run setup: custom and goals |
| IMG_5552 | Run setup: pacer, calories, interval presets |
| IMG_5553 | Run setup: more presets |
| IMG_5554 | Run setup: route race, none yet |
| IMG_5555 | Run setup: pacer |
