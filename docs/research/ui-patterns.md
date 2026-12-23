# UI and interaction patterns worth adopting

Date: 2026-12-17. Distilled from the *UI & interaction* sections of the app
files in this folder and `macrofactor.md` Part 7. Described in our own
words; no screenshots, layouts or branding are copied (D25). Each pattern
names where it was seen and the honest twist our rules require.

## 1. Speed of entry is the product

| Pattern | Seen in | Our version |
| --- | --- | --- |
| Prefill from last time, edit only what changed | Hevy, Strong, all loggers | Done in M3c (≤ 3 taps per set). Same rule for food: "repeat last breakfast" is one tap. |
| Measured tap budget as an acceptance test | MacroFactor (food logging speed index), our M3c plan | M3d gets four scripted tasks with a tap budget: search a food with a non-default amount, re-log a known food, barcode, quick-add. |
| Recents and favourites per meal / time of day | MyFitnessPal, MacroFactor, Kalorické Tabulky | Recents ordered by time of day; search ignores háčky and čárky. |
| Copy meal, copy day | MyFitnessPal, MacroFactor | Free core features (paywalled elsewhere). |
| Central "+" with the four most common actions | MacroFactor | Log weight, add food, start workout, add caffeine; on Today (M5). |
| Timers that survive a locked screen | complaint in Thenx, Hevy | Absolute start time stored in the draft (rest timer already works this way); same for hold timers. |

## 2. Show the trend, demote the noise

| Pattern | Seen in | Our version |
| --- | --- | --- |
| Raw weigh-ins as pale dots, trend as the one strong line | MacroFactor | Plus the TDEE band as a light area and a "show as table" twin. |
| Day / week / month aggregation toggle | MacroFactor, Hevy | On Energy and volume charts. |
| Metric chips that re-plot one chart | Hevy exercise detail | e1RM range, heaviest load, best set volume, session volume, total reps; e1RM keeps its range band and hollow low-confidence points. No other app found shows an e1RM range. |
| Body map shaded by load | Hevy, JeFit, Caliber | Shade = hard sets this week (direct 1, indirect 0.5), number on tap. Never "recovery %" or "ready" colours. |
| Calendar of nights in / out of usual range | Apple Vitals, Livity | Per metric, from own baseline; a note only when two or more metrics are out of range on the same night, with logged flags (alcohol, sick, travel) shown as context. |
| Grade pyramid | TopLogger, Redpoint | Only if a climbing logbook is approved. |

## 3. Honest numbers (where we differ from the market)

Almost every app in the review sells a composite score (readiness,
recovery %, strain, energy bank, strength score, rank, health score). None
publishes a validation. Our rules (AGENTS 2, 6, 7) turn each into a plain
statement relative to the user's own baseline:

