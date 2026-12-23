# AutoSleep, second third (S8)

Read 2026-12-23. 32 pictures between IMG_5430 and IMG_5467, each opened by itself at full size.
IMG_5436–5439 are HeartWatch pictures (part S10); 5440 and 5457 are in no folder.
Personal values are left out; where screens are compared, only differences are given.
"Inferred" means it was worked out from the pictures; AutoSleep does not say it.

App state checked in a fresh clone (commit 677d400): `docs/roadmap.md`, `src/storage/schema/dayLog.ts`.

## 1. Most important for our app

1. **The sleep mode changes the whole night, not only the stages.** The pictures show the same
   night in both modes (5441–5444 Apple; 5433–5435 and 5445–5449 AutoSleep):

   | | AutoSleep mode against Apple mode |
   | --- | --- |
   | Start and end | 6 min earlier, 15 min later |
   | Time asleep | 21 min more |
   | Deep sleep | about twice as much |
   | Sleep rating | 8 points higher |
   | Readiness | about 1.5 points lower, one star fewer |
   | Four rings | sleep, quality, deep, pulse instead of sleep, REM, deep, pulse |
   | Sleeping pulse, fuel rating | the same |

   Rating and readiness even move in opposite directions. A strong reason to keep our
   rule of no composite score.
2. **Switching the mode also changes past nights.** The rings of earlier days in the week strip
   differ between 5443 and 5445. So older nights are redrawn for the mode that is on now, at least
   within that week. Whether this reaches the whole history and the CSV export is not visible: **check in S9**.
3. **Efficiency says little here.** On this night, time in bed equals time asleep and efficiency is
   100 % in both modes. AutoSleep itself says efficiency is most accurate with its "lights off" feature
   (5467). In M3h, "in bed = asleep" should be read as "time to fall asleep not known", not as a perfect night.
4. **Missing nights are handled badly in several charts** (section 4). Ours should not copy that.

## 2. Screens and flows

- **Metric gauge** (5430–5432): a dial with a needle, the value against the baseline, a short
  explanation, links to trends or to learning more.
- **Trend page**, one template for ten metrics (5433–5435, 5450–5467): 28-day chart, a report,
  About with a Learn link, and usually Explore for advanced users. Most reports have rows for today,
  7 days, previous 7 and 28 days, and a "7 day trend": the last 7 days against the 7 before
  (inferred; the numbers agree within rounding).
- **Session detail** (5441): a switch AutoSleep | Apple Sleep, the night chart, and six tiles
  (pulse, HRV, noise, snoring, SpO2, respiration). Each tile has a small chart, mean and range, and
  turns its line in the big chart on or off. A metric without data shows "--".
- **Clock tab** (5443–5449): week strip, 24-hour dial with the night as an arc, four rings, buttons
  for a note, sharing, 12/24 h and Adjust. Below it a list: rating (opens in place, 5449), session,
  Wellness (readiness, fuel, stress, bank, temperature, breathing, SpO2, respiration),
  Sleep Hygiene Trends (consistency, efficiency), a HeartWatch link, and a switch that excludes the night from history.
- **Bottom tabs:** Today, Clock, History, Day/Edit, Settings.

## 3. Features: adopt, adapt or skip

