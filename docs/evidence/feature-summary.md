# Evidence summary by app feature

One line per feature: the rule the app follows, its evidence level and the
register that holds the sources. Levels follow `README.md`. This is the
app-facing summary of the book digest (phase 4, 2026-12-16); the books were
used only to find studies and are cited in the registers.

## Strength (`strength.md`)

| Feature | Rule | Level |
| --- | --- | --- |
| Weekly volume | Count hard sets per muscle (direct 1, indirect 0.5); hard = RIR ≤ 4 and drop sets counted like working sets, both conventions; ≥ 10 sets/week shown as a population reference, not a target | high (≥ 10/wk); moderate (counting, shape) |
| Effort | Log RIR per set; no failure rule; RIR targets are coaching defaults | moderate; low (targets) |
| Rest timer | 2 min default; each exercise can set its own rest (for example longer on compound lifts) | low |
| Frequency | No target; a way to fit volume in | moderate |
| Tempo and ROM | No tempo default; full ROM default; long-length partials as a named variation | moderate; low (partials) |
| Estimated 1RM | Shown as a range. Evidence: lift class and ≤ 10 reps to failure (`e1rm-v4`), on the leg press ≤ 5 (`e1rm-v7`); only barbell bench press and leg press count as validated, every other lift is an extension. Epley and Brzycki were tested at 5 reps (reynolds-2006, full text); at 10 reps they fit the bench press and run 6–7 % low on the leg press, so the leg press is `low` above 5, and the basis says why (decision 53). Sets with 11–15 reps to failure are still estimated, with `low` evidence; none beyond 15. Confidence: RIR known and ≤ 4 (a convention, informed by halperin-2022; and, as before, ≤ 10 reps to failure). Epley as the point value is a convention (`e1rm-v6`) | moderate (bench press ≤ 10 reps to failure, leg press ≤ 5); low (beyond that, other lifts, own exercises) |
| Progress flag (`stall-v1`) | Progressing, no new record lately, or not enough data, from records beaten in a 4-week window with ≥ 3 sessions. A heuristic; the window and session count are conventions | low |
| Progression and deloads (1.1) | Double progression and deload suggestions are labelled heuristics | low |
| Warm-up | Static holds < 60 s per muscle before lifting | moderate |
| Breath-holding on heavy sets | Safety note for users with high blood pressure or heart disease | low (see also `injury-recovery.md`) |
| Myo-rep match set (M3e) | Counts as one hard set. No study supports the number; the one trial replaced three straight sets with one series, so the count is probably too low. Copy may say "saves time, similar gains", never "better" | unknown (the count, convention); low (time saver) |
| Training load (`training-load-v1`, M3e) | Session minutes × session RPE (1–10 for the whole session, not the RPE of a set), arbitrary units, against Kuba's own history only | moderate (endurance and ball sports); low (lifting, climbing) |
| Training load: sums (M3e) | Per sport and as one sum, 7 and 28 days, asked at the finish; no ratio, risk, monotony or strain | unknown (convention) |
| Training day (`training-day-v1`, M3g) | Logged workout, then manual mark; a past day with neither is rest, `assumed`, from the first logged workout on; the current day and earlier days are not known | unknown (convention) |

## Nutrition and energy (`nutrition.md`)

