# MacroFactor 4: settings, export, weekly check-in

Part S6 of `DIGEST-PLAN.md`, read 2026-12-23. Source: 28 screenshots, IMG_5312 to IMG_5340
(IMG_5330 does not exist), and the workbook `MacroFactor-20261222164228.xlsx`.
Compared with the app repo at commit `677d400`.

The app had not received recent Apple Health data, so empty stretches show how MacroFactor
treats missing data, not how Kuba logs. No personal values are written here.

Marks: **seen** = on a screen or in the file; **worked out** = my calculation from the export;
**guess** = not confirmed.

## In short

1. The weekly check-in is the best part: a few short steps, then the new targets with one
   sentence per change, and nothing changes until the user accepts. Adopt the shape for M6.
2. Its weak spot: after more than a year without a weigh-in it offers new targets from one new
   weight, with no word about how uncertain they are. Ours must say it, or hold the targets.
3. The export shows how the simple weight trend works: missing days are filled in on a straight
   line between weigh-ins, then smoothed with factor 0.1. Our engine also uses 0.1, but per
   record, not per day. This is a ready-made candidate and a test case for M6.
4. Targets are stored as they were on the day; the expenditure history is recalculated later.
   Our app should keep both as well.
5. This export has no food-by-food log, only day totals.

## Screens and flows

### Weight trend settings (IMG_5312)

One choice of two algorithms, each with a one-line description. V2, marked experimental, may
revise past days when new weigh-ins arrive and lags less. V1 is described as using past
weigh-ins only. V1 was selected.

### Expenditure settings (IMG_5313 to 5320)

- **Initial estimate:** method (equation times activity, or own kcal value); the date the
  calculation starts, with a reset to default; BMR equation (MacroFactor's own from 2024, or
  Cunningham 1980) with five answers that feed it: activity, exercise sessions a week,
  athletic pursuits, past highest weight, recent weight change.
- **Calculation:** dynamic (recommended) or static, a fixed kcal value that pauses updates.
  Three algorithm versions, V1 to V3, stay selectable; V3 was selected.
- **Modifiers**, both off: use step trends to update faster when steps add confidence; shift
  expenditure in advance when the goal changes.

### Strategy settings (IMG_5321 to 5324)

- Check-in day: any weekday.
- Fast check-in: skips all optional steps.
- Check-in steps, in order: introduction, partial logging, weigh-in, fasting, logging break,
  program update. The first and last are fixed; the four between have a switch each.

### Export (IMG_5325 to 5329)

- **Quick:** 7, 14 or 30 days, this month or last month, with one sentence on what is included.
  There is no "everything" choice here.
- **Granular:** tick boxes in groups, each with "select all": metrics, library, other, and a
  fourth group cut off at the edge (its heading looks like "Logs"). The button stays grey until
  something is ticked. No time frame is visible in the part photographed.

### Weekly check-in (IMG_5331 to 5340)

1. Start page: numbered steps, the current one explained, "skip" for an optional step.
2. Weigh-in: three weeks of day circles, time since the last weigh-in, why it matters. Then yes
   or no, then a ruler with 0.1 kg steps, with record or skip.
3. Step done: a tip, and a box to stop showing this step, with where to turn it back on.
4. Back on the start page, step 1 is ticked.
5. Program update: a short loading animation, then the week with energy and macros per day,
   "what changed" (energy, protein, fat, carbs: up, down or the same, and by how much), and
   "what's next". Two answers: accept, or decline and silence.
6. The Strategy tab shows the days to the next check-in, and the badge on the tab is gone.

Only two steps appeared, although partial logging was also switched on. So a step is
probably shown only when it has something to ask (**guess**).

What the user does not see: the expenditure behind the change, how much data it rests on, or
why protein moved. Most likely it was the new weight (see "Targets" below).

## The export workbook

18 sheets, one header row each, no formulas and no merged cells.

