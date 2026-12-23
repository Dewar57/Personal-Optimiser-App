# MacroFactor 1: start, dashboard, expenditure, weight

Part S3 of DIGEST-PLAN.md. Pictures IMG_5199–5244 (43 files), read one by one at full size.
All 43 pictures read. Numbers 5202, 5214 and 5242 do not exist in the folder.
Personal values seen in the pictures are left out on purpose.

## Screens and flows

### Start (IMG_5199–5207)

- Welcome carousel: one headline, a phone mock-up with left and right arrows, one fixed
  "Continue" button. The mock-up shows the Strategy tab with a big round "Check in" button and
  the running program as seven day columns (kcal pill, then protein, fat, carbs blocks).
- "What you get" page: eight promises (diet plan, AI photo logging, fast logger, coaching from
  own metabolism, nutrient breakdowns, weight trend, photos and measurements, no ads), followed by
  marketing sections with example screens: Expenditure (average, difference), Nutrition Overview,
  Food Logging calendar.
- Apple Health permission sheet (system screen, Czech): 73 data types, read access starts with
  steps, then nutrition. Every switch is off by default; one button selects all.

### Dashboard (IMG_5208–5209)

- Top: a swipeable card with three pages (dots). Below: "Insights & Analytics" tiles, two per row.
  Always visible at the bottom: food search with a barcode button, then five tabs (Dashboard,
  Food Log, round plus, Strategy, More). Strategy carries a "!" badge when something waits.
- Page 1, Weekly Nutrition: grid of 7 days by 4 rows (kcal, P, F, C), today framed, today's
  amount "of target" on the right; switch Consumed / Remaining.
- Page 2, Energy Balance: 30 days, intake bars against a line; switch Expenditure / Targets;
  below it a written sum: nutrition − targets = difference, "N/A" when nothing is logged.
- Tiles show title, period ("Last 7 Days"), small chart, latest value, arrow to the detail.
  The expenditure tile draws a band around the line.
- Page 3, Daily Nutrition: open ring with one big number in the middle, two smaller ones beside it,
  three macro bars under it. The switch Consumed / Remaining swaps the middle and left number
  and turns the bars round (full bar = all still left).
- In Remaining mode on page 1 past days are coloured and future days stay grey.
- Tile sections below: Insights & Analytics (Expenditure, Weight Trend, Energy Balance, Goal
  Progress), Habits (Weigh-In, Food Logging: 30 small squares and "x/7 this week"), Nutrition
  (Macros), Body Metrics (Scale Weight, Visual Body Fat: last 7 *entries*, not days), General
  (Steps). Nutrition and Body Metrics have "See All".
- Empty data is shown in three different ways: "N/A" on the card, "0 kcal surplus" on the Energy
  Balance tile, "---" on Steps. The zero is misleading: nothing was logged.
- The food search bar hides while scrolling down; the tabs stay.

### Customize dashboard (IMG_5216–5218)

- Primary Focus: the top cards as small drawings, each with an on/off switch and arrows to
  change the order.
- Every section can be moved up or down with arrows; tiles inside a section are dragged by a
  handle; one "Add or Remove …" button per section. Changes apply only after "Save".

### Expenditure (IMG_5221–5227)

- Header: Average and Difference for the chosen period, dates below. A round button makes the chart
  taller. Graduation-cap icon opens the help article on the web.
- Chart: line with one mark per day, soft band ("Flux Range") around it, Y axis on the right.
  Period 1W, 1M, 3M, 6M, 1Y, All; separate drop-down for the step (D = day).
- The mark's shape tells the state: round = updated, pale square = "Holding".
- Insights & Data: change over 3, 7, 14, 30 and 90 days, each with a mini line, number and a word
  (No Change). Then number boxes with one sentence of explanation: Current Expenditure and
  Current Strategy ("Holding").
- **Holding rule, as written in the app:** the estimate is frozen when data are thin; an update needs at
  least 3 days of nutrition and 1 day of weight in a 7-day period.
- Weak point: the account had no new food data for many months, yet the band stayed very narrow
  (about 5 kcal either side) and the headline looks as sure as ever. Only the pale squares and the
  word "Holding" further down say that the number is old.
