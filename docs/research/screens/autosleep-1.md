# AutoSleep, part 1 of 3 (S7): Today tab and its first detail pages

Source: `screenshots/AutoSleep/IMG_5395–5429` (33 pictures; 5416 and 5421 do not exist).
Written 2026-12-23. English interface, dark theme, taken on 2026-12-22.
Kuba's own values are left out. Settings and the app's own reference limits are given,
because the import has to know them. The rest of the app is in parts S8 and S9.

"Inferred" marks what the pictures suggest but do not say.

## 1. What matters most for our app

1. **The Shortcuts data is small and is text** (5407). AutoSleep gives the Shortcuts app seven
   values: `Recharge%`, `Credit%`, `Debt%`, `Sleep`, `Balance`, `Start`, `Until`.
   - No HRV, heart rate, SpO2, respiration, efficiency or stages. For the M3g inbox that
     means start, end and hours asleep; the rest must come from Apple Health or the CSV.
   - Every value is a string with a **decimal comma**; hours are decimal hours, not h:mm.
   - `Start` and `Until` are display text: English weekday, day-month order with a two-digit
     year, and a 12-hour clock with AM/PM, while the app itself shows 24-hour time.
     There is no time zone. A value the parser does not recognise must be rejected loudly, not guessed.
   - `Sleep` should be time asleep, not `Until` minus `Start` (inferred: on this night the two are equal).
   - The page links to more help that is not in the pictures, so more fields may exist.
   - *From the old note, checked in 5407:* the four sleep bank values (`Recharge%`, `Credit%`, `Debt%`, `Balance`)
     should not be sent at all (rule 6). Only one night is shown, so it is open whether older nights can be read.
   - *From the old note, a proposal the spike has to test:* let the Shortcut turn `Start` and `Until` into ISO dates with
     a time zone before sending, and accept both decimal comma and point.
2. **AutoSleep's "deep sleep" depends on a setting** (5414, 5420). The app says that if deep sleep looks
   too high or too low, the heart-rate dip goal may need changing. So the deep minutes, and probably quality
   and the rating, are partly a result of the chosen profile. **Kuba has switched both the dip profile and the
   sleep model over the years** (answer of 2026-12-23), at unknown dates. So deep sleep, quality and rating should not be
   imported as a history or a trend, and not compared with Apple's stages.
   Whether changing the profile recalculates old nights is not visible.
3. **HRV exists in three versions** (5396, 5397, 5428, 5429): during sleep (Sleep Fuel), on waking (Readiness)
   and during the previous day (Prior Day Stress), each with its own baseline. They must never go
   into one field. Our `measured.hrvMs` has room for only one number and does not say which.
4. **Waking HRV is meant to come from a one-minute Breathe session** in the Mindfulness app (5429). Roadmap 1.1
   item 1 wants HRV from mindfulness sessions excluded. Both can be right: keep it out of the
   night value, but the AutoSleep waking column is exactly that kind of reading. In 5400 the highest
   HRV of the night equals the waking value, and Kuba does no Breathe session
   (answer of 2026-12-23), so AutoSleep probably takes a sample from the night (inferred, one night only).
   Do not treat the waking HRV history as a separate morning measurement.
5. **"Fell asleep in" and efficiency can be empty of meaning** (5395, 5398, 5402). Lights Off is offered as
   the way to measure falling asleep, and its card shows only the invitation. The night then shows 0 minutes
   to fall asleep, in bed equal to asleep, and a perfect efficiency. Such a 0 most likely means "not measured",
   not a result; the import should not show it as a measured zero.
6. **The same average has two values in the same app** (section 5). We should compute our own averages from nightly
   rows and not import AutoSleep's.

## 2. Screens and flow

