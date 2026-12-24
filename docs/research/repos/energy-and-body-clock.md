# Review 5: Train Libre's energy and page design, and Arcascope's circadian

Date: 2026-12-24. Plan: `docs/plans/2026-12-23-repo-search.md`, *Review
sessions*, session 5. Questions D3, E1 and G2. Research only: no app code, no
new dependency, no register entry, no health data in the repo.

| Project | Version read | Licence | What we may take |
| --- | --- | --- | --- |
| [Train Libre](https://github.com/rfivesix/train-libre) (energy, page design) | `876cb77`, 2026-12-21 | [GPL-3.0][t-lic] | Ideas only |
| [circadian](https://github.com/Arcascope/circadian) (Arcascope) | `db6eb08`, 2025-09-12 | [MIT][c-lic] | Code with the notice; the sample data is someone's actigraphy |

**How sure this is.**

- **Read in the code:** Train Libre's estimator, its observation and prior
  steps, the input adapter, the trajectory controller, the phase tracker, the
  scheduler, the service, the weight smoothing, the whole scenario test suite,
  and the widgets named below; circadian's `models.py` (all eight models),
  `sleep.py`, `metrics.py`, `utils.py`, `lights.py`, `readers.py`,
  `phasetools.py`, `synthetic_data.py`, `cli.py` and the test notebooks. Marked
  *(docs)* where a statement comes from their documentation, changelog or
  website instead.
- **Measured:** I counted and summarised circadian's four sample-data files
  myself (rows, time span, light range, how many wake values of each kind).
- **Not run:** no code of either project was executed; no model was integrated.
- *Not checked* at the end lists the gaps. The largest: **nothing here was
  tried against Kuba's own data**, and no claim below is evidence (D26).

## Summary

1. **There is a TDEE backtest after all.** `repo-search.md` says no project
   backtests its TDEE. Train Libre does, in its tests: a synthetic world with a
   known true maintenance and a known true weight, run week by week, with named
   convergence metrics (error half-life, settling week, overshoot, crossings of
   the truth, recovery after an event). It is the template for our M6 item 1.
   Its weakness is that the simulated truth uses the same 7700 kcal/kg identity
   the model assumes, and nothing checks whether the stated range actually
   covers the truth.
2. **Their weekly check-in is the estimator's clock, not a screen.** One
   observation per week, a window anchored to a weekday and frozen for that
   week, and a stored "prior before the update" so a refresh inside the same
   week cannot apply the same days twice. That answers decision 11 and `n-4`
   more cleanly than our plan does.
3. **Our M6 items 2, 3 and `n-1` together describe a Kalman filter.** Hold the
   estimate when data is thin, regress over calendar days, widen the range as
   the data ages: a scalar filter with two constants does all three at once, and
   Train Libre shows it running. Worth considering as the *shape* of
   `ewma-v1` — with the regression as the observation, not as the estimate.
4. **The body-clock models need lux, and we will never have lux.** Forger 1999,
   Jewett/Kronauer 1999, Hannay 2019 and the rest all take one input: light
   intensity per timestep. circadian's own command-line tool feeds *steps times
   a multiplier* as lux. Our D21 choice (a window about 2 h before sleep onset,
   at least ±1.5 h wide) stays right for M4; these models are a reference
   implementation, not an engine for us.
5. **circadian has no caffeine model at all.** No match for caffeine in its
   code, documents or bibliography. D3's caffeine half is answered by nothing
   better than our own single-exponential convention.
6. **Their "how is this computed" sheet loads the repository's own
   documentation file** as the technical section, LaTeX and all. Code and
   explanation cannot drift apart. That is the best single idea for `t-8`.
7. **Their "more data needed" is a type, not a boolean** (loading / empty /
   insufficient / error / ready) with the thresholds in one policy class. But
   the copy almost never says *what* is missing or *how long* is left — which
   is exactly what `t-3` asks for.

### The three ideas that would help most

| # | Idea | Why it helps |
| --- | --- | --- |
| 1 | **The weekly check-in as the estimator's clock:** one observation per due week, a window frozen for that week, and the pre-update prior stored so a repeated refresh is not a second update | Decision 11 and `n-4` in one mechanism. Without it, every refresh inside a week quietly re-applies overlapping data, and a "held" estimate is impossible to define |
| 2 | **Synthetic ground-truth harness with named convergence metrics** | M6 item 1 has no shape yet. Theirs gives it one for free: error half-life, settling week, overshoot, truth crossings, recovery weeks after an illness or a refeed. Add the coverage check they lack and we are ahead of them |
| 3 | **One "how is this computed" sheet whose technical half is the repository's own documentation file** | `t-8` for every metric with one component, and the maths on screen is the maths in `docs/`, by construction |

### Decided by Kuba, 2026-12-24

Step 8 of the search plan carries these into the M3g and M6 plans.

| Decision | Goes into |
| --- | --- |
| **The cadence is weekly** (decision 11): one observation per due week on a fixed check-in weekday, the 14-day window frozen for that week, the pre-update prior stored so a refresh inside the week is not a second update. Targets move once a week | M6, `n-4`; roadmap decision 11 |
| **The estimator's shape is decided by the backtest, not now:** build the harness first, then the regression-with-an-explicit-hold and the filter-whose-observation-is-that-regression behind one interface, and let error, stability and interval coverage choose | M6 items 1–3 |
| **The metric page uses the period pager** — day / week / month with arrows and a tappable date, each period its own page — *plus* `h-5`'s own table, definition, sources and entries by month. The Energy screen's four range buttons give way to it | M3g (measurements), `h-5` |
| **Three shared pieces are built in M3g**, with the measurements page: the "how is this computed" sheet whose technical half loads the matching file in `docs/`; the state of a metric's data as a type (loading, empty, not enough yet, error, ready); and all sufficiency thresholds in one object that returns the reason. The "not enough yet" text must name what is missing and how many days are left | M3g `g-6`, then `t-3` and `t-8` |

### Where our current plan looks wrong or too complicated

| Where | Problem | Proposed change |
| --- | --- | --- |
| M6 items 2, 3 and `n-1` | Three separate mechanisms (hold below 4 of 7 logged days; a 14–28 day regression with a range; a range that grows with the age of the data) that a scalar filter gives as one | Decide in M6 between "regression + hand-written hold" and "filter with the regression as its observation". The filter is less code and less arbitrary, but its range is only honest if the observation noise is right, so it needs the coverage test (idea 6) |
| M6 item 3, spec §6.3 | A 14–28 day window refreshed daily makes consecutive estimates share nearly all their data. Train Libre's own document admits adjacent windows overlap and that it does not model the covariance, so weekly updates are not independent evidence | Either step the window by its own length (7-day window, weekly), or state the dependence in the spec and widen the range for it. A daily-refreshed 28-day window with a narrow range would be the dishonest option |
| `n-4` weekly check-in | Written as a screen flow (steps, accept / not this week) | It is also the estimator's clock. Settle the cadence before the UI (decision 11) |
| M6 item 5, "robust weight update for water spikes" | Train Libre does **not** down-weight a water spike at all: it widens uncertainty for the first two weeks of a new phase and flags a biased residual | Keep our robust update, but measure it: the backtest already has a water-spike scenario shape to copy. Do not assume robustness is needed before the harness says so |
| `n-5` `TargetSnapshot` | Still open after review 1 | Train Libre stores the whole recommendation snapshot (targets, estimate, window summary, quality flags, due-week key, algorithm version) and keeps "generated" apart from "applied". If we want to answer "why was my target that, that week", that is the shape. Decide in M6 |
| Energy screen today | One screen with headline, targets, two charts, weekly table and a quality panel | `h-5`'s metric page is a different thing: date range, chart, table of 7/28-day windows with their day counts, definition, sources, entries by month. Neither Train Libre's detail shell nor our Energy screen is that page yet |

## Train Libre: the energy part

Files: [`bayesian_tdee_estimator.dart`][t-est], [`observation_model.dart`][t-obs],
[`regression_engine.dart`][t-reg], [`estimator_models.dart`][t-models],
[`recommendation_input_adapter.dart`][t-adapter],
[`rate_trajectory_controller.dart`][t-ctrl], [`adaptive_diet_phase.dart`][t-phase],
[`recommendation_scheduler.dart`][t-sched], [`recommendation_service.dart`][t-svc],
[`weight_smoothing_util.dart`][t-ewma]. Document: [`bayesian_tdee_estimator.md`][t-doc].

### What it does well, and why it works

- **One observation a week, on a fixed clock.** The due week starts on the
  active goal's start weekday (Monday if there is no goal). The input window is
  the 14 calendar days ending on the day *before* that weekday, so it does not
  move as the week runs ([scheduler][t-sched]). Refreshing twice in one week
  gives the same answer.
- **A refresh inside the same week replays the prior, it does not update
  again.** The stored state keeps both the posterior and the prior it came
  from; with the same due-week key the filter restarts from that prior
  ([prior step][t-reg]). This is the detail that makes a "recalculate now"
  button safe.
- **Missing weeks are a prediction step.** With no weight trend or no logged
  intake there is no observation: the mean stays, the variance grows by the
  process variance for each elapsed week, capped ([estimator][t-est]). That is
  `n-1`'s "held TDEE with a growing range", already running.
- **Weight trend over real day offsets.** The latest weight per day is smoothed
  with an EWMA and then regressed against the actual day numbers, not against
  the index of the records ([adapter][t-adapter]). Our spec §6.5 names the
  index-not-days bug as a known legacy flaw; they do not have it.
- **Missing weight days are not filled.** Stated in the document and true in the
  code: only days that have a weight take part.
- **Incomplete food days are excluded before the average,** by the same
  "incomplete day" mark the diary offers ([adapter][t-adapter]; the mark is a
  one-column table of days). Days with no food are simply not counted, rather
  than counted as zero.
- **The observation noise is built from the data, not guessed once.** A floor,
  plus the spread of daily intake divided by the number of logged days, plus the
  uncertainty of the weight slope; then multiplied by how complete the window is
  and by penalties for sparse or unresolved data ([observation][t-obs]).
- **Uncertainty is where a phase change goes, not the coefficient.** For the
  first week after a confirmed change of goal the observation variance is
  multiplied by 2.25, for the second by 1.5. The energy-per-kilogram stays
  fixed. Their changelog says this replaced an earlier phase-dependent
  coefficient ramp *(docs)*.
- **A goal change must hold for 7 days before it counts.** Until then it is
  "pending" and blocks the target correction ([phase][t-phase]). A day of
  fat-finger goal switching cannot reset the model.
- **It can tell when its own energy-per-kilogram looks wrong.** The last
  residuals are averaged; outside a neutral band the state becomes "likely
  overestimating" or "likely underestimating energy density"
  ([diagnostics][t-obs]). It changes nothing automatically — a flag, not a
  correction. **I did not find it used in any screen.**
- **Target correction is separate from the estimate.** A bounded controller may
  move the calorie target when the observed rate keeps missing the goal rate; it
  never touches the maintenance estimate ([controller][t-ctrl]). Two numbers
  with two jobs.
- **It says what its range is not.** The document states the range is one
  posterior standard deviation, "not a 95 % interval or a calibrated
  probability statement", that the bar's fills are ordinal, and that 14 of 14
  logged days does not fill it *(docs)*.
- **Algorithm version changes are handled explicitly:** the stored posterior
  carries over, the noise-calibration histories are cleared, because they were
  produced by a different observation equation ([service][t-svc]).

### What it does badly, or against our rules

- **The energy-per-kilogram is fixed at 7700 and the mode string still says
  `fixed_energy_density`** with a function that ignores the phase it is handed
  ([observation][t-obs]). Fine as a value — the same approximation we use — but
  the residual-bias flag above exists precisely because the constant is wrong
  for individuals, and nothing acts on it.
- **Overlapping windows, counted as if independent.** Their own document says
  so. Fourteen-day windows one week apart share half their days.
- **Confidence is a heuristic wearing the filter's clothes.** The categories
  come from a span, a made-up "effective sample size" (the smaller of the span
  and the geometric mean of intake days and weight intervals) and a ratio of
  the posterior variance to its cap. Reasonable, and admitted to be heuristic
  — but it reads as if it came out of the maths.
- **Many constants, none with a source.** 120 kcal noise floor, 320 kcal daily
  intake spread, 0.55 kg/week slope spread, 60 kcal weekly drift, ×1.12, ×1.10,
  ×1.30, ×2.25, ×1.50, initial and cap multipliers of 10, history scales
  0.5–2.6 and 0.6–1.9, gain 0.65, ±150 and ±100 kcal, deadband 0.05 kg/week,
  clamp 1200–5000 kcal. The document calls them model choices. For us they are
  leads (D26) and most would need the label "convention".
- **The prior invents a person.** With no body-fat value it uses
  Mifflin–St Jeor with a fallback height of 175 cm, a fallback age of 30 and a
  gender-neutral offset, times an activity factor built from a declared level
  and nudges for workouts and steps ([adapter][t-adapter]). Better than
  SparkyFitness's 70 kg/170 cm default person (review 1, idea 24), and it does
  refuse to run without a real weight, but the height and age fallbacks are the
  same bad habit. Our rule 3 forbids it.
- **"Keep current" applies the new targets.** Their document admits the weekly
  review's keep action recalculates and applies the latest recommendation
  before dismissing the review *(docs)*; the code confirms it
  ([review screen][t-review]). A direct warning for our `n-4`: *accept* and
  *not this week* must do what they say.
- **The data-basis bar is a progress bar** with fills 10/40/70/100 %. Honest in
  the copy, misleading in the shape.
- Supplement recommendation templates, an AI assistant and a sleep score sit
  next to all this; out of scope for us (D16, rule 6).

### Data model (energy)

| What | How it is kept |
| --- | --- |
| Filter state | Posterior mean and variance, the due-week key it belongs to, the prior mean and variance before that update, the prior's source (profile bootstrap or chained posterior), whether an observation was used, and three rolling histories of 8: posterior means, residuals, implied maintenances ([state][t-models]) |
| Recommendation snapshot | The recommendation, the maintenance estimate with its quality flags and debug numbers, the due-week key and the algorithm version; stored in app preferences, with "generated" and "applied" kept apart ([service][t-svc]) |
| Input summary | Window start and end, window days, weight-log count, intake-logged days, the smoothed slope, the average logged intake, the current and smoothed weight, the prior, the active target, and quality flags ([adapter][t-adapter]) |
| Weekly review | Its own table: window, status (*pending*, *applied*, *deferred*, *dismissed*, *goal_changed*), trajectory status, observed rate, confidence, TDEE, the four targets, the decision, the algorithm version and an explanation ([schema][t-schema]) |
| Incomplete day | A table of day strings, nothing else ([schema][t-incomplete]) |

For us: the review table is close to `n-4` plus `n-5` in one record, and worth
looking at again when M6 decides whether `TargetSnapshot` is still needed.

### Formulas and constants (leads only, D26)

Converted to our names. kcal/kg/day below means 7700 ÷ 7 = 1100 kcal per
kg-per-week.

| What | Value | Where |
| --- | --- | --- |
| Weight trend | EWMA α = 0.35 over the latest weight per day, then a least-squares line against the real day offsets, × 7 for kg/week | [adapter][t-adapter], [smoothing][t-ewma] |
| Observation | mean logged intake − slope(kg/week) × 1100 | [observation][t-obs] |
| Observation needs | a slope (≥ 2 weight days) and ≥ 1 day with a positive intake | [observation][t-obs] |
| Noise floor | 120 kcal (variance 120²) | [config][t-models] |
| Intake term | (320 / √(intake days))² | [config][t-models] |
| Slope term | (0.55 × 1100 / √(weight days − 1))² | [config][t-models] |
| Completeness | 1 / √(clamped intake share × clamped weight share), squared into the variance | [observation][t-obs] |
| Quality penalties | ×1.12 under 5 intake days, ×1.10 under 5 weight logs, ×1.30 with unresolved food energy; they multiply | [config][t-models] |
| Phase penalty | ×2.25 days 1–7 of a confirmed phase, ×1.50 days 8–14, ×1.00 after | [config][t-models] |
| Process noise | 60 kcal per due week (variance 3600), applied once per elapsed week | [config][t-models] |
| Start and cap of the variance | 10 × the reference observation variance, both | [config][t-models] |
| Noise calibration | ≥ 4 of the last 8 residuals: variance ratio clamped 0.50–2.60, blended 45 %; posterior step RMS: ratio clamped 0.60–1.90, blended 40 % | [observation][t-obs] |
| Posterior clamp | 1200–5000 kcal/day | [config][t-models] |
| Displayed range | mean ± 1 posterior standard deviation | [estimate][t-models] |
| Confidence | span ≥ 14 d and sample ≥ 10 and ratio ≤ 0.25 → strong; ≥ 14 d, ≥ 7, ≤ 0.45 → usable; ≥ 7 d, ≥ 4, ≤ 0.70 → limited; sample < 2.5 or no observation → insufficient; "stabilizing" drops one level | [regression engine][t-reg] |
| Effective sample size | min(span in days, √(intake days × (weight days − 1))) | [regression engine][t-reg] |
| Residual-bias band | mean of ≥ 3 residuals outside ±40 kcal | [diagnostics][t-obs] |
| Target | estimate + round(target rate × 1100) + correction, floored at 1200 | [controller][t-ctrl] |
| Correction | round(0.65 × 1100 × rate error), clamped ±150, change from last week ≤ 100 | [controller][t-ctrl] |
| Correction gate | window ≥ 14 d, ≥ 10 intake days, ≥ 7 weight logs, no unresolved food, error > 0.05 kg/week in the same direction two weeks running, same goal, rate and version, confirmed phase ≥ 15 days, nothing pending | [controller][t-ctrl] |
| Phase confirmation | 7 consecutive days of the observed phase; the age clock restarts at confirmation | [phase][t-phase] |

### The backtest (E1's main question)

In `test/features/nutrition_recommendation/scenarios/`
([simulation][t-sim], [metrics][t-metrics], [ground truth][t-truth],
[chaotic][t-chaos], [long horizon][t-long]).

**How it works.** A scenario names a profile, a start weight, a true
maintenance and its weekly drift, and a goal timeline. Day by day: intake is
the true maintenance plus the goal's offset plus a repeating noise pattern;
the true weight moves by (intake − true maintenance) ÷ 7700; the logged weight
adds a water offset and a noise pattern; policies decide whether that day's
intake and weight are logged at all; steps can be set per day. On each due week
the recommendation is generated. Afterwards each week's posterior is compared
with the true maintenance at that week's stable window anchor.

**The metrics are the useful part** ([metrics][t-metrics]): signed and absolute
error per week; the week at which the error first halves; the first week after
which the error stays inside a tolerance band for good; improvement ratio at
week N; median error early versus late; largest overshoot and undershoot;
how many times the estimate crosses the truth outside a deadband; largest
week-to-week step; median posterior variance; average confidence rank; and, for
an event (a refeed, an illness), the median posterior, variance and confidence
before, during and after it, plus how many weeks until the posterior returns to
the pre-event band and stays there.

**The scenarios** are the ones we would have had to invent: a clean maintenance
run; a prior that is far too low and one far too high; cut → maintain → bulk;
weekend intake spikes with a Monday water offset; a refeed week with +700 kcal
and +0.75 kg of water; a two-week illness with intake and weight logged every
fourth or fifth day; alternating high and low step weeks; logging quality good
→ poor → good; sparse logging that forces prediction-only weeks; determinism of
a repeated run; continuity across a backup and restore.

**What it does not do.**

- **The simulated truth uses the model's own identity.** Weight moves by energy
  balance ÷ 7700 exactly. So the harness tests convergence, stability and
  honesty of the state machine, not whether 7700 or the energy-balance
  assumption is right for a person.
- **No coverage check.** I grepped the whole suite: the only assertions about
  the interval compare its width in two conditions. Nothing asks how often the
  truth lies inside mean ± 1 SD, which is the one claim the range makes.
- **No prediction error.** Nothing asks the model to predict the next weeks'
  weight change and scores it. MacroFactor's published method and our M6 item 1
  both do (`research/macrofactor.md`).
- **The thresholds guard today's behaviour.** Tolerances like "error ≤ 340 kcal
  by week 8" are tuned to the current constants; they catch a regression, they
  do not say the model is good.

## Train Libre: the page design (G2)

Widgets read: [`algorithm_info_sheet.dart`][t-info],
[`sleep_detail_page_shell.dart`][t-shell], [`analytics_state.dart`][t-state],
[`statistics_data_quality_policy.dart`][t-policy],
[`statistics_range_policy.dart`][t-range],
[`analytics_chart_defaults.dart`][t-chart], [`time_range_filter.dart`][t-filter],
[`period_page_view.dart`][t-pager], [`active_gap_overlay.dart`][t-gap],
[`card_empty_state_overlay.dart`][t-cardgap],
[`nutrition_recommendation_card.dart`][t-card], [`recommendation_ui_copy.dart`][t-copy],
[`body_nutrition_correlation_screen.dart`][t-bodynut].

### One page layout for every metric (`h-5`)

- **There are two frames, not one.** The shared *page* frame is a period pager:
  day / week / month chips with ◀ ▶ and a tappable date label, and each period
  is its own horizontally swipeable page ([filter][t-filter], [pager][t-pager]).
  Sleep, pulse, steps, measurements and every analytics screen use it. It
  matches `h-7`'s "a day panel that carries its own date" and `t-1`'s arrow into
  a metric page.
- The shared *metric* frame is a small shell: title, big value, a coloured dot
  with a status word, an optional subtitle, then whatever the metric adds
  ([shell][t-shell]). **Four of the five pages built on it are marked UNUSED in
  the code** and no longer linked from the sleep UI.
- What the shell does **not** have, and `h-5` asks for: the dates the value
  covers, a table of last / 7 / previous 7 / 28 days with the number of days in
  each, the source and quality of the value, a one-line definition, and the
  entries by month with an edit. Only the recommendation card carries anything
  like a data line.
- **Range semantics are declared per metric** in one table: selected by the
  user, fixed (12 weeks, 120 days, 6 weeks), capped (90 days) or "all data",
  each with a short hook string ([range policy][t-range]. Our `h-8` and `h-12`
  want the same thing: the page should be able to say *why* it is showing this
  window. Worth copying as a small typed table rather than a per-screen choice.
- Chart defaults live in one file: a theme-aware horizontal-only grid, no
  border, hidden titles for sparklines, a shared straight-line builder
  ([chart defaults][t-chart]). Our `chartTheme.ts` is the same instinct; theirs
  also centralises the *empty* chart, which ours does not.

### "More data needed" (`t-3`)

- **It is a type, not a flag:** every analytics dataset is loading, empty,
  insufficient, error or ready, and one function renders the right text for the
  state at the right height ([state][t-state], [chart defaults][t-chart]).
- **The thresholds live in one policy object** and each answer carries a reason
  hook, e.g. the body-and-nutrition insight needs a 14-day span, 14 days of
  data, at least 5 weight days and at least 7 logged calorie days
  ([policy][t-policy]). Two metrics, two methods, no numbers scattered through
  the screens.
- **The empty page still has a shape:** a mock preview is rendered behind a
  skeleton and a blur with "No data available for this period"
  ([gap overlay][t-gap], [card overlay][t-cardgap]).
- **What is missing is the number.** The insufficient copy is "Not enough
  consistent data yet for a meaningful trend read" *(strings)*. It does not say
  which input is short or how many days are left. The one exception is the
  recommendation card: "Data basis: N days, N weight logs, N intake days" plus
  a hint that names sparse weight, sparse intake or both ([copy][t-copy]).
  `t-3` asks for that everywhere, with the days remaining.
- **The mock preview is invented numbers** (82.5 kg, 2450 kcal are literal
  strings) behind a blur. Against rule 3 in spirit, even though nothing is
  presented as real. If we do a skeleton it should hold dashes, not plausible
  values.

### "How is this computed" (`t-8`)

- **One component, used on six screens:** an ⓘ button that opens a sheet with a
  plain-language explanation, bullet key points, and a collapsible technical
  section ([info sheet][t-info]).
- **The technical section is the repository's own documentation file,** loaded
  as an app asset and rendered as Markdown with LaTeX, with a link to the
  website's evidence section ([card][t-card] passes
  `documentation/features/bayesian_tdee_estimator.md`). The maths on screen is
  the maths in the repo. For us the natural file is the register entry or the
  spec section, which would make `t-8` nearly free once a sheet exists.
- The sheet ends with a standing disclaimer that these are non-clinical
  heuristics. Dry and clear.
- **But the same sheet carries the sleep score** ("Duration 45 %, continuity
  25 %, deep 10 %, REM 10 %, regularity 10 %"). The component is good; one of
  its contents is exactly what our rule 6 forbids.

### Copy worth learning from

- "Likely range: X–Y kcal" with the sheet stating it is ±1 SD and not a 95 %
  interval.
- Three widths of the same sentence: a tight range, a moderate one, a still-wide
  one, each said as normal rather than as a failure ([copy][t-copy]).
- "We are still adapting to your recent phase, so this estimate can move more
  than usual" — a plain-words version of our `n-1`.
- Warnings name their cause: the calorie floor applied, unresolved food energy,
  a large adjustment, a macro split constrained by the budget.

### Against our rules

| What | Rule |
| --- | --- |
| Sleep score with fixed weights and a duration cap | 6 |
| Red / orange / green benchmark bars for sleep duration, with "Within target / Below target" | 6, and `t-10`'s "no verdict word" |
| Confidence drawn as a progress bar | 2 (a category is not a fraction) |
| Mock numbers in the empty state | 3 |
| Prior from a fallback height and age | 3 |
| "Keep current" applies new targets | our own honesty bar; a warning for `n-4` |

## circadian (Arcascope): D3

Files: [`models.py`][c-models], [`sleep.py`][c-sleep], [`metrics.py`][c-metrics],
[`lights.py`][c-lights], [`utils.py`][c-utils], [`phasetools.py`][c-phase],
[`readers.py`][c-readers], [`cli.py`][c-cli], [`synthetic_data.py`][c-synth].
MIT. Last commit 2025-09-12. It is an nbdev project: the Python files are
generated from the notebooks in `nbs/`, which are the real source.

### Which published models are implemented

| Model | Article | States / inputs | Notable defaults |
| --- | --- | --- | --- |
| `Forger99` | Forger, Jewett & Kronauer 1999, "A simpler model of the human circadian pacemaker" | 3 / light | τ 24.2 h, I₀ 9500 lux, p 0.5, G 33.75 |
| `Jewett99` | Kronauer et al. 1999, "Revised limit cycle oscillator model" | 3 / light | τ 24.2 h, I₀ 9500, p 0.6, a reference phase offset |
| `Hannay19` | Hannay, Booth & Forger 2019, "Macroscopic models for human circadian rhythms" (single population) | 3 / light | τ 23.84 h, K 0.06358, I₀ 9325, p 1.5 |
| `Hannay19TP` | the same, two populations | 5 / light | τ 24.25 and 24.0 h, four coupling constants |
| `Hilaire07` | St Hilaire et al. 2007, non-photic component | 3 / light **and wake** | adds a wake-driven term |
| `Breslow13` | Breslow et al., exogenous melatonin | 6 / light | out of scope for us (D-out-of-scope: melatonin) |
| `Skeldon23` | Skeldon et al. 2023, sleep driven by the model | 4 / light | a homeostat plus a sleep switch, optional "forced wake by light" with a weekday-only option |
| `Nakao02` | — | — | listed as a TODO |

- **Every model is integrated the same way:** fixed-step fourth-order
  Runge–Kutta with the light value held constant across a step, from a default
  initial condition that was itself produced by equilibrating on a 16 h light /
  8 h dark schedule.
- **Phase markers are found numerically:** the core-temperature minimum is a
  trough of the state (or the phase crossing π), found with a peak finder and a
  minimum separation of 13 hours, with a warning if two markers end up less than
  6 hours apart.
- **DLMO = CBTmin − 7 h, in every model, as a parameter named
  `cbt_to_dlmo`, with no citation in the code.** Their bibliography has the
  model papers but not that constant. It is the exact counterpart of our D21
  offset and is a **lead only**: our register puts the window about 2 h before
  habitual sleep onset, from sletten-2010 and burgess-2005, which is a different
  anchor (sleep onset, not CBTmin). Nothing here changes `docs/evidence/`.

### What the models need, against what we have

| Model input | What it needs | What we have or plan |
| --- | --- | --- |
| Light | lux per timestep, typically every 0.1 h, non-negative, no gaps | Categorical evening light (`bright / dim / filtered`, D20), morning outdoor minutes, and from M3h Apple's Time in Daylight in three buckets. **No lux, ever** (D20: a guessed number is false precision) |
| Wake (Hilaire07) | a 0/1 series | Only from a night's bedtime and wake, and not for naps or split nights |
| Nothing else | — | Our chronotype path (MCTQ mid-sleep on free days) is not an input any of these models take |

- **How they bridge the gap: steps as lux.** The command-line tool multiplies
  the step series by a factor (default 1.0) and feeds it to `Hannay19` as the
  light input ([cli][c-cli]). No justification in the code. Their light helper
  also has an `outdoor_light` shape (a smooth rise and fall between sunrise and
  sunset with a peak of 10,000 lux) used by a synthetic school schedule — that
  is a *simulated* day, not a measured one.
- **Consequence for M4:** these models cannot be driven honestly from our data.
  Even with real light and movement, cheng-2021 measured an average 2.9 h error
  against melatonin onset in shift workers. Our D21 window stays the right
  choice, and this review gives no reason to change it.

### Can its sample data become M4 test data?

Measured by me (row counts, spans and value ranges from the files):

| File | What is in it |
| --- | --- |
| `sample_actiwatch.csv` | 55,651 rows at 30 s, 2019-02-20 to 2019-03-11 (~19 days): date, time, activity count, white light (0 to 25,936 lux; 47 % of readings are 0), sleep/wake (31,781 zeros, 21,567 ones, 2,302 "NaN", 1 empty) |
| `hr_data.csv` | 100,000 heart-rate samples with epoch-second timestamps spanning about 164 days, newest first |
| `steps_data.csv` | 222,770 one-minute step rows, timestamps starting at the epoch (1970-01-01), so the real dates are stripped |
| `sample_data.json` | The same three streams as lists; its `wake` list has 2,755 intervals and **every one has `wake: 0`**, so it carries no sleep/wake contrast |

**Answer: not as data, partly as a generator.**

1. The JSON's wake column is unusable as labelled truth (all one value). The
   actiwatch file is the only one with both light and a sleep/wake label.
2. It is a real person's actigraphy. MIT lets us redistribute it with the
   notice, but D22 keeps health data out of our repo. If it is ever used, it
   stays on the desktop.
3. The honest use is the opposite direction: **run their models to produce
   reference numbers**, as we did for the legacy TDEE. But our M4 does not
   implement these ODEs, so there is nothing of ours to compare the numbers
   with. What they could give us is a sanity range — on a regular schedule, how
   far does a model's DLMO sit from mid-sleep — and a sanity range is not
   evidence.
4. What we should copy instead is their **way of testing a model**, below.

### Small pieces worth reusing (MIT; we would rewrite them in TypeScript)

| Piece | What it does | For us |
| --- | --- | --- |
| `times_to_angle`, `phase_coherence` | Mean clock time and the length of the mean unit vector | We already adopted the circle mean (session 4, idea 19). The vector length is a spread measure that is **not** the published regularity index: useful, needs its own label |
| `cut_phases_12` | Put the wrap point of a clock value at noon instead of midnight | **The missing half of idea 19.** A mean bedtime or DLMO near midnight prints as −00:40 instead of 23:20 unless the cut moves. Cheap, and it removes a class of chart bugs |
| `abs_hour_diff` | Wrapped difference between two clock times | Same family; `h-6`'s "shift of bedtime in minutes" needs it |
| `sleep_midpoint_and_duration` | Mid-sleep from a wake series, averaged on the circle | Matches our chronotype input, from a different source shape |
| `phase_difference`, `angle_difference` | Signed difference of two phases, normalised to ±π | For `h-6` and M4's alignment items |

### What it does well

- **The articles are named in the code,** one class per model, with the
  parameters as a dictionary that can be overridden per instance.
- **Input checking is strict and dull:** time must increase, light must be
  non-negative and finite, states must match the model's size. Errors beat
  silent nonsense.
- **It warns instead of lying** when equilibration did not converge, or when two
  temperature minima are implausibly close.
- **"Scientific tests":** start a model from a broad grid of initial conditions
  under a regular 24 h light schedule and assert that every trajectory ends on
  the same one within a tolerance (entrainment). A property, not a golden
  number.
- **Honest notes in the code** where a paper is unclear: a parameter "not
  specified in paper, taken from Jewett99 and Hilaire07", a missing factor
  marked "typo on paper".

### What it does badly, or against our rules

- **The two-process sleep model is "under construction"** and its constants are
  hard-coded inside the function (homeostatic time constants of 4.2 h awake-to-
  asleep and 18.2 h asleep-to-awake, thresholds 0.6 and 0.17 modulated by
  ±0.10 × cos(phase), and "awake" decided by steps above 10). Not parameters,
  not tested against anything. Skip.
- **`ESRI`** (`metrics.py`) is a regularity index computed by simulating the
  amplitude of a model with its coupling switched off over 4 days of the
  person's light, citing Moreno et al. 2023. It needs lux, and it is a score by
  another name. Skip.
- **The mutable sleep state inside `Skeldon23`** means the model object carries
  state between runs; its own test notebook has a TODO about not being able to
  vectorise it. A caution if we ever port a model: ours must stay pure
  (rule 1).
- **A hard-coded US time zone** at the top of the command-line tool.
- **The package itself is Python with numpy, scipy, pandas, matplotlib and
  torch** (the optional sleep classifier). Nothing we could ship (rule 10); any
  use is a desktop tool in `tools/`.
- **No caffeine model, and no caffeine anywhere** in the code, documents or
  bibliography.

### D3's answer, plainly

- **Published body-clock models, open: yes** — Forger 1999, Kronauer/Jewett
  1999, Hannay 2019 (one and two population), St Hilaire 2007, Breslow 2013 and
  Skeldon 2023, MIT, in one package, with the articles named.
- **Test data with them: no, not usable.** Sample files are one person's
  actigraphy with an all-zero wake column, step timestamps stripped to 1970,
  and no reference phase values. Their own tests use *generated* schedules, not
  the sample data.
- **Published caffeine models, open: not found.** circadian has none; the whole
  search turned up only HalfLife (AGPL, an absorption phase and a drinking
  time, read at README depth). Our §5.3 single exponential with a 5 h
  `assumed` half-life and a shown range stays what the register already says.

## How it compares with what our app does today

Checked in our code, not assumed.

| Point | Ours today | Theirs |
| --- | --- | --- |
| Window | 7 **records** back, not days (`LEGACY_TDEE_LOOKBACK_RECORDS`, `processEwma.ts`) | 14 calendar days, weekly |
| Weight trend | EWMA α 0.1, with α 0.02 when the swing exceeds 1.5 % of the trend | EWMA α 0.35, then a line over real day offsets |
| Missing intake | Imputed from the median of up to 7 previous *effective* intakes, which may themselves be imputed (`legacyImpute`) | Not imputed; days without food are not counted |
| A logged 0 kcal | Treated as missing (`isLegacyIntakeMissing` is `!cal`) | Treated as missing too (only positive days count), but an "incomplete day" mark exists |
| Incomplete day | **We already have this**: `food-intake-v1` makes a day marked incomplete missing even if a manual value exists (`src/engines/nutrition/foodIntake.ts`) | The same idea, one table of days |
| Range | None. `TdeeHeadline.tsx` says so in words: "No uncertainty range is computed by legacy-ewma-v0" | mean ± 1 SD, with the caveat stated |
| Confidence | Record count alone: moderate from 28 records, never high (`estimateEnergy.ts`) | Span, effective sample size and the variance ratio, downgraded while stabilising |
| Evidence | `low`, with the reason in the register (`feature-summary.md`: no study validates the method) | Not graded; the website has an evidence page |
| Held estimate | Not implemented; `n-1` waits for M6 | Prediction-only week with a growing, capped variance |
| Target | TDEE + goal offset, floored at 1500, as an `Estimate` built in `energy-view.ts` | The same, plus a separately bounded correction |
| Cadence | Recomputed on every render from all logs | One update per due week, with a replay prior |
| Data coverage shown | `QualityPanel.tsx`: logged days of 28 per metric, with quality counts, imputed days, days skipped for want of a weight, and whether settings are custom | Window days, weight logs, intake days, and a four-category bar |
| Backtest | None yet; M6 item 1 | Synthetic ground truth in tests |
| Body clock | Nothing built. `src/engines/` has calendar, energy, nutrition, quality and strength only; no solar times, no DLMO, no caffeine | Seven models, light-driven |

Our quality panel is more honest per metric than anything in Train Libre; their
estimator is a generation ahead of ours. Both of those were already the plan.

## Ideas

*Study* means it needs a primary study or the label "convention" before use
(step 7). Interface and data-model ideas do not.

| # | Idea | Verdict | Reason | Milestone | Study | Source |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Weekly observation on a fixed check-in weekday, window frozen for the week | **Adopt** | Answers decision 11 and `n-4`; makes "held" definable | M6 | No | [scheduler][t-sched] |
| 2 | Store the pre-update prior so a refresh inside the week is not a second update | **Adopt** | Prevents double-counting on a "recalculate" button | M6 | No | [prior step][t-reg] |
| 3 | Synthetic ground-truth harness: simulate true maintenance and weight, score the estimate per week | **Adopt** | M6 item 1 needs exactly this | M6, first commit | No | [simulation][t-sim] |
| 4 | Named convergence metrics: error half-life, settling week, overshoot, truth crossings, recovery weeks | **Adopt** | Turns "is it better" into numbers | M6 | No | [metrics][t-metrics] |
| 5 | The event scenarios: water spike, refeed week, two-week illness with sparse logs, logging quality good → poor → good | **Adopt** | Real failure shapes, free | M6 | No | [chaotic][t-chaos] |
| 6 | Add what they lack: does the truth fall inside the stated range as often as the range claims | Our own, from this review | The range is the one promise a `prediction` interval makes (`rangeKind`) | M6 | No | — |
| 7 | Regression over real calendar-day offsets after smoothing | **Adopt** | Fixes spec §6.5; already our item 3 | M6 | No | [adapter][t-adapter] |
| 8 | Prediction-only week: mean held, variance grows per elapsed week, capped | **Adapt** | `n-1` in one mechanism | M6 | Convention (the cap) | [estimator][t-est] |
| 9 | Scalar filter as the estimator, with the regression as its observation | **Decide in M6** | Less code than items 2 + 3 + `n-1` separately, but the range is only honest if the noise model is | M6 | Convention | [estimator][t-est] |
| 10 | Observation noise built from the data: floor + intake spread ÷ √days + slope error, times completeness | **Adapt** | The shape is right; every constant is theirs, not evidence | M6 | Convention | [observation][t-obs] |
| 11 | Widen uncertainty after a goal change instead of changing the coefficient | **Adapt** | Water and glycogen move most right after a change; this says so without inventing physiology | M6 | Convention | [config][t-models] |
| 12 | Confirm a goal change only after it holds some days | **Adapt** | Stops one tap from resetting the model | M6 | Convention | [phase][t-phase] |
| 13 | Residual-bias flag: if residuals sit off centre, say the energy-per-kilogram may be wrong for this person | **Adopt** | Turns our `assumed` 7700 into something observable, without changing it | M6 | No | [diagnostics][t-obs] |
| 14 | Target correction bounded and slew-limited, separate from the estimate | **Adapt** | Keeps the physiological number and the coaching number apart | M6 | Convention | [controller][t-ctrl] |
| 15 | Store the whole recommendation with its window summary and version; keep *generated* apart from *applied* | **Adapt** | Candidate answer to `n-5` and decision 46 | M6 | No | [service][t-svc] |
| 16 | Clear noise histories on an algorithm change, keep the state | **Adopt** | Rule 4 in practice | M6 | No | [service][t-svc] |
| 17 | One info sheet whose technical half is the repository's own documentation file | **Adopt** | `t-8` for every metric, and it cannot drift | M5 (`t-8`) | No | [info sheet][t-info] |
| 18 | Data state as a type: loading / empty / insufficient / error / ready | **Adopt** | `t-3` consistently, instead of per-screen booleans | M5, `h-5` | No | [state][t-state] |
| 19 | All sufficiency thresholds in one policy object with a reason string | **Adopt** | We already have thresholds in several places; this keeps them findable | M5, M6 | No | [policy][t-policy] |
| 20 | Declare each metric's range semantics (selected, fixed, capped, all) in one table | **Adapt** | `h-8`, `h-12`: the page can say why this window | M5, `h-5` | No | [range policy][t-range] |
| 21 | Period pager: day / week / month with ◀ ▶, a tappable date, one page per period | **Adapt** | `h-7`, `t-1`; ours is a four-button range picker today | M5, `h-5` | No | [pager][t-pager] |
| 22 | Say what the range is not ("one standard deviation, not a 95 % interval") | **Adopt** | Matches `rangeKind` and rule 2 | M5, M6 | No | [doc][t-doc] |
| 23 | Three widths of the same sentence for a tight, moderate and wide range | **Adapt** | `n-1` in words, without a verdict | M5 | No | [copy][t-copy] |
| 24 | Name the cause in every warning (floor applied, unresolved data, large change) | **Adopt** | Better than our single floor warning | M6 | No | [copy][t-copy] |
| 25 | Put the clock wrap at noon when printing a mean bedtime or DLMO | **Adopt** | The other half of session 4's idea 19 | M3h `h-6`, M4 | No | [cut_phases_12][c-utils] |
| 26 | Wrapped hour difference and signed phase difference | **Adopt** | `h-6`'s shift in minutes; M4 alignment | M3h, M4 | No | [utils][c-utils] |
| 27 | Property tests for a model: shift the whole schedule by N hours and the phase must shift by N | **Adapt** | Better than golden numbers for M4; their entrainment test is the same idea | M4 | No | [test notebook][c-test] |
| 28 | Warn when a computed marker is implausible (two minima too close) instead of returning it | **Adapt** | Our engines return `null` with a reason; same spirit | M4 | No | [models][c-models] |
| 29 | Light-driven ODE models (Forger, Hannay, Jewett, Hilaire, Skeldon) as our engine | **Skip** | They need lux per timestep; D20 rules that out | — | — | [models][c-models] |
| 30 | Steps × a multiplier as a light input | **Skip** | An unjustified proxy; would make a false precision look like physiology | — | — | [cli][c-cli] |
| 31 | DLMO = CBTmin − 7 h | **Skip as a constant, note as a lead** | Different anchor from our D21, no citation in their code | — | Yes, if ever used | [models][c-models] |
| 32 | ESRI and the two-process sleep model | **Skip** | Needs lux; a score by another name; the sleep model is unfinished with hidden constants | — | — | [metrics][c-metrics], [sleep][c-sleep] |
| 33 | circadian's sample data as our fixtures | **Skip** | All-zero wake column, dates stripped, and it is a person's health data (D22) | — | — | measured |
| 34 | Confidence drawn as a progress bar | **Skip** | A category is not a fraction (rule 2) | — | — | [card][t-card] |
| 35 | Mock numbers behind a blur in an empty state | **Skip** | Rule 3. If we skeleton a page, use dashes | — | — | [gap overlay][t-gap] |
| 36 | Prior from a fallback height, age and gender | **Skip** | Rule 3, as in review 1 | — | — | [adapter][t-adapter] |
| 37 | Sleep score, duration cap, red/green benchmark bands, "Within target" | **Skip** | Rule 6 | — | — | [shell][t-shell] |
| 38 | "Keep current" that applies new targets | **Skip, and guard against** | `n-4` must do what the button says | M6 | No | [review screen][t-review] |

**Order I propose:** 17, 18 and 19 are cheap and land in M5's plan; 1, 2, 3, 4,
5 and 6 are the first commits of M6 and decide everything after them; 9 is the
decision that shapes `ewma-v1`; 25 and 26 go with M3h's sleep charts.

## Corrections to `docs/research/repo-search.md`

Made in this session:

1. *What matters most*, point 7: "No project shows a backtest of its TDEE. Our
   plan for M6 would go further than any of them." **Wrong for Train Libre.** It
   has a synthetic ground-truth harness in its tests. Corrected: no project
   backtests against real data or checks whether its stated range covers the
   truth; our plan is still stricter there, but the harness itself is theirs.
2. The TDEE table's Train Libre row: refined to say the window is 14 calendar
   days ending the day before the check-in weekday, that the trend is an EWMA
   (α 0.35) followed by a line over real day offsets, that days marked
   incomplete are excluded, and that the range is ±1 posterior standard
   deviation, which the project itself says is not a 95 % interval.
3. The table's note "No backtest was found in these four": corrected.
4. The circadian row: depth **R** → **C**, and the claim that it is "usable to
   make test data for M4" qualified — the models need lux per timestep and its
   sample data cannot serve as fixtures.
5. The caffeine expectation under D3: circadian has no caffeine model.

## Not checked

- **Kuba's own data.** No estimate here was run on it, and none may come into
  the repo (D22).
- **Whether a filter beats our planned regression on our data.** That is the
  backtest's job in M6, not this review's.
- **Interval coverage of their model.** Not tested by them, and I did not run
  their tests.
- **Their website's evidence page** beyond the TDEE article, which is the same
  text as the repository's documentation file.
- **User complaints.** This session may open only our own repository on GitHub,
  so no issues were read for either project. Train Libre's changelog stands in
  for some of it.
- **How either looks in use.** Nothing was run; no model was integrated and no
  screen was rendered.
- **The remaining circadian notebooks** (plots, PRC) beyond their function
  lists, and `prc.py`.
- **Whether `Skeldon23`'s sleep switch could drive anything useful from sleep
  times alone.** It takes light, so probably not, but I did not test it.

<!-- Links: fixed commits -->

[t-lic]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/LICENSE
[t-est]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/nutrition_recommendation/domain/bayesian_tdee_estimator.dart
[t-obs]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/nutrition_recommendation/domain/bayesian/observation_model.dart
[t-reg]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/nutrition_recommendation/domain/bayesian/regression_engine.dart
[t-models]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/nutrition_recommendation/domain/bayesian/estimator_models.dart
[t-adapter]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/nutrition_recommendation/data/recommendation_input_adapter.dart
[t-ctrl]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/nutrition_recommendation/domain/rate_trajectory_controller.dart
[t-phase]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/nutrition_recommendation/domain/adaptive_diet_phase.dart
[t-sched]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/nutrition_recommendation/data/recommendation_scheduler.dart
[t-svc]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/nutrition_recommendation/data/recommendation_service.dart
[t-ewma]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/util/weight_smoothing_util.dart
[t-doc]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/documentation/features/bayesian_tdee_estimator.md
[t-sim]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/test/features/nutrition_recommendation/scenarios/support/synthetic_truth_simulation.dart
[t-metrics]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/test/features/nutrition_recommendation/scenarios/support/scenario_metrics.dart
[t-truth]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/test/features/nutrition_recommendation/scenarios/ground_truth/ground_truth_scenarios_test.dart
[t-chaos]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/test/features/nutrition_recommendation/scenarios/chaotic/chaotic_realistic_scenarios_test.dart
[t-long]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/test/features/nutrition_recommendation/scenarios/long_horizon_scenarios_test.dart
[t-schema]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/data/drift_database.dart#L1013
[t-incomplete]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/data/drift_database.dart#L662
[t-info]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/widgets/common/algorithm_info_sheet.dart
[t-shell]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/sleep/presentation/details/sleep_detail_page_shell.dart
[t-state]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/statistics/domain/analytics_state.dart
[t-policy]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/statistics/domain/statistics_data_quality_policy.dart
[t-range]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/statistics/domain/statistics_range_policy.dart
[t-chart]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/analytics/presentation/widgets/analytics_chart_defaults.dart
[t-filter]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/widgets/common/time_range_filter.dart
[t-pager]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/widgets/common/period_page_view.dart
[t-gap]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/widgets/common/empty_states/active_gap_overlay.dart
[t-cardgap]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/widgets/common/empty_states/card_empty_state_overlay.dart
[t-card]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/nutrition_recommendation/presentation/nutrition_recommendation_card.dart
[t-copy]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/nutrition_recommendation/presentation/recommendation_ui_copy.dart
[t-bodynut]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/analytics/presentation/body_nutrition_correlation_screen.dart
[t-review]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/profile/presentation/weekly_goal_review_screen.dart#L365
[c-lic]: https://github.com/Arcascope/circadian/blob/db6eb08b6c0b0586cdac7795bf10bbbbfd323c1a/LICENSE
[c-models]: https://github.com/Arcascope/circadian/blob/db6eb08b6c0b0586cdac7795bf10bbbbfd323c1a/circadian/models.py
[c-sleep]: https://github.com/Arcascope/circadian/blob/db6eb08b6c0b0586cdac7795bf10bbbbfd323c1a/circadian/sleep.py
[c-metrics]: https://github.com/Arcascope/circadian/blob/db6eb08b6c0b0586cdac7795bf10bbbbfd323c1a/circadian/metrics.py
[c-lights]: https://github.com/Arcascope/circadian/blob/db6eb08b6c0b0586cdac7795bf10bbbbfd323c1a/circadian/lights.py
[c-utils]: https://github.com/Arcascope/circadian/blob/db6eb08b6c0b0586cdac7795bf10bbbbfd323c1a/circadian/utils.py
[c-phase]: https://github.com/Arcascope/circadian/blob/db6eb08b6c0b0586cdac7795bf10bbbbfd323c1a/circadian/phasetools.py
[c-readers]: https://github.com/Arcascope/circadian/blob/db6eb08b6c0b0586cdac7795bf10bbbbfd323c1a/circadian/readers.py
[c-cli]: https://github.com/Arcascope/circadian/blob/db6eb08b6c0b0586cdac7795bf10bbbbfd323c1a/circadian/cli.py
[c-synth]: https://github.com/Arcascope/circadian/blob/db6eb08b6c0b0586cdac7795bf10bbbbfd323c1a/circadian/synthetic_data.py
[c-test]: https://github.com/Arcascope/circadian/blob/db6eb08b6c0b0586cdac7795bf10bbbbfd323c1a/nbs/test/test_models.ipynb
