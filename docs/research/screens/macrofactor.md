# MacroFactor: what Kuba's screenshots show

Date: 2026-12-22. 138 screenshots of Kuba's own MacroFactor app
(IMG_5199–5340). Adds to `macrofactor.md` (their method and articles) and
`ui-patterns.md` §6 (four earlier screenshots). Described in our own words
(D25); no images, no personal values.

## Screens

| Area | Screens |
| --- | --- |
| Welcome pages, Apple Health permission | 5199–5207 |
| Dashboard: three swipeable cards on top, then cards by section; customising | 5208–5220 |
| Nutrition data manager (day totals by hand) | 5221–5222 |
| Expenditure, weight trend, scale weight, energy balance, goal progress | 5223–5244, 5264 |
| Habits (weigh-in and food logging calendars), macros, all nutrients | 5245–5263 |
| Food log by hour, add food (scan, search, AI, quick add, library, describe) | 5265–5279 |
| Shortcuts sheet behind "+" | 5280 |
| Recipes: from scratch, from a link, with AI | 5281–5282, 5291–5301 |
| Food detail | 5283–5290 |
| Strategy: program, goal, goal history, editing both | 5302–5311 |
| Settings: trend and expenditure algorithm, BMR, check-in | 5312–5324 |
| Data export | 5325–5329 |
| Weekly check-in, start to end | 5331–5340 |

## The most useful finding: what happens when the data stops

Kuba stopped logging, and the app shows what its method does with that. It is
the case our app will meet too:

| Screen | What it shows without recent data | Ours |
| --- | --- | --- |
| Expenditure (5223–5225) | The last value as a flat line, each day marked **Holding**, hollow square points, a sentence why | **Adopt** the state, a different point shape, and the reason. Add the date of the last real update and a range that grows with time |
| Weight trend (5228) | A solid flat line for more than a year after the last weigh-in, drawn like measured data | **Avoid.** End the line at the last weigh-in, or draw it dashed |
| Weight changes (5229) | "Increase" next to 0.0 kg | **Avoid.** No direction word below the rounding step |
| Energy surplus, 30-day projection (5230) | 0 kcal and an unchanged weight, given as results | **Avoid.** Missing input gives "not enough data", never 0 (rule 3) |
| Energy balance (5236) | "Balance" for the last 3 to 90 days, with no food logged at all | **Avoid**, as above |
| Check-in (5338–5339) | A new target after one weigh-in, a few kcal from the old one | A check-in without enough data keeps the target and says so |

**Correction to check before M6.** The expenditure screen says updating needs
at least **3** days of food and 1 weigh-in in 7 days (5224). Their help article,
read on 2026-12-18, says **4** of 7 for V3, and `macrofactor.md` E3 and roadmap
M6 item 2 lean on it. The two sources disagree. Our threshold is our own
convention either way; the backtest harness should compare 3, 4 and 5 days.

## Take

| What it does | Take | Where |
| --- | --- | --- |
| **One layout for every metric**: average and difference for the period, chart, range chips (1W to All), day/week/month switch, legend, changes over 3/7/14/30/90 days, sources, list of entries by month | **Adopt as one component** for weight, waist and other sites, TDEE, intake, sleep. The strongest UI idea in this set: every chart works the same way | M5; useful already in M3g commit 8 |
| **Source icon on every entry** (typed or from Apple Health) and a pencil | **Adopt.** Our `source` and `quality` made visible | M3g 8, M3h |
| "Data sources" block under a chart, with a link to edit the data | Adopt | M5 |
| Year grid of logged days per habit, all years under each other | Adopt for the logging calendar, without the streak | M5 |
| "Expand" button that zooms the value axis to the data | Adopt, with the axis range written out | M5 |
| Nutrient bar with a tick for the target and a shaded zone from floor to ceiling | **Adopt** for protein: a range fits a zone better than one line | M5 |
| Goal progress as a monthly waterfall of steps towards and away from the goal | Adapt: a clear month-by-month view, trend weight only | M6 |
| ETA called **"optimistic"**, tied to the planned rate | Adopt the wording idea; ours stays a date range, `assumed` | M6 |
| **Goal history** with start, end, and result | **Adopt.** Also answers the gap in the M3g plan (§5): past goal settings are not kept | M3h |
| Check-in in steps: weigh in, confirm incomplete days, new targets, **"what changed"** in four lines, accept or decline | **Adopt** for the weekly review; targets change only when accepted, if Kuba picks weekly updates (open decision) | M5, M6 |
| Modules of the check-in can be switched off | Not needed for one user | — |
| Day totals by hand, with "is this day incomplete?" | Quick add and the day status cover it; check the words | done, M3d |
| Add-food sheet keeps time, day total and the plate of picked foods on top while the source tabs change; log all at once | **Adopt** if we do not have it: several foods, one save | M3d follow-up |
| Amount keyboard with unit chips above it and the kcal updating live; `/` for fractions | Adopt the chips; check against our `AmountPicker` | M3d follow-up |
| Food detail: share of the day's targets for this amount | Adopt for kcal and protein only | later |
| Recipe: "weight after preparation" next to the weight of the ingredients | Have it (cooked yield) | done, M3d |
| Recipe link import: ingredients appear one by one while each is matched; a guessed match has its own mark | **Adopt the mark**: a matched food is a guess until Kuba confirms it (`assumed`) | recipe import |
| Icons per food | Skip; cost without use | — |
| Algorithm versions as a setting, the new trend marked experimental | Matches our side-by-side versions (rule 4). A small "compare with v0" switch would do | M6 |
| Trend V2 "can revise past weigh-ins" to cut lag | Idea for the retrospective chart only; the TDEE of that day must keep the value it used | M6 |
| Export by parts (metrics, library, settings) with a time range | Ours exports everything; enough | — |

## Skip

- About 45 nutrients with a bar each. Our foods do not carry them, and zeros
  would look like intake.
- Streaks; AI photo and text logging (needs an outside service, D2; the local
  model spike in D35 is a separate question).
- Customising the dashboard (already decided).
- A calorie floor of 800 kcal as a choice, and the animated "reviewing
  metabolic history" wait.

## Best five screens to look at again

5228 with 5230 (what not to do), 5223 (holding), 5339 (what changed), 5246 (year grid),
5283 (amount keyboard).