Bottom bar: **Today** (its icon shows today's date), **Clock**, **History**, **Day/Edit**, **Settings**.

**Today** (5395–5399) is one long scroll:

| Order | Card | Shows |
| --- | --- | --- |
| – | Header | night as "weekday → weekday", hours asleep, efficiency, edit button |
| 1 | Sleep Session (full width) | bars per quarter hour (light, still, deep), heart-rate ticks above, average line, start–end, asleep / in bed; link to the sleep model |
| 2 | Time Asleep | two rings: today and the 7-day sleep bank |
| 3 | Sleep Rating | four rings and one number |
| 4 | Sleep SpO2 | gauge, average, range |
| 5 | Sleep Apnea | gauge, disturbances per hour, change, level in words |
| 6 | Respiration Rate | gauge, average, change, range |
| 7 | Sleep Fuel Rating | gauge with a word; sleep HRV and sleeping heart rate against baseline |
| 8 | Readiness | gauge with 0–5 stars; waking HRV and waking heart rate against baseline |
| 9 | Prior Day Stress | gauge with a word; the previous day's HRV and its baseline |
| 10 | Temperature | gauge of the difference from baseline, value, baseline |
| 11 | Tonight's Bedtime | 24-hour clock with the suggested sleep arc and the time left until bedtime |
| 12 | Sleep Consistency | gauge of the shift; 7-day average bedtime, 7-day trend in minutes |
| 13 | Lights off | invitation only, not in use |
| 14 | HeartWatch Morning Briefing (full width) | 7-day line, ring, one sentence, "steady" |
| 15 | Get HeartWatch | previous day's sedentary heart rate and range; an advert for the sister app |

**Tapping a card opens a detail page.** Two kinds:

- *Gauge page* (Time Asleep 5405, Sleep Rings 5417, SpO2 5424, Apnea 5425, Respiration 5427, Fuel 5428,
  Readiness 5429): the big gauge or rings, two or four tappable values, what it is and how to read it,
  and on most of them Show Trends.
- *Trend page* (Today's Sleep 5408, Sleep Bank 5415, Deep Sleep 5419, Heart Rate 5422): 28-day line, a report under it
  (a comparison table, except in Sleep Bank), 7-day trend, About, Goal with a Change link, Explore.

**Sleep Session detail** (5400–5404): switch AutoSleep / Apple Sleep with an info page (5401); overlay chart; six metric tiles
(bpm, HRV, noise, snoring, SpO2, respiration), each a small chart with a tick that turns its overlay on or off, and
average with range underneath. Below: Sleep Analysis, Efficiency, Heart Report, SpO2 Report, Respiration Report,
Environmental Noise.

**Set Goals** (5410–5414), opened from Change: tabs Sleep, Quality, Dip, Deep; the bar runs off the right edge, so there may be more.
Each tab: the goal, a stepper or a choice of profiles, then last night and the 7-day average beside
the general guidance.

**Time Asleep** also holds the morning notification (time, include readiness, on/off; 5406), Add to Siri and the Shortcuts
data (5407).

## 3. How AutoSleep defines things

| Term | Definition in the pictures |
| --- | --- |
| Sleep model | *AutoSleep*: light, still, deep, from movement and heart rate, any watch. *Apple Sleep*: light, REM, deep, from watchOS 9 and Series 4 |
| Use of both models | for trends in one's own data, not for single nights or comparison with others (5401) |
| Quality sleep | combines duration, restlessness and sleeping heart rate (5411); longer than still + deep, so it seems to count part of light sleep; formula not given |
| Deep sleep | heart rate is down and there is hardly any movement (5417) |
| Heart-rate dip | average sleeping heart rate against the average daytime heart rate when not active (5412) |
| Dip profiles | Athlete 15–20 %, Low Dip 0–5 %; Normal and Lowish exist, ranges not shown. 5423 writes the current goal as 15–20+ % |
| Goals as % | quality and deep goals are a share of the *sleep goal*, not of the time slept (5411, 5420) |
| Sleep bank | % ahead of or behind the sleep goal, marked with a 7; "balance" is given in hours. Weighting not shown |
| Sleep Fuel | sleep HRV and sleeping heart rate against baseline, as a word |
| Readiness | waking HRV and waking heart rate against baseline, as stars |
| Apnea level | over 15 disturbances per hour moderate, over 30 severe (5425–5426) |
| Respiration | 12–20 per minute taken as the healthy band |
| SpO2 bands | 95 % and more, 90–95 %, under 90 % |

The texts often say "studies have shown" (7–9 h of sleep, 1.5–1.8 h of deep sleep, a dip of at least 10 %, SpO2 95–97 %)
without naming a study. None of these may enter our evidence registers from here.

## 4. Adopt, adapt, skip

| Feature | Verdict | Why, and where it fits |
| --- | --- | --- |
| Wake date as the day, header "weekday → weekday" | adopt | clears up which night it is; same rule as M3h item 1 |
| Night chart with stages and heart rate on one time axis | adapt | good for the M5 timeline, once stages are imported; label stages "estimated" |
| Switching overlays with small preview tiles | adapt | M5 and 1.1 recovery view; on a phone, at most two overlays at once |
| Source switch next to the chart, with a plain explanation | adopt | M3h item 3 needs one source per night; show which one is used and let Kuba switch |
| Average with the night's range | adopt | fits our habit of showing ranges; both come from data |
| Difference from own baseline ("n below baseline") | adopt | 1.1 item 2; state the baseline window, which AutoSleep does not on these cards |
| Comparison table: last night, same weekday, 7 days, previous 7, 28 days, goal | adopt | compact and without a score; M5 sleep card and weekly review |
| Trend page order: chart → table → about → goal → explore | adapt | one template for every metric saves design work; add evidence level and data coverage |
| Goal editor that shows one's own averages beside the goal | adopt | helps to answer open decision 10 (sleep need) with own data |
| Sleep bank | adapt | M5 sleep ledger, in hours and minutes instead of %, need marked `assumed` |
| Tonight's Bedtime clock | adapt | the 24-hour dial suits M4 and the M5 Today view; the suggestion itself must start from real recent bedtimes (section 5) |
| Bedtime consistency: 7-day average and shift | adopt | plain facts, useful for M4; average clock times across midnight correctly |
| Temperature against own baseline | adopt | already M3h item 6 |
| Noise during sleep | skip for now | not on the roadmap; a possible environment series in 1.1 item 4 |
| Everyday examples on a scale (quiet library, busy road) | adapt | good way to explain an unfamiliar unit |
| Morning notification with a chosen time | adapt | M3p, later group; facts instead of readiness |
| Legend directly under the graphic, same icons | adopt | the reader need not guess |
| Lights Off (marking the start of trying to sleep) | skip | an extra daily action; needed only if time to fall asleep becomes important |
| Sleep Rating, Sleep Fuel, Readiness stars, Prior Day Stress | skip | composite scores, rule 6. Show the inputs separately |
| "Sleep Apnea" page with level and a verdict | skip | D34: a number only, no bands, no apnea wording |
| "Rings closed" count, congratulations | skip | rewards instead of information; the rating and the readiness gauge are free to contradict each other |
| Advert cards in the middle of the data | skip | no value |
| Morning briefing: last night, the 7-day average, one word for the change (5399) | adopt | M5 Today view; facts only. *From the old note*, seen there in HeartWatch; the same card is here |

## 5. Weak points to avoid

- **Two 7-day averages.** Sleep: 5408 against 5399 and 5410; deep sleep: 5419 against 5414. Same day, different numbers.
  Probably different windows or handling of missing nights (inferred).
- **Advice that ignores behaviour.** The suggested bedtime is hours earlier than the 7-day average bedtime
  on the card right below it (5398).
- **A full bar just under the goal** (5400, 5402), while the ring correctly leaves a gap.
- **Rounding hides the meaning**: a tiny credit on one page is "0 %" on the next, still with a congratulation (5405, 5415).
- **Share of what?** Deep sleep is a share of the sleep goal in 5414 and of time asleep in 5419, both as a plain %.
- **Smoothed lines** through nightly points draw values between nights that nobody measured, and in 5422 the curve
  is cut flat at the bottom. Use dots plus a trend line, as M5 plans.
- **Colours change meaning**: the same drop in the dip has a pink arrow in 5418 and a yellow-green one in 5422.
- **Needle over the number** (Respiration, Fuel, Temperature, Consistency, Readiness).
- **Gauge shading is explained only on detail pages**, and not the same way: 7 days for SpO2 and respiration, 28 days
  for disturbances. The text speaks of a blue range that is drawn grey.
- **Mixed number formats**: decimal comma and decimal point side by side (5396 and 5403; 5412).
- **Missing data** is handled well in places: "--" and an unticked tile for snoring (5400) and daytime SpO2 (5403), not zero.

- *From the old note, checked:* the smooth curves also **run past the labelled highest and lowest values** (5415, 5419).
  They probably bridge missing nights too; no gap or empty marker is drawn (inferred).
- *From the old note, checked:* **gauges and rings take about half a screen for one number**. A number with
  its own usual range is enough.

## 6. Data fields seen

Per night: start, end, in bed, asleep, fell asleep in, awake/disrupted, light, still, deep, quality, efficiency, rating;
Apple mode: light, REM, deep. Sleeping heart rate average, low, high, dip %, share of the night per dip band.
Sleep HRV average and range, with baseline difference. SpO2 average and range, share per band; daytime baseline SpO2.
Respiration average and range, share per band. Breathing disturbances per hour, level. Noise average and peak (dB). Snoring.
Temperature, baseline, difference. Waking HRV, waking heart rate, each with baseline difference.

Per day: prior-day HRV and baseline, sedentary heart rate with range.
Derived over time: sleep bank % and balance, average bedtime, bedtime shift, 7- and 28-day averages, weekday average.
Settings: sleep goal, quality goal %, dip profile, deep goal %, sleep model, notification time.

Against our app (`src/storage/schema/dayLog.ts`): `sleep` has only onset, wake and a 1–5 quality, and `measured` has
one `restingHr` and one `hrvMs`. Needed for M3h: asleep minutes, in-bed minutes, awake minutes, source, and separate
sleeping and waking heart rate and HRV. AutoSleep's "quality" is a duration, so it must not go into
our `quality` field, which is a 1–5 rating.

## 7. Five best screens

1. `IMG_5400.PNG`: night chart with switchable overlays and preview tiles.
2. `IMG_5408.PNG`: 28-day line with the comparison table.
3. `IMG_5407.PNG`: the exact Shortcuts data, for the M3g spike.
4. `IMG_5410.PNG`: goal editor with own averages.
5. `IMG_5398.PNG`: temperature against baseline, bedtime dial, consistency.

## 8. Kuba's answers (2026-12-23)

1. *Dip profile or sleep model changed?* Yes, both. The dates are not known. Old deep-sleep values are not comparable.
2. *Breathe session after waking?* No; Kuba would do it if it had a meaningful effect. Recommendation: not needed.
   The planned recovery view can use HRV from sleep, which takes no daily effort. Whether a morning reading adds
   anything has not been checked in studies.
3. *Label for bedtime and wake from AutoSleep?* **`estimated`**, decided. The M3g and M3h plans should follow this.

The old note's points about IMG_5430 and later (calibration, editing nights, calendar, bedtime charts) belong to S8 and S9
and are not repeated here.

## 9. All pictures

| Picture | Content |
| --- | --- |
| 5395 | Today, top: header, Sleep Session, Time Asleep, Sleep Rating |
| 5396 | Today: SpO2, Sleep Apnea, Respiration, Sleep Fuel |
| 5397 | Today: Respiration, Sleep Fuel, Readiness, Prior Day Stress |
| 5398 | Today: Temperature, Tonight's Bedtime, Sleep Consistency, Lights off |
| 5399 | Today, end: HeartWatch Morning Briefing, Get HeartWatch |
| 5400 | Sleep Session: model switch, overlay chart, six metric tiles |
| 5401 | Info page: AutoSleep model against Apple's stages |
| 5402 | Sleep Analysis, Efficiency, start of the Heart Report |
| 5403 | Heart Report by dip band, SpO2 Report, daytime baseline empty |
| 5404 | Respiration Report, Environmental Noise |
| 5405 | Time Asleep: two rings, sleep bank, legend |
| 5406 | Time Asleep: trends, morning notification |
| 5407 | Time Asleep: Siri and the Shortcuts data |
| 5408 | Today's Sleep: 28-day chart, comparison table |
| 5409 | Today's Sleep: trend, About, Goal, Explore |
| 5410 | Set Goals: Sleep |
| 5411 | Set Goals: Quality |
| 5412 | Set Goals: Dip, Athlete profile |
| 5413 | Set Goals: Dip, Low Dip profile |
| 5414 | Set Goals: Deep |
| 5415 | Sleep Bank: credit and debt over 28 days |
| 5417 | Sleep Rings: rating, four values, legend |
| 5418 | Sleep Rings: legend, rings closed, one row per ring |
| 5419 | Deep Sleep: 28-day chart, comparison table |
| 5420 | Deep Sleep: trend, About, Goal |
| 5422 | Heart Rate: nocturnal dip over 28 days; table numbers missing (they show faintly in 5423, so probably still loading) |
| 5423 | Heart Rate: trend, About, Goal, Explore |
| 5424 | Sleep SpO2: gauge and explanation |
| 5425 | Sleep Apnea: gauge and explanation |
| 5426 | Sleep Apnea: limits, trends link, verdict |
| 5427 | Respiration Rate: gauge and explanation |
| 5428 | Sleep Fuel Rating: gauge and explanation |
| 5429 | Readiness: gauge, inputs, Breathe advice |