| Feature | Rule | Level |
| --- | --- | --- |
| Protein target | 1.6–2.0 g/kg; 1.6 is where the average benefit levelled off, imprecisely; newer meta-analyses support 1.6 as the lower end and show a small further gain above it, without a plateau | moderate; high (protein aids training gains); low (size of the gain above 1.6) |
| Protein in a cut | Aim for the upper part of the range (lean mass held on average near 1.9 g/kg, imprecisely; in the protein basis and the note on the goal page since `nutrition-targets-v7`, only on days whose goal is a cut); optional extended upper range | low |
| Protein safety | No upper warning for healthy users; kidney-disease note | moderate |
| Meals and timing | User's meals per day; no timing rule; no per-meal cap | moderate |
| Time-restricted eating | Not offered | low |
| TDEE and forecasts | Adaptive estimate from logged intake and the weight trend over 42 days (`tdee-regression-v2`; its window, limits and confidence rule are conventions, `nutrition.md`): no study validates the method, and logged intake and 7700 kcal/kg add error; no linear forecast; 7700 kcal/kg stays `assumed` | low (TDEE estimate); moderate (no linear forecast) |
| Starting estimate | Mifflin–St Jeor ± 10 % before weight data exist | moderate |
| Goal rates | Cut about 0.5–1 %/wk (default near 0.7); bulk 0.25–0.5 %/wk. The app lists goals up to 1 % loss and 0.5 % gain (`goal-rate-v1`) | low |
| Weekly change of a goal | The kg (and % of body weight) per week shown for a goal: goal offset × 7 ÷ 7700 kcal/kg. A rough short-term figure, never a forecast; it says so (`goal-rate-v1`) | low |
| Fat floor | 0.8 g/kg minimum: nutritional constraint, no hormone claim. Day-type values (0.8, 1.0, 1.2 g/kg): Trenda defaults, conventions | low (0.8 g/kg minimum); unknown (day-type values, convention) |
| Carbohydrate target | Remainder of the kcal target after protein and fat (D13); the EFSA carbohydrate range is not used | unknown (convention) |
| Fibre | 14 g/1000 kcal; EFSA reference 25 g/day | moderate |
| Water | 35–45 ml/kg target (convention); EFSA reference 2.5 L/day men, 2.0 L/day women, total water | low (target); moderate (reference) |
| Glycaemic index | No rule | low |
| Creatine (supplement log, D16) | Evidence tag only | high (effect with training); moderate (dosing) |
| Creatine and body water (M3g) | One note: weight can rise after starting creatine (just under 1 kg on average across trials), in the first weeks partly water, and this is not body fat; not everyone gains; no efficacy claim | moderate; low (size and timing for one person) |
| L-theanine with caffeine (D36, M3g) | One note in the supplement library: the measured effect with caffeine is on blood pressure, which the app does not track; one small trial found less night-time waking and no change in sleep onset; no study was found on caffeine clearance or on a "crash"; no efficacy claim, and a dose changes nothing in the caffeine model (`nutrition.md`, Supplement ingredients; `circadian.md`) | moderate (blood pressure); low (the sleep trial); unknown (jitteriness, crash, any effect on caffeine clearance) |
| Caffeine (D17) | 400 mg/day reference line; a neutral note when one logged dose is above 200 mg (EFSA single-dose level); the bedtime residual display mentions that about 100 mg taken near bedtime can disturb sleep in some adults (context, not a cutoff). Timing detail in `circadian.md` | high (references); moderate (sleep effect); low (100 mg as a residual threshold) |
| Hormone claims | None in copy | low |
| Legacy energy constants | Calorie floor 1500, baseline intake 2500, alpha 0.1, 1.5 % outlier threshold (alpha 0.02), 7-record lookback: Trenda or app conventions, labelled "app floor (convention)" in the UI. The 28-record rule for moderate TDEE confidence is an internal check on synthetic data (`nutrition.md`, Conventions). Since 2026-12-28 the app uses only the floor and alpha; the rest stays in `legacy-ewma-v0` | unknown (convention) |
| Food log: label values (M3d) | Typed from a package label: `measured` (convention), with EU label tolerances for macros per 100 g (±2 g / ±20 % / ±8 g for carbohydrate, protein, fibre; ±1.5 g / ±20 % / ±8 g for fat); the guidance has no energy tolerance (`nutrition.md`, ec-2012-tolerances) | unknown (convention); low (label closeness) |
| Food log: Atwater check (M3d) | Warn when 4/4/9/2 kcal/g (protein, carbohydrate, fat, fibre), plus 7 for alcohol when it is known (Reg. 1169/2011 Annex XIV, read; polyols not counted), differs from the label kcal by more than 15 % and more than 10 kcal per 100 g or ml; with protein, fat or carbohydrate not known, only when the known ones exceed the label by that much; both limits are conventions; never replaces the label value | unknown (convention) |
| Food log: energy by macro `macro-energy-v1` | The bar of a day in the week strip on Food: the logged kcal, divided by 4/4/9/2 kcal/g (protein, carbohydrate, fat, fibre; Reg. 1169/2011 Annex XIV) for each entry; the rest is striped and holds values that are not known, alcohol (named at 7 kcal/g) and rounding; the logged kcal never change; the way of splitting is a convention (`nutrition.md`, Conventions: food log) | unknown (convention) |
| Food log: alcohol from % vol (M3d) | A drink's alcohol typed as % vol is stored in g per 100 ml: % vol × 0.789, and in quick add ml × % vol ÷ 100 × 0.789 (M3g); the density of ethanol at 20 °C (`nutrition.md`, Conventions: food log) | unknown (physical constant, not a finding) |
| Food log: recipes (M3d) | Nutrients per 100 g of the dish from the ingredients and the cooked weight (or the raw total); only the change in weight is counted, not cooking losses; a nutrient one ingredient lacks is not known; 1 g/ml is never assumed for a drink; a weighed raw total below the known ingredient weights is refused | unknown (convention) |
| Food log: quality (M3d) | Quality by food source and by portion (weighed, serving, guess); a recipe is its weakest ingredient capped at `estimated`; a typed density has its own quality (weighed or estimate), which counts where values are converted with it; the day total is capped at `estimated` (`nutrition.md`, Conventions: food log) | unknown (convention) |
| Food log: day rules `food-intake-v3` (M3d, M3g) | Complete unless marked incomplete; incomplete and current days have intake missing; a day with less than 500 kcal counts once it is marked complete; the food total wins over a manual value; logged food adds no evidence or confidence | unknown (convention) |
| Body measurements: how to (M3g) | WHO place for the waist, NHANES places for upper arm, thigh and calf, app conventions for forearm, flexed upper arm, chest and shoulders; two readings and their mean; morning, before eating and training | unknown (convention); low (effect of eating and training) |
| Body measurements: tape error (M3g) | The error can be as large as a month's change; the difference between two readings shows only part of it; no change is called real or not real | low |
| Body measurements: how often (M3g) | Waist weekly; limbs, chest and shoulders every 2 to 4 weeks | unknown (convention) |
| Body measurements: "measure again?" (M3g) | Two readings more than 1.0 cm apart (waist, chest, shoulders) or 0.5 cm (limbs); never blocks saving. The waist limit is WHO's rule | unknown (convention) |
| Generic drinks (M3g) | Typical % vol and kcal, `assumed`: Czech beer and cider from laboratory means, wine and spirits from USDA, Cuba Libre and gin and tonic from a cited recipe (`nutrition.md`, Conventions: generic drinks) | low; unknown (recipes, convention) |
| Caffeine drinks (D36, M3g) | Espresso, filter coffee, black tea, energy drink and cola with EFSA's serving figures for caffeine, `assumed`: one figure for a wide range, a label replaces it. 0 kcal for black coffee and tea, USDA's values for cola and the energy drink (`nutrition.md`, Conventions: caffeine drinks) | low |
| Yerba mate (D36, M3g) | Caffeine from the grams of dry leaf in the gourd: 8 mg/g with stems, 9 mg/g stem-free, `assumed`, for the whole filling. Spread evenly over the session when its length is typed, else all of it at the start; the app says which (`nutrition.md`, Conventions: yerba mate) | low (caffeine per gram of leaf); unknown (even spread over the session, convention) |
| Supplement log (M3g) | *Taken*, *skipped* and *not logged* are three states; a weighed or counted dose is `measured`, a scoop `estimated`. One dose is logged once, as a food or as a supplement; its caffeine is part of the day's sum on Food. No efficacy claim, no streaks (`nutrition.md`, Conventions: supplement log) | unknown (convention) |
| Alcohol from unexplained energy (M3g) | For imported alcoholic drinks: kcal the macros do not explain ÷ 7 kcal/g; a button, only with a gap above the limits of the Atwater check; `estimated` at most | unknown (convention) |
| Vitamins and minerals: share with data (`d-11`) | Shown with the share of the day's kcal that has data; "not enough" below a limit still to be set | unknown (convention) |
| Vitamins and minerals: linked food (`d-11`) | Values taken from a similar food linked by hand are `assumed` | unknown (convention) |
| Vitamins and minerals: below detection (`d-11`) | Counts as 0 only when the detection limit is small (still to be set); otherwise not known | unknown (convention) |