| Feature | Pictures | Verdict | Reason and place in our app |
| --- | --- | --- | --- |
| Night bars over 28 days, bedtime to wake, with average lines and labelled extremes | 5433 | **adopt** | Shows timing and regularity without a score. M3h sleep charts, times labelled `estimated` |
| Bars on one time axis: today, median of each weekday, 7 days, previous 7, 28 days | 5434 | **adopt** | Best view of the part: differences between weekdays (social jetlag) at a glance. M3h, M4 |
| Four rows: today, 7, previous 7, 28 days | 5458, 5460, 5463, 5466 | **adopt** | Fits the 1.1 recovery view (7-day mean against 28 days). Add the number of nights behind each row |
| Value with its difference from baseline and from yesterday | 5450, 5454 | **adapt** | Keep the baseline line. Leave out "from yesterday": one-night jumps in HRV invite over-reading |
| Temperature axis as deviation from own baseline, lines at 0.25 and 1.0 degree | 5431, 5458 | **adapt** | Right idea for M3h item 6. The two limits are AutoSleep's own; no source is shown |
| Tiles that switch lines on and off over one night | 5441 | **adapt** | Good pattern, but two lines at most at once; the three shown here are hard to read. Needs data within the night, which M3h does not import, so later |
| Exclude a night from history | 5448 | **adapt** | Keep the night visible, mark it excluded with a reason, count it in the sample note. Fits M3h timeline notes (sick, travel) |
| Setup hint: what to switch on in the Watch app | 5463, 5465 | **adopt** | Useful text for an empty SpO2 or respiration chart in M3h |
| Neutral grey arrow where up or down is not good or bad | 5465 | **adopt** | Matches our neutral colours. AutoSleep is not consistent: temperature gets a green arrow up (5459) |
| Tonight's bedtime | 5432 | **adapt, later** | The predicted wake time equals the median of tomorrow's weekday (inferred, matches 5434). For us: usual wake time minus a chosen sleep need, both labelled `assumed` |
| Sleep bank | 5446, 5456 | **adapt** | Really a recent average against the goal in %, not saved-up hours (inferred). Our sleep ledger should show hours against the stated need, with the number of nights |
| Breathing disturbances | 5446, 5460, 5461 | **number only** | D34: no apnea title, no 5/15/30 bands, no "prognosis" sentence |
| Readiness, fuel, stress, rating | 5430, 5444–5455 | **skip** | Composite or graded scores; section 1 shows how unstable they are. "Poor" stress is also unclear: is stress high or low? |
| Rings, stars, "rings closed", praise | 5443, 5449, 5456 | **skip** | Turns sleep into a target. 5456 congratulates at almost exactly zero |
| Consistency in % | 5434 | **skip** | Formula not shown. Use the spread of bedtime in minutes instead |

## 4. Mistakes in the charts to avoid

- **Missing baseline drawn as zero** (5450, inferred): the grey line drops to the floor on three stretches. Leave a gap.
- **Curves drawn through missing nights** (5452, 5458): only 5452 and 5460 put dots on the real
  nights. Use dots always, and no line over a gap.
- **Smoothing goes past the data** (5466): the efficiency curve swings above its own 100 % level. Use straight lines.
- **Yellow bars drift across weekdays** (5433, 5462, 5464): yellow is every seventh *recorded* night,
  counted back from today, not every seventh day. Missing nights push it onto other weekdays (inferred by
  counting bars in all three charts; it fits every time). Find the same weekday by date.
- **Colour limits not explained** (5434, 5447): a small shift in bedtime is green, a larger one in
  wake time pink. The limit is not shown.
- **Mixed decimal comma and point** on one screen (5446). Use one format function.

## 5. Data fields

- Per night: mode, start, end, in bed, asleep, efficiency; REM, light and deep (Apple mode) or
  quality and deep (AutoSleep mode).
- Per night, mean and range: pulse, HRV, noise, snoring, SpO2, respiration.
- Per night, one value: wrist temperature, breathing disturbances per hour.
- HRV exists three times: asleep, on waking, and during the day before. Pulse at least asleep and on
  waking. They must not be mixed.
- Stress carries the date of the **day before** the night (5452). An import by wake date must shift
  the day values, or label them; S9 can check this in the CSV.
- **Waking HRV** is meant to come from a one-minute Breathe session (5451). Kuba does none. On this
  night the waking value equals the highest HRV value of the sleep, and the HRV line ends high (5441, 5450), so
  it is probably just the last sleep reading. Do not show it as a morning measurement.
