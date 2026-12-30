# M3h — History import (D34, decided 2026-12-21)

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

**From the design (2026-12-25):** the metric page (`h-5`) and "how is this computed" (`t-8`) are built before this milestone, with
the Body tab (design step 3). The Sleep tab appears with the first night (design step 6).

**Before it starts:** open decisions 19, 47, 48 and 49.

Analysis: `docs/research/apps/autosleep.md` (§6 CSV format, §7 the route).
Its own plan comes first.

1. **AutoSleep CSV import** (Kuba's five years): bedtime, wake, in bed,
   asleep, awake, fell asleep in, sessions; sleep, waking and day BPM; both
   HRV columns; SpO2, respiration, breathing disturbances; tags as notes.
   The day is the wake date. Idempotent by wake date and source; synthetic
   fixture only (D22).
2. **Apple Health export**, read on the notebook or Mac: streaming unzip
   and XML parse, kept as daily aggregates (steps, distance, resting and
   walking HR, HRV per night, weight, VO2max, workouts with type, start,
   duration, distance). No raw heart-rate samples, except the readings during
   a workout (`h-9`, Kuba, 2026-12-30). Sync carries it to the
   phone. Own small reader, no library (Kuba, 2026-12-24). Apple writes every
   time with the offset of the export day: read the moment, then convert it to
   the zone of that day (`research/repos/sleep-and-import.md`).
3. **One sleep source per night** (AutoSleep before Apple unless Kuba picks
   otherwise), and dedupe of workouts against logged sessions.
4. The M3g Shortcuts inbox then keeps it current day by day, if its spike
   passes.
5. **Time in Daylight** (D35), kept as minutes before solar noon, noon to
   sunset and after sunset; a low value is a floor, since a covered watch
   misses light. History starts in September 2023 at the earliest.
6. **Sleeping wrist temperature** (D35), only against Kuba's own baseline.
7. **Workouts from Apple's Workout app** (D35) matched to Train and activity
   sessions; the watch's start and end give the `measured` duration for sRPE
   load, so nothing is counted twice. Active calories never feed TDEE as
   `measured`.
8. **Timeline notes** (D35; moved here from M3g on 2026-12-22, M3g plan §5):
   an `Annotation` record, a point or a range, shown on every time chart; some
   come by themselves (supplement start, goal-mode change, program block, runs
   of sick or travel flags). Storage change (rule 9), synced. Its own commit
   group.

Breathing disturbances are shown as a number, without AHI bands or apnea
wording (D34). The evidence track verifies the Apple Watch sleep studies,
Windred 2024 and Phillips 2017 before M4 and M5 use them.

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `h-1` AutoSleep import rules (`research/screens/autosleep-3.md`, "Traps"): bedtime and wake are `estimated` (Kuba, 2026-12-23); keep `sessions`, and the start and end of each part when known (Kuba, 2026-12-24, `research/repos/sleep-and-import.md`), and leave split nights out of chronotype, melatonin and regularity; sleep onset = bedtime + `fellAsleepIn`, where 0 means "not known"; `dayBPM` belongs to the day after the night; do not import the `…Avg7` columns; use the time zone for durations and test both clock changes; an efficiency near 100 % reads "time in bed not known". Tags hold only emoji on 3 nights, so they need no import
- `h-2` Separate fields for sleeping, waking and daytime heart rate and HRV, each with its source. `measured.restingHr` and `hrvMs` hold one number each and would mix them. Show the time of a waking reading; one source per metric
- `h-3` A night can be corrected with two time fields: stored as entered by hand, the imported value kept, never overwritten by a later import. A night can also be left out of averages, with the reason, and stays visible
- `h-4` Breaks in the data as timeline notes: the new watch in February 2025, and every change of AutoSleep's mode or calibration. Baselines restart at a new watch
- `h-5` One metric page as a shared component for sleep, weight, tape sites, TDEE and intake: headline with dates, chart, range, a table (last, 7, previous 7 and 28 days, each with its number of days), one line of definition, sources, then the entries by month with source, quality and edit. *Changed 2026-12-24:* the period pages come in M5, and tape sites get one chart of their whole history (`research/repo-merge.md`). **Frame decided 2026-12-24** (Kuba, `research/repos/energy-and-body-clock.md`): day / week / month chips with arrows and a tappable date, each period its own page, as in Train Libre, *plus* the table and definition above; the Energy screen's four range buttons give way to it. Each metric also declares what its window means — chosen, fixed, capped or all data — so the page can say why it shows this stretch (`h-8`, `h-12`)
- `h-6` Sleep charts: one bar per night on a clock axis with average bedtime and wake; medians per weekday (social jetlag); the shift of bedtime in minutes, no percentage
- `h-7` Month calendar with the value of one metric per day and a day panel under it that carries its own date. "No data", "not worked out for this night" and "filled in" look different
- `h-8` Chart rules for every metric: no line across a gap, no smoothing past the points, duration bars start at zero, missing is never 0, print "6 of 7 nights", find "same weekday" by date
- `h-9` Workouts in Apple Health and in Train or the Hevy import are the same session twice: match by overlapping time; ours stays, Health adds average and maximum heart rate and the source app. Say which one counts. An unknown type stays unknown, and Kuba can set it: HeartWatch showed six weeks of workouts only as "Other" (from the first digest of 2026-12-22, added 2026-12-30). *Proposed 2026-12-25:* store the link once a pair is matched; the same for climbing sessions (`research/repos/climbing-sessions.md`). **Kuba, 2026-12-30:** the import also needs the single bpm readings during a workout, not only average and maximum, because the time in heart-rate zones is worked out from them (`r-3` in [M3r](m3r-running.md)). *First look at the amount of data* in a real export: how many readings a workout has, and what that means for storage, sync and backup. The M3h plan decides after that how they are kept
- `h-10` Steps and distance recorded by both iPhone and watch: per hour the source with more, then add the hours (Kuba, 2026-12-24; a convention), checked against the Health app's daily total on about ten days. One weigh-in per time and source. After the import, compare its dates with MacroFactor's 61 weigh-ins; a small one-time import only if days are missing
- `h-11` A night is named by both days ("Mon → Tue"); the source stands beside the chart and can be switched; an empty SpO₂ or respiration chart says what to switch on in the Watch app
- `h-12` Slow trend page: last 90 days against the last 365 with both averages and the days with data, averages per weekday, and a third state "no clear change"
- `h-13` (Kuba, 2026-12-28) The rule of `h-3` for every imported value, also weight, pulse and HRV: a correction is stored as entered by hand, the imported value is kept, and a later import never overwrites the correction. An imported value also stores when it was recorded (`recordedAt`) and when it was imported (`importedAt`); moved here from 1.1, because the import moved here. Values typed by hand get no correction journal
- `h-14` *(2026-12-30)* Look whether the Apple Health export has blood pressure and the entries of its medication log. If so, plan them as the history of `x-20` and of the supplement log or `x-21` ([later](later.md))