## Circadian and caffeine timing (`circadian.md`; M4)

| Feature | Rule | Level |
| --- | --- | --- |
| Chronotype | MSFsc from the MCTQ, shown as a time with uncertainty | moderate |
| DLMO window (D21) | Centred about 2 h before habitual sleep onset, window at least ±1.5 h, confidence low | moderate (the interval); low (with work-constrained sleep) |
| Social jetlag and sleep regularity | Descriptive numbers, no health claim | low |
| Sleep duration | 7 or more hours as a reference line | high |
| Watch sleep (M3g) | `estimated`; a watch tends to count quiet time awake as sleep, about 20 to 40 min too much on average in two lab studies, and more on restless nights; nothing is subtracted; bedtime and wake were not tested, AutoSleep neither | moderate (direction, Apple Watch time asleep); low (size for one night, bedtime and wake, AutoSleep) |
| Evening light (D20) | Categorical input; room light before bed delays melatonin onset, screens delay sleep and circadian timing; no lux numbers | moderate (room light); low (screens) |
| Morning outdoor light | Input plus the direction of the clock shift; no size prediction | moderate (direction); low (size) |
| Caffeine half-life | 5 h default is `assumed`, shown as a range; smoking shortens it, hormonal contraceptives lengthen it | moderate (variation); unknown (the value) |
| Caffeine and sleep (D17) | Residual curve, not one cutoff, plus dose-based guidance (≈ 9 h before bed for a coffee, ≈ 13 h for a pre-workout serving) | moderate |