| Market pattern | Our pattern |
| --- | --- |
| "Recovery 73 %" | "Overnight HRV 7-day mean 14 % below your 28-day baseline; out of usual range 3 of 7 nights" |
| Sleep score 0–100 | Duration vs 7 h line, onset and wake vs usual, stages labelled `estimated` |
| Strength score / rank | "Bench e1RM +4 % (range +1 to +7 %) vs 8 weeks ago" |
| Red "over target" | Neutral colours both sides of target (MacroFactor's adherence-neutral approach); targets never pay back past weeks |
| Goal ETA as one date | A date range labelled `assumed` |
| Food "health score", additive danger ratings | Facts: ingredients, allergens, nutrients per 100 g, with the source |

Supporting UI for this:
- **Evidence badge + "why" panel** on every recommendation: key point,
  evidence level, sources, what we do not know. Order borrowed from SBS
  research reviews.
- **Provenance badge on TDEE**: "from equation" → "from your data (n days)".
- **Data-quality markers** on points and totals (measured / estimated /
  assumed); a food log day total inherits its weakest entry.
- **Glossary** reachable from each card ("trend weight", "range",
  "confidence"); MacroFactor's most common newcomer complaint is jargon.

## 4. Rewards without noise

| Pattern | Seen in | Our version |
| --- | --- | --- |
| Headline PR banner at set completion, quieter set records | Hevy | Two tiers: e1RM / heaviest / best volume get the banner; "best load for N reps" stays a quiet tag. |
| Workout finish summary | Hevy, Strong | Duration, sets, volume per muscle, records, session RPE prompt (feeds sRPE load). |
| Monthly summary | Hevy Dashboard, Hevy (Pro) | Sessions, hard sets per muscle, records, e1RM changes; free. |
| Streaks, badges, leaderboards | Hevy, Liftoff, Freeletics | Not built (single user, no social; streaks pressure logging and bias missing data). |

## 5. Navigation and layout

- Bottom tab bar with few tabs; deep views by hash route (ours already).
- Dark and light themes; one fixed colour per nutrient and per pillar,
  defined once in `chartTheme.ts` and reused in log, targets and charts.
- Dashboard customisation (MacroFactor) is not needed for one user; a
  well-chosen fixed order on Today is enough.
- Onboarding stays short: profile, seed library, optional imports (Trenda
  CSV, Hevy CSV, later Apple Health XML). Long quizzes before value
  (Liftoff) are a common complaint.

## 6. From Kuba's screenshots (2026-12-18)

Kuba shared four screenshots in chat: the Hevy workout logger (dark), a
MacroFactor dashboard feature graphic, MacroFactor Workouts (programme
builder and "Set Levels" body map) and three MacroFactor screens
(Dashboard, Strategy, Energy balance). Notes in our own words; the images
are not stored in the repo.

### Hevy logger

| What it does | Ours today (M3c) | Take |
| --- | --- | --- |
| Per-set **PREVIOUS** column in grey ("load × reps" from the last session) next to the editable load and reps fields | One "Last (date): …" line per exercise; rows are prefilled | Add a per-row previous value. With prefill alone you can't see what changed from last time. |
| Completed row turns green; the ✓ button is the biggest target on the row | ✓ per row | Keep; check contrast and target size. |
| A medal replaces the set number on a set that beat a record | "record" tag | Use as the quiet set-record marker (PR tiers, M3e). |
| Sticky summary under the header: running duration, volume, sets, and a small front/back figure of muscles worked so far | Duration and sets on finish | Live summary row; the mini figure can reuse the M3e body map. |
| Rest timer line per exercise, clock button in the header, prominent Finish | Same idea | Done. |
| Watch strip with heart rate and kcal during lifting | none | Not built: watch apps are out of scope, and smartwatch kcal during resistance exercise disagree with lab measurement (yun-2026, `literature/study-triage.md`). |

### MacroFactor dashboard and energy screens

- **Expenditure chart with a shaded band** around the trend line, a header
  with the period's daily average and the change vs the previous period,
  range chips (1W … All) and a day / week / month averaging switch. Their
  help centre calls the band the "flux range": how much the estimate is
  moving, not an error or confidence range. For our TDEE chart (M5/M6) the
  band must be our uncertainty range, and the legend says so, so the two
  are not confused.
- **Energy balance** as daily intake bars with a dotted expenditure line
  and the sum written out: intake − expenditure = difference. Clear and
  honest; we add the range to the expenditure term and mark unlogged days
  as gaps, never zero.
- **Nutrition & targets**: seven small vertical bars per nutrient (kcal,
  protein, fat, carbs; one fixed colour each) with today's consumed vs
  target, and a consumed / remaining toggle. Fits the M3d daily totals and
  the fixed nutrient colours in §5.
- **Habit cards**: 30-day dot grids for weigh-ins and food logging. For us
  this is a **data-completeness calendar** (logged / missing per day), not
  a streak; it makes rule 3 visible.
- **Macro split per day** as one stacked bar (protein / fat / carbs %).
- **Tape measurements** table with change since the previous entry; our
  waist field could use the same.
- **Food search always one tap away**: a search field with a barcode
  button sits above the tab bar on the dashboard. Matches the "+"
  quick-actions idea (M5).
- **Strategy screen**: a countdown ring to the next weekly check-in with
  "check in early", "new goal" and "edit goal" chips; the week's plan as
  stacked daily blocks (kcal, P, F, C). Relevant only if Kuba picks weekly
  target updates (open decision 11).
- **Customisable sections** (toggle and reorder). Not needed for one user.

### MacroFactor Workouts

- **Programme builder**: day sequence as tabs (Workout A, Rest, Workout B
  …); an equipment profile per gym; **target-muscle cards** showing how
  many exercises and sets each muscle gets; exercises with muscle tags;
  for each exercise, **week columns** whose set rows show the rep range and
  a coloured **RIR target badge** that changes from week to week. This is
  the clearest reference found for the 1.1 planner: planned RIR per set per
  week, with per-muscle set counts computed live by `strength-volume-v1`.
- **"Set Levels" body map**: front/back figure shaded by **average weekly
  sets over a chosen window** (e.g. 1 month), with a per-muscle bar list
  underneath. This is the body-map design Kuba approved for M3e, with our
  rule: shade by hard sets (direct 1, indirect 0.5), number on tap, the
  ≥ 10 sets/week reference as a line in the list (not a target), no
  recovery colours.

### Kuba's screenshots (2026-12-23)

All app screenshots are digested in `screens/README.md`. The patterns to reuse most: one page
layout for every metric, a held value that says since when, "more data needed" with what is
missing, and one line per set in the logger.

## 7. What a PWA cannot do (do not plan for it)

Watch apps and complications, iOS home-screen widgets, smart alarms, Live
Activities, background rest-timer alerts on iOS (notifications are also out
of scope in 1.0), HealthKit live reads. The workaround for Health data is
the XML export import (1.1).