- Data Sources: links to the two inputs (Nutrition Data Manager, Scale Weight), then a history by
  month: value, day, state.
- Nutrition Data Manager: days grouped by month, each with a source icon, kcal, date and pencil; a
  pie icon marks an incomplete day. The plus opens a sheet for a whole day: date, kcal, P, F, C and
  two switches: fasting, day incomplete. Bin icon is grey for a new day.
- Help article: a fixed calculation, no AI: calories in − change in stored energy = calories out,
  where the change comes from trend weight, not from the scale reading.

### Weight trend and scale weight (IMG_5228–5233)

- Same page layout as Expenditure. Raw scale line pale behind, trend line strong in front.
- Without new weigh-ins the trend is drawn on as a flat full line up to today; nothing shows where
  the data ended.
- Weight Changes table (3 to 90 days) says "Increase" next to 0.0 kg in every row: the word comes
  from the unrounded value. The daily history below says "No Change" for the same days.
- Number boxes: Current Weight (smoothed), Weekly Weight Change (over three weeks), Energy Surplus
  per day worked out from that rate, 30-Day Projection at the current rate.
- Scale Weight page: same chart, but the line ends at the last weigh-in. Each entry in the monthly list
  shows its source (MacroFactor or Apple Health icon) and has a pencil; plus adds one.
- The all-time Average differs between the two pages, because the trend page also averages the
  carried-forward days.

### Energy balance (IMG_5234–5239)

- Two tabs: against Expenditure, against Calorie Targets. Bars = intake, dashed line = the other value;
  the line is drawn only where food was logged.
- Headline changes its word: Surplus, Deficit; "--" when the period is empty.
- Table for 3 to 90 days with a word: Balance / At Target; history by day: Surplus or Deficit, Above or
  Below Target, with an up or down triangle.
- Weak points: an empty period reads "0 kcal, Balance" and "At Target"; days marked as
  incomplete still appear here as very large deficits, with no mark (the last two days in the history are
  the two with the pie icon in the Data Manager).

### Goal progress (IMG_5240–5244)

- Two tabs, Scale Weight and Trend Weight. Headline: distance left to the target.
- Waterfall chart: first column = distance at the start, then one step per month, dark = away from the
  goal, light = towards it, grey last column = where it stands now.
- Boxes: Target Weight, Duration in days, "Optimistic ETA" (if the *planned* rate is met and kept, so
  not a forecast from real data; the text says so).
- Months without weigh-ins are left out of the axis without a gap (it jumps from month 2 to month 4).
- The dashboard tile shows a high percentage although the distance has grown since the start.
  The number fits days elapsed ÷ (days elapsed + days left to the ETA), so it seems to be time, not
  weight. My calculation, not stated in the app.

## Features: adopt, adapt or skip

"Our app" = the app repo at commit 677d400 (roadmap, Energy and Food screens, energy engine).

