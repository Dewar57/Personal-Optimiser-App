# M5 — Timeline and Today view

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

**From the design (2026-12-25, `plans/2026-12-25-ui-design.md`):** a simple Today already exists after design step 1. This milestone adds
*What to do*, the day on one clock, the weekly review and the two columns (design step 7). What the design changes below:

- `t-4` and the quick-actions "+": replaced by a "+" on every meal and card, no global one.
- `t-5`: the month marks each day with the small pyramid (sleep, food, training, body from the bottom up).
- `t-8`: comes earlier, with the metric page, before M3h.
- `t-10`: the training load has its home on Train and comes with M3e; Today shows one line.

**Layout on the iPad and the notebook** (Kuba, 2026-12-25): one adapting layout,
never a phone build and a desktop build. The content cap (`#root`, 50 rem,
centred) is already in; this milestone adds the wide-screen part, because the
24h timeline and the weekly review are what need the width:

- Two columns only where a page is already a list and a detail: history and the
  workout, the food day and the amount screen, a measurement chart and its
  table. Everything else stays one column at every width.
- Container queries on those pages, not media queries on the app, so one
  component tree and one set of tests serve both.
- The 44 px touch targets stay at every width (they cost nothing with a mouse
  and matter on the iPad), and the tap budget is still measured on the phone.
- Not planned: phone-only navigation, a separate route tree, or a desktop-only
  screen.

As in the spec, plus:

- **Recommendation fields to weigh when M5 is planned** (from the external
  review, 2026-12-20; ideas for the M5 plan, not decisions): why it matters
  today, evidence level, personal confidence, the data it rests on, effort
  for the user, expiry, and how conflicting goals are handled (for example
  a deficit against recovery from a hard week).

- **Morning summary card:** last night's sleep vs the 7 h line, timing vs usual, caffeine residual at bedtime, and (after 1.1 import) HRV and sleeping HR vs baseline. Facts only, each with quality and confidence. RS
- **Sleep ledger:** nightly sleep minus a stated need, value `assumed`. **[decision: 7 h line, own mean, or set by Kuba]** RS
- **"Why" panel and evidence badge** on every top-3 action: key point, level, sources, what is unknown. SBS
- **TDEE provenance badge:** "from equation" → "from your data (n days)". SBS
- **Adherence-neutral targets:** neutral colours on both sides of the target, no payback for past weeks. MF
- **Chart polish:** pale raw dots with a strong trend line, day / week / month toggle, fixed nutrient colours in `chartTheme.ts`, glossary links. MF
- **Quick-actions "+"** (weight, food, workout, caffeine). MF
- **Logging calendar:** a month view with one mark per kind of log on each day (food, workout, weight), as Kuba asked on 2026-12-19; facts, no streaks (agreed). MF, HC
- **Sleep on the timeline,** stages (after import) behind an "estimated" label. RS
- **Weekly review across all areas** (D35, gap-ideas plan §10): one row per
  area with its data coverage, the top-3 actions, a note; no overall score.
- **Dieting while training hard** (D35, §6): a descriptive flag inside
  "conflicting goals", after the evidence track; no energy availability number.
- **Trip mode on the timeline** (D35, §14): body clock against local time.
- **Protein per meal** (D35, §13): a fact in the day view after M3d, with the
  register's evidence level, no per-meal target.

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `t-1` Today cards: name, age of the last value, one value, small chart, arrow to the metric page (h-5). An old value looks old; "as at 17:00" on a day still running. A small fixed set first, choosing and ordering later
- `t-2` Morning card in sentences: "6 h 50 min, your 7-day average is 7 h 05 min", in blocks for the night, on waking and yesterday. The baseline is a median or trimmed mean with its number of days, days left out named; computed once, with its time. No verdict word
- `t-3` "More data needed" everywhere an engine cannot answer yet: what is missing and how many days are left
- `t-4` Quick-actions "+": few big entries chosen by Kuba, the best guess for the time of day nearest the thumb
- `t-5` Logging calendar with the workout's name on the day and a grid per year for gaps; a week strip marked *logged / incomplete / nothing*
- `t-6` The week as a grid (7 days × kcal, protein, fat, carbohydrate) with logged or remaining; energy written as a sum, eaten − burned = difference; macros per day as bars. This also answers "why did the scale move"
- `t-7` Nutrient bars with a tick for the target and a shaded zone for a range
- `t-8` A "how is this computed" sheet for TDEE, targets, e1RM and load: formula, inputs, link to edit them, evidence level, range. Short help next to the setting it explains; tips can be hidden, with where to turn them back on
- `t-9` Weekly review: "before → now" in neutral colour, a 7-day over a 28-day line, averages per weekday, time and load by sport
- `t-10` Training load, 7 days against 28: both numbers, per sport plus a sum labelled a convention (Kuba, 2026-12-24), from a minimum number of sessions, days left until it can be shown; no verdict word
- `t-11` Sleep ledger in hours against the stated need, with the number of nights

**From Kuba's books (chosen by Kuba 2026-12-25; `b-` codes: `roadmap/later.md`, *From the books*):**

- `b-39` Weight, waist and strength over a month, side by side, next to the goal
- `b-40`, `b-41`, `b-43` Hard training, short sleep and a deficit shown together as facts (after the sleep studies are read); one change at a time; steps against Kuba's own usual level
- `b-42` A target is a band, for example ±10 % for energy and protein (a convention); no text asks to make up for yesterday
- `b-65` An easier session offered after poor sleep, and rest when unwell. It names the facts behind it, uses no readiness score (rule 6), and Kuba decides. Evidence `unknown` until a source is read
- `b-66` A walk or a light session suggested between hard days, without a claim that it speeds recovery. Evidence `unknown`
