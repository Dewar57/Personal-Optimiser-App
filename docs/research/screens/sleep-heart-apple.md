# AutoSleep, HeartWatch, Apple Fitness and Health — screen notes

Read 2026-12-22 from Kuba's own screenshots (160, not in the repo). Adds to
[apps/autosleep.md](../apps/autosleep.md) and
[apps/recovery-sleep-health.md](../apps/recovery-sleep-health.md). Described in
own words, no personal values (D22, D25).

| App | Screens | Files |
| --- | --- | --- |
| AutoSleep | 88 | between IMG_5395 and IMG_5491 |
| HeartWatch | 37 | IMG_5436–5439, then between IMG_5492 and IMG_5526 |
| Apple Fitness (Kondice) | 29 | IMG_5527–5555 |
| Apple Health (Zdraví) | 6 | IMG_5556–5561 |

## 1. Useful now, for the M3g Shortcuts spike

**AutoSleep shows its Shortcuts dictionary in the app** (IMG_5407, on the
*Time Asleep* page). This answers part of test B1 before the test is run:

| Key | Format seen |
| --- | --- |
| `Start`, `Until` | Text such as `Mon 4. 1. 27, 11:05 PM` (invented example): English weekday and AM/PM, Czech date order, two-digit year, **no time zone** |
| `Sleep`, `Balance` | Hours as a decimal number **with a decimal comma**, as text |
| `Recharge%`, `Credit%`, `Debt%` | Percent, as text, decimal comma |

What follows:

- Bedtime, wake and time asleep are there, which is what the spike's *Source*
  row asks for. Time in bed, awake time, sessions, heart rate and HRV are not
  in this dictionary; whether another one has them is still to be tested.
- The parser must accept both comma and point, and must not depend on the
  phone's language. Safer: the Shortcut turns `Start` and `Until` into ISO dates
  with *Format Date* before sending, and adds the zone (test B6).
- `Recharge%`, `Credit%`, `Debt%` and `Balance` are AutoSleep's sleep bank. Do
  not send them (rule 6).
- Still open: is it only last night, or earlier nights too?

## 2. AutoSleep: how sure is a night?

- **The same night gives different numbers in its two modes** (IMG_5402
  against 5441–5444). Start and end move by minutes, but deep sleep and the
  readiness stars change a lot. This supports the decision not to import
  quality and deep.
- **Sleep/Wake Calibration** (IMG_5487) lists what the same night would be
  at each detection level. Bedtime, wake time and awake time all move, in the
  example by more than an hour. So AutoSleep's bedtime depends on a setting.
  - M3h should record the mode if it is known, and Kuba should note the
    calibration level once and not change it. A change would look like a change
    in sleep.
  - `autosleep.md` §3 plans to label bedtime and wake as `measured`. They are
    detected by an algorithm; **`estimated` is more honest**. Question for Kuba
    below.
- **A night can be edited by hand** (IMG_5481), and the export does not show
  which ones were. Another reason for the same label.
- *Fell asleep in* is empty unless Lights Off is used, and efficiency is then
  close to 100 %. Our efficiency would have the same fault: without it, show
  "time in bed not known", not a very good number.

## 3. Take