## Climbing (`climbing.md`; M3f, only the first entries)

| Feature | Rule | Level |
| --- | --- | --- |
| Climbing in the training load | Same formula as every session; hardly tested for climbing | low |
| Order of grades | A scale is an ordered list; "harder than", never "how much harder"; one chart per scale | unknown (convention) |
| Another scale as a rough range | A hint that covers every table read; only Font with V, and UIAA with French | low |

## Data state and imported data (`circadian.md`, Conventions)

| Feature | Rule | Level |
| --- | --- | --- |
| "Enough data?" (M3g) | Every limit in one object that gives the reason. Set so far: TDEE from 10 weigh-ins, 10 days with food and 13 days between the first and the last weigh-in, in 42 days, with the last weigh-in and the last day with food at most 14 days old; change at a tape site from 2 measuring days; usual difference of two readings from 3 days (`nutrition.md`) | unknown (convention) |
| Steps and distance (M3h) | Per hour the source with more, then the hours are added | unknown (convention) |
| Silent inbox (M3p) | Alert after a number of hours, still to be set | unknown (convention) |

## Injury, recovery and mobility (`injury-recovery.md`; not in 1.0)

| Feature | Rule | Level |
| --- | --- | --- |
| Warning signs | End self-management copy and advise a clinician; no probabilities | moderate (concept) |
| Tendon pain | Adjust load rather than rest; thresholds are conventions | low |
| Ice | No "ice it" advice; no claim that ice delays healing | low |
| Cold-water immersion | Not a recovery tip; may blunt strength gains | moderate |
| Technique and injury | No alarmist copy; no injury-risk numbers | low |
| Deep squats | No depth warning for healthy users | low |
| Mobility | Template structure only; no promises of longer muscles or fewer injuries | low |

## Owner decisions (2026-12-16)

- Caffeine: a neutral note when one logged dose is above 200 mg. Yes.
- Caffeine and sleep: the bedtime residual display mentions the ~100 mg near-bedtime finding. Yes.
- Protein copy: 1.6 g/kg is described as the point where the average benefit levelled off, not as a firm plateau. Yes.
- Rest: 2-min default; each exercise can set its own rest (for example longer for compound lifts). Programme templates with short rest don't override it unless the user sets it.
- Where the books clash (rest, meal count, calorie counting, deloads), the app follows the evidence-based rules above.

## Not yet settled

- Deload timing and dose, diet breaks and refeeds: no primary study checked; stay low.