| Sheet | One row per | Fields |
| --- | --- | --- |
| Calories & Macros | logged day | date, kcal, fat, carbs, protein |
| Micronutrients | logged day | date and 51 nutrients, unit in the header |
| Scale Weight | weigh-in | date, kg, body fat % |
| Body Metrics | measured day | date, 18 tape sites, visual body-fat estimate |
| Weight Trend | every calendar day | date, kg with 2 decimals |
| Expenditure | every calendar day | date, kcal |
| Steps | day with steps | date, steps; starts before the first weigh-in |
| Recipes | recipe | name, total weight, servings, ingredients in one text cell, times, description, link, nutrients |
| Custom Foods | food | name, serving size, quantity and weight, nutrients |
| Favorites | food | same columns; empty here |
| History | food | name only |
| Fasting, Partial Logging | day reviewed | date, yes or no |
| Micronutrient Goals | change | per nutrient: goal type, floor, target, ceiling; empty here |
| Food Log Notes | note | date, exercise name, note; empty here |
| User Profile | – | one row with name, e-mail, birthday, sex, height and the start-up answers |
| Nutrition Program Settings | update × weekday | update date, weekday, kcal, macros, expenditure used, daily average, weight used, calculation mode |
| Weight Goals | goal | type, status, start and end date, goal weight, rate in % a week, start, checkpoint and end weights, first estimate in days |

Traps for anyone reading the file (**seen**):

- **Two date formats:** Excel serial numbers in the metric sheets, Czech text dates
  ("day. month. year") in the settings, goals, fasting and partial-logging sheets.
- **No food-level log.** The quick export says it includes one, and the cut-off group may be it.
  Meals cannot be rebuilt from this file.
- **Custom foods without values:** 10 of 13 have only a name.
- **Recipes also appear as custom foods**, rounded, so an import would create duplicates.
- **Empty is not zero:** a nutrient nobody entered is an empty cell, but day totals simply add
  what exists, so micronutrient totals can be too low. One of the 51 columns is empty throughout.
- **Trend and expenditure run to the export day** even with no data behind them, and nothing
  marks the filled days.
- **The profile sheet holds identity data.** The file must never go into a repo.

## What the numbers show (worked out)

**Weight trend V1.** Fill missing days on a straight line between two weigh-ins, then
`trend = trend + 0.1 × (weight − trend)` for each calendar day, starting at the first weight. I
tested factors from 0.05 to 0.59: with 0.1 every day up to the last weigh-in matches the
export to its rounding (largest difference 0.005 kg). Carrying the last weight forward instead of filling in misses
by up to 1.5 kg even at its best factor. After the last weigh-in the same formula runs on with that
weight held, so the trend drifts to it and stays; this part matches to rounding too.
So V1 does use a later weigh-in for the days in a gap, despite its description.

**Expenditure.** The daily value moves only during, and up to about five days after, runs of
logged food; otherwise it stays flat. With no food logged it stayed the same to the last day,
through a gap of well over a year. Moves were small, at most 7 kcal a day.

**History is recalculated.** The expenditure stored with each program update differs from the
daily sheet for the same date, by a lot in the first weeks and by a few kcal later. The daily
sheet is therefore a later calculation; the program sheet keeps what was used at the time.
Why the first weeks differ so much is not known (a changed setting or a newer algorithm).

**Targets.** Energy = expenditure plus the goal's rate times body weight, at about 7,700 kcal per kg
(7,550 to 7,770; the exported rate is rounded). Fat is 30 % of energy, carbs are the rest. Protein was a steady
g/kg value, and a slightly higher one in the last update; why it changed is not known. Protein follows
the latest **scale** weight more closely than the trend, so one odd weigh-in shifts it.

**Partial-logging flags** come, apart from one first day, in runs of seven days just before a
check-in: the question is asked about the past week. Not every check-in left such a run, so of the
26 days with intake 7 are marked partial, 5 complete, and **14 have no mark at all**.

## Adopt, adapt, skip

