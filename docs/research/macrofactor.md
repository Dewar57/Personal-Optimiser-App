# MacroFactor deep dive (part B)

Scope: everything MacroFactor publishes that bears on our engines and UI:
the nutrition app, the new MacroFactor Workouts app (January 2026), the
article library (≈ 115 English articles and product posts, categorised
below; 14 read closely in the first review, the others on 2026-12-31), the five free calculators, case studies, product
press, app insights, and the public roadmap. The focus is on (1) how their
expenditure (TDEE) algorithm and weight trend work as far as they describe it
publicly, compared with our `legacy-ewma-v0` and turned into concrete,
versioned ideas for `ewma-v1` (M6); (2) adherence-neutral coaching and the
weekly check-in; (3) food logging UX for M3d; (4) Workouts progression,
volume and muscle views against our M3c logger; (5) their UI design language.
Everything is described in our own words for features and UX only; no text,
code, data, screenshots or branding is copied (spec D25). MacroFactor is a
secondary source (D26): any physiological claim below is evidence `low`
until traced to a primary study, and the studies they cite are listed at the
end as *not yet verified*.

Date: 2026-12-17; verification pass 2026-12-18; second review 2026-12-31 (its
result is near the end, *Second review, result*); the articles 2026-12-31
(*Third review, the articles*).
Sources: macrofactor.com (pages plus its public WordPress JSON API for the
post list and article bodies) + eutils.ncbi.nlm.nih.gov (to resolve the
PubMed/PMC ids cited in their articles) + web search (store listings,
third-party reviews) + help.macrofactorapp.com (about 35 knowledge-base
articles read on 2026-12-18) + feedback.macrofactorapp.com (public roadmap
board, read from the page's embedded data on 2026-12-18) + screenshots of the
MacroFactor app shared by Kuba in chat on 2026-12-18 (described in our own
words, no image copied). Statements checked against the help centre are
marked "(verified on help.macrofactorapp.com, 2026-12-18)"; corrections are
marked **Correction (2026-12-18)**.

## Key takeaways for our app

1. **Their expenditure engine is the same idea as ours, done more
   carefully.** Expenditure = logged intake − energy implied by the change in
   *trend* weight, updated daily, used weekly. What they changed over three
   versions maps almost one-to-one onto our known issues (spec §6): missing
   intake (they stopped needing 6 of 7 logged days and now infer intake on
   unlogged days), water swings (they damp transient weight jumps), and the
   stability–responsiveness trade-off of the lookback window. M6 should copy
   the *method of evaluation* more than any formula (takeaway 2). Help-centre
   facts (verified on help.macrofactorapp.com, 2026-12-18): nutrition must be
   logged on at least 4 of every 7 days and weight at least once a week,
   otherwise the estimate switches from "updating" to "holding"; missing
   weigh-ins are filled by linear interpolation; the calculation looks at
   about three weeks of data; and the user can pick the algorithm version
   (V1, V2, V3) in Settings, which is our side-by-side `algorithmVersion`
   idea exposed in the UI.
2. **Evaluate `ewma-v1` by predictive validity, not by eye.** They judge each
   version by how well the estimate predicted the next 30 days of weight
   change from logged intake (median absolute error, cumulative error per
   day) and by stability (mean absolute day-to-day change of the estimate),
   and choose settings on that "efficient frontier". We can run exactly this
   on our golden fixtures and later on Kuba's own export, in a `tools/`
   script, before any constant is changed (rules 4 and 5).
3. **Keep the energy density symmetric.** Their V3 fixed a bias: assuming a
   smaller energy cost per kg gained than per kg lost made the estimate drift
   upward on a weight-stable person (≈ 80 kcal/day in their simulation). Our
   v0 uses one constant (7700 kcal/kg) for both directions; v1 must keep that
   symmetry even if the constant itself is revisited.
4. **Adherence-neutral targets fit our rules.** Next week's target is
   "current expenditure estimate ± the goal offset", never a payback for last
   week's over- or under-eating, and the UI never turns numbers red for being
   over target. This is the same honesty principle as AGENTS rules 6 and 7
   and costs almost nothing to adopt in the Energy and Today views.
5. **Flag likely partial-logging days instead of trusting them.** Their single
   biggest failure mode is a half-logged day: it silently lowers the estimate.
   They tag days whose intake is under half of the other logged days in the
   same week and let the user confirm; confirmed days are treated as missing.
   This is rule 3 (missing stays missing) applied to intake. The help centre
   confirms the check-in module and calls partial logging the algorithm's
   "Achilles heel"; it also advises a rough quick-add estimate (within about
   30 %) for an unlogged meal rather than a half-logged day (verified on
   help.macrofactorapp.com, 2026-12-18). The 50 % threshold comes from their
   accuracy article; the help article does not state it.
6. **Log food on a timeline, not in meal buckets.** Each food carries a
   timestamp; the day is shown by hour. For us this is a cross-pillar win:
   first and last meal times for the circadian engine (M4/M5) come for free
   from the food log instead of a separate input.
7. **Make logging speed a measurable acceptance test for M3d.** Their Food
   Logging Speed Index counts discrete actions for four fixed tasks (search
   with a non-default amount, re-log a known food, barcode, quick-add). We
   can write the same four scripted tasks with a tap budget, like the M3c
   "≤ 3 taps per set" rule.
8. **Workouts progression rule is simple and transparent**: a set has a rep
   range and an RIR target; expected max reps = middle of the range + RIR;
   doing better than that means progress, worse means the next target is
   eased. This is a good starting point for our 1.1 planning item
   (spec §3 1.1+ items 0 and 8), labelled a heuristic (evidence `low`).
9. **Show per-muscle weekly set counts while building a routine**, not only
   after training. Cheap (our `strength-volume-v1` already computes it) and
   one of the most useful things their program editor does.
10. **Their band is not an error range; ours should say what it is.**
    **Correction (2026-12-18):** the first pass said the app shows
    expenditure without a band. A screenshot shared by Kuba (2026-12-18)
    shows a shaded band around the expenditure line, and the help centre
    calls the shaded area a "flux range": an indicator of how much the
    estimate is moving, i.e. the space the algorithm could have moved
    through, not a stated error or confidence interval. Our `Estimate<T>`
    with a range *and* a confidence label, and a one-line explanation of
    what the range means, is still the differentiator; do not drop it to
    look cleaner.

---

## Part 1: product pages

### MacroFactor home (macrofactor.com)
- **What it is**: hub site for two paid mobile apps (iOS, Android; tablet and
  Apple Silicon Mac builds) from the team behind Stronger by Science (the
  Android package id of the Workouts app is `com.sbs.train`; Jeff Nippard is
  named co-owner in the 2026 Annual Report). No free tier.
- **Use case & user**: entry point to the nutrition app, the workout app, a
  large evidence-review article library, calculators, case studies and a
  public roadmap.
- **Core features**: navigation to Nutrition, Workouts, Articles (in-depth,
  case studies, product press, app insights), Knowledge Base, Tools (five
  calculators), Roadmap; monthly newsletter; annual report.
- **UI & interaction**: content-led marketing; every product claim is backed
  by a long-form article. The site itself is a pattern worth noting: the
  product explains its own algorithm in public.
- **Strengths / complaints**: n/a (marketing page).
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Keep an in-repo "how the estimate works" page per engine, linked from the UI's info icon (we already have `docs/spec.md` and evidence registers; this is a user-facing summary) | Cross-cutting | S | fits |

- **Sources**: https://macrofactor.com/

### MacroFactor Nutrition (macrofactor.com/macrofactor/)
- **What it is**: subscription macro tracker and diet coach. Prices on the
  page: USD 11.99 per month, 47.99 per six months, 71.99 per year; 7-day free
  trial; claims ≈ 500,000 users and a 4.8 store rating. Ad-free, data
  export at any time. No web/desktop app (planned).
- **Use case & user**: people who cut, bulk or maintain and want targets that
  adapt to their measured expenditure rather than a calculator guess.
- **Core features**:
  - Macro programs in three modes: *coached* (app sets calories and macros),
    *collaborative* (app sets the weekly calorie budget, user sets macros),
    *manual* (user sets everything, no adjustments). **Correction
    (2026-12-18):** coached diet styles are balanced, low-fat (the
    carb-focused, "performance" option), low-carb and keto; then an opt-in
    calorie floor (standard 1,200 kcal/day), training type (lifting, cardio,
    both, none; mainly changes protein), and even or shifted calories across
    the week within the weekly budget (verified on help.macrofactorapp.com,
    2026-12-18). Fasting days.
  - Expenditure settings: a manual initial estimate instead of their formula
    and a "static" mode that fixes expenditure and stops weekly updates
    (verified, 2026-12-18).
  - Food logger: verified database (≈ 1.36 M searchable items, of which about
    26,500 are micronutrient-complete common foods from research databases).
    Two sources: research databases and user submissions checked by people
    before they go public; an older third-party database stays as a barcode
    fallback (verified, 2026-12-18). Barcode and
    nutrition-label scanning, AI photo / text / voice logging, recipe import
    from URL or cookbook photo, custom foods and recipes, copy/paste of
    foods, meals or whole days, "smart history", quick-add of calories and
    macros, metric/imperial.
  - Coaching: cut/bulk/maintain goals, weekly adjustments, adherence-neutral
    logic, goal ETA, chosen rate of change, goal changes at any time.
  - Analytics: expenditure estimate, weight trend, habit/streak views,
    weekly/monthly/historical averages, top contributors per nutrient,
    nutrient timing, Apple Health / Google Fit, widgets.
  - Tracking: macros, full micronutrients, weight, body measurements,
    progress photos, steps, period tracking.
  - Watch-free by design: they do not use wearable calorie estimates for
    expenditure because those are inaccurate; steps are used only as an
    optional modifier (see Part 3).
  - The FAQ gives a compact public description of the expenditure
    calculation (Part 3) and names partial logging as its main weakness.
  - Historical seed: entering about 30 days of earlier weight and nutrition
    data (on the habits tab, or synced from Apple Health / Google Fit) starts
    the expenditure estimate as if the app had been used for a month. With
    consistent logging the estimate needs about 2–3 weeks to settle and
    reacts to real changes within 1–2 weeks (verified on
    help.macrofactorapp.com, 2026-12-18).
- **UI & interaction**: dashboard home with customisable tiles; timeline food
  log; a bottom "+" quick-actions button and a configurable shortcuts
  toolbar (1 to 14 shortcuts); dark and light themes; nutrient accent
  colours; neutral colours when over target (Part 5).
- **Strengths / complaints**: praised for the algorithm, logging speed and no
  ads; complaints in reviews and competitor blogs are price (no free tier),
  learning curve of "trend weight" and "expenditure" jargon, a dense
  dashboard for newcomers, and barcode coverage outside the English-speaking
  markets. Their own help article lists excellent barcode coverage for the
  US, Canada, UK, Australia, Ireland, New Zealand, Japan, France and Spain,
  with Germany improving; Czechia is not named, and the label scanner is
  tuned for US and Canadian labels (verified on help.macrofactorapp.com,
  2026-12-18). Third-party sources are partly competitor marketing; treat as
  indicative.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Three program modes (coached / collaborative / manual): in coached the engine sets kcal and macros; collaborative: engine sets kcal, Kuba sets macro split; manual: fixed targets, no weekly update | Nutrition / Energy | M | needs owner decision (adds a setting to `nutrition-targets-v1`) |
| Per-weekday targets (training vs rest day kcal) with the weekly sum fixed | Nutrition | M | needs owner decision; D19 removed the weekend shift, so only if Kuba asks for it |
| Seed the energy estimate from back-filled history (we already import Trenda CSV; show "estimate seeded from N imported days") | Energy | S | fits |
| Data export at any time, ad-free, no account: we already have this (D2, D4); say so on the Data screen | Cross-cutting | S | fits |
| Period tracking and cycle-aware weight trend | Energy | M | conflicts: cycle module is out of scope for 1.0 (spec §3) |
| AI photo / voice logging | Nutrition | L | conflicts: needs a cloud model (D2 no backend) and sends food photos off device |

- **Sources**: https://macrofactor.com/macrofactor/ ;
  https://macrofactor.com/macrofactors-algorithms-and-core-philosophy/ ;
  help.macrofactorapp.com/en/articles/ 25 (database coverage), 46 (food
  search database), 34 (coached program options), 64 (static expenditure),
  70 (manual initial estimate), 26 (interpreting expenditure changes),
  213 (label scanner)

### MacroFactor Workouts (macrofactor.com/workouts/)
- **What it is**: separate subscription app (same prices, bundle discount),
  launched January 2026 (release notes 1.0.1, 2026-01-12); version 1.5.0 on
  2026-12-03. Claims ≈ 200 k downloads, 4.8 rating.
- **Use case & user**: lifters who want a structured strength / hypertrophy
  programme that adjusts load and reps automatically, or a detailed log for
  their own programme.
- **Core features**:
  - *Smart Generation*: programme from goal, experience, days per week,
    session length (now per workout) and equipment; 21 splits (full body,
    upper/lower, PPL, push/pull/hinge/squat variants, bro split …);
    periodisation static, linear, reverse linear, undulating; advanced
    options for upper/lower balance, compound vs isolation share,
    push/pull and horizontal/vertical ratios, rep ranges and average RIR per
    movement type, must-have exercises, machines vs free weights.
  - *Smart Progression*: load and rep targets update set-to-set and
    workout-to-workout from logged performance and RIR (rule in Part 4);
    weight-first or reps-first adjustment; optional rep-range expansion;
    "weight match" to keep the previous set's load; one-tap fixes when
    equipment increments block progression; a change log of plan edits made
    during a session.
  - Logger: sets, reps, RIR (0 to 6+, optional), rest timer per exercise,
    drop sets, failure sets, partial reps, myo-reps, supersets, left/right
    sides, notes, smart warm-up suggestions (custom schemes, hide completed
    warm-ups), exercise swaps with suggestions, skip an exercise for a day.
  - Equipment: gym profiles (home, commercial, travel) with bars, plate
    denominations and machines; plate calculator; photo of a pin-loaded
    weight stack to read its increments.
  - Library: ≈ 1,200 exercises with three-angle video demos and cues.
  - Analytics: exercise history, estimated strength trend, total volume, rep
    changes; sets and volume per muscle group (week / month / year / all);
    *Levels* tab with a body map of average weekly sets per muscle (it
    explicitly does not reflect load or effort); PRs; customisable
    dashboard; planned per-muscle strength levels against anonymised
    population benchmarks. Verified details (help.macrofactorapp.com,
    2026-12-18): Levels offers 1 week, 1 month and 3 months, front and back
    views, and tapping a muscle lists the exercises that contributed sets;
    the Volume view splits **resistance volume** (external load) from
    **bodyweight volume** (pull-ups, push-ups, dips), so bodyweight work is
    counted rather than ignored.
  - Defaults worth noting (verified, 2026-12-18): "initial log fill" can be
    the Smart Progression targets or simply the previous workout's values
    (what our M3c logger does); smart warm-ups are on by default and scale
    from the working load; the plate calculator takes the total bar weight
    and shows plates per side from the chosen bar and the gym's plates.
  - Platform: Apple Health write, iOS Live Activity (set and rest timer on
    the lock screen), audible rest alerts over music, basic cardio entries.
    **Correction (2026-12-18):** the public roadmap still lists a standalone
    Apple Watch app (and a Wear OS app) for Workouts as *planned*; the first
    pass listed a Watch app as shipped, which probably mixed it up with the
    nutrition app's Watch app (2025). **Correction (2026-12-31):** the Apple
    Watch app for Workouts has shipped since (December newsletter).
  - Import: programmes from a strict spreadsheet format (exact exercise
    names) and purchased Jeff Nippard programmes; **no import of past
    workout history from other apps**.
  - Shares body weight, metrics, photos, habits with the nutrition app; no
    shared coaching between training and nutrition at launch.
- **UI & interaction**: exercise search mirrors the nutrition "plate": added
  exercises slide into a tray above the search. Progression is presented as
  targets on each set (weight × reps @ RIR), so the default action is to
  confirm. Kuba's screenshots (2026-12-18) show the programme builder with a
  per-muscle weekly set count at the top, one row per week listing set
  counts with rep ranges and small RIR badges, and a "Set Levels" body map
  shaded by average weekly sets over one month.
- **Strengths / complaints**: praised for progression logic, substitutions
  and equipment awareness; complaints (Play Store snippets, one blog) are a
  clumsy dashboard, an overwhelming equipment list, missing exercises,
  occasional crashes or unsaved entries, and in the beta a progression that
  felt "off". Small, self-selected samples.
- **Ideas for us**: see Part 4 (comparison with our M3c logger).
- **Sources**: https://macrofactor.com/workouts/ ;
  https://macrofactor.com/annual-report-2026/ ; Workouts release notes via
  https://macrofactor.com/wp-json/wp/v2/posts?categories=1803 ;
  help.macrofactorapp.com/en/articles/ 305, 372, 373 (smart progression;
  read in full 2026-12-18, earlier from search snippets), 280, 342 (muscle
  groups, levels), 304 (warm-ups), 313 (plate calculator); 385 and 343
  still from search snippets; screenshots shared by Kuba, 2026-12-18;
  https://gainframe.app/blog/macrofactor-workouts-review/ ;
  https://play.google.com/store/apps/details?id=com.sbs.train

### Articles index (macrofactor.com/articles/)
- **What it is**: free evidence-review library by their research staff,
  organised in series; each article ends with a reference list.
- **Use case & user**: education and marketing for the apps.
- **Core features**: categorised below (English posts from the site's post
  index; dates 2021–2026). Article count per category from the site.

| Category | Titles (abridged) | Relevance to us |
| --- | --- | --- |
| **Algorithm and coaching (product posts)** | Algorithms and core philosophy (2021); V3 expenditure algorithm (2024); How accurate is the expenditure algorithm (2025); Expenditure modifiers (2025); Adherence neutral (2023); MF Coach check-in modules (2024); Goal-setting revamp and dynamic maintenance (2024) | **High**: energy engine, M6, Today/Energy UI |
| **Food logging UX (product posts)** | New food logger and "plate" (2022); Fastest food logger and FLSI method (2022, 2025 update); Timeline-based food log 2.0 (2023); Label scanner (2023); AI photo logging (2025); Favourite foods (2025); 10 features you might have missed (2026) | **High**: M3d |
| **Dashboard and design** | Dashboard revamp and Strategy page (2022); Widgets (2023); Body metrics and photos (2023); Nutrient explorer (2023); Dashboard customisation (2024); New look / rebrand (2025); Apple Watch (2025) | Medium: UI |
| **Bulking and cutting series (3)** | Should I bulk or cut; How fast to gain; How fast to lose | **High**: goal-rate presets |
| **BMR series (11)** | Best BMR equations; determinants; sex; age; athletes; weight loss and BMR; weight gain and BMR; their own BMR equations; range of BMRs; PCOS; fast/slow metabolisms | Medium: starting estimate (we use Mifflin–St Jeor ± 10 %) |
| **Nutrition fundamentals (18)** | Protein amount, quality, timing, distribution, max per meal; carbs, fat, fibre (types; does fibre have calories); counting macros; carb timing; keto; supplements (health, body composition, performance), multivitamin | Medium: `nutrition-targets-v1`; supplement articles: facts for `x-6`, no advice (D16); **corrected 2026-12-31**, see *Third review* |
| **Workout nutrition (3)** | Pre-, intra-, post-workout nutrition | Low–medium (timing copy) |
| **Training** | Reps in reserve; warm-ups; rest times between sets; benefits of exercise; menstrual cycle and performance | Medium: strength copy (we already grade rest, warm-up, RIR in `strength.md`) |
| **Behaviour and habits (5 + others)** | Habit series; behaviour change; mindful eating; cheat meals; logging for loss; tracking on vacation; tips for low calories / bulking / bad schedules / transformations | Medium: logging UX, copy tone |
| **Body composition and physiology** | Body composition assessments; recomposition; reverse dieting; refeeds and diet breaks; set points; maintaining weight loss; spot reduction; sleep, weight and exercise; alcohol; menopause; organic food; sugar substitutes; understanding nutrition data; problems with calorie counting; wearables | **High** for: wearables, refeeds/diet breaks, nutrition-data error, reverse dieting; rest low |
| **Micronutrients series (5)** | Categories, targets, tracking precision, which to monitor, perspective | Low for 1.0 |
| **App insights (7)** | Comparisons with MyFitnessPal, Cronometer, Cal AI; FLSI 2025; features you missed; expenditure modifiers; algorithm accuracy | Medium |
| **Case studies (35)** | User stories 2022–2026 | Low (format only) |
| **Release notes / Monthly newsletter** | 70 app and 6 Workouts release notes; 59 newsletters | Used for roadmap |

- **Summaries of the articles most relevant to our engines** (our words):
  1. *Algorithms and core philosophy* (2021). Expenditure is solved from
     energy balance: intake minus the energy implied by the change in trend
     weight. Start: custom BMR equations times activity factors that split
     daily-life activity from deliberate exercise. The estimate begins to
     move after about a week and settles after 14–30 days. Trend: a
     recency-weighted average over a long window. Known weak cases: lasting
     weight shifts that are not tissue (starting creatine, big change in
     carbs or fibre) and multi-day extreme activity (a cycling week); their
     advice is to skip the weekly check-in until it has passed. After gaps
     the last high-confidence estimate is carried forward. Macro priority on
     very low targets: fat floor first, then protein, then carbs.
  2. *V3 expenditure algorithm* (2024). Frames the core trade-off (long
     window = stable but slow; one week = fast but noisy). V3 reduces false
     signals from short-term weight jumps (diet-phase start, water "whoosh",
     menses, creatine) with undisclosed techniques; day-to-day updates about
     35 % smaller and turns detected 1–5 days earlier than V2. Missing data:
     V2 needed 6 of 7 logged days; V3 pauses only with more than 3 of 7 days
     missing and internally estimates intake on unlogged days (mean error
     ≈ 13 %). Bias fix: symmetric energy cost for gain and loss (takeaway 3).
     Validation by comparing predicted with observed weight change.
  3. *How accurate is the expenditure algorithm* (2025). Method: 748 new
     users of a 100-day challenge, after excluding consistent partial
     loggers (days < 50 % of the week's other logged days). Metric:
     predicted vs observed weight change per rolling 30 days and cumulative.
     After 3–4 weeks the median implied expenditure error is ≈ 135 kcal/day
     (typical 60–240) vs ≈ 335 kcal/day for a TDEE formula; over 100 days
     ≈ 4.4 % of TDEE; better than the formula for ≈ 94 % of users; a quarter
     of the 100-day error comes from the starting estimate. App-derived,
     unpublished data: evidence `low`, but a useful benchmark.
  4. *Expenditure modifiers* (2025). (a) Re-weighting within V3 on the
     stability/responsiveness frontier. (b) Optional step-count modifier:
     steps nudge the trend of the estimate, never add calories per day.
     (c) Goal-aware prior: users who aim to lose weight start with a lower
     estimate, by about 4 × the target weekly rate (% of body weight); the
     same nudge is applied when a goal changes (≈ 6 % up when switching
     from −1 %/wk to +0.5 %/wk, phased in over two weeks). Also raised
     protein targets for lifters (expressed per kg fat-free mass).
  5. *Adherence neutral* (2023). Two parts: no shame design (no red numbers,
     no "bad food" labels, no pop-ups when over target) and no compensation
     logic (each week is a fresh unit). Argument: shame and rigid restraint
     predict worse adherence and less honest logging; honest logging makes
     the estimate better.
  6. *MF Coach* (2024). The weekly check-in becomes a sequence of optional
     "modules" chosen from the user's data, e.g. partial-logging review:
     explain, show flagged days, ask to confirm, then mark confirmed days as
     incomplete. Each module can be skipped or silenced; a "fast check-in"
     skips all of them.
  7. *Goal features* (2024). Goal wizard: direction, target weight, rate,
     projected end date, summary. *Dynamic maintenance*: maintain a target
     trend weight; if the trend drifts outside a band, a small deficit or
     surplus is set until it returns. Goals can be pursued on scale weight
     or trend weight.
  8. *Bulking and cutting series* (2024). Cut: 0.25–1 % body weight per week
     as a default band, functional range 0.1–1.5 %, absolute cap about
     1 kg/week, rates shown as named tiers with a relative deficit (< 5 % up
     to > 30 %). Bulk: rate depends on training status (beginner,
     intermediate, experienced) with four tiers each, plus an absolute
     kg/week cap because % of body weight does not scale for heavy people.
  9. *Refeeds and diet breaks* (2023). Conclusion: in common diet scenarios
     neither meaningfully changes fat loss or expenditure; a break is just
     eating at the current expenditure estimate for a while. Consistent with
     our D13 (no "diet break every 8–12 weeks" rule).
  10. *Wearables* (2022, updated). Wrist devices mis-estimate energy
      expenditure; added exercise does not add one-for-one to total
      expenditure (energy compensation). Supports D12 and our refusal to add
      watch calories to TDEE.
  11. *Understanding nutrition data* (2025). Label and database values are
      imprecise (Atwater factors, food matrix, cooking), but a consistent
      bias in logging is absorbed by an expenditure estimate that is itself
      computed from logged intake. Supports D25's `assumed` food values.
  12. *Reps in reserve* and *Rest times* (2026). RIR estimation tips
      (people tend to under-estimate RIR; occasional sets to failure
      recalibrate); rest about 1–2 min for most hypertrophy work, 3–5 min
      for heavy compounds. Already covered by our `strength.md` rules.
- **UI & interaction**: long-form, tables, charts redrawn from the studies;
  reference list per article.
- **Strengths / complaints**: n/a.
- **Ideas for us**: covered in Parts 3–5 and the ranked list.
- **Sources**: https://macrofactor.com/articles/ ;
  https://macrofactor.com/wp-json/wp/v2/posts (post list and bodies);
  article URLs as https://macrofactor.com/<slug>/ for the slugs
  `macrofactors-algorithms-and-core-philosophy`, `expenditure-v3`,
  `algorithm-accuracy`, `expenditure-modifiers`, `adherence-neutral`,
  `mf-coach`, `goal-features`, `bulk-or-cut`, `bulking-calculator`,
  `cutting-calculator`, `refeeds-diet-breaks`, `wearables`,
  `understanding-nutrition-data`, `reps-in-reserve`,
  `rest-times-between-sets`, `how-much-protein`, `problems-with-calorie-counting`

### Exercise calorie calculator (macrofactor.com/exercise-calorie-calculator/)
- **What it is**: free web calculator for the *extra* energy of one exercise
  bout.
- **Use case & user**: one-off estimates (fuelling, a hike), explicitly not
  for daily target adjustments.
- **Core features**: inputs duration, activity, body size and fat %,
  training frequency; output is a best estimate **and a probable range**;
  subtracts resting expenditure and applies an energy-compensation
  adjustment (based on MET compendium values and constrained-energy
  research); heuristic for walking ≈ 1 kcal per kg per km.
- **UI & interaction**: form above, long explainer below, key references
  listed.
- **Strengths / complaints**: n/a.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Never add exercise kcal to TDEE or targets; if we ever show a session's energy cost (1.1 cardio), show a range, net of resting expenditure, labelled `estimated`, low confidence | Energy | S | fits (rule 2; D12) |

- **Sources**: https://macrofactor.com/exercise-calorie-calculator/

### Case studies (macrofactor.com/case-study/)
- **What it is**: 35 user stories (2022–2026), all with the same shape:
  background, "before MacroFactor", results and favourite feature, advice.
- **Use case & user**: social proof.
- **Core features**: weight-trend and expenditure screenshots per user.
- **UI & interaction**: n/a.
- **Strengths / complaints**: testimonials, not evidence.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| None for the product; for our own M7 live-use note, use the same structure (baseline, what changed, what the estimates showed, what the data could not tell) | Cross-cutting | S | fits |

- **Sources**: https://macrofactor.com/case-study/ ;
  https://macrofactor.com/wp-json/wp/v2/posts?categories=19

### Product press (macrofactor.com/product-press/)
- **What it is**: 24 launch posts (2021–2026). Most useful ones are
  summarised in Part 1 (articles) and Parts 3–5: algorithm V3, food logger,
  timeline 2.0, label scanner, AI logging, favourites, widgets, body
  metrics, nutrient explorer, dashboard revamp and customisation, goals,
  MF Coach, new look, annual reports 2022–2026.
- **Ideas for us**: see Parts 3–5.
- **Sources**: https://macrofactor.com/product-press/

### App insights (macrofactor.com/app-insights/)
- **What it is**: 7 posts: comparisons with MyFitnessPal (2022, 2025),
  Cronometer and Cal AI (2026), the 2025 FLSI update, "10 features you might
  have missed", expenditure modifiers, algorithm accuracy.
- **Core features worth noting**: the comparisons argue on two axes only,
  logging speed (FLSI) and adaptive expenditure vs static formula; the
  feature list adds *log by calories* (pick foods, enter the kcal you want,
  the app solves the serving), *explode a recipe* into editable
  ingredients, *save a meal as a recipe*, shareable recipe links, receipt
  or menu photo + text for AI logging.
- **Ideas for us**: see Part 5 (M3d).
- **Sources**: https://macrofactor.com/app-insights/ ;
  https://macrofactor.com/fastest-food-logger-2025/ ;
  https://macrofactor.com/10-macrofactor-features/

### Public roadmap (feedback.macrofactorapp.com/en/roadmap)
- **What it is**: a public voting board run on a third-party feedback
  portal: users submit requests and upvote; the team sorts them into
  columns. **Correction (2026-12-18):** the first pass could not reach it
  and reconstructed a "roadmap" from newsletters; the real board is below
  (read 2026-12-18 from the data embedded in the page; vote counts rounded,
  as of that day). It has five visible columns and **no "in progress"
  column**; shipped work is announced in release notes and newsletters
  rather than moved across the board.
- **Planned, nutrition app (7 of 7)**: a water / hydration tracker with a
  quick liquids menu (≈ 5.7k votes); a web app alpha ("actively working on
  it", ≈ 5.5k); an alcoholic-drink calculator that derives calories from
  volume and alcohol percentage (≈ 4.8k); grams as the default serving for
  foods never logged before (≈ 2.5k); an option to show every search result
  per 100 g (≈ 1.6k); net carbs in the log summary (≈ 1.4k); a volume unit
  for water (≈ 0.8k).
- **Planned, Workouts app (2 of 2)**: Apple Watch companion app (≈ 2.1k;
  shipped by 2026-12-28)
  and Wear OS companion app (≈ 0.4k).
- **Under consideration (31 items; the 21 we could see, by votes)**: import
  sleep (≈ 14.7k, the most-voted item on the whole board; their blurb asks
  whether sleep relates to expenditure or eating); weight sub-goals /
  milestones (≈ 7.2k); meal-planning support (≈ 7.0k); weigh-in reminder
  notifications (≈ 6.9k); recurring meals offered as one-tap suggestions on
  the timeline (≈ 6.1k); meal suggestions to fill the day's remaining
  macros (≈ 5.4k); a bowel-movement tracker (≈ 4.6k); **flagging
  low-quality branded entries with basic checks** (≈ 4.1k); fasting timer
  (≈ 4.0k); period overlay on the weight trend (≈ 3.7k); sharing meals or
  the food log (≈ 3.4k); weight widget (≈ 2.6k); quick-add from the label
  scanner (≈ 1.9k); period data import/export (≈ 1.8k); prepare/edit a
  recipe from the timeline (≈ 1.6k); meal-time notifications (≈ 1.2k);
  searchable custom food icons (≈ 1.2k); negative calories/macros (≈ 0.9k);
  custom calorie distribution in coached plans (≈ 0.5k); editing a past
  goal (≈ 0.4k); reordering food-logging tabs (≈ 0.4k); stone/lb unit
  (≈ 0.2k).
- **Won't do (7 of 7), with their reasons in short**: wearable integrations
  beyond Apple Health and Health Connect (they integrate only through the
  phone's health platform); family plan (flat pricing); a "vacation mode"
  for expenditure (the algorithm already handles logging gaps); adding
  activity calories to the calorie target (points to their wearables
  article); cost of foods and recipes; a reverse-diet goal (they do not
  recommend it; use the slowest gain rate instead); micronutrients as % of
  daily value on custom foods.
- **Completed column (6)**: the annual summaries for years 1–5 and "more
  efficient plate recommendations" (November 2026).
- **Announced elsewhere, not on the board** (2026 newsletters and annual
  report, unchanged from the first pass): shipped: Workouts app, Live
  Activity, Apple Health write, 21 splits and advanced programme options,
  custom RIR patterns, snap-a-recipe, AI logging upgrades, label scanner for
  more languages, shortcuts revamp, tablet/landscape layouts. In beta or
  announced: *Weight Trend V2* (marked "experimental"): a smoother that may
  revise past trend values as new weigh-ins arrive, with a choice between
  weight-only, goal-rate-only or blended trend; cycle-aware weight trend;
  food-log drag and drop, expand/collapse recipes, time-based "copy from
  past days" predictions, new food detail view; App Intents / Android
  AppFunctions so external AI agents can log; German translation; Workouts:
  more videos, more programme customisation, per-muscle *strength levels*
  against anonymised benchmarks, refined strength estimation.
- **Historic vote counts** (from their posts): steps import ≈ 5,700 votes,
  widgets ≈ 3,000, label scanner ≈ 2,600, body metrics and photos ≈ 1,500
  each.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Label any new estimator "experimental" in the UI while it runs side by side with the old one (their Weight Trend V2 beta does this); for us: show `ewma-v1` next to `legacy-ewma-v0` with its `algorithmVersion` until Kuba switches (M6) | Energy | S | fits (D7, D8) |
| Plausibility flag on foods (their "flag low-quality branded entries" request): warn when kcal differs from 4/4/9 × protein/carbohydrate/fat by more than a tolerance, or when salt, sugar or fat per 100 g is physically implausible; the food stays usable but shows the warning and quality `assumed` | Nutrition | S | fits (rule 3); catches errors like a bread entry in Open Food Facts with salt 0.003 g/100 g (see `apps/nutrition-and-recipes.md`) |
| No "vacation mode": gaps are handled by the engine (hold the estimate, mark it stale, carry forward), as in E3/E4 | Energy | S | fits; their won't-do reasoning matches ours |
| Show sleep next to energy and intake data (their most-voted request); we already log sleep for the circadian engine | Circadian / Energy | S | fits as a display; any claim that sleep changes expenditure needs an evidence entry first (rule 7) |
| Alcoholic-drink helper: kcal from volume × ABV × ethanol density (0.789 g/ml) × 7 kcal/g, plus any carbohydrate from the label; logged as `estimated` | Nutrition | S | fits (physical conversion, not a recommendation); needs owner decision whether wanted |
| Grams as the default serving and an optional per-100 g view in search | Nutrition | S | fits (EU labels are per 100 g) |
| Weigh-in or meal-time reminder notifications | Cross-cutting | M | conflicts in 1.0: notifications out of scope; honest variant is an in-app prompt on the Today view |
| Cycle-aware weight trend, period overlay | Energy | L | conflicts: cycle module out of scope (spec §3) |
| Agent / shortcut integrations | Cross-cutting | L | conflicts: needs native wrapper or backend (D2, D12) |

- **Sources**: https://feedback.macrofactorapp.com/en/roadmap and
  https://feedback.macrofactorapp.com/en/feature-requests (read
  2026-12-18) ; https://macrofactor.com/annual-report-2026/ ;
  https://macrofactor.com/mm-july-2026/ ; https://macrofactor.com/mm-oct-2026/ ;
  https://macrofactor.com/mm-sept-2026/ ; https://macrofactor.com/mm-april-2026/ ;
  https://macrofactor.com/dashboard-customization/ ;
  https://macrofactor.com/widgets-announcement/ ;
  https://macrofactor.com/label-scanner-announcement/ ;
  https://macrofactor.com/body-metrics/

### BMR calculator (macrofactor.com/bmr-calculator/)
- **What it is**: free calculator with their own BMR equations (2024).
- **Core features**: builds on the Cunningham and Oxford/Henry equations
  and changes four things: allometric (non-linear) scaling with body size,
  a non-linear age term (little change before about 60), an athlete term
  (meta-analysis of about 30 studies), and adjustments for being in a
  deficit or weight-reduced (BMR assumed 5–8 % lower when losing). Text
  stresses that equations are rough because organ mass dominates BMR, and
  that the normal adult range is wide.
- **UI & interaction**: single result; the explainer discusses the range.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Keep Mifflin–St Jeor ± 10 % as the seed (nutrition.md, frankenfield-2005); show the seed as a band and replace it visibly once data-driven estimates start | Energy | S | fits |
| Optional "deficit-aware" seed (lower the seed when the goal is cut) | Energy | S | needs owner decision; needs a new `algorithmVersion`; evidence low until Rosenbaum 2010 / Leibel 1995 are verified |
| Their own equations | Energy | – | not used: no peer review (D25, D26). **Correction (2026-12-31):** they are published in an article, this line said they were not |

- **Sources**: https://macrofactor.com/bmr-calculator/ ;
  https://macrofactor.com/macrofactors-bmr/

### Bulk or cut quiz (macrofactor.com/bulk-or-cut/)
- **What it is**: article plus quiz on choosing a phase.
- **Core features**: default advice is maintain or bulk unless there is a
  reason to cut; health-based cut thresholds of about 25 % body fat (men)
  and 35 % (women) from population data; argues, from their own subject-level
  meta-regression, that starting body fat does not predict lean-mass gains
  with training (so "cut first to build muscle better" is not supported).
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| A neutral goal picker: no default to "lose", each mode explained in one line (they do not nudge toward weight loss) | Nutrition | S | fits |
| Body-fat thresholds for "should cut" | Nutrition | S | needs owner decision; evidence `low` until primary sources are checked; we do not measure body fat |

- **Sources**: https://macrofactor.com/bulk-or-cut/

### Bulking calculator (macrofactor.com/bulking-calculator/)
- **What it is**: article plus calculator for weight-gain rate.
- **Core features**: reviews five trials (Rozenek 2002, Smith 2021, Helms
  2023, Sanchez 2024, Garthe 2013) and recommends rates by training status:
  beginners can gain faster with little fat; experienced lifters mostly add
  fat when gaining faster. Training status is defined by rate of strength
  gain (≈ 2 %/week, ≈ 1 %/week, well below 1 %/week). Tiers per status from
  conservative to extremely aggressive, plus absolute kg/week caps. Advice to
  slow the bulk when strength progress slows.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Bulk presets by training status, with status suggested from our own strength data (e1RM trend per week from `e1rm-v1` / `stall-v1`) and confirmed by Kuba | Nutrition / Strength | M | needs owner decision; evidence `low` until the five trials are verified; would change nutrition.md goal-rate row |
| Cap goal rates in kg/week as well as % body weight | Nutrition | S | fits (convention) |

- **Sources**: https://macrofactor.com/bulking-calculator/

### Cutting calculator (macrofactor.com/cutting-calculator/)
- **What it is**: article plus calculator for weight-loss rate.
- **Core features**: leans on a meta-analysis (Murphy and Koehler) that lean
  mass loss grows with deficit size; default 0.25–1 % body weight per week,
  wider functional range 0.1–1.5 %, ≈ 1 kg/week upper limit; named tiers
  with relative deficit (% of TDEE). Allows adjusting the rate mid-diet by
  motivation.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Show goal presets as named tiers with both % body weight per week and the implied relative deficit (% of the current TDEE estimate, with its range) | Nutrition / Energy | S | fits (our presets exist: cut ≈ 0.5–1 %/wk) |
| Verify Murphy 2022 meta-analysis for the cut-rate row in nutrition.md | Nutrition | S | fits (evidence work) |

- **Sources**: https://macrofactor.com/cutting-calculator/

---

## Part 2: what MacroFactor says about itself, in one table

| Topic | What they do | Public detail |
| --- | --- | --- |
| Expenditure | Intake − energy of trend-weight change, daily update, weekly use; uses about three weeks of data | Principle public (help article "Expenditure", verified 2026-12-18); V3 techniques secret |
| Weight trend | Missing weigh-ins filled by linear interpolation, then a recency-weighted moving average; V2 beta smoother can revise the past | Interpolation and weighting principle public (verified 2026-12-18); no constants published |
| Starting estimate | Own BMR equations × own activity factors (life vs exercise split); goal-aware nudge; user may enter a manual starting value or fix a static value | Equations published as a calculator and, **corrected 2026-12-31**, with all constants in an article |
| Missing intake | Infer intake on unlogged days (most errors < 15 %); continuous updates need ≥ 4 of 7 days logged and ≥ 1 weigh-in a week, otherwise status "holding" | Thresholds public (verified 2026-12-18) |
| Partial logging | Flag day < 50 % of the week's other logged days; confirm in check-in; confirmed days ignored | Rule public (accuracy article); module verified in help |
| Water swings | Damped by V3 (method secret) | Examples only |
| Energy density | Symmetric for gain and loss since V3; fat ≈ 39.5 MJ/kg, lean ≈ 7.6 MJ/kg as background | Public |
| Accuracy | ≈ 135 kcal/day median error after 3–4 weeks; ≈ 4.4 % of TDEE over 100 days; modifiers claimed 6–8 % better month-to-month | App data, not peer reviewed |
| Versions | V1, V2, V3 selectable by the user in Settings; V3 recommended | Public (verified 2026-12-18) |
| Uncertainty in UI | **Correction (2026-12-18):** a shaded "flux range" around the expenditure line (screenshot shared by Kuba; help article "Expenditure Version"). Defined as how much the estimate is moving, not as an error or confidence interval | Meaning public, computation not |

---

## Part 3: expenditure and weight trend vs our `legacy-ewma-v0`

### Our v0 (for comparison)
EWMA of weight with alpha 0.1 (alpha 0.02 when the swing exceeds 1.5 % of
trend), EWMA of intake with alpha 0.1, TDEE = intake trend − (trend weight
change over 7 *records* / 7) × 7700 kcal/kg; missing intake imputed with the
median of the previous 7 effective values (which may themselves be imputed);
first missing intake becomes 0; 0 kcal treated as missing. Confidence `low`
below 28 records, `moderate` from 28; no range. Known issues: spec §6.1–6.7.

### Side by side

| Aspect | `legacy-ewma-v0` | MacroFactor (public description) | Gap that matters |
| --- | --- | --- | --- |
| Weight smoothing | One-sided EWMA, alpha 0.1, outlier alpha 0.02 above 1.5 % swing | Gaps linearly interpolated per calendar day, then a recency-weighted average; V3 damps transient jumps more; V2 trend beta revises past values | §6.2: our threshold misses typical water spikes |
| TDEE window | 7-record trend difference | About three weeks of data (help article on weigh-in frequency); tuned on a stability/responsiveness frontier | §6.3: 7 days too short |
| Calendar handling | Records, not days | Days (missing weigh-ins tolerated) | §6.5 |
| Missing intake | Median imputation feeding later imputations; first missing = 0 | Model-based intake guess on unlogged days, pause if > 3 of 7 missing, carry forward last confident estimate after long gaps | §6.1, §6.6 |
| Zero intake | Treated as missing | Zero-kcal days treated as "not logged" in their partial-logging rule | §6.7 (we want 0 to be loggable; keep `null` = missing) |
| Partial days | Not detected | Flagged (< 50 % of the week's other days), user confirms | New idea |
| Energy density | 7700 kcal/kg, symmetric, `assumed` | Symmetric since V3 | Keep symmetric |
| Start | `baselineCals` 2500 | BMR × activity, goal-aware | Seed with Mifflin ± 10 % (nutrition.md) |
| Evaluation | Golden-fixture parity only | Predicted vs observed weight change, error distribution, stability metric | New tool |
| Uncertainty shown | Confidence label only | Shaded "flux range" (how much the estimate is moving), no stated confidence (corrected 2026-12-18) | We should add the range and say what it means (rule 2) |

### Ideas for `ewma-v1` (M6) and later versions

Every item that changes a stored or displayed estimate needs a new
`algorithmVersion` and a changelog entry (rule 4). Items marked *tool* do
not change estimates. Version names are proposals.

| # | Idea | Addresses | Version | Effort | Fit |
| --- | --- | --- | --- | --- | --- |
| E1 | **Backtest harness**: for each day d with enough history, predict the next 30 days' trend-weight change from logged intake and the TDEE estimate at d (constant 7700 kcal/kg), compare with the observed change; report median absolute error, cumulative error per day, share of months with implied error < 5 / 10 / 20 % of TDEE, and stability (mean absolute day-to-day change of TDEE). Run on golden scenarios and, locally, on Kuba's export (never committed, D22) | M6 "side by side" | *tool* (`tools/energy-backtest`) | M | fits |
| E2 | **Calendar-day regression window**: TDEE = mean intake over the window − slope of trend weight (kg/day, least squares over calendar days) × energy density; window 14–28 days chosen on the E1 frontier; range from residual variance of the slope | §6.3, §6.5 | `ewma-v1` | M | fits (already the §6 plan; E1 supplies the choice) |
| E3 | **No imputation in the point estimate**: intake mean uses logged days only; the number of missing days widens the range; below 4 logged days in the last 7, hold the last estimate and mark it `stale` with the date it was last updated | §6.1, §6.6 | `ewma-v1` | S | fits (rule 3) |
| E4 | **Carry forward after a gap**: when logging resumes after a gap (sick, travel flags or no data), restart from the last estimate whose confidence was ≥ moderate, not from baseline | §6.6 | `ewma-v1` | S | fits |
| E5 | **Partial-day flag**: a day whose logged kcal is < 50 % of the median of the other logged days that week gets `suspectedPartial`; Kuba confirms in the weekly review; confirmed days become `missing` for the energy engine (the food log itself is unchanged) | new | `ewma-v1` (flag affects inputs) | M | fits (rule 3); threshold is a convention, evidence `unknown` |
| E6 | **Robust weight update**: clip or Huber-weight the weight residual against the trend (e.g. residual scaled by a rolling MAD), so a +1.6 kg water spike moves the trend little; the clipped part is reported as noise in the range | §6.2 | `ewma-v1` | M | fits (already the §6 plan) |
| E7 | **Known-event damping**: if a day carries `sick`, `travel` or a new `creatineStart`/`dietChange` flag, down-weight weight readings for N days and say so in `basis` | §6.2, their creatine/carb case | `ewma-v1.1` | M | needs owner decision (new flags = storage change, rule 9) |
| E8 | **Symmetric energy density guard**: one density for gain and loss; a unit test asserts that a weight-stable synthetic series with symmetric noise yields an unbiased TDEE (their 80 kcal bias case) | §6.4 | `ewma-v1` | S | fits |
| E9 | **Composition-aware density** (Hall 2008: fat ≈ 39.5 MJ/kg, lean ≈ 7.6 MJ/kg): only as an experiment behind E1; must stay symmetric in direction (E8) | §6.4 | `energy-v2-composition` | M | needs owner decision; evidence pending verification of Hall 2008 |
| E10 | **Two-sided smoother for history**: a local-linear-trend Kalman filter for "today" plus a Rauch–Tung–Striebel smoother for past days (their Weight Trend V2 idea), giving less lag in charts and a natural variance for the range | §6.2, §6.3 | `kalman-v1` | L | needs owner decision: past trend values change when new data arrive, so charts must say "revised" and stored estimates keep the version that produced them (D7) |
| E11 | **Goal-aware prior**: start a cut with a seed lowered by about 4 × the target weekly rate (% body weight); phase in a similar nudge on goal changes | slow start | `ewma-v1-goalprior` | S | needs owner decision; app-derived (evidence `low`); anticipates data, so label `assumed` and show it in `basis` |
| E12 | **Steps as a trend modifier** (never kcal per step) | responsiveness | – | L | conflicts in 1.0: needs Apple Health import (D12, 1.1+); revisit after item 1 of the 1.1 list |
| E13 | **Seed from Mifflin–St Jeor ± 10 %** instead of `baselineCals` 2500 until 14 logged days, then blend to data | slow start | `ewma-v1` | S | fits (nutrition.md "Starting estimate") |
| E14 | **Weekly "frozen" target**: the engine updates daily, but the displayed target changes once a week on a chosen day (check-in), with an option to hold it during known anomalies | stability for the user | `nutrition-targets-v2` | S | fits |
| E15 | **Version picker in Settings**: after M6, Kuba chooses which energy `algorithmVersion` drives targets (they let users pick V1/V2/V3); the others keep running side by side for comparison; stored estimates keep the version that produced them | M6 switch-over | – (UI only) | S | fits (rules 4, 5) |
| E16 | **Say what the band means**: the TDEE range is labelled as a range of plausible values from the data (with confidence), and, if a "how much is it moving" view is wanted, show day-to-day change separately rather than mixing the two the way a single shaded "flux range" does | rule 2 copy | – (UI only) | S | fits |

The E3 hold rule (fewer than 4 logged days in the last 7) matches the
threshold MacroFactor publishes for V3 (verified on help.macrofactorapp.com,
2026-12-18), which is support for the convention, not evidence (D26).

External benchmark (not evidence): after 3–4 weeks their median implied
error is about 135 kcal/day. If E1 shows our v1 in that region on synthetic
data with realistic noise, the range we display (rule 2) should be at least
that wide.

---

## Part 4: adherence-neutral coaching, weekly check-in, targets

What they do:
- **Targets**: new goal → rate (% body weight per week) → daily surplus or
  deficit → target = expenditure ± offset. Weekly check-in recomputes the
  target from the *current* expenditure; no compensation for last week.
- **Check-in UX**: a panel counts down to the check-in day; the day can be
  changed; check in up to two days early; dismiss/silence a check-in to keep
  the program steady (their advice during anomalies). Since 2024 the
  check-in is a sequence of optional modules chosen from the week's data
  (explain → clarify → act → done), each skippable and permanently
  silenceable; a "fast check-in" skips all modules.
- **Neutral design**: no red numbers, no warnings, no "bad food" labels; the
  week calendar's target rings never change colour; reaching a target is
  marked by highlighting the target line, not by praise or blame; streaks
  reward logging consistency, not hitting targets.
- **Energy balance view**: average intake vs expenditure over any interval,
  to explain why the scale moved, framed as information rather than a grade.
- **Dynamic maintenance**: target trend weight with a band; outside the band
  a small deficit or surplus is applied until back inside. Numbers (verified
  on help.macrofactorapp.com, 2026-12-18): band ± 1.5 lb (≈ ± 0.7 kg) around
  the target; outside it, targets aim at a change of 0.15 % of body weight
  per week back toward the target.
- **Roll-over is opt-in and manual**: compensation for an over- or
  under-eaten day is possible only in the collaborative mode by editing and
  locking days by hand; they state they do not recommend it for most users
  (verified, 2026-12-18). The default stays "no payback".
- **Check-in modules confirmed in help**: weigh-in (asks for today's weight
  before the check-in), logging break (explains why the estimate paused and
  when it resumes), partial logging, and program update as the final step;
  the check-in day can be changed at any time without side effects
  (verified, 2026-12-18).
- **Strategy screen** (screenshot shared by Kuba, 2026-12-18): a countdown
  ring to the next check-in with actions to check in early, set a new goal
  or edit the goal. **Energy balance** is drawn as daily intake bars with a
  dotted expenditure line and a header of "nutrition − expenditure =
  difference".
- **Goal ETA**: projected end date shown in the goal wizard.

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Weekly review on a chosen weekday (in-app, no notification): shows last week's average intake, the TDEE estimate with range, trend-weight change, and the new target; one "hold targets this week" switch | Energy / Nutrition | M | fits (in-app only; notifications are out of scope for 1.0) |
| No payback rule in copy and maths: targets never compensate past deviations | Energy | S | fits |
| Neutral colour rule for intake vs target: same ink above and below target; target shown as a line; no red/green for "over/under" | Cross-cutting | S | fits (rule 6 spirit); add to `chartTheme.ts` conventions |
| Partial-day review module in the weekly review (E5) | Energy | M | fits |
| "Why did the scale move" card: intake − TDEE averaged over the window, with ranges, as kcal/day and kg-equivalent (assumed density) | Energy | S | fits; we already have weekly balance in `WeeklyTable` |
| Dynamic maintenance: maintain mode targets a trend weight ± band (theirs: ± 0.7 kg, nudge 0.15 % body weight per week) | Energy / Nutrition | M | needs owner decision (band width and nudge are conventions, evidence `unknown`) |
| Energy-balance chart: daily intake bars, expenditure estimate as a dashed line with its range, header "intake − expenditure = difference" for the chosen period | Energy | S | fits (same ink above and below; no red) |
| Goal ETA | Energy | S | conflicts as a single date: nutrition.md forbids linear forecasts (hall-2011). Honest variant: "at the current trend rate, the target is reached between <date> and <date>", labelled `assumed` |
| Streaks of logging days (x/7 already exists) shown as a calendar heatmap, no streak-break penalties | Cross-cutting | S | fits |
| Coach mascot / animations | – | – | not needed; adds no information |

---

## Part 5: food logging UX for M3d

What they do (2022 logger rebuild, 2023 timeline 2.0, later additions):
- **Timeline instead of meal buckets**: foods are timestamped (default: now),
  placed on a 24-hour timeline with per-hour macro subtotals; empty hours
  can be hidden; foods in an hour can collapse to icons. Pre-logging for
  later hours (meal planning) by tapping an hour.
- **Plate**: a staging area. Foods from search, barcode, AI, custom foods or
  recipes collect on the plate with a running nutrition banner (plate total
  or remaining for the day); "log items" commits the plate to the chosen
  time. Two styles: *context* (plate first) and *speed* (search first,
  plate minimised).
- **Multi-add**: add a search result with its last-used serving in one tap
  without leaving the search.
- **Hourly picks**: suggestions of the foods usually eaten at this time of
  day; recents; favourites bar with *several serving presets per food*;
  manual reordering of favourites.
- **Custom serving keyboard**: numeric keypad with the most-used serving
  units within thumb reach; automatic conversion of a custom food's serving
  to g / ml / cups when weight or volume is known.
- **Bulk editing**: tap-to-select foods, whole hours or days; copy, move,
  delete; paste to an hour; "to today" / "to tomorrow"; multi-paste across
  days; change timestamps of a group; turn a selection into a recipe.
- **Recipes**: build with all logging tools; description and steps;
  *explode* a logged recipe into its ingredients to adjust one meal; share
  links; import from URL or a cookbook photo (AI).
- **Quick-add** kcal and macros without a food; *log by calories* (choose
  foods, enter target kcal, the app solves the amount). Verified details
  (help.macrofactorapp.com, 2026-12-18): an optional name; calories are
  computed from the macros but can be overwritten; quick-added items are not
  searchable later, and "copy to custom" turns one into a custom food.
  Multi-add is a small "+" on each search result that drops the food onto
  the plate; favourites pin a food together with a preferred serving for
  one-tap logging.
- **Barcode → label scanner fallback**: an unknown barcode switches to the
  label scanner, which pre-fills a custom food. **Correction
  (2026-12-18):** the help article says the scanner is tuned for US and
  Canadian labels and other formats may or may not work; "EU label layout
  supported" was not confirmed.
- **AI photo / text logging**: decomposes a meal into database foods and
  recipes on the plate, every item editable; user reviews before logging.
- **Speed metric (FLSI)**: four tasks scored by number of discrete actions
  (search two foods with non-default unit and three-digit amount; re-log via
  multi-add; barcode; quick-add kcal). Their 2025 total in speed mode is 24
  actions; the strongest competitor needs about 25 % more.
- Calendar strip on top of the log: week at a glance with target rings in a
  neutral colour; tap to jump days.

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| **Timestamped food entries** (`time: HH:mm` + day time zone) and a by-hour day view; derive `meals.first` / `meals.last` for the circadian engine from logged times (quality `measured` when logged in the moment, `estimated` when back-filled) | Nutrition / Circadian | M | fits (D25 says "per meal"; a timeline is a presentation of the same data; owner confirm meal labels optional) |
| **FLSI-style tap budget** in the M3d plan: four scripted tasks with a target action count, tested like the M3c ≤ 3 taps rule | Nutrition | S | fits |
| **Plate / staging area** with running totals and "remaining today", committing several foods at once | Nutrition | M | fits |
| **Recents + time-of-day picks** (foods most often logged within ± 1 h of now over the last 4 weeks), favourites with multiple serving presets | Nutrition | M | fits (pure function over the local log; no dependency) |
| Multi-add with last-used serving | Nutrition | S | fits |
| Copy/move/paste foods, hour or day; "copy yesterday" | Nutrition | M | fits |
| Recipes with explode; save a meal as a recipe | Nutrition | M | fits (D25 recipes) |
| Quick-add kcal/macros (exists in D25) and log-by-calories solver | Nutrition | S | fits |
| Custom numeric keypad with common servings (reuse the M3c keypad) | Nutrition | S | fits |
| Barcode lookup, then "type the label" fallback form pre-filled with the barcode | Nutrition | M | needs owner decision: spec §8 open questions (BarcodeDetector on iOS Safari; Open Food Facts lookup online) |
| Label OCR scanner | Nutrition | L | needs owner decision: new runtime dependency (rule 10), heavy for offline PWA |
| Recipe import from URL | Nutrition | M | conflicts: cross-origin fetches need a proxy/backend (D2); paste-ingredients-as-text parser is the honest variant (S–M) |
| AI photo / voice / receipt logging | Nutrition | L | conflicts: cloud model and data leaves the device (D2) |
| Neutral calendar strip with logged-days marker and intake vs target ring in one colour | Nutrition | S | fits |
| Partial-day hint in the log ("this day is much lower than your other logged days this week; mark as incomplete?") | Nutrition / Energy | S | fits (feeds E5) |

---

## Part 6: MacroFactor Workouts vs our M3c logger

| Area | MacroFactor Workouts | Ours (M3c, `docs/plans/2026-12-13-m3c.md`) | Takeaway |
| --- | --- | --- | --- |
| Set prefill | Algorithm targets (load × reps @ RIR) for every set | Same set number of last workout, else routine plan | Ours is a log, theirs a coach; ours is fine for 1.0 |
| Effort | RIR 0–6+, optional | RIR chips 0–5+ or RPE 6–10 | Equivalent |
| Set types | Warm-up, working, drop, failure, partials, myo-reps, L/R sides | Warm-up, working, drop; failure = working at RIR 0 (D27) | Partials and L/R are candidates for 1.1 if Kuba uses them |
| Rest | Per-exercise timers, audible over music, Live Activity; Apple Watch app since December 2026 | Per-exercise rest, timer survives reload | PWA cannot do Live Activity/Watch (conflict D2/D12) |
| Supersets | Yes | Yes (D27) | Equal |
| Equipment | Gym profiles, plate denominations, plate calculator, photo of weight stack | Load step setting (1.25/2.5/5 kg), keypad | Plate calculator is a cheap add |
| Warm-ups | Suggested from a scheme | Manual | Warm-up ramp suggestion is S |
| Swaps | Suggested substitutes by movement/equipment | Library search | Needs movement-pattern tags |
| Progression | Smart Progression (below) | None in 1.0 (planned 1.1) | Main 1.1 input |
| Programme | Generated or custom; periodisation; per-muscle set counts in editor | Routines with sets, rep range, RIR target, rest | Per-muscle counts in routine editor now |
| Volume | Sets and volume per muscle (week/month/year/all); volume split into resistance and bodyweight; body map of avg weekly sets with contributing exercises per muscle | Weekly hard sets per muscle (direct 1, indirect 0.5), 8-week table, ≥ 10 sets reference | Add a body-map twin of the table; count bodyweight load (Kuba confirmed body weight on pull-ups and dips, chat 2026-12-18) |
| Strength | Estimated strength trend; planned "levels" vs population | e1RM with range band, records, stall flag | Ours shows uncertainty; theirs does not |
| History import | None from other apps | Hevy CSV (D23) | Ours better here |
| Change log | Plan edits made in a session shown before saving to the programme | – | Useful once routines auto-update (1.1) |

**Smart Progression rule** (verified on help.macrofactorapp.com,
2026-12-18; first pass from snippets): each set has a rep range and an RIR
target; for sets with an RIR 0 target, more reps than before at the same
load counts as progress. Expected best performance = middle of the range +
target RIR (e.g. 7–9 reps at RIR 2 → about 10 reps to failure). Logging
more reps at the same RIR, or the same reps at a higher RIR, counts as
progress and raises the next target (weight first by default, or reps
first); harder-than-planned sets lower the next target; the system is
described as never punitive. When the next load step is impossible within
the rep range (equipment increments), the app says so and offers to widen
the range, change the RIR target or edit the gym's increments. Workouts
missed do not count as failures.

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| **Per-muscle weekly set counts in the routine editor** (direct 1, indirect 0.5, same `strength-volume-v1` convention), with the ≥ 10 sets reference as a note | Strength | S | fits |
| **Body-map SVG** of weekly hard sets per muscle as a twin of the volume table (front/back outline, 17 groups, sequential single-hue scale, "show as table" twin; tap a muscle to list contributing exercises, as their Levels view does) | Strength | M | fits (hand-written SVG is in the stack); Kuba likes it (chat, 2026-12-18) |
| **1.1 progression heuristic**: expected reps to failure = reps + RIR vs routine's rep range midpoint + target RIR; suggest next load/reps; never auto-apply; label evidence `low` (heuristic) | Strength | M | fits as 1.1 item 0/8 (not 1.0) |
| "Progression blocked by load step" message suggesting a smaller step or wider rep range | Strength | S | fits (1.1) |
| Plate calculator: enter the total bar weight, show plates per side from the chosen bar and Kuba's plate set (their design, verified 2026-12-18) | Strength | S | fits; Kuba wants it (chat, 2026-12-18) |
| Warm-up ramp suggestion (e.g. 40/60/80 % of the first working load) as optional rows, scaled from the working load like their smart warm-ups | Strength | S | Kuba likes the idea (chat, 2026-12-18); evidence `low` (warm-up rules in `strength.md` are about holds), label as a convention |
| Session-change log when a routine is edited during a workout | Strength | S | fits (1.1) |
| Workout duration estimate for a routine (sets × (set time + rest)) | Strength | S | fits |
| Per-muscle "strength levels" vs other lifters | Strength | L | conflicts: needs population data and a backend; "level" risks a score dressed as physiology (rule 6). Honest variant: own e1RM relative to own 12-week best |
| Partial reps and left/right sides | Strength | M | needs owner decision (storage change, rule 9) |
| Live Activity, Watch, audible rest over music | Strength | L | conflicts: not available to a PWA (D2, D12) |

---

## Part 7: UI design language

Observed (from their posts, help-centre articles, release notes and
screenshots Kuba shared on 2026-12-18; described in our own words, no
screenshots copied):
- **Themes**: full dark and light modes; system theme for widgets.
- **Colour**: each nutrient has its own accent colour used across charts,
  rings and widgets (calories, protein, fat, carbs). The weight trend chart
  draws raw weigh-ins (gaps interpolated) as a pale line and the smoothed
  trend as a strong deep-purple line, so the eye follows the trend, not the
  scale (verified on help.macrofactorapp.com, 2026-12-18). Over-target
  states use the same colours as under-target (adherence neutral).
- **Charts**: expenditure as a line over time; long-press to read values;
  daily / weekly / monthly aggregation toggle; any time range for energy
  balance; body metrics charts with pan and zoom. From Kuba's screenshots
  (2026-12-18): the expenditure card's header shows the period's daily
  average and the difference from the previous period, with range chips
  1W / 1M / 3M / 6M / 1Y / All and a D / W / M averaging selector; daily
  macros appear as one stacked protein / fat / carbohydrate bar; a
  tape-measurement table lists each site with its change since the last
  entry.
- **Habits**: cards with a 30-day dot grid each for weigh-ins and for food
  logging (screenshot shared by Kuba, 2026-12-18): consistency shown as
  presence, not as a score.
- **Dashboard**: customisable sections and tiles (toggle and reorder, also
  visible in Kuba's screenshots), a summary header that can show weekly
  nutrition, daily nutrition or energy balance; "see all" opens a section
  dashboard.
- **Ranges and uncertainty**: **Correction (2026-12-18):** the first pass
  said no band is shown on expenditure. The dashboard feature graphic in a
  screenshot shared by Kuba (2026-12-18) shows the expenditure line inside a
  shaded band. The help centre names a shaded area on the expenditure chart
  the "flux range" and describes it as how much the estimate is moving (the
  space the algorithm could have moved through), not as an error or
  confidence interval. No band was seen on the weight trend. Statistical
  uncertainty appears only in articles (error histograms) and in the
  exercise calculator's range.
- **Brand**: 2025 rebrand with a custom typeface, food icons, a space-themed
  illustration set and a mascot for check-ins. Playful, but kept out of the
  data views.
- **Navigation**: bottom bar plus a central "+" quick-actions button;
  configurable shortcuts toolbar (search, barcode, weight, quick-add);
  tablet landscape layouts.
- **Complaints**: dashboard density and jargon for newcomers; Workouts
  dashboard and equipment list feel cluttered.

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Weight chart: raw readings as small pale dots, trend as the one strong line, TDEE band as a light area; keep "show as table" twin | Energy | S | fits (matches our dataviz rules; check current `WeightChart.tsx`) |
| Chart header pattern: period average and change vs. previous period, range chips (1W … All) and a D/W/M averaging selector on Energy charts | Energy | S | fits; the change vs. previous period needs its range too (rule 2) |
| 30-day dot grid for "weighed in" and "logged food" days on the Data or Today view | Cross-cutting | S | fits (presence only, no score; rule 6) |
| Stacked protein / fat / carbohydrate bar for the day, fixed nutrient colours | Nutrition | S | fits |
| Fixed nutrient colours (kcal, protein, fat, carbs, fibre) defined once in `chartTheme.ts` and reused in log, targets and charts | Nutrition | S | fits |
| Aggregation toggle (day / week / month) on Energy charts | Energy | S | fits |
| Long-press / tap to reveal the value and its quality marker | Cross-cutting | S | fits |
| One-tap "+" with the four most-used actions (log weight, add food, start workout, caffeine) | Cross-cutting | S | fits (M5 Today view) |
| Plain-language glossary for "trend weight", "expenditure estimate", "range", "confidence" reachable from each card | Cross-cutting | S | fits (avoids their jargon complaint) |
| Customisable dashboard | Cross-cutting | M | needs owner decision; single user, so a fixed, well-chosen order may be enough |

---

## Primary studies cited by MacroFactor (candidates for `docs/evidence/nutrition.md`)

All entries below: **not yet verified** in the sense of
`docs/evidence/README.md` (metadata resolved from PubMed ids found in their
reference lists on 2026-12-17; nothing read yet). Only the ones relevant to
our engines are listed; already registered sources are marked.

| Topic in our app | Citation (first author, year, title, journal) | Id | Cited in |
| --- | --- | --- | --- |
| Energy density of weight change (spec §6.4) | Hall KD 2008, What is the required energy deficit per unit weight loss? *Int J Obes* | doi:10.1038/sj.ijo.0803720, PMID 17848938 | expenditure-v3 |
| Metabolic adaptation, goal-aware prior (E11) | Rosenbaum M 2010, Adaptive thermogenesis in humans. *Int J Obes* | doi:10.1038/ijo.2010.184, PMID 20935667 | expenditure-modifiers |
| Metabolic adaptation | Leibel RL 1995, Changes in energy expenditure resulting from altered body weight. *N Engl J Med* | doi:10.1056/NEJM199503093321001, PMID 7632212 | weight-loss-bmr |
| Metabolic adaptation | Martins C 2020, Metabolic adaptation is an illusion, only present when participants are in negative energy balance. *Am J Clin Nutr* | doi:10.1093/ajcn/nqaa220, PMID 32844188 | weight-loss-bmr |
| Metabolic adaptation (already registered as trexler-2014) | Trexler ET 2014, Metabolic adaptation to weight loss: implications for the athlete. *JISSN* | PMID 24571926 | refeeds-diet-breaks |
| Wearables vs expenditure (D12) | O'Driscoll R 2020, How well do activity monitors estimate energy expenditure? *Br J Sports Med* | doi:10.1136/bjsports-2018-099643, PMID 30194221 | wearables |
| Wearables vs expenditure (D12) | Fuller D 2020, Reliability and validity of commercially available wearable devices … systematic review. *JMIR mHealth uHealth* | doi:10.2196/18694, PMID 32897239 | algorithm-accuracy, wearables |
| Exercise kcal not additive | Pontzer H 2016, Constrained total energy expenditure and metabolic adaptation to physical activity in adult humans. *Curr Biol* | doi:10.1016/j.cub.2015.12.046, PMID 26832439 | wearables, exercise calculator |
| Exercise kcal not additive | Careau V 2021, Energy compensation and adiposity in humans. *Curr Biol* | doi:10.1016/j.cub.2021.08.016, PMID 34453886 | wearables, exercise calculator |
| Starting estimate / BMR | Cunningham JJ 1991, Body composition as a determinant of energy expenditure … *Am J Clin Nutr* | doi:10.1093/ajcn/54.6.963, PMID 1957828 | macrofactors-bmr |
| Starting estimate / BMR | Henry CJ 2005, Basal metabolic rate studies in humans: measurement and development of new equations. *Public Health Nutr* | doi:10.1079/phn2005801, PMID 16277825 | macrofactors-bmr |
| Life-course TEE | Pontzer H 2021, Daily energy expenditure through the human life course. *Science* | doi:10.1126/science.abe5017, PMID 34385400 | macrofactors-bmr, cutting |
| Cut rate | Murphy C 2022, Energy deficiency impairs resistance training gains in lean mass but not strength: meta-analysis and meta-regression. *Scand J Med Sci Sports* | doi:10.1111/sms.14075, PMID 34623696 | cutting-calculator |
| Bulk rate | Helms ER 2023, Effect of small and large energy surpluses on strength, muscle, and skinfold thickness in resistance-trained individuals. *Sports Med Open* | doi:10.1186/s40798-023-00651-y, PMID 37914977 | bulking-calculator |
| Bulk rate | Sanchez AD 2024, A randomized trial of healthy weight gain in athletic individuals. *Med Sci Sports Exerc* | doi:10.1249/MSS.0000000000003427, PMID 38537251 | bulking-calculator |
| Bulk rate | Smith RW 2021, Predicting adaptations to resistance training plus overfeeding using Bayesian regression. *J Funct Morphol Kinesiol* | doi:10.3390/jfmk6020036, PMID 33919267 | bulking-calculator |
| Bulk rate | Garthe I 2013, Effect of nutritional intervention on body composition and performance in elite athletes. *Eur J Sport Sci* | doi:10.1080/17461391.2011.643923, PMID 23679146 | bulking-calculator (not the registered garthe-2011) |
| Bulk rate | Rozenek R 2002, Effects of high-calorie supplements on body composition and muscular strength following resistance training. *J Sports Med Phys Fitness* | PMID 12094125 | bulking-calculator |
| Diet breaks ("not yet settled" in feature-summary) | Peos JJ 2021, Continuous versus intermittent dieting for fat loss and fat-free mass retention in resistance-trained adults: the ICECAP trial. *Med Sci Sports Exerc* | doi:10.1249/MSS.0000000000002636, PMID 33587549 | refeeds-diet-breaks |
| Diet breaks | Byrne NM 2018, Intermittent energy restriction improves weight loss efficiency in obese men: the MATADOR study. *Int J Obes* | doi:10.1038/ijo.2017.206, PMID 28925405 | refeeds-diet-breaks |
| Diet breaks | Poon ET 2025, Effects of intermittent dieting with break periods on body composition and metabolic adaptation: systematic review and meta-analysis. *Nutr Rev* | doi:10.1093/nutrit/nuad168, PMID 38193357 | weight-loss-bmr |
| Diet breaks | Campbell BI 2020, Intermittent energy restriction attenuates the loss of fat free mass in resistance trained individuals: RCT. *J Funct Morphol Kinesiol* | doi:10.3390/jfmk5010019, PMID 33467235 | refeeds-diet-breaks |
| Adherence-neutral copy | Alhassan S 2008, Dietary adherence and weight loss success among overweight women: A TO Z study. *Int J Obes* | doi:10.1038/ijo.2008.8, PMID 18268511 | adherence-neutral |
| Adherence-neutral copy | Westenhoefer J 2013, Cognitive and weight-related correlates of flexible and rigid restrained eating behaviour. *Eat Behav* | doi:10.1016/j.eatbeh.2012.10.015, PMID 23265405 | adherence-neutral |
| Adherence-neutral copy | Dansinger ML 2005, comparison of Atkins, Ornish, Weight Watchers and Zone diets (*JAMA*), named in the text; id not resolved | – | adherence-neutral |
| Food energy values (D25 `assumed`) | Sánchez-Peña MJ 2017, Calculating the metabolizable energy of macronutrients: a critical review of Atwater's results. *Nutr Rev* | doi:10.1093/nutrit/nuw044, PMID 27974598 | understanding-nutrition-data |
| Food energy values | Capuano E 2018, Role of the food matrix and digestion on calculation of the actual energy content of food. *Nutr Rev* | doi:10.1093/nutrit/nux072, PMID 29529265 | understanding-nutrition-data |
| Protein (already registered as morton-2018) | Morton RW 2018, meta-analysis of protein supplementation and resistance-training gains. *Br J Sports Med* | PMID 28698222 | how-much-protein |
| Protein per kg fat-free mass (their 2025 increase) | Article in *Strength Cond J* (NSCA, 2025, "Effect of dietary protein on fat-free mass in …", ahead of print); full citation not resolved | – | expenditure-modifiers |

---

## Ideas ranked (top 10 across this file)

1. **E1 backtest harness** (Energy, M, fits): gives M6 an objective
   yardstick (prediction error + stability) before any constant changes;
   it is how MacroFactor chose every version.
2. **E3 + E4 missing-intake handling** (Energy, S, fits): removes the
   imputation bias of §6.1 and the zero-start of §6.6 with simple rules
   (logged days only, hold below 4 of 7, carry forward).
3. **E2 calendar-day regression window with range** (Energy, M, fits): the
   planned §6.3/§6.5 fix, with the window picked on the E1 frontier.
4. **Timestamped food entries feeding circadian meal times** (Nutrition /
   Circadian, M, fits): one input serves two pillars and removes a manual
   field from the 30-second daily log.
5. **E5 partial-day flag with weekly confirmation** (Energy, M, fits): the
   single largest real-world error source for intake-based TDEE.
6. **Adherence-neutral weekly review and neutral colours** (Energy /
   Nutrition, S–M, fits): targets from current TDEE ± goal, no payback, no
   red; matches rules 6 and 7.
7. **FLSI-style tap budget for M3d plus recents / time-of-day picks /
   favourites with serving presets** (Nutrition, S–M, fits): speed is what
   keeps intake data complete.
8. **E6 robust weight update** (Energy, M, fits): fixes the water-spike
   sensitivity of §6.2 that moved v0 by ~180 kcal.
9. **Per-muscle set counts in the routine editor + body-map twin**
   (Strength, S–M, fits): cheap reuse of `strength-volume-v1`.
10. **Rep-range + RIR progression heuristic for 1.1** (Strength, M, fits as
    1.1): transparent rule, labelled `low`, suggestion only.

## Second review, planned

Decided by Kuba on 2026-12-31: after design step 2 and before the food storage step, a docs commit only. As everywhere here, in our
own words and without copied text (spec D25). **Done on 2026-12-31;** the result is in the next section.

**Kuba's answers of 2026-12-31, before the review:**

- Scope: Nutrition and Workouts. Every article that describes a feature or how it works is read, for food and for training. Nutrient definitions and account pages are only listed by title.
- All new ideas go into this file with a proposal (take, later, skip). Kuba is asked only about the few that matter for the next steps.
- "Enter kcal or protein, get the grams" is drawn in this review, with invented numbers. Kuba then decides whether it comes earlier than `d-13`. No code.

**What there is.** On 2026-12-31 the help centre (help.macrofactorapp.com, collections 18 *Nutrition* and 20 *Workouts*) had 387 articles; about 35 were read on
2026-12-18. Many of the others define a nutrient or are about accounts. The 125 *Workouts* articles matter for Train. The pages can be opened from a cloud
session.

**Read on 2026-12-31, before the review:** help articles 3, 5, 8, 10, 14, 19, 20, 22, 49, 88, 90, 125, 132, 133, 135, 200, 203, 210, 215, 221, 223, 239, 240, 245, 258 and 398, and
macrofactor.com/10-macrofactor-features/.

**Proposed, to decide after the review** (all checked against the articles, all kept; places in the result):

- Move up from `d-13`: "split a recipe into its foods for today only" and "save a logged meal as a recipe", both to recipes part 1, with `m-11`.
- Move up from `d-13`: "enter kcal or protein, get the grams". It must not clutter *Amount*, so Kuba sees a picture first.
- `d-10`: their rule as help text: count portions if the food is split evenly, weigh it cooked if not.
- `d-7`: also for a week and a month.
- `n-6`: the short flow for a goal, with "edit goal" and "new goal" kept apart.

**New ideas:**

- Saved weights of empty pots, for the cooked weight of a recipe (a storage change).
- One sentence where a day is marked incomplete: a rough guess of a meal is better than a half-logged day. Our own number for it has to be calculated first.

**Starting point for open decision 13** (how wide the band for "maintain" is): ±0.7 kg around the target weight, and outside it 0.15 % of body weight a week
back towards it. This is their convention; evidence `unknown`.

**Not wanted:** AI photo logging (D2), logging by the hour.

## Second review, result (2026-12-31)

**In one paragraph.** Their help centre holds few surprises: most of what they do in food logging, coaching and training we have, have planned, or left
out on purpose. Worth taking are small things: type kcal or protein and get the amount, change a recipe for one day, save a meal as a recipe, saved pot
weights, and clear words about half-logged days. For Train it mostly confirms the M3e plan and adds three small lines.

**What was read.** The help centre still has 387 articles. 26 were read on 2026-12-31 before this review (list above), 282 in it: every article that
describes a feature or how it works, for food and for training. The other 79 are listed by title only (nutrient definitions, accounts, payment, support). The dates in their
sitemap change almost daily for many articles, so they do not show which text changed since 2026-12-18. No new article was seen for certain. macrofactor.com has
two posts since the first review: the December newsletter and a case study of one Workouts user.

**What changed since the first review**

- *Workouts* now has an **Apple Watch app** (December newsletter): start a workout, see the targets, plates and rest. The first review said "planned"; corrected above.
- *Workouts* estimates the length of a workout from the pace of the person, and can set the RIR for each set and week by hand.
- Their rule for a TDEE that keeps moving is 4 of 7 logged days in the newest version (V3), and 6 of 7 in the two older ones, which can still be chosen. One help
  article (26) still names only the old rule.

### Food: what they do and what we have

| Theirs | Ours today | Worth taking? |
| --- | --- | --- |
| Type kcal or a macro, get the amount. Two uses: fill what is left of the day, and log a dish of which only the kcal are known with a similar food | Grams and servings | **Yes**, `d-35` |
| Change a recipe for one day; a logged meal becomes a recipe | No | **Yes**, `m-16` |
| Cooked weight and raw weight of a recipe side by side; count portions if the pieces are even, weigh it if not | Cooked weight | **Yes**, `m-3` and the help text of `d-10` |
| Tip: write down the weight of the empty pot | No | **Yes**, as saved pots, `m-17` |
| The foods that gave most of a nutrient, for a day, week, month, quarter or year | No (`d-7`, a day) | **Yes**, `d-7` for week and month; longer is not needed |
| Each vitamin says how often labels and databases contain it | No page yet (`d-11`) | **Yes**, for `d-11` and `d-29`, counted from Kuba's own foods |
| Paste a food to several dates picked in a calendar; move or copy a whole hour or day | Copy a meal or a day from another day | Later, in `d-13` |
| Several favourites of one food, each with its own amount, name and icon | A star; `+` logs the last amount; servings | Skip: `+` and servings do the same with less upkeep |
| Swipe between eaten and left | One tap on *Eaten / Left* | Have it |
| Checks whether kcal and macros of a food fit together | The food editor warns when they do not | Have it |
| Search, barcode, label photo, quick add, copying, own foods | Have it, but for the label photo (`d-26`) | Nothing new |
| Hourly timeline or meals | Meals with an optional time | Not wanted (logging by the hour) |
| Eating over the target can be hidden, and they show no red | Neutral colours | Have it |
| Limited without internet; no real offline mode, in their own words | Everything works offline | Ours is better |

### Energy and body: what they do and what we have

| Theirs | Ours today | Worth taking? |
| --- | --- | --- |
| **Half-logged days.** Their order: a rough guess (within about 30 %) is best, an empty day second, a half-logged day worst. Their example: one day logged as 1500 instead of 3000 kcal lowers the TDEE by about 71 kcal over three weeks | *Incomplete* leaves the day out | **Yes**, `d-36`, with our own number |
| Small things that are never logged do not hurt the targets, but the TDEE reads too low by that amount | Not said anywhere | **Yes**, `n-14` |
| The check-in asks only what is needed: a half-logged day, no weight in the last days, a break in logging. One button skips it all | Planned (`n-4`, `n-11`) | **Yes**, "no weight for three days" goes into `n-4` |
| The weekly target follows only part of a TDEE change, such as 200 to 300 of 500 kcal over three weeks; a new plan uses all of it | Targets follow the TDEE | Test in M6 (`n-4`) |
| Each week stands alone, nothing is made up for later | Same | Have it |
| Goal: edit, start new, reopen the last one, delete an old one. Rate in % of body weight | Goals with *Valid from* | **Yes**, `n-6` |
| Maintain: ±0.7 kg around the target weight, outside it 0.15 % of body weight a week back | No band | Starting point for decision 13 |
| A held TDEE has a square point in the chart | Planned (`n-1`) | **Yes**, the shape works without colour |
| Fixed TDEE, own start value, start date | Planned (`n-8`) | Nothing new |
| Weight jumps after a change to maintenance, creatine or a low-carb start are mostly water and food in the gut; skip a check-in or two | No text | Later, `n-15`, after a study |
| A first overshoot of 50 to 150 kcal in weeks 2 to 4 of a new goal | The bench can show ours | Test in M6, item 1 |
| Tape: two readings, a third if they differ, then the mean of the two closest; every 1 to 4 weeks, always the same conditions | Two readings and their mean, rules with evidence | Have it, better founded. The third reading: skip, more work for little |
| Two dates of all measurements side by side | One chart per place | Skip for now; `b-39` shows the month |
| Steps change the TDEE before the weight does | No | Skip: wearables do not feed the TDEE (D12) |

### Training: what they do and what we have

| Theirs | Ours today or planned | Worth taking? |
| --- | --- | --- |
| Program by order, not by weekday; a missed workout changes nothing | `b-18`, `e-36` | Confirms our plan |
| After a workout: "only today, or also the program?", asked only if the plan changed | `e-18` | Confirms our plan |
| A target can be saved for this week, all weeks of an exercise, the whole day, or everything | Not described | **Yes**, `e-50`, but two choices only |
| Leave out one exercise in one week of the program | Skip a whole session (`e-36`) | **Yes**, `e-49` |
| Rest between left and right, apart from the rest after the set | `e-8` has reps per side only | **Yes**, `e-48` |
| At the end of a block: repeat or finish | `e-41` | Confirms our plan |
| Weight stack typed as ranges ("5 to 25 in steps of 5, then by 7.5"), plus small extra weights on the machine | `e-39`, steps of a stack | **Yes**, detail for `e-39` |
| Own warm-up steps per exercise, as % and reps | Planned (M3e part 2, `b-14`) | Nothing new |
| Body map: 1 week, 1 month, 3 months; a tap on a muscle lists its exercises | `e-20` | **Yes**, the tap goes into `e-20` |
| Duration before the start, from the own pace | `e-29` | **Yes**, detail for `e-29` |
| Notes on the session, the exercise or the program | `e-9`, `e-35` | Nothing new |
| Edit date and duration, delete a set later, archive a program | Partly, `e-44` | Nothing new |
| Each suggestion says why it was made; a different sign for "check this" and "you do not have this weight" | 1.1: `a-6`, `b-48` | Confirms our plan: a reason with each suggestion |
| Lower targets after a hard set are "never a punishment" | 1.1 | Wording for `a-8` |
| Very light weights: more reps instead of a big jump | `a-9` | Confirms our plan |
| New programs start with the hardest set, to learn what failure feels like. They say themselves that the order does not matter for results | `b-49` | Skip as a rule |
| Program made by the app from goal, days, time and gym | Kuba runs his own programs | Skip |
| Several gyms with their equipment | `a-5` | Nothing new |
| 1RM, 3RM and 10RM curves, best set, total reps | `e-21` | Skip the 3RM and 10RM curves: the same number three times |
| Old workouts of other apps cannot be imported | Hevy import | Ours is better |

### The ideas, with a proposal

Sizes: S = one small commit, M = several. *Decided* = Kuba, 2026-12-31. The others are proposals and can be changed in the plan of their milestone.

| Code | Idea | Milestone | Size | Proposal |
| --- | --- | --- | --- | --- |
| `d-35` | Enter kcal or protein, get the amount (drawing A below) | Food storage step | S | **Take, decided** |
| `d-36` | One sentence about half-logged days at *Incomplete* | Food storage step | S | **Take, decided** |
| `m-16` | Split a recipe for one day; save a logged meal as a recipe | Recipes part 1 | M | **Take, decided** |
| `m-17` | Saved weights of empty pots | Recipes part 1 | S, storage | **Take, decided** |
| `m-3`, `d-10` | Raw weight beside the cooked one; help text "count or weigh" | Recipes part 1, storage step | S | Take |
| `d-7` | Also for a week and a month | With `d-7` | S | Take |
| `d-11`, `d-29` | How many of the logged foods have a value for this nutrient, per nutrient | Vitamins page | S | Take |
| `d-13` | Paste to several dates | Without a date | S | Later |
| `n-1` | Another shape for a held TDEE | M6 | S | Take |
| `n-4` | "No weight for three days" in the check-in; compare "target follows at once" with "in part" | M6 | S | Take |
| `n-6` | *Edit goal* and *New goal* apart; reopen the last one | M6 | M | Take |
| `n-14` | ⓘ text: what never logged food does to the TDEE | M6 | S | Take |
| `n-15` | ⓘ text: why the weight jumps after a change of diet or goal | M6 | S | Later, a study first |
| `e-48` | Rest between left and right | M3e part 1 | S, storage | Take |
| `e-49` | Leave out one exercise in one week | M3e part 1 | S | Take |
| `e-50` | A changed target: *this week* or *all weeks* | M3e part 1 | S | Take |
| `e-20`, `e-29`, `e-39` | Exercises behind a muscle; duration from the own pace; stack as ranges with small extra weights | M3e | S | Take as details |

**`d-35`, the drawings.** Invented numbers. The entry still saves grams, so nothing changes in storage, and "= 50 g" always shows what will be saved.

- [A: tap the number you want](macrofactor/amount-by-kcal-a.png): **chosen by Kuba.** One tap more than today, no new button.
- [B: tap the unit](macrofactor/amount-by-kcal-b.png): not chosen. Two taps more and a list that covers the numbers.

For the plan: a value that is not known, or 0, cannot be tapped. An amount from a known dish logged with a similar food is a guess, so Kuba ticks *Estimated* there.

**`d-36`, a first rough sum, not tested:** our TDEE looks at 42 days. If all are logged, one day that is 1500 kcal short lowers the average intake by about 36 kcal
(1500 / 42), and with fewer logged days by more. The number in the app comes from a run of our own engine.

### What we do not want, and why

- **AI photo logging and the photo of a weight stack:** needs an outside service (D2).
- **Logging by the hour, "450−120", ¼ · ½ · ¾ · 1, − / +:** decided before (Q20, Q21).
- **A program made by the app:** Kuba trains with his own programs, and a generator needs rules we cannot support with studies.
- **Steps or watch calories in the TDEE** (D12). Their claim that it predicts 6 to 8 % better per month is theirs alone and not checked.
- **Progress photos, cycle module, share links, home screen widgets:** decided before, out of scope, or not possible in a web app.
- **Comparison with other lifters, streaks, shared before-and-after pictures:** scores or social features.
- **A pile of settings** (order of the toolbar, colours of shortcuts, sections in the library): many of their articles only explain where a setting is. We keep one good default.

### Claims about the body, evidence `low`, and studies not yet verified

Nothing here changes a level or a constant. In the order of use for us:

- Jumps in weight after more food are glycogen, water and gut content (for `n-15`; no study named).
- Muscles are thicker by up to 1 to 1.5 cm after hard training, and food moves the waist by 2 to 5 cm (no study named; our tape rules have their own sources).
- Minimum fat from height: (height in cm − 150) × 0.5 + 30 g. Goes with open decision 15, which already knows this rule from Stronger by Science.
- Losing fat while gaining muscle makes the TDEE read too low, by about 100 kcal in a usual case and up to about 350 (their own sums). A lead for the bench in M6.
- Hard set first or last makes no clear difference for muscle or strength (no study named).
- *Not yet verified:* Amaro-Gahete 2018, on how accurate 26 equations for resting energy are; a study of energy use during 44 weeks of training for a half marathon (authors not
  stated in the article); a comparison of the most and least active adults during weight loss (not stated).

**Read in this review:** the feature articles of the collections *Nutrition* and *Workouts* (numbers 6 to 404, without those below), and on macrofactor.com the
[December newsletter](https://macrofactor.com/mm-dec-2026/) and the case study of 2026-12-23.

**Listed by title only (79):**

- *Nutrients* (141 to 144, 146 to 192, 195, 196): calories, protein, fat, carbs, fibre, starch, sugars, added sugars, eleven amino acids, the fats (monounsaturated,
  polyunsaturated, omega-3 with ALA, EPA and DHA, omega-6, saturated, trans), vitamins A, B1, B2, B3, B5, B6, B12, folate, C, D, E and K, calcium, copper, iron, manganese, magnesium,
  phosphorus, potassium, selenium, sodium, zinc, cholesterol, water, choline.
- *Account and payment* (38, 54, 55, 60, 63, 66, 71, 72, 115, 360 to 364, 371, 393, 394): private email relay, length of a subscription, refund, change of email or password, delete the account,
  sign out, why there is no one-time payment, bundles.
- *Support* (27, 31, 36, 103 to 105, 107, 400, 401): lost data, reset the data, where nutrition is synced, email, report a bug, ask for a feature, communities, GrapheneOS.

## Third review, the articles (2026-12-31)

**In one paragraph.** The articles mostly confirm what we have: the total protein of the day counts, not its timing; missing days hurt the TDEE more than rough ones;
no red and no punishment for a day over the target. Worth taking are a sort by protein per 100 kcal, an amount per portion in recipes, and an honest width of the TDEE's starting value.
They also bring the material for the supplement pages (`x-6`) and for the open decisions 13 and 15. Nothing here changes a number in the app.

**Kuba's answers of 2026-12-31 for this review**

- Read all unread English articles and product posts, in a session of their own, before Stronger by Science.
- Supplements: facts with evidence. Per supplement what they claim, the dose, and the studies to check. Later the app may show "what is known" with a level (`x-6`). D16 stays: no "take this".
- User stories: skim only, a few lines in total. Newsletters and release notes: skip.
- New ideas: write all of them down with a proposal, ask only about the few that matter for the next steps.

**What was read.** The post list of macrofactor.com on 2026-12-31 has 284 English posts; nothing newer than the list of the second review. Of the 94 unread ones:

| How | Which |
| --- | --- |
| **In full** (40 articles) | Supplements, multivitamin and collagen; fat, carbohydrates, protein, keto; food before, during and after training; fibre, sweeteners, alcohol, organic food, satiety, low and high targets; keeping the weight, set point, sleep, training in a deficit, spot reduction; the BMR series without PCOS |
| **Shortened** (26 articles: headings, the first sentence of each longer paragraph, and sentences with numbers, studies or advice) | Fast and slow metabolism, targets that feel wrong, recomposition, reverse dieting, cheat meals, behaviour change, body composition, counting macros, logging, mindful eating, vacation, meal prep, the five habit articles, bad schedules, transformations, the five micronutrient articles, benefits of exercise, warm-up |
| **Conclusions only** (3 articles) | PCOS, menstrual cycle, menopause: they do not concern Kuba, and a cycle module is out of scope |
| **Quickly** (25 product posts) | Shortened in the same way, long ones only in their first part |
| **Skimmed** (the user stories) | A few sentences of each, picked by words such as *biggest*, *struggle* and *favourite* |

A detail that stands only in the middle of a shortened article can therefore be missing here.

**Corrections to the first review**

- Their BMR equations **are published**, with all constants, in an article of September 2024. They have no peer review, and the athlete equation comes from their own analysis (29 studies, 1950 athletes,
  not a full search). We still do not use them (D25, D26), but the reason was wrong.
- The supplement articles do not conflict with D16 as facts. They are now read, as material for `x-6`.
- The first review names 4 of 7 days for a TDEE that keeps moving. After a break without food log, the vacation article says 4 days with food and one weight, their report of 2025 says 3 days. Which one holds today: not stated.

### Energy: what they say and what we have

| They say | Ours today or planned | Worth taking? |
| --- | --- | --- |
| **A formula for resting energy is rough.** About two thirds of people are within 150 to 200 kcal, 95 % within 300 to 400. The reason is the size of the organs, which nobody sees from outside | Register: Mifflin–St Jeor ±10 %, `moderate`. The seed is planned (`n-9`) | **Yes**, `n-9`: say what the band means. ±10 % is about ±180 kcal, so by their numbers it holds about two of three people, not nearly all |
| Best formula: Oxford/Henry from weight and height, Cunningham 1991 from lean mass. Mifflin–St Jeor second | Mifflin–St Jeor (frankenfield-2005) | Not now. In one study they cite, five formulas were about equally wide (727 to 865 kcal from end to end). For the reading pass *Energy* |
| People who train 7 hours a week or more burn more at rest than formulas say | Not said | Lead for the same pass |
| During a loss, resting energy falls 5 to 10 % more than the lost tissue explains; most of it is back once the weight is stable | The TDEE follows the data, so this is inside it | Have it |
| In the first weeks of eating more, resting energy rises for a short time | The TDEE lags behind | Lead for the bench (item 1): the change from a cut to more food |
| 100 kcal of exercise raise the day's energy by about 72 on average | Training kcal never go into the TDEE | Have it |
| No reverse diet: go straight to the estimated maintenance | `b-47`, the way back as a visible phase | Confirms our plan. The phase needs no slow steps |
| **Maintenance is a range.** Up to about 400 kcal wide, it cannot be told apart in daily life; 100 kcal a day are more than three months for 1 kg | Open decision 13 | Material, see below |
| Building muscle while losing fat makes the TDEE read low, by about 3.5 % in a usual case and 10 % at worst. The target stays right, because it comes from the same weight | Known from the second review | Bench, M6. No text needed |
| Half-logged days: rough total or a guess of the missing meal; three days a week without dinner lower the TDEE by about 430 kcal in their example | *Incomplete*, `d-36` | Confirms our plan |
| After a trip, wait 3 to 4 days before the first weight; a foreign scale misleads | No text | **Yes**, one sentence in the ⓘ of `n-15` |
| **Plan a higher day** inside the total of the week instead of a "cheat meal"; or keep a small reserve for the week | One target per day | `n-16`: later, decided in the M6 plan |
| Keeping the weight with little logging: weigh 1 or 2 times a week, log food at least 3 days a week; regular beats detailed | `b-68`, busy weeks | **Yes**, a detail for `b-68`. Fewer days than the TDEE needs mean that it is held |

### Food: what they say and what we have

| They say | Ours today or planned | Worth taking? |
| --- | --- | --- |
| Protein: the total of the day counts. Timing and size of a meal hardly matter; only with a low total may spreading help | Register: same, 1.6–2.0 g/kg, no timing rule | Have it |
| In a cut 2.0 g/kg or more | "In a cut, the upper part" (decision 14) | Have it, no change |
| Fat: at least 20 % of the kcal, 20 to 35 % usual, saturated below 10 %. Low fat may disturb hormones (no study named) | 0.8 g/kg, `low`, no hormone claim | Material for decision 15 |
| Carbohydrate before or during lifting matters only for long sessions, many sets per muscle, or fasted; after training only with two hard sessions within 24 hours | No rule | Have it: we claim nothing |
| Alcohol: 7 kcal per g, usually comes on top of the food, so the days with drinks should be logged too | Drinks as foods, 7 kcal per g | Have it |
| Fibre gives about 2 kcal per g. EU labels list it beside the carbohydrate, US labels inside it | 4/4/9/2/7 | Have it. A food from a US label would count fibre twice: check it when such a food is added |
| **How filling food is depends mostly on kcal per gram.** They name about 1.75 kcal per g as the point below which people eat by volume | Not shown | **Yes**, `d-37`. The number itself is one study, not a rule for the app |
| Meals: protein first, then vegetables, fat, and the rest as carbohydrate; in a recipe the amount follows from the protein per portion | `d-35`, one food | **Yes**, `m-18` |
| Weigh oil and spreads by what leaves the pack; subtract the empty pot | `m-17` for the pot | Have it. The pack weighed twice was dropped (`d-18`) |
| Vitamins have a **low mark, a reference and an upper limit**, not one line | `d-29`: a band next to the EFSA reference | **Yes**, the upper limit as a detail of `d-29`, where EFSA has one |
| Labels list only a few vitamins, so scanned products look like a gap. Vitamin C in the same spinach differs sevenfold over a year | `d-11`: share of kcal that has data | Confirms our plan. The average of 28 days is the right view, one day is not |
| Too low in Europe in at least a fifth of adults: vitamin C, vitamin D, folate, calcium, selenium, iodine. Fibre and omega-3 are often low too | Ten nutrients on top (`d-11`) | Lead: compare with our ten |
| A check from time to time is enough; nobody has to watch vitamins daily | The page answers over 28 days | Confirms our plan |
| Vitamins are not everything: vegetables and fruit have more to give than a tablet shows | `x-16` counts food groups | Confirms our plan |
| Cooked food keeps 3 to 4 days in the fridge | No date on a cooked recipe | Later, `m-19` |

### Habits, training and the app: what they say and what we have

| They say | Ours today or planned | Worth taking? |
| --- | --- | --- |
| Regular logging matters more than frequent, and frequent more than detailed | A day may be rough | Confirms our way |
| A habit needs weeks to months, not 21 days, and sticks best to something one already does | Reminders by the clock (M3p) | Detail for M3p: offer a moment ("after the morning weight") next to the time, only where the app sees the moment |
| A reminder without a look back does little | `t-9`, weekly review | Confirms our plan |
| No good or bad days: a target that was missed changes nothing | No red, no scores, no streaks | Have it |
| Every way to measure body fat is a guess, wrong by 4 to 5 points for one person at best. Tape and strength say more | Tape with rules, no body fat % | Have it |
| Warm-up: a few steps for heavy big lifts (40, 60, 80 %), one or none for small ones; no proof that it prevents injuries | `b-14`; stretching in the register | Confirms our plan |
| Up to 6 hours of sleep: skill suffers most (−21 %), strength little (−3 %) | craven-2022 is already a lead | For the climbing pass: skill is what climbing needs |
| Falling asleep at the same time goes with less regain | Sleep card (M3h, M4) | Lead for the body clock pass |
| They count the taps of 21 apps for four usual tasks (search, several foods, scan, quick add) | `x-17`, taps now and a goal | **Yes**, the same four tasks as the first list of `x-17` |
| New in the products since the first review: photo of a written recipe, photo of a weight stack, watch apps, more program splits | Text and link import of recipes | Photos: no (D2). Nothing else new |

### The ideas, with a proposal

*Decided* = Kuba, 2026-12-31. The others are proposals and can be changed in the plan of their milestone.

| Code | Idea | Milestone | Size | Proposal |
| --- | --- | --- | --- | --- |
| `d-37` | Own foods sorted by protein per 100 kcal, with kcal per 100 g in the row | Food storage step | S | **Take, decided** |
| `m-18` | In a recipe: type protein (or kcal) per portion, get the grams of one ingredient | Recipes part 1 | S | **Take, decided** |
| `n-16` | A planned higher day, same total for the week | M6 | S–M | **Later, decided:** in the M6 plan |
| `n-9` | Say which band the starting value shows | M6 | S | Take |
| `n-15` | Also: wait 3 to 4 days after a trip | M6 | S | Take, with `n-15` |
| `b-68` | What little logging still gives: the trend, and a TDEE that is held | M6 | S | Take as detail |
| `d-29` | Upper limit beside the reference | Vitamins page | S | Take as detail |
| `x-17` | The four usual tasks as the first list | Any time | S | Take as detail |
| `x-6` | The table below as the start of the supplement pages | With decision 61 | docs | Take, a reading pass first |
| `m-19` | A cooked recipe shows the day it was cooked, and "eat by" as a rough guide | Recipes, after part 1 | S | Later. The days need a European food safety source |
| – | Reminder tied to a moment | M3p | S | Take as detail of the M3p plan, no code |

### Supplements: what they claim, as facts

For `x-6` and decision 61. Everything is **their claim**; for us it counts as `low` until the study is read and graded (D26). No line says that Kuba should take something (D16).
Doses are those of the articles, not advice. "Ours" is what the register has today.

Rows marked **OS** were added on 2027-01-02. They are claims of another website, *The Other Side of the Supplement* ([`websites-2027-01.md`](websites-2027-01.md), with the PubMed numbers), not of MacroFactor. "Not stated here" means that no dose was noted.

| Supplement | What they claim | Dose they name | Ours | Studies to check |
| --- | --- | --- | --- | --- |
| Creatine | More strength and lean mass with training, part of it water; a small loss of fat % in older adults; perhaps memory | 3–5 g a day, full after about a month; or 20–25 g for 5–7 days, which upsets some stomachs | Effect `high`, dosing `moderate`, water note | Desai 2024, Forbes 2019 and 2021, Xu 2024 |
| Protein powder | Helps only where food does not reach the target | Up to the target | Protein range | Sepandi 2022, Zhou 2024 |
| Caffeine | More for endurance than for strength; small effect on fat loss | 3–6 mg/kg before training | Limits of 400 and 200 mg, sleep | Grgic 2020, Tabrizi 2019, Liu 2024 (anxiety) |
| Carbohydrate drink | Long sessions only | 30–90 g an hour beyond about 60 minutes | Nothing | Pöchmüller 2016, Bourdas 2021 |
| Beta-alanine | Small gain in efforts of 30 s to 10 min, not in heavy sets; gone about 16 weeks after stopping | About 6–10 g **every day**; the total counts (about 1500 g), a dose before training alone does little | Nothing | Saunders 2017, Huerta Ojeda 2020, Rezende 2020, Yamaguchi 2021 |
| Sodium bicarbonate | More repetitions, not more strength; stomach trouble is common | 0.3 g/kg 60–180 min before, or 3 × 0.1 g/kg | Nothing | Grgic 2020 (bicarbonate) |
| Citrulline malate | A few more repetitions; still few studies | 8 g, 40–60 min before | Nothing | Vårvik 2021, Rhim 2020 |
| Beetroot juice | Endurance; mouthwash and perhaps caffeine weaken it | About 500 ml (6–8 mmol nitrate), 90–150 min before | Nothing | A review of 23 studies, author not stated |
| HMB | Perhaps for beginners, older people or a hard cut; little for trained people | About 3 g a day | Nothing | Sanchez-Martinez 2018, Costa Riela 2021 |
| Betaine | Two meta-analyses disagree on body fat | 2.5 g a day | Nothing | Gao 2019, Ashtary-Larky 2022 |
| Omega-3 (EPA, DHA) | For people who eat little fish; high doses raise the risk of atrial fibrillation | 0.8–1.2 g a day in one article, 250 mg in others | `d-29`, `x-16` (fish) | Shen 2022, Chang 2023 |
| Magnesium | Corrects a low intake; loose stools in high doses; citrate is absorbed better than oxide | Not stated | `d-11` | Groenendijk 2022, Veronese 2022 |
| Vitamin D | Corrects a deficiency, little beyond it; D3 better than D2 | Not stated | `d-29`: food cannot answer | Theodoratou 2014 |
| Fibre | Psyllium has the best data for constipation; raise slowly, with water | Up to the fibre target | 14 g per 1000 kcal | Christodoulides 2016, Fu 2022 |
| Multivitamin | "Insurance" for gaps, no longer life; men can get too much vitamin A or iron | One that stays near the reference values | Nothing | Biesalski 2017, Michels 2023 |
| Collagen | Skin has the most data, joints in osteoarthritis some, muscle none; an incomplete protein; careful with kidney stones | 5–15 g a day | Nothing | Pu 2023, García-Coronado 2019, Brueckheimer 2025, Balshaw 2023 |
| **OS:** Creatine | About 1 kg more lean mass with training (adults under 50); before or after training makes no difference; raises creatinine in blood tests without a clear change of the kidneys; brain: small or unclear | 3–5 g a day; 10 g at once upset more stomachs than 2 × 5 g | As above | Dinan 2022, Lugaresi 2013, Tsiaras 2026, Sandkühler 2023 |
| **OS:** Caffeine | Endurance about 2–3 % better; 100 mg 4 h before bed without a measurable effect on sleep, 400 mg disturbs it much earlier in the day; coffee with a meal lowers iron absorption; a stop is felt for 2–9 days | 3–6 mg/kg | As above | Gardiner 2025, Burke 2015, Southward 2018, Morck 1983 |
| **OS:** Pea protein | About like milk protein for building muscle protein; digested slightly less well | 30 g in the study | Protein range | Pinckaers 2024, McKendry 2024, Guillin 2022 |
| **OS:** Psyllium | Lower LDL cholesterol; more regular stools; no weight loss. Needs water, and some hours between it and medicines | About 10 g a day | 14 g fibre per 1000 kcal | Not listed yet |
| **OS:** Collagen | Knee pain: small effect. Skin: no effect left in studies not paid by makers. Tendons: very uncertain. Not a complete protein | Not stated here | Nothing | Myung 2025, Bischof 2024, Zdzieblik 2015 |
| **OS:** Beetroot | Small gain in endurance; products differ about 50-fold in nitrate, so the nitrate counts and not the millilitres; blood pressure mixed | 8.4 mmol nitrate helped, 4.2 mmol did not | Nothing | Gallardo 2019, Wylie 2013, Poon 2025, Kapil 2015 |
| **OS:** Omega-3 | 1 g a day: no clear gain for the heart in healthy people; more atrial fibrillation, above all in high doses | EPA and DHA count, not the oil | `d-29`, `x-16` (fish) | Manson 2019, Gencer 2021 |
| **OS:** Taurine | Endurance: small gain; blood pressure a little lower; slower ageing: no longer well supported | 1.6–6 g | Nothing | Waldron 2018, Sun 2016, Tzang 2024 |
| **OS:** Tyrosine | No gain in endurance; attention holds up better in cold or after too little sleep; older adults did worse with a high dose | 150 mg/kg in the studies | Nothing | Solon-Júnior 2023, Matsumoto 2026 |
| **OS:** Magnesium | Blood pressure about 2 mmHg lower; sleep: small gain, weak studies; cramps: hardly any. The L-threonate form has no proof of more deep sleep | Limit for supplements: 250 mg (EU), 350 mg (USA) | `d-11` | Zhang 2016, Schuster 2025, Mah 2021, Garrison 2020 |
| **OS:** Iron | Only with a shown deficiency; every other day is absorbed better | Not stated here | `d-11` | Stoffel 2020, Vaucher 2012 |
| **OS:** Vitamin D3 and K2 | No fewer fractures, cancers or heart attacks in people without a deficiency; one very large yearly dose led to more falls. K2 changes blood markers, hard results are missing | Limit 4000 IU a day | `d-29`: food cannot answer | LeBoff 2022, Manson 2019, Sanders 2010 |
| **OS:** Vitamin C | Colds about 8 % shorter; from 1000 mg a day more kidney stones in men | Not stated here | `d-11` | Ferraro 2016 |
| **OS:** Ashwagandha | Better stress and sleep scores in short trials of low certainty; more strength in one trial with untrained men. Rare liver damage, effects on the thyroid | Not stated here | Nothing | Lopresti 2019, Cheah 2021, Wankhede 2015, Björnsson 2020, Hayashi 2024 |
| **OS:** Rhodiola | Mixed; in one trial the placebo did better | Not stated here | Nothing | De Bock 2004, Punja 2014 |
| **OS:** Glycine | Slightly better sleep scores in a few very small studies; sleep stages unchanged | 3 g before bed | Nothing | Bannai 2012 |
| **OS:** Tart cherry | Less soreness and faster return of strength after hard exercise; sleep: one small study | Not stated here | Nothing | Hill 2021, Bell 2016, Howatson 2012 |
| **OS:** Curcumin | Knee pain: modest. Rare serious liver damage, more with pepper extract | Not stated here | Nothing | Halegoua-DeMarzio 2023 |
| **OS:** Coenzyme Q10 | Small effects in heart failure and migraine; muscle pain from statins unclear | Not stated here | Nothing | López-Lluch 2019 |

**OS**, only read shortened and too mixed or too small for a row: mushroom blends, lion's mane, bacopa, maca, moringa, NAD+, shilajit (can hold metals), spirulina (no reliable B12), berberine, boswellia, MSM, fenugreek, inositol, choline, nattokinase, astaxanthin, black cumin oil, green coffee, plant sterols and others.
Two warnings from there, also unchecked: beta-carotene and more lung cancer in smokers; too much iodine and the thyroid.

L-theanine is in neither. Kuba decided on 2027-01-02 that the pages become a full library (decision 61). The reading still starts with the supplements that he logs; the order is in `websites-2027-01.md`.

### Material for the open decisions

- **13, band for "maintain":** no width in kg in these articles; the ±0.7 kg of the second review stays the starting point. New is the reason for a band at all: the body's maintenance is itself a range
  that daily life cannot resolve, and a trend moves with water. That speaks against a correction at every small move.
- **15, fat floor:** they use a share of the energy, at least 20 %, not g per kg. An invented example of 80 kg: 0.8 g/kg is 64 g, their 20 % is 64 g only at 2880 kcal and 53 g at 2400. Our floor is therefore
  the stricter one below about 36 kcal per kg, so in a usual cut. Three rules now stand side by side: 0.8 g/kg, height (Stronger by Science), 20 % of the energy. For the 20 % no study is named.
- **61 and `x-6`, supplements:** the table above. It shows that a page can state facts and doses "as studied" without advice; that two reviews can disagree (betaine) and the page must be able to say so.

### Studies, not yet verified

Titles and numbers from PubMed on 2026-12-31, nothing read. Left out: what this file or the register already has. The supplement studies come first in the table above.

| For | Study | Id |
| --- | --- | --- |
| Starting value (`n-9`) | Pavlidou 2023, a revised Harris-Benedict equation, 722 people | PMID 36837808 |
| Starting value | Bedogni 2019, equations tested in about 17 000 adults | PMID 29224893 |
| Starting value | O'Neill 2023, equations in athletes, meta-analysis; Martinho 2023, the same question | PMID 37632665, 37398968 |
| Starting value | Tinsley 2019, muscular physique athletes | PMID 30240568 |
| Resting energy and age | Geisler 2016; Wang 2010, energy per organ | PMID 27258302, 20962155 |
| After a loss | Astrup 1999, people who used to be obese, meta-analysis | PMID 10357728 |
| Errors in food logs | Champagne 2013, dietitians against measured energy use | PMID 24021734 |
| Weight jumps (`n-15`) | Wilson 2020 (online 2017), 25 lifters, carbohydrate brought back after a ketogenic diet | PMID 28399015 |
| Filling food (`d-37`) | Klos 2023, energy density and intake, meta-analysis; Flynn 2022, the 1.75 kcal per g | PMID 36460778, 35488870 |
| Little logging (`b-68`) | Peterson 2014; Harvey 2019; Raber 2021, 59 studies; Vuorinen 2021, 10 000 smart scales | PMID 24931055, 30801989, 34412727, 34075879 |
| Keeping the weight | Larsen 2020, time of falling asleep; Knell 2021, activity | PMID 32673309, 34067414 |
| Sleep in a cut (`b-40`) | Nedeltcheva 2010, 5.5 against 8.5 hours in bed, very small | PMID 20921542 |
| Water and strength | Savoie 2015, meta-analysis | PMID 26178327 |
| Alcohol | Kwok 2019, food eaten with alcohol; Parr 2014, muscle protein after training | PMID 30630543, 24533082 |
| Vitamins (`d-11`) | Phillips 2018, vitamin C through the year | PMID 29406576 |
| Reminders | Keller 2021, routine against clock time | PMID 33405284 |
| Warm-up | Wilson 2025, muscle temperature and force | PMID 39864808 |
| Supplements | Desai 2024; Forbes 2019; Forbes 2021; Xu 2024 | PMID 39074168, 33467377, 34199420, 39070254 |
| Supplements | Sepandi 2022; Zhou 2024; Grgic 2020 (caffeine); Tabrizi 2019; Liu 2024 | PMID 35871954, 38039960, 30926628, 30335479, 38362247 |
| Supplements | Pöchmüller 2016; Bourdas 2021; Saunders 2017; Huerta Ojeda 2020; Rezende 2020; Yamaguchi 2021 | PMID 27408608, 34959776, 27797728, 32824885, 32922303, 33148972 |
| Supplements | Grgic 2020 (bicarbonate); Vårvik 2021; Rhim 2020; Sanchez-Martinez 2018; Costa Riela 2021; Gao 2019; Ashtary-Larky 2022 | PMID 32096113, 34010809, 33308806, 29249685, 33709969, 31623137, 34743773 |
| Supplements | Shen 2022; Chang 2023; Groenendijk 2022; Veronese 2022; Theodoratou 2014; Christodoulides 2016; Fu 2022 | PMID 35187035, 37567449, 34666201, 35277037, 24690624, 27170558, 36172520 |
| Supplements | Biesalski 2017; Michels 2023; Pu 2023; García-Coronado 2019; Brueckheimer 2025; Balshaw 2023 | PMID 27553772, 37375594, 37432180, 30368550, 39980497, 36433662 |

### What the user stories say

Told by happy users and chosen by the company, so they show what people like, not what works.

- **What helped:** a TDEE that follows their own data; a trend line, which takes the fright out of a single weighing; no blame after a day over the target; quick logging of the usual foods; seeing that eating more was fine.
- **What bothered them before:** wrong entries in food databases, targets that never changed, own spreadsheets that took much time, all-or-nothing diets.
- **What stayed hard:** weekends and alcohol, trips, and watching the weight rise on purpose after a cut.
- For us nothing new, but it backs the order of Body: the trend leads, the single weight is small.

### What we do not want, and why

- **Advice to take a supplement,** and a ranking of the best ones (D16).
- **A calculator with their equations,** or a multiplier for "athlete" and "in a deficit": their own work without review; the TDEE learns the same from the log.
- **Body fat %** as a value to track, and a target built on it: too rough for one person, as they say themselves.
- **Rewards, streaks, challenges:** scores by another name.
- **A course on habits or mindful eating inside the app:** long texts, and Kuba wants simple pages.
- **Photo of a recipe, a plate or a weight stack** (D2), **logging by the hour,** **"450−120"** and buttons for parts (Q20, Q21), **cycle module** (scope): decided before.
- **Satiety score per food:** kcal per 100 g and protein per 100 kcal are plain numbers; a score would hide them.

## Open questions for Kuba

1. **Meal buckets or timeline?** Should M3d log foods by time (with optional
   meal labels) so first/last meal times are derived for the circadian
   engine, or keep explicit meals (breakfast, lunch …)?
2. **Weekly review day**: do you want targets to change only once a week on
   a fixed day (MacroFactor style), or daily as the estimate moves?
3. **Program modes**: is "collaborative" (engine sets kcal, you set the macro
   split) wanted, or are `nutrition-targets-v1` macros fine as they are?
4. **Partial days**: OK to flag days below 50 % of the week's other logged
   days and ask you to confirm them as incomplete?
5. **Smoother that revises history (E10)**: acceptable that past trend
   values in charts change slightly when new weigh-ins arrive (with a
   "revised" note), in exchange for less lag?
6. **Goal-aware starting prior (E11)** and **training-status bulk presets**:
   worth verifying the underlying studies now, or park until M7 data exist?
7. **Dynamic maintenance band**: if you use maintain mode, what band around
   the target trend weight feels right? MacroFactor uses about ± 0.7 kg and
   a gentle 0.15 %-per-week nudge.
8. **Version picker (E15)**: once `ewma-v1` exists, do you want to choose the
   active energy algorithm in Settings (MacroFactor lets users pick V1, V2 or
   V3), or should the app switch once you have approved the M6 comparison?
9. **Partial reps and left/right sets**: do you use them? (Plate calculator
   and warm-up suggestions are already wanted, chat 2026-12-18.)
10. **Alcohol helper**: worth a small "kcal from volume and ABV" entry in the
    food log, or not needed?
