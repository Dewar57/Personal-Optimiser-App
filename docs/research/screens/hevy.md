# Hevy: what Kuba's screenshots show

Date: 2026-12-22. 54 screenshots of Kuba's own Hevy app (light theme,
IMG_5341–5394). Adds to `apps/strength-loggers.md` and
`ui-patterns.md` §6; only what those files do not have, or have second-hand,
is listed. Described in our own words (D25); no images, no personal values.

## Screens

| Area | Screens | What is there |
| --- | --- | --- |
| Home and workout detail | 5341–5346 | Feed card (time, volume, records, mean heart rate, first three exercises); detail with muscle split bars in %, heart-rate chart, then sets per exercise |
| Heart rate of a workout | 5346 | The chart has a strip under the time axis with the exercise that was being done; min, mean, max and kcal below |
| Exercise page | 5347–5349 | Tabs Summary, History, How to; one chart with metric chips and a period picker; records under it |
| Workout tab | 5350, 5383 | Start empty, routines in folders, each card lists the exercises and has its own Start button |
| Routine page | 5351–5354 | Start at the top, chart of the routine over time (volume, reps, duration), pinned note, rest and planned sets per exercise |
| Explore | 5355–5364 | 26 programs with filters (level, goal, equipment); single routines by place or equipment |
| Live logger | 5365–5369, 5374 | See below |
| Pickers | 5370–5373 | Reorder (drag, red minus), replace, superset with, add |
| Settings | 5375–5382 | See below |
| Profile and statistics | 5384–5393 | Weekly bars, year dots, body graph, radar, sets per muscle, most-used exercises, measurements, calendar |
| Integrations | 5394 | Strava, and connectors for two AI assistants |

## Take

| What it does | Take | Where |
| --- | --- | --- |
| **Pinned note** on a routine's exercise, shown in the live logger above the sets, apart from the note of today's workout | **Half done.** The routine's note is already copied into the workout and shown above the sets (M3c). Missing: a note for *today*, typed in the Logger, kept apart from the routine's. Kuba uses the pinned one on nearly every exercise | M3e |
| **RPE pad opens by itself after the ✓**, on the same screen as the running rest timer; a slider from 6 to 10 in half steps | **Adapt** to our RIR: opens after the ✓, skippable, never blocks the next set. In Kuba's export only about a quarter of the sets have an RPE, so asking at the right moment matters | M3e |
| **Collapsed workout bar** above the tab bar on every other screen: exercise, rest countdown, tap to return | **Adopt.** Lets Kuba look at the food log or a chart mid-workout | M3e |
| **Previous values from any workout, or from the same routine** | **Adopt as a setting.** Matters for top-set and back-off days, where the last use of the exercise was another kind of day | M3e |
| **Superset groups in different colours**, a bar at the left edge | **Adopt**, with a letter (A, B) as well, not colour alone | M3e |
| Superset scrolling: after a ✓ the list moves to the next exercise of the superset | Adopt | M3e |
| Reorder as a compact list, separate from the logger | Adopt | M3e |
| Replace offers exercises of the same muscle first; add offers recent ones first | Adopt; same muscle and equipment Kuba has | M3e |
| Plate button sits in the weight keyboard, barbell exercises only | Adopt with the plate calculator | M3e |
| Inline stopwatch in the set row for timed exercises | Adopt with timed sets | M3e |
| Keep the screen awake during a workout | Done in M3c (`useWakeLock`) | — |
| Exercise under the heart-rate chart | Later, only with watch heart rate from Apple Health | 1.1 |
| Year as twelve month blocks of dots, tap a day for the workout name | Fits the planned data-completeness calendar (M5) | M5 |
| Routine page with its own trend | Adapt: sets and e1RM per exercise of the routine; total volume alone says little | 1.1 |
| Filters for programs: level, goal, equipment | Our template list, once program templates exist | 1.1 |

## Skip

- Radar chart of the muscle split. It hides the scale and merges back, lats
  and traps; the body map with sets per muscle (D29) answers the same question.
- Total volume in kg as the headline number, and green arrows for "more than
  last month": one more workout always looks like progress.
- A straight line between two weigh-ins a month apart. Our trend shows the gap.
- Streaks, likes, comments, sharing. Kcal of a lifting session from the watch.

## What Kuba's own routines tell us

Kuba writes in the pinned notes what Hevy has no field for. Each is a
requirement for the routine model:

| In the notes, as text | Field it needs | State |
| --- | --- | --- |
| Rep **range** and RIR **range** ("8–10, RIR 1–2") | min and max for both | Rep range exists; `targetRir` is one value, so the RIR range is missing |
| **Top set, then back-off sets** at a % less, with their own rep range | sets of one exercise with different targets; back-off as % of today's top set, rounded to the plates | New for M3e: near `percentOfMax`, but the reference is the set just done |
| Warm-up ramp as an example | warm-up generator (D29) | Planned |
| **A condition on climbing**: fewer sets in a week with a bouldering session | a note at first; with M3f a "climbing week" variant of the routine | New idea, M3f |
| **Warm-up and cool-down block** at both ends: mobility drills with seconds or reps per side, kept as one custom exercise with a text list | a checklist block: items with reps or seconds and "per side", ticked as one, outside volume and e1RM | New for M3e |
| Straps, pause in the contracted position, depth | the pinned note | Covered by the note |
| The same day at home and in the gym (home version with dumbbells) | variant of a routine by equipment | New idea, 1.1 (equipment profile) |

The screens do not show whether dumbbell loads are typed as a total or per hand.
The convention for our app is decided (roadmap, open decision 24); check the
imported history against it once, per exercise.

## Best five screens to look at again

5366 (logger), 5368 (RPE pad with the timer), 5383 (collapsed workout bar),
5346 (heart rate with exercises), 5353 (routine with a pinned note).