| Idea | Seen in | Verdict | Where |
| --- | --- | --- | --- |
| Bedtime-to-wake bars per night on one clock axis, with the average for bedtime and for wake | IMG_5433 | **Adopt.** The best sleep chart in the set; a missing night stays empty | M3h sleep charts |
| Median bedtime and wake **per weekday**, then last 7, previous 7 and 28 days, as bars on the same axis | IMG_5434–5435 | **Adopt**: shows social jetlag with no score | M3h, M4 |
| One page layout for every metric: chart, today / 7 / previous 7 / 28 days, trend, what it is | IMG_5408, 5458–5467 | **Adopt**, same finding as in [macrofactor.md](macrofactor.md) | M3h |
| Calendar month: one number per day, bar height by value, pick the metric at the top | IMG_5469–5474 | Adapt: one neutral colour, no green to red | M3h |
| Exclude a night from history | IMG_5448 | **Adopt** as "leave out of averages", with the reason; the night stays visible | M3h |
| Switch lines on and off under one night chart | IMG_5400 | Adapt: heart rate and SpO2 only | 1.1 |
| Several values on one "usual range" band, dot inside or outside | IMG_5538 (Apple Vitals) | **Adopt**: already the plan for the recovery view, now with a clear picture | 1.1 |
| Calendar with the value on measured days and a **grey bar with no number** on days filled in | IMG_5519 (HeartWatch weight) | **Adopt**: shows measured against filled at a glance (rule 3) | weight chart |
| Every heart-rate reading as a dot, sleep in grey, activity along the top | IMG_5498–5500 | Later: needs raw samples, and we keep daily aggregates | not planned |
| Morning card in one sentence: last night, the 7-day average, "steady" | IMG_5521 | **Adopt** for Today, with the difference and without "good" or "not great" | M5 |
| Choose which tiles are shown | IMG_5508–5509 | Adopt: a simple list with ticks | M5 |
| Trend page: last 90 days against the last 365, weeks as bars, and the average per weekday | IMG_5540–5545 | **Adopt** the page; for steps, distance and VO2max | after M3h |
| "More data needed", with **what is missing and how many days are left** | IMG_5528, 5538, 5546 | **Adopt everywhere** an engine cannot answer yet | M4, M6 |
| Workout page: heart rate in five zones with the limits | IMG_5534 | Later, with watch workouts | 1.1, M3r |
| Workout start list: goal by time, distance, pace; own intervals | IMG_5550–5555 | Reference for running plans; the watch runs them, not us | M3r |

## 4. Avoid

- **Needle gauges and rings** (most of AutoSleep and HeartWatch). They take half
  a screen for one number, and red-to-green tells Kuba how to feel. A number
  with its own usual range is enough.
- **Scores:** sleep rating, readiness, fuel, prior-day stress, Apple's sleep
  score (rule 6).
- **Apnea levels and a prognosis** (IMG_5460–5461). No clinical wording (`autosleep.md` §3).
- **Smooth curves through the points** (IMG_5422, 5464): the line goes past
  the highest and lowest values, and it runs across missing nights.
- **Automatic goals far above the habit:** HeartWatch proposes about double
  the recent daily average for steps. A goal nobody meets says nothing.
- **An arrow for "no change":** Apple's trend arrow points up when the two
  averages are the same. Ours needs a "no clear change" state.
- Single readings as "waking pulse": some days are far above the rest, probably
  because the first reading came after getting up. Use a median over days, and
  show the time of the reading.

## 5. For the Apple Health import (M3h)

- **Hevy writes its workouts to Apple Health** with name, time and heart rate
  (IMG_5533). The Hevy import and the Health import will hold the same session
  twice. Match them by overlapping time: our workout stays, and only
  heart rate and energy may be added from Health.
- HeartWatch counts six weeks of workouts as "Other" only (IMG_5496). The type
  is not reliable, so an unknown type must stay "unknown" and Kuba can set it.
- Weight reaches Apple Health already, so one weigh-in may arrive from Health
  and by hand. One reading per time and source, as planned for sleep.
- No climbing type is visible in these screens; test B5 has to show it.
- AutoSleep and HeartWatch can give slightly different waking pulse for the
  same morning. Keep one source per metric.

## 6. Questions for Kuba

1. Bedtime and wake from AutoSleep: `estimated` instead of `measured`?
   Recommended: yes.
2. Which mode (AutoSleep or Apple Sleep) and which calibration level is set,
   and since when?

## Best screens

1. `IMG_5407` (AutoSleep) — the Shortcuts dictionary.
2. `IMG_5433` (AutoSleep) — bedtime and wake per night.
3. `IMG_5434` (AutoSleep) — the same per weekday.
4. `IMG_5538` (Apple Fitness) — usual-range band, and "more data needed".
5. `IMG_5519` (HeartWatch) — measured against filled-in days.