| Feature | Verdict | Why, and what we have |
| --- | --- | --- |
| Check-in as short steps with an accept button | **adopt**, M6 | Targets change on a known day, with consent. We change them daily and silently. Answers open decision 11 in the roadmap towards weekly, if Kuba agrees |
| "What changed", one sentence per target | **adopt**, M6 | Clear without a chart. Add the reason: new weight, new TDEE, or new goal |
| Decline an update | **adapt** | Keep "not this week"; do not silence it for good. Record the choice |
| Steps shown only when needed | **adopt**, M6 | Ask about incomplete days or a missing weight only if there are any. Never a fixed questionnaire |
| Weekly question on incomplete days | **adapt**, M6 item 4 | We mark a day at a time on the food screen (`DayStatus`). A weekly list of suspicious days catches what was missed |
| New targets after a long gap | **do the opposite** | Hold the targets and say what is missing. We already show coverage over 28 days (`QualityPanel`); the check-in needs it too |
| Trend over calendar days with filled gaps | **adapt**, `ewma-v1` | Fixes our "records, not days" flaw. Limit the length of a filled gap, mark filled days, keep them out of confidence |
| Trend that revises past days (V2) | **later**, open decision 12 | Less lag, but history moves. V1 does it in gaps already. Test in the M6 backtest |
| Several algorithm versions, user can pick | **adapt** | Matches rules 4 and 5 (versions side by side). For Kuba a comparison view is better than a choice with advertising text |
| Snapshot of targets, TDEE and weight per update | **adopt**, M6 | Shows what was advised then. Needs a small table; Kuba must approve the storage change (rule 9) |
| Goals as a list with start, end, status and rate | **adopt**, with body goals | We store only one kcal offset. Rate in % a week fits open decision 16 |
| Protein from the latest scale weight | **skip** | We use the trend weight, which is steadier |
| Fixed (static) expenditure | **adapt**, small | Useful when ill or travelling. Show it as `assumed` |
| Own starting value and start date | **adapt**, small | We have `baselineCals`, which only fills missing intake. A start date would leave old, poor data out |
| BMR equation and activity questions | **skip** | Kuba has data; the estimate should come from it. Only useful for friends later (decision 37) |
| Step-informed updates | **skip for now** | The roadmap keeps wearable calories out of the TDEE. Step trends could be tested in the backtest after M3h |
| Shift expenditure before a goal change | **skip** | A forecast; no source for it in our register was checked here |
| Weigh-in on a ruler | **skip** | Slow to set exactly; a number field is better |
| "Don't show again" with where to undo it | **adopt** | Good for every tip and optional step |
| Badge on the tab when a check-in waits | **adopt**, M5 or M6 | Quiet, no notification needed |
| Export by ticking groups | **adapt**, analysis export (D35) | One tap for everything, plus groups. Say in one sentence what is inside |
| Name, e-mail and birthday in the export | **skip** | Ours should carry no identity data |
| Loading animation in the update | **skip** | It delays a calculation that is instant for us |
| Fasting and logging-break steps | **skip** | Off for Kuba; a break can be an annotation (M3h) |

**Import of this file.** Two parts, with different value:

- **Weight: clean, but not the main source** (61 weigh-ins, `measured`). Kuba checked on 2026-12-23:
  they were typed into MacroFactor, and Apple Health holds many more weigh-ins. So the weight history should
  come from the M3h Apple Health import. After it, compare the dates: only if some of these 61 days
  are missing there is a small one-time import worth it, never over a value already there.
  Not checked: whether the 61 are also in Apple Health.
- **Intake: not worth it.** 26 days, 7 marked partial and 14 unmarked, some of those clearly too low
  to be full days. Only the 5 marked complete could count without checking each day by hand.
- Trend and expenditure are never imported as data; they are a private test case for `ewma-v1`.

## Data fields worth having

- `CheckIn`: date, steps shown, answers, accepted or declined, algorithm version.
- `TargetSnapshot`: from date, kcal, macros, TDEE used, weight used, goal, reasons for the change.
- `Goal`: type, start, end, status, goal weight, rate in % a week, start trend weight.
- `trendFilled` per day: whether the weight was measured or filled in.
- `intakeComplete` per day: already in our food day as `status`.

These are proposals for the M6 plan, not decisions.

## UI patterns