- **What our app lacks:** `DayLog.sleep` holds only onset, wake and an optional 1–5 quality. M3h needs time
  asleep, in bed, source, sleep mode (or "unknown") and the `estimated` label. That is a storage change, so it belongs in the M3h plan.
  AutoSleep's quality is in hours and must not go into our 1–5 `quality`.

## 6. UI patterns

- One page template for every metric: chart, report, explanation, deeper tools. Easy to learn.
- The explanation sits under the chart, short text first, detail in grey.
- Weekend dots in another colour on the date axis, and a line at each Monday (5433).
- The mode is named on the card itself (5442, 5443): a source label where the number is.
- Row = icon, colour bar, value, small second line (5446). Compact, but the colour carries the judgement.
- An empty day in the week strip is black, not a zero ring (5443).

## 7. Five best screens

1. `IMG_5434.PNG`: weekday medians and periods on one time axis
2. `IMG_5433.PNG`: 28 nights as bars
3. `IMG_5441.PNG`: one night with tiles that switch lines
4. `IMG_5458.PNG`: temperature against own baseline
5. `IMG_5463.PNG`: four-row report with a setup hint

## 8. Compared with the old note

Old note: `docs/research/screens/sleep-heart-apple.md` on branch `claude/screens-digest`.

- From the old note, checked in the pictures: the term social jetlag for the weekday medians (5434);
  the excluded night stays visible with a reason (5448).
- The old note already had the two modes and the night bars. New here: how much each value
  differs, that past days change with the mode, the yellow bars, the baseline drawn as zero, the
  probable origin of the waking HRV, the wake prediction, what the sleep bank really is.
- Its points on other pictures (Shortcuts dictionary 5407, calibration 5487, hand edits 5481,
  calendar 5469–5474) belong to S7 and S9 and were not checked here.

## 9. Open points

- S9: does the export follow the mode that is on now, for all nights? (section 1, item 2)
- AutoSleep's formulas for readiness, fuel, stress, bank and consistency are not shown in this part.
- Reference ranges in the About texts (SpO2, respiration, efficiency) name no study: `low`, not checked.

## 10. All pictures

| Picture | What it shows |
| --- | --- |
| 5430 | Prior-day stress gauge, daytime HRV against baseline |
| 5431 | Temperature gauge, deviation from baseline |
| 5432 | Tonight's bedtime on a 24-hour dial with countdown |
| 5433 | Consistency: 28 days of nights as bars, start of the report |
| 5434 | Consistency report: weekday medians, periods, trend |
| 5435 | Same, scrolled to About |
| 5441 | Session detail in Apple mode, stages and six tiles |
| 5442 | Today in Apple mode: session, time asleep, rating |
| 5443 | Clock tab in Apple mode, dial and four rings |
| 5444 | Clock list in Apple mode: rating, session, readiness, fuel |
| 5445 | Clock tab in AutoSleep mode, same night, bars per quarter hour |
| 5446 | Wellness list in AutoSleep mode: readiness to breathing |
| 5447 | SpO2, respiration, consistency and efficiency rows |
| 5448 | HeartWatch link, exclude night, rating prompt |
| 5449 | Sleep rating opened: sleep, quality, pulse dip, deep |
| 5450 | Readiness trend and report |
| 5451 | Readiness About, Breathe session, Explore |
| 5452 | Stress trend and report |
| 5453 | Stress About, Explore |
| 5454 | Fuel trend and report |
| 5455 | Fuel About, Explore |
| 5456 | Sleep bank trend and credit report |
| 5458 | Wrist temperature trend and report |
| 5459 | Temperature 7-day trend, About |
| 5460 | Breathing disturbances trend and report |
| 5461 | Breathing trend, "prognosis", About |
| 5462 | SpO2 trend with range bars |
| 5463 | SpO2 report, About, setup hint |
| 5464 | Respiration trend with range bars |
| 5465 | Respiration trend, About |
| 5466 | Efficiency trend and report |
| 5467 | Efficiency report, About, lights-off note |