| Feature | Verdict | Why, and where it would go |
| --- | --- | --- |
| "Holding" state for the expenditure estimate, with the rule in plain words | **Adopt** | Biggest gap found. Our `current` TDEE is simply the last record's value; the headline shows no date, and confidence counts records only, so a year-old estimate can still say "moderate". M6 item 2 plans a hold below 4 of 7 logged days (this screen: 3 food days and 1 weigh-in in 7). Our weight-based targets already fall to low confidence when the last weigh-in is old; the TDEE does not. A date and an "old data" line on the headline need no formula change, but come with M6 (Kuba, 2026-12-23). |
| Different mark in the chart for held days | Adopt | Fits our rule that state is not carried by colour alone. With M6. |
| Range band around expenditure | Adapt | We show no range now; M6 item 3 plans one. Ours must get *wider* as data get older; theirs stays narrow. |
| Change table 3, 7, 14, 30, 90 days | Adapt | Compact and useful for weight and TDEE. Take 7, 14, 30 and 90; three days is mostly noise for a trend. "No change" must follow the rounded number, and no data must say "no data". |
| Weekly rate, energy surplus from that rate | Adapt | Our weekly table has change and balance per week. A three-week rate would be steadier; the kcal figure rests on 7700 kcal/kg, so `assumed`. M6. |
| 30-day projection | Adapt | Only as a range and labelled `assumed` (M6 item 7); `goal.ts` already warns that a deficit gives no linear forecast. |
| Goal progress: target weight, distance, ETA | Adapt | Our settings hold a kcal offset, no target weight. The roadmap has goals with a start value and date range, placement open. |
| Waterfall chart by month | Adapt | Shows well which month moved which way. Show empty months as gaps, and label by month, not "Month 2". |
| Progress in percent | Skip | Seems to measure time, not weight, and misleads. |
| Weekly grid 7 days × kcal, P, F, C | Adopt | Best single view of the week here; we have day totals and a weekly table, nothing between. M5. |
| Switch Consumed / Remaining | Adopt | Our day totals show logged and target; what is left must be worked out in the head. Small job in `FoodTotals`. Neutral wording when over the target. |
| Energy balance written as a sum (eaten − burned = difference) | Adopt | Explains itself. Energy tab or M5. |
| Balance page against expenditure and against target | Adapt | One chart with a switch is enough; our intake chart already has TDEE, the target line is missing. |
| Daily ring | Skip | Same numbers as the table, more space. |
| Tile = title, period, mini chart, latest value, arrow | Adopt | Good pattern for M5 Today: overview first, detail on tap. |
| Customise dashboard (order, on/off, tiles) | Skip | `ui-patterns.md` already says it is not needed for one user. |
| Nutrient bar with a target tick and a shaded zone (IMG_5203, welcome tour) | Adopt | A zone from lower to upper limit fits our protein range better than one line. M5. |
| Habit tiles, 30 squares, "x/7 this week" | Adapt | Fits the M5 logging calendar: facts, no streaks (agreed). Detail pages are in S4. |
| Data managers: list by month, source icon, pencil, incomplete mark | Adopt | One place to check and repair weigh-ins and days. Source per row will matter once M3h and the Shortcuts inbox bring in data. |
| Whole-day entry (kcal and macros) with "incomplete" | Adapt | We have day status and quick add; intake was removed from the Log form on purpose, so no second path. |
| Fasting switch | Adapt | Tells a real zero from "not logged". Our v0 engine treats 0 as missing; the spec (§6, point 7) already lists that as a flaw. |
| Visual body fat | Skip | An estimate by eye; tape sites are planned in M3g. |
| Help icon on each chart | Adapt | Ours should open the "basis" text or glossary inside the app, offline. |
| Food search always at the bottom | Adapt | Fast start of the most frequent task; M5 plans a quick "+". |
| Welcome tour, marketing pages, 73 health switches | Skip | One user, no native Health access. |

## Data fields

- Day of nutrition: date, kcal, protein, fat, carbs, fasting yes/no, incomplete yes/no, source.
- Weigh-in: date, kg, source (own app, Apple Health).
- Trend weight: date, kg, change word (day to day).
- Expenditure: date, kcal, range low and high, state (updated / holding).
- Balance: date, kcal against expenditure, kcal against target.
- Goal: start date, start weight, target weight, planned rate, days running, ETA.
- Dashboard: order of cards, sections and tiles, on/off per card.

## UI patterns worth keeping

- Every metric page has the same order: headline numbers with dates, chart, period buttons, legend,
  insights, data sources, history. Learn one, know all.
- Number in a box on the left, one plain sentence of meaning on the right.
- Raw data pale, trend strong; one fixed colour per quantity through the whole app.
- "Data Sources" at the end of a result page: from the number straight to its inputs.
- Button to enlarge the chart in place, without rotating the phone.

## What to do better than MacroFactor

1. Missing data must never read as zero, "Balance" or "At Target".
2. An old estimate must look old: date of the last data and a wider range.
3. A trend line stops, or changes style, where the weigh-ins stop (ours already stops).
4. Words and numbers must agree after rounding.
5. Incomplete days stay out of balance figures everywhere, or are marked there too (ours are out).

## Five best screens

1. IMG_5224: change table, current value and the "Holding" rule in plain words
2. IMG_5210: the week as a grid, 7 days × 4 rows
3. IMG_5228: raw and trend weight in one chart
4. IMG_5230: number boxes with one-sentence explanations, then data sources
5. IMG_5240: waterfall of months towards the goal

## Decided by Kuba

- 2026-12-23: the date and "old data" line on the TDEE headline wait for M6; no separate fix before it.

