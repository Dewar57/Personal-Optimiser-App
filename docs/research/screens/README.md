# Kuba's screenshots and exports: digest

Date: 2026-12-22. Kuba's folder with 545 pictures (screenshots of the apps in
daily use, photos of the watch) and four data exports, read in full. The files
stay on Kuba's computer. The notes here describe in our own words (D25) and
hold no personal values (D22).

**Status: proposals.** Nothing here changes the spec or a milestone until Kuba
says so. Where an idea was already on the roadmap, the note says so.

| Note | Pictures | Feeds |
| --- | --- | --- |
| [hevy.md](hevy.md) | 54 | M3e |
| [watch-ui.md](watch-ui.md) | 37 | M3e, quick logs in M3g |
| [macrofactor.md](macrofactor.md) | 138 | M5, M6 |
| [food-apps.md](food-apps.md) | 97 | food follow-ups, 1.2 |
| [sleep-heart-apple.md](sleep-heart-apple.md) | 160 | M3g spike, M3h, M5 |
| [climbing-redpoint.md](climbing-redpoint.md) | 24 | M3f |
| [data-exports.md](data-exports.md) | four files | M3h |
| [../coaching/ben-galper-programs.md](../coaching/ben-galper-programs.md) | 35, checked again | M3e |

## The findings that matter most

1. **AutoSleep's Shortcuts keys are known** before the M3g spike is run:
   `Start`, `Until`, `Sleep` and four sleep-bank values. Times come as text with
   no zone, numbers with a decimal comma. Convert them in the Shortcut.
2. **AutoSleep's night is an estimate.** The same night changes with the mode
   and with a calibration setting. Bedtime and wake should be `estimated`.
3. **Apps invent results when data stops.** MacroFactor draws a flat solid trend
   for more than a year and reports "balance" with no food logged; Kalorické
   Tabulky counts unlogged days as 0 kcal. Ours must show a held value with its
   date, a growing range, or "not enough data".
4. **Workouts will arrive twice** in M3h: Hevy writes the same sessions to Apple
   Health. Match by time; do not trust the workout type.
5. **The routine model lacks four things Kuba already needs:** a RIR range,
   back-off sets as a % of today's top set, a warm-up and cool-down checklist,
   and more than one drop after a set.
6. **One page layout for every metric** (chart, periods, averages, sources,
   entries) is what MacroFactor and AutoSleep do best. Build it once, before the
   sleep charts of M3h.

## Ideas by milestone

Only what is new or more exact than the roadmap. *S* is small, *M* is medium.

| Milestone | Idea | Size | Note |
| --- | --- | --- | --- |
| M3g | Read the spike's B1 row with the known keys; ISO dates made in the Shortcut | S | sleep-heart-apple §1 |
| M3g, M3h | Source and quality visible on every entry | S | macrofactor |
| M3h | One metric page as a shared component | M | macrofactor, sleep-heart-apple |
| M3h | Night bars on one clock axis; medians per weekday | M | sleep-heart-apple §3 |
| M3h | Leave a night out of averages, with a reason | S | sleep-heart-apple §3 |
| M3h | Match Hevy and Health workouts by time | M | sleep-heart-apple §5 |
| M3h, optional | One-time import of MacroFactor weigh-ins and complete food days | S | data-exports |
| M3e | RIR range, back-off %, checklist block, several drops, reference exercise for a % | M | hevy, ben-galper-programs |
| M3e | Effort asked right after the ✓, skippable | S | hevy |
| M3e | Collapsed workout bar on the other tabs | S | hevy |
| M3e | Previous values from the same routine, as a setting | S | hevy |
| M3e | A note for today, next to the routine's note | S | hevy |
| M3e, optional | "One set" view with large targets | M | watch-ui |
| M3f | Default scale per discipline; own colour scale per gym; best sent, best attempted and best flash kept apart | M | climbing-redpoint |
| Food | Which foods gave me this nutrient today; most eaten at this meal; date and EAN on a food | S each | food-apps |
| M5 | "More data needed", with what is missing and how many days are left | S | sleep-heart-apple §3 |
| M6 | Compare 3, 4 and 5 logged days of 7 in the backtest | S | macrofactor |
| M6 | A "how is this computed" sheet with formula and inputs | S | food-apps |
| 1.2 | Week plan, tick to log, list merged and scaled by portions, one step per screen | L | food-apps |

## Not taken, in every app

Scores, rings and gauges, streaks, red for "over", smooth curves through
points, lines across gaps, AI photo logging, goals far above the habit.

## Questions for Kuba

1. AutoSleep's bedtime and wake as `estimated` instead of `measured`?
   Recommended: yes.
2. AutoSleep: which mode and calibration level is set, and since when?
3. MacroFactor: import the old weigh-ins and complete food days once?
   Recommended: yes, if the older weights matter; it is small.
4. "One set" view in the Logger: wanted, or is the list enough?
5. M3e: which of the new routine fields first? Recommended: RIR range and
   back-off %, since Kuba writes both by hand today.