- A settings row shows its current value under the name, so most visits need no tap.
- Choices open in a sheet from the bottom. Simple choices have no save button; a typed value has.
- Each option has its own one- or two-line explanation next to it.
- Settings are grouped by the question they answer: start value, calculation, modifiers.
- One black main button at the bottom, a grey one above it for the way out.
- A progress bar on top inside each check-in step.
- The same week chart in the update and on the Strategy tab, so it needs learning once.
- To avoid: Czech month names in an English sentence, and praise instead of information
  in the algorithm descriptions.

## Five best screens

1. IMG_5339: what changed, one sentence per target, and what comes next.
2. IMG_5338: the new week with accept and decline.
3. IMG_5331: check-in as numbered steps with a skip.
4. IMG_5322: which check-in steps may appear.
5. IMG_5319: dynamic or fixed expenditure, explained in place.

## Questions for Kuba (for S19)

1. Weekly check-in with accept, or daily targets as now? (Roadmap decision 11.)
2. Is it fine that trend values inside a gap change when the next weigh-in arrives? (Decision 12.)
3. Answered 2026-12-23: the weigh-ins were typed by hand, and Apple Health has many more. Weight history
   comes from M3h; nothing to decide until then.
4. Is the food-by-food log from MacroFactor worth a second export, or can it be left behind?

## Compared with the old note

Old notes: `screens/macrofactor.md` and `data-exports.md` on branch `claude/screens-digest`.

**Added from the old note** (checked in the source):

- The workbook is a ZIP of XML, so a browser can read it without a new dependency (rule 10). Checked:
  I read it here with a standard unzip and XML parser only.
- If past trend values may be revised, the TDEE of a day must keep the value it used then. This fits
  the recalculated history found above.
- Goal history could go with the timeline notes in M3h, as an alternative to M6.

**Where this note differs:**

- The old note says Kuba stopped logging. Not shown: Apple Health was not connected.
- It counts 17 body sites; the sheet has 18, plus the visual body-fat estimate.
- It proposes importing intake days, leaving out those marked partial. The marks cover only 12 of the
  26 days, so that rule would let incomplete days into the TDEE.
- It calls the check-in switches not needed for one user. I agree for the settings page, but steps
  should still appear only when needed.
- New here: the trend formula, the recalculated expenditure history, how targets are built, and
  the missing food-by-food log.

Its points on other screens (IMG_5199 to 5311) belong to parts S3 to S5 and were not checked here.

## All pictures

- IMG_5312: weight trend, choice of V1 or V2
- IMG_5313: expenditure settings, top: initial estimate and calculation
- IMG_5314: expenditure settings, bottom: two modifiers, both off
- IMG_5315: sheet: estimation method, default or own value
- IMG_5316: sheet: calculation start date, calendar with reset
- IMG_5317: BMR equation, top: two equations
- IMG_5318: BMR equation, bottom: five answers that feed it
- IMG_5319: sheet: calculation mode, dynamic or static
- IMG_5320: sheet: algorithm V3, V2 or V1
- IMG_5321: strategy settings, top: check-in day, fast check-in, first steps
- IMG_5322: strategy settings, bottom: full list of check-in steps
- IMG_5323: sheet: check-in weekday
- IMG_5324: sheet: fast check-in on or off
- IMG_5325: quick export with a time frame and what is included
- IMG_5326: sheet: export time frame, five choices
- IMG_5327: granular export: metrics
- IMG_5328: granular export: library, start of other
- IMG_5329: granular export: other, next group cut off
- IMG_5330: does not exist (gap in the numbering)
- IMG_5331: check-in start, step 1 of 2
- IMG_5332: weigh-in: calendar and time since the last one
- IMG_5333: weigh-in: enter today's weight, yes or no
- IMG_5334: weigh-in: ruler, record or skip
- IMG_5335: weigh-in done: tip and "don't show again"
- IMG_5336: check-in start, step 1 ticked, step 2 explained
- IMG_5337: program update loading
- IMG_5338: program update: new week, first changes
- IMG_5339: program update: all changes and what's next
- IMG_5340: strategy tab after accepting, days to the next check-in