No open questions from this part.

## Compared with the old note

Old note: `docs/research/screens/macrofactor.md` on branch `claude/screens-digest`. Only the parts on
IMG_5199–5244 were compared; the rest belongs to S4–S6.

- **From the old note, checked in the picture and the repo:** the hold rule has two versions. The app
  says 3 of 7 food days (IMG_5224); our `docs/research/macrofactor.md` has 4 of 7 from their help
  article (read 2026-12-18), and M6 item 2 leans on that. IMG_5227 shows only the top of the article, so the
  pictures cannot settle it. The threshold is our own convention either way; the M6 backtest can compare
  3, 4 and 5 days.
- **From the old note:** use one shared chart page for every metric (weight, tape sites, TDEE, intake, sleep) as
  one component. Agrees with the first UI pattern above. M5, useful already in M3g.
- **From the old note:** the nutrient zone bar and skipping dashboard customisation (both now in the table).
- **Correction to the old note:** the "expand" button does not zoom the value axis. In IMG_5223 and
  IMG_5226 the axis runs over the same values; only the chart gets taller.
- **New here:** incomplete days counted as large deficits, the goal percentage that seems to measure
  time, months missing from the waterfall axis, our own TDEE headline without a date, the week grid, the
  Consumed / Remaining switch, and the picture list.

## All pictures

- IMG_5199: welcome carousel, Strategy mock-up with "Check in"
- IMG_5200: "What you get", first five promises
- IMG_5201: "What you get", last three promises; Expenditure mock-up
- IMG_5203: marketing text; Nutrition Overview mock-up (vitamins against target and range)
- IMG_5204: marketing text; top of the Food Logging mock-up
- IMG_5205: Food Logging calendar mock-up: tracked, fasting, untracked; streak
- IMG_5206: the same calendar scrolled on, closing text
- IMG_5207: Apple Health permission sheet (Czech), 73 data types
- IMG_5208: dashboard, page 1 Weekly Nutrition
- IMG_5209: dashboard, page 2 Energy Balance
- IMG_5210: Weekly Nutrition, Remaining
- IMG_5211: Energy Balance against Targets (same content as IMG_5209)
- IMG_5212: Energy Balance against Expenditure
- IMG_5213: dashboard, page 3 Daily Nutrition, Consumed
- IMG_5215: Daily Nutrition, Remaining
- IMG_5216: Customize Dashboard: top cards, Insights
- IMG_5217: Customize Dashboard: Habits, Nutrition, Body Metrics
- IMG_5218: Customize Dashboard: Body Metrics, General
- IMG_5219: dashboard scrolled: Insights and Habits tiles
- IMG_5220: dashboard scrolled: Nutrition, Body Metrics, General tiles
- IMG_5221: Nutrition Data Manager: days by month, incomplete days marked
- IMG_5222: sheet to add a whole day: kcal, macros, fasting, incomplete
- IMG_5223: Expenditure, 1 week, chart and legend
- IMG_5224: Expenditure: changes table, current value, "Holding" rule
- IMG_5225: Expenditure: data sources, daily history
- IMG_5226: Expenditure, enlarged chart
- IMG_5227: help article on expenditure (web)
- IMG_5228: Weight Trend, all time: scale and trend line
- IMG_5229: Weight Trend: changes table, current weight, weekly change
- IMG_5230: Weight Trend: energy surplus, 30-day projection, data sources
- IMG_5231: Weight Trend: data sources, daily history
- IMG_5232: Scale Weight, all time, line ends at the last entry
- IMG_5233: Scale Weight: entries by month with source icon and pencil
- IMG_5234: Energy Balance against expenditure, empty week
- IMG_5235: Energy Balance against expenditure, all time
- IMG_5236: Energy Balance: table 3 to 90 days, start of the history
- IMG_5237: Energy Balance: daily history, surplus and deficit
- IMG_5238: Energy Balance against calorie targets, all time
- IMG_5239: Energy Balance against targets: table and history
- IMG_5240: Goal Progress by scale weight, waterfall chart
- IMG_5241: Goal Progress by scale weight: target, duration, ETA
- IMG_5243: Goal Progress by trend weight, waterfall chart
- IMG_5244: Goal Progress by trend weight: target, duration, ETA
