# Evidence register: nutrition

Sources for nutrition targets (`nutrition-targets-v7`, D13, D15), the energy
engine, goal presets, the food log and planner (D24, D25), the caffeine and
supplement rules (D16, D17, D36), body measurements, generic drinks (D33) and caffeine drinks (D36). Levels follow `README.md`. Citations were
verified on 2026-12-16 against PubMed or Crossref, and the sources for the
adaptive TDEE estimate (dejonge-2007 to seale-1997) on 2026-12-20, the M3g
sources (verweij-2013 to iba-cuba-libre) on 2026-12-22, and the protein update
(tagawa-2020, nunes-2022, refalo-2025) on 2026-12-26. "Read"
says how far each one was read; unless stated, the abstract.

## Summary: what the app does with it

| App feature | Rule | Level | Main sources |
| --- | --- | --- | --- |
| Protein target | Range, default 1.6–2.0 g/kg (D13). About 1.6 g/kg is where extra protein stopped adding lean mass on average, but that break point is imprecise (95 % CI 1.03–2.20 g/kg, not statistically significant); the upper end allows for individual variation, and Morton et al. suggest about 2.2 g/kg for people who want to maximise gains. The full-text pass of 2026-12-26 supports the lower end (in adults under 65, the clear gain was at ≥ 1.6 g/kg, nunes-2022) and found no plateau above it: gains go on, but slowly (tagawa-2020). No source sets 2.0 as a limit | moderate (range); low (the 1.6 break point itself, and the size of the gain above it); high (protein aids training gains) | morton-2018, nunes-2022, tagawa-2020, jager-2017 |
| Protein in cut mode | The range may extend upward (about 2.3–3.1 g/kg of lean mass, ≈ 2.0–2.7 g/kg body weight when lean). Across studies of lifters in a deficit, the average change in lean mass crossed zero near 1.9 g/kg, so in a cut the upper part of the default range is the better aim; the effect is small and the crossing point imprecise. The app says so in the protein basis and the Settings note since `nutrition-targets-v7`; the extended range is not built | low | refalo-2025, helms-2014-ijsnem, helms-2014-jissn, jager-2017 |
| Protein safety note | No upper-limit warning for healthy users; fixed note: with kidney disease, ask a doctor about protein targets | moderate | devries-2018, antonio-2016 |
| Protein distribution (planner) | Spread protein over 3–5 meals by default; no per-meal cap; no timing rule around training | moderate (timing); low (per-meal amounts) | schoenfeld-2013-timing, jager-2017, areta-2013, macnaughton-2016, trommelen-2023 |
| Meals per day | No meal-count rule; user preference | moderate | schoenfeld-2015-meals |
| Time-restricted eating | Not offered or recommended | low | lowe-2020, moro-2016 |
| Weight forecasts | No linear forecast from a deficit; 7700 kcal/kg stays `assumed`, used only for short-term trend → TDEE | moderate | hall-2011 |
| Adaptive TDEE estimate | TDEE = mean logged intake minus the slope of a robust line through the weigh-ins × 7700 kcal/kg, over 42 calendar days (`tdee-regression-v2`, since 2026-12-28; before that `tdee-regression-v1` with 28 days, and `legacy-ewma-v0`). The window, the limits and the confidence rule are conventions (*Conventions: TDEE estimate*). No study validates this method. The closest test, recorded intake plus measured change in energy stores over 28 days in 21 adults, came out 6–14 % below doubly labelled water, too inconsistent for the authors to judge absolute expenditure. Intake-balance studies (doubly labelled water plus body composition) and a weight-only model support the energy-balance identity for groups, but miss individuals by hundreds of kcal/day; self-logged intake is mostly under-reported (diet records about 22 % below measured intake) and varies widely; 7700 kcal/kg overstates the energy per kg lost in people with less body fat. Daily weights over more than 28 days are needed for a 95 % CI under 300 kcal/day, which speaks for a window longer than 28 days, not for a shorter one | low | dejonge-2007, heymsfield-2017, sanghvi-2015, hall-chow-2011, burrows-2019, lichtman-1992, hall-2008, warwick-1996, seale-1997 |
| Metabolic adaptation | Expect TDEE to drift down in a deficit; the adaptive estimate tracks it | low | trexler-2014 |
| Starting estimate | If an equation seeds TDEE before weight data exist: Mifflin–St Jeor, shown with a ±10 % band | moderate | frankenfield-2005 |
| Goal-rate presets | Cut about 0.5–1 % body weight per week (default nearer 0.7 %); bulk about 0.25–0.5 % per week | low | garthe-2011, helms-2014-jissn, iraki-2019, slater-2019 |
| Weekly change of a goal | The kg per week (and % of body weight, `goal-rate-v1`) shown for a goal: goal offset × 7 ÷ 7700 kcal/kg, all `assumed`. A static per-kilogram rule misjudges long-term change, so the app calls it a rough short-term figure and not a forecast. The level was set on 2026-12-20 (spec, *Algorithm changelog*); this line was added on 2026-12-28 | low | hall-2011 |
| Fat floor | 0.8 g/kg kept as a nutritional minimum without a hormone claim (D13). The day-type values (0.8 cut or maintain training day, 1.0 cut or maintain rest day and bulk training day, 1.2 bulk rest day) are Trenda defaults, conventions, not evidence | low (0.8 g/kg minimum); unknown (day-type values, convention) | whittaker-2021, wang-2005 |
| Carbohydrate target | The remainder of the kcal target after protein and fat, at 4 kcal/g (D13). A convention: the EFSA reference range for carbohydrate (45–60 % of energy) is for the general population and is not used for targets | unknown (convention) | efsa-2010-fibre |
| Fibre | 14 g per 1000 kcal (≈ 28 g at 2,000 kcal); at or above EFSA's 25 g/day adequate intake from about 1,800 kcal; benefits greatest from 25–29 g/day | moderate | reynolds-2019, efsa-2010-fibre |
| Hydration copy | About 3 % dehydration lowers reps and strength; the water target (35–45 ml/kg) stays low. Reference: EFSA adequate intake of total water (drinks plus food) 2.5 L/day for men, 2.0 L/day for women, at moderate activity and temperature; training and heat raise needs | low (per-kg target); moderate (EFSA reference) | kraft-2010, judelson-2007, efsa-2010-water |
| Creatine (supplement log, D16) | Evidence tag only, no recommendation: with resistance training, creatine adds lean mass (≈ 1 kg, clearer in men) and upper-body strength; 3–5 g/day, optional loading at 0.3 g/kg/day for 5–7 days; safe in healthy adults | high (effect with RT); moderate (dosing, safety) | delpino-2022, lanhers-2017, kreider-2017 |
| Creatine and body water (M3g) | One factual note: body weight can rise after starting creatine (just under 1 kg on average across trials of different lengths). In the first weeks part of the rise is water, and the rise is not body fat. Not everyone gains. Whether the extra water lasts beyond the first weeks is disputed. No claim about effect, no advice | moderate (weight rises; water rises in the first weeks); low (size and timing for one person) | pashayee-khamene-2024, deminice-2016, powers-2003, antonio-2021 |
| Caffeine (D17) | Reference line: habitual intake up to 400 mg/day is of no safety concern for healthy non-pregnant adults (200 mg/day in pregnancy). Single doses up to 200 mg (≈ 3 mg/kg) are of no concern, also within 2 h before hard exercise; the performance range of 3–6 mg/kg goes above that single-dose level and can reach 400 mg on its own | high (400 mg/day and 200 mg single-dose references); moderate (performance dose) | efsa-2015-caffeine, guest-2021 |
| Caffeine drinks (D36, M3g) | Generic drinks carry caffeine per 100 ml from EFSA's serving figures (filter coffee 200 ml 90 mg, espresso 60 ml 80 mg, black tea 220 ml 50 mg, energy drink 250 ml 80 mg, cola 355 ml 40 mg), all `assumed`; a label or a weighed brew replaces them. Energy, `assumed` too: 0 kcal for black coffee and tea, USDA's values for cola and the energy drink. Values and arithmetic: *Conventions: caffeine drinks* | low (a serving figure stands for a wide range; brewing decides more than the drink's name) | efsa-2015-caffeine, eufic-2015-caffeine, usda-fdc-drinks |
| Yerba mate (D36, M3g) | Caffeine is taken from the grams of dry leaf in the gourd, about 8–9 mg/g (243 mg with stems, 273 mg stem-free from 30 g over 15 successive servings), not from the volume drunk. With the length of the session typed, the dose is spread evenly over it; without one the whole dose counts at the start. The first four servings hold about as much as one espresso, and later ones much less, so the even spread is a convention | low (caffeine per gram of leaf: one HPLC study, two Argentine brands, a simulated gourd); unknown (even spread over the session, convention) | fragale-2026 |
| Supplement ingredients (D36, amends D16) | A supplement may carry ingredient doses (L-theanine first). The log shows the dose and its time, with no efficacy claim. For L-theanine with caffeine the measured effect is on blood pressure, which the app does not track; jitteriness findings disagree; the clearest cognitive finding is short-term attention and task switching in the first two hours. No human study of caffeine clearance with and without L-theanine was found, and no study measured a “crash” | moderate (blood pressure); low (attention with caffeine); unknown (jitteriness, crash, any effect on caffeine clearance) | haskell-2008, dodd-2015, baba-2021 |
| Caffeine and sleep (D17, circadian) | About 100 mg taken close to bedtime can lengthen sleep latency and shorten sleep in some adults; supports showing bedtime residual from the half-life model. Using 100 mg as a residual threshold would be an extrapolation (EFSA describes a dose taken near bedtime, not a residual) | moderate (dose near bedtime); low (as a residual threshold) | efsa-2015-caffeine |
| Glycaemic index | No GI rule in the food log or planner | low | ludwig-1999, reynolds-2019 |
| Hormone claims | No "anabolic hormone" claims in copy | low | morton-2016-hormones |
| Food log: label values (M3d) | Values typed from a package label count as `measured` (convention). EU label tolerances apply to them: for carbohydrate, protein and fibre ±2 g per 100 g below 10 g, ±20 % from 10 to 40 g, ±8 g above 40 g; for fat ±1.5 g, ±20 %, ±8 g at the same bands; the guidance gives no tolerance for energy (kcal), so the app states none | unknown (convention: `measured`); low (how close a label is to the food) | ec-2012-tolerances |
| Food log: Atwater kcal check (M3d) | The editor warns when 4 × protein + 4 × carbohydrate + 9 × fat + 2 × fibre, plus 7 × alcohol when it is known (kcal per g, the factors of Reg. (EU) 1169/2011 Annex XIV; Q23), differs from the label kcal by more than 15 % of it and by more than 10 kcal per 100 g or ml (Q25). With protein, fat or carbohydrate not known, it warns only when the known ones exceed the label kcal by that much (Q24). Both limits are conventions; the warning never changes the label value | unknown (convention) | reg-1169-2011-annex-xiv |
| Food log: energy by macro `macro-energy-v1` | The week strip on Food divides the logged kcal of a day: 4 kcal per g of protein and carbohydrate, 9 of fat, 2 of fibre (Reg. (EU) 1169/2011 Annex XIV), for each entry and then added up. What the macros do not explain is a rest, shown striped and never spread over them; where they explain more than the kcal of the entry, they are made smaller together. A macro that is not known counts as nothing. Known alcohol is named as a part of the rest, at 7 kcal per g. The logged kcal never change. The factors are a legal rule for labels, the way of splitting is a convention (*Conventions: food log*) | unknown (convention) | reg-1169-2011-annex-xiv |
| Food log: quality of an entry and of a day (M3d) | Food quality by source (label `measured`; USDA FDC and NutriDatabáze `estimated`; own estimate, quick add and an unchecked Open Food Facts product `assumed`; a product ticked "checked against the label" `measured`; a recipe, computed from its ingredients, the weakest ingredient capped at `estimated`, never `measured`, Q13; a density has its own quality, which counts where values are converted with it, Q60). Entry quality is the lower of the food and the portion (`weighed` keeps it, `serving` caps at `estimated`, `guess` caps at `assumed`). The day total is capped at `estimated` (M2 Q3) | unknown (convention) | none (convention) |
| Food log: day rules `food-intake-v3` (M3d, M3g) | A day with food entries counts as complete unless marked incomplete (Q3). An incomplete day and the current day (until it is over or marked complete, Q11) have intake missing, never a partial total. A day whose entries add up to less than 500 kcal (only a coffee, only a breakfast) counts like one without food entries until it is marked complete, then with what was logged (since v3, 2026-12-29; v2 did so for exactly 0 kcal). With both a manual value and food entries, the food total wins. Logged food stays an input (a `Reading`): it adds no evidence or confidence, and the TDEE keeps its own level (row *Adaptive TDEE estimate*) | unknown (convention) | none (convention); the TDEE row cites burrows-2019, seale-1997 for under-reported self-logged intake |
| Body measurements: how to measure (M3g) | Waist halfway between the lowest rib and the top of the hip bone, standing relaxed, at the end of a normal breath out, tape level and snug but not pressing in; upper arm at its midpoint, hanging relaxed; thigh at its midpoint; calf at its widest. Two readings, their mean is shown. In the morning, before eating and before training. Forearm, flexed upper arm, chest and shoulders have no protocol that was read. Details per site: *Conventions: body measurements* | unknown (measuring protocol, convention); low (eating and training change the reading) | who-2011-waist, nhanes-anthropometry, agarwal-2009, freitas-2017, marchetti-2020 |
| Body measurements: tape error (M3g) | A tape reading is off by an amount that can hide a month's change. Waist, same person measuring: 0.7 to 9.2 cm between studies. Men measuring their own legs on two days: a change had to exceed 2.1 to 7.4 cm, depending on the site, to be more than error. Two readings in a row agree better than readings on two days, so the difference the app shows is only part of the error. The app never calls a change real or not real | low (size of the error when a healthy adult self-measures) | verweij-2013, larsen-2025, gomezcabello-2012, carranza-leon-2016 |
| Body measurements: how often (M3g) | Waist weekly; limbs, chest and shoulders every 2 to 4 weeks. No study that was read tests a frequency. Weekly waist gives more points for the chart; one week's change is not expected to stand out from the error | unknown (convention) | none for the frequency; verweij-2013, larsen-2025, cureton-1988 for the reasoning |
| Body measurements: "measure again?" (M3g) | Shown when two readings differ by more than 1.0 cm (waist, chest, shoulders) or more than 0.5 cm (upper arm relaxed or flexed, forearm, thigh, calf). Never blocks saving. The 1 cm for the waist is the WHO expert consultation's rule; the other sites are app choices | unknown (convention) | who-2011-waist (waist only) |
| Generic drinks (M3g) | Typical % vol and kcal per 100 ml of beer 10° and 12°, wine, spirits, cider and mixed drinks, all `assumed`; a label value replaces them. Values and sources: *Conventions: generic drinks* | low (how close a typical value is to the drink in the glass); unknown (mixed-drink recipes, convention) | olsovska-2019, eu-2008-ceske-pivo, usda-fdc-drinks, iba-cuba-libre |

## Conventions: legacy energy constants

These constants come from Trenda's `MathEngine` (`legacy-ewma-v0`, rule 5) or
are app choices. None is a finding of a study, so none carries an evidence
level; each is labelled a convention (`README.md`, level `unknown`). They are
kept unchanged for golden parity. Values are in
`src/engines/energy/legacy-ewma-v0/config.ts`. The app still uses the floor, alpha
and the fat values; since 2026-12-28 its TDEE comes from `tdee-regression-v2` (next
section), so the other rows describe the old engine only.

| Constant | Value | Status |
| --- | --- | --- |
| `calFloor` (daily kcal floor) | 1500 kcal | Trenda convention. The app calls it an "app floor (convention)", not a safety threshold or a minimum intake. |
| `baselineCals` (starting intake before data) | 2500 kcal | Trenda convention. |
| `alpha` (trend-weight smoothing) | 0.1 | Trenda convention. |
| Outlier threshold and its smoothing | 1.5 % of trend weight, with alpha 0.02 | Trenda convention (the 0.02 is hard-coded in Trenda). |
| First TDEE value | 8 weigh-in records | Follows from the lookback in the next row: the 8th record is the first with one 7 records before it. Not used by the app any more. |
| TDEE lookback | 7 records (not days) | Trenda convention. The TDEE-estimate row above covers the method's evidence. |
| Moderate TDEE confidence from 28 records | 28 records | App rule: an internal check on synthetic golden scenarios, not on real people. It sets confidence only, never evidence. |

## Conventions: TDEE estimate (`tdee-regression-v2`)

App choices, level `unknown` (`README.md`); the evidence of the method itself is in the
row *Adaptive TDEE estimate*. The window was chosen on **simulated** people with a known
TDEE (`docs/plans/2026-12-28-tdee-fix.md` §10), not on real ones. Values are in
`src/engines/energy/tdee-regression-v2/config.ts`; a test compares them with this table.
`tdee-regression-v1` had 28 days, 21 and 21, and no limit for the age of the last entry.

| Constant | Value | Status |
| --- | --- | --- |
| TDEE window | 42 calendar days | App convention: of 21 to 56 days, the longest that held all limits of the plan in the simulation; mean error at a steady goal 75 kcal, against 132 with 28 days. It follows a real change over about six weeks. hall-chow-2011 points the same way: daily weights over more than 28 days for a 95 % CI under 300 kcal/day, for a change in intake. |
| TDEE limits | 10 weigh-ins, 10 logged intakes, 13 days between the first and the last weigh-in | App convention: about two weeks of data, or every fourth day. Below any of them there is no TDEE and there are no targets. One of the "enough data?" limits (M3g plan §4.6). |
| Age of the last entry | last weigh-in and last logged intake at most 14 days before the day of the estimate | App convention (Kuba, 2026-12-28). Otherwise there is no TDEE and there are no targets: without this limit a value could rest on weigh-ins that are 28 days old. |
| Earliest day of a TDEE | the first day that meets the limits above with a weigh-in and food on every day from today on | Arithmetic on the limits above, not a forecast. A weigh-in counts on its day, food from the next day (`food-intake-v3`). |
| Moderate TDEE confidence | 32 weigh-ins and 32 logged intakes | App convention: three days of four. It sets confidence only, never evidence, and never `high`. |
| Weigh-ins far from the line | five rounds of Huber weights, limit 1.345 × scale, scale at least 0.05 kg | A common statistical default (1.345) and app conventions. The simulation shows less error after a water spike. |
| Missing days | left out, nothing filled in; 0 kcal is a value; a day under 500 kcal in the food log counts only once it is marked complete (*Conventions: food log*) | App rule (AGENTS rule 3). |
| Trend weight | alpha 0.1 per calendar day, no damping | Trenda's alpha, a convention; a weigh-in `n` days after the last one counts 1 − 0.9^n. The TDEE does not use it. |

## Conventions: food log (M3d)

The food-log rules in the summary rows above are app choices, not findings
of a study, so each is labelled a convention (level `unknown`, `README.md`).
Only the label tolerances and the Atwater factors have a source (ec-2012-tolerances, reg-1169-2011-annex-xiv). Plan:
`docs/plans/2026-12-18-m3d.md` (§3, §4, §5).

| Constant or rule | Value | Status |
| --- | --- | --- |
| Atwater factors (`atwaterKcal`) | 4 protein, 4 carbohydrate, 9 fat, 2 fibre, 7 alcohol when it is known, kcal per g | The factors of Reg. (EU) 1169/2011 Annex XIV (read, reg-1169-2011-annex-xiv); alcohol since plan §11 Q23; polyols, organic acids and salatrims are left out. Used as a typo check and, since 2026-12-30, to divide the logged kcal in the week strip (next row; Kuba, plan `2026-12-30-design-step-2.md` §12 Q2); never to replace a label value. |
| Energy by macro (`macroEnergy`, `macro-energy-v1`) | for each entry: protein, carbohydrate, fat and fibre by the factors above; less than its kcal gives a rest, more makes the four smaller together; then the sum of the entries, treated the same way against the kcal of the day | App convention (Kuba 2026-12-30, plan `2026-12-30-design-step-2.md` §5). A macro that is not known counts as nothing, so its energy is in the rest. Known alcohol (7 kcal per g) is named as a part of the rest, at most the rest of its entry. Where the kcal of the day log count, they are the kcal of the day (Q14). Quality: the weakest value, capped at `estimated`. |
| Atwater check threshold (`checkLabelKcal`) | more than 15 % of the label kcal and more than 10 kcal per 100 g or ml | App convention (plan §11 Q25, Kuba 2026-12-21): 15 % of a few kcal is label rounding. The food editor does not warn about unchanged USDA values (Q83, Kuba 2026-12-22): USDA's specific energy factors differ by food. |
| Atwater check with a missing macro | with protein, fat or carbohydrate not known, warn only when the known ones exceed the label by the threshold | App convention (plan §11 Q24, Kuba 2026-12-21): the sum is then a lower bound. Fibre or alcohol not known does not change the check. |
| kJ to kcal (`kcalFromKj`, reverse `kjFromKcal`) | 4.184 kJ per kcal | Unit definition (thermochemical calorie), not a finding. |
| Alcohol from % vol (`alcoholGFromPercentVol`) | g per 100 ml = % vol × 0.789 (`ETHANOL_G_PER_ML`) | Physical constant, not a finding: density of ethanol 0.7893 g/cm³ at 20 °C (*CRC Handbook of Chemistry and Physics*, 95th ed., p. 3-246, as quoted by PubChem CID 702, fetched 2026-12-21; the handbook itself was not read). Used only when Kuba types % vol in the food editor (plan §11 Q51) or, with the ml of the drink, in quick add (`alcoholGFromVolume`: ml × % vol ÷ 100 × 0.789; M3g plan §11, 2026-12-29); stored to two decimals. The reverse (`percentVolFromAlcoholG`) only shows a stored value in % vol. |
| USDA starter set (`tools/build-fdc-starter.mjs`) | available carbohydrate = FDC carbohydrate by difference − total fibre; salt = sodium × 2.5; kcal as published, or from the specific Atwater factors where FDC publishes only calculated values; caffeine as FDC states it, its 0 mg too (320 foods; cocoa 230 mg), and not known for the 31 foods without a value | Definitions, not findings; storing the stated 0 is Kuba's decision (plan §11 Q80, 2026-12-22, replacing Q73). FDC's carbohydrate includes fibre, a label's does not. Salt: Reg. (EU) 1169/2011 Annex I point 11 (read at legislation.gov.uk, 2026-12-22). A food without energy, protein, fat, carbohydrate or fibre in FDC is not in the set; other missing values stay `null`. |
| Highest energy of a food (`NutrientsSchema`) | 902 kcal per 100 g or ml | App convention, a typo guard (plan §11 Q71, Kuba 2026-12-22): USDA's value for lard, which is pure fat (FDC 171401, SR Legacy). |
| Quality by food source | label `measured`; FDC and NutriDatabáze `estimated`; own, quick add and unchecked Open Food Facts `assumed` | App convention (plan §5). |
| Quality by portion | `weighed` keeps the food's quality; `serving` caps at `estimated`; `guess` caps at `assumed` | App convention (plan §5). |
| Quality of a recipe | the weakest ingredient, capped at `estimated`; never `measured` | App convention (plan §11 Q13, Kuba 2026-12-21). |
| Quality of a density (`amountQuality`) | picked when typed: weighed `measured`, estimate `assumed`; not known counts as `assumed`. An entry or recipe whose values are converted with it takes the lower of the food and the density | App convention (rule 3; plan §11 Q60, Kuba 2026-12-21). |
| Recipe per 100 g | sum of the ingredients over the cooked weight, or over the raw total without one; a drink without a density is never taken as 1 g/ml; a weighed raw total below the known ingredient weights is refused | App convention (plan §3, §11 Q27, Q52, Q58): only the change in weight is counted, not nutrients or alcohol lost in cooking, and the editor says so. |
| Day total quality | the weakest entry, capped at `estimated` | App convention (M2 Q3). |
| Nutrient not known | a recipe with an ingredient that lacks it: not known for the recipe; a day total: the sum of the entries that have it, with a count of those that do not | App convention (rule 3; plan §11 Q26, plan §3). |
| Complete day | complete unless marked incomplete | Owner decision Q3, an app convention. |
| Current day | intake missing until the day is over or marked complete | Owner decision Q11, an app convention. |
| Low day | less than 500 kcal logged, in the whole kcal that the screens show (`LOW_DAY_KCAL`): as without food entries until it is marked complete, then what was logged | Owner decision (Kuba, 2026-12-29, M3g plan §11), an app convention: a sign that a day was not logged to the end, not advice on how much to eat. No study was looked for. Until `food-intake-v2` only a day with exactly 0 kcal waited. |
| Alcohol and caffeine of the day | the sum of the entries that state it, with the quality of the day; only entries logged in ml without the value are named as not known | App convention (M3g plan §4.2): most foods state neither, so counting every entry would say "not known" on every day. |
| Food total over manual value | the food total wins when both exist | App convention (plan §4 rule 4). |

## Conventions: alcohol from energy, vitamins and minerals (M3g, `d-11`)

Added 2026-12-24 by the evidence run. App rules, not findings, level `unknown`
(`README.md`). No study was looked for. A limit without a number here gets it
in its milestone plan.

| Waits | Rule | Status |
| --- | --- | --- |
| M3g | Alcohol of the imported NutriDatabáze drinks (`g-4`): (kcal − kcal of the known macros) ÷ 7 kcal/g; drinks only. Offered as a button when the gap is above both limits of `checkLabelKcal` (more than 15 % of the kcal and more than 10 kcal per 100 g) and protein, fat and carbohydrate are all known; stored to one decimal (`alcoholFromEnergy`) | App convention, limits included. The factors are those of reg-1169-2011-annex-xiv; that the whole rest is alcohol is an assumption, so `estimated` at most. The app cannot tell a drink from another food with such a gap, so the editor says to use it only for an alcoholic drink. A new import works the value out again. Built 2026-12-29 (M3g commit 10a) |
| `d-11` | Vitamins and minerals of a day (F3): shown with the share of the day's kcal that has data, and below a limit as "not enough" | App convention; the limit is not set |
| `d-11` | A food linked by hand to a similar one (F8): the linked vitamins and minerals are `assumed` | App convention (rule 3; linking decided by Kuba 2026-12-23) |
| `d-11` | "Below detection" (F10): counts as 0 only when the detection limit is small, otherwise not known; trace is its own state | App convention; "small" is not set |

## Conventions: body measurements (M3g)

Plan: `docs/plans/2026-12-22-m3g.md` (§4.1). The app's rules are choices, so
each is a convention (level `unknown`, `README.md`), also where a survey
protocol describes the same step: a protocol says how to measure alike, it is
not a finding.

| Site or rule | Value | Status |
| --- | --- | --- |
| Waist | Halfway between the lowest rib and the top of the hip bone; feet together, arms at the sides, belly relaxed; end of a normal breath out; tape level | WHO protocol (who-2011-waist). NHANES measures at the top of the hip bone instead (nhanes-anthropometry). Different places give different values (agarwal-2009), so the place must stay the same. **Where the old `waistCm` values were measured is not known** (plan §11 Q10), so the chart marks where the method changed. |
| Upper arm | Halfway between the bony tip of the shoulder and the tip of the elbow; arm hanging, not flexed | NHANES protocol (right arm there). |
| Upper arm, flexed | The thickest place, elbow bent, muscle tensed as hard as possible; the same position every time | App convention: no protocol was read. Added by Kuba on 2026-12-25. |
| Thigh | Halfway between the groin crease and the top of the kneecap; weight on the other leg, knee slightly bent | NHANES protocol, 2005 manual. |
| Calf | The widest place; NHANES measures it sitting | NHANES protocol, 2005 manual. |
| Forearm | The widest place below the elbow, arm relaxed | App convention: no protocol was read. |
| Chest | At nipple height, arms down, end of a normal breath out | App convention: no protocol was read. |
| Shoulders | The widest place over the shoulder muscles, arms down | App convention: no protocol was read. Hard to do alone; no error figure was found. |
| Tape | Snug, not pressing into the skin; read to 0.1 cm | WHO and NHANES protocols. |
| Left and right, two readings, their mean | as in the plan §11 Q4 | Owner decision. The mean of two readings within 1 cm is also WHO's rule for the waist. |
| Time of day | Morning, before eating and training | Before eating: WHO's report repeats this advice for the waist and notes that no protocol it compared asks for it; a meal does change the reading, mostly a little (agarwal-2009). Before training: thigh and arm circumference are larger after a session, the thigh still at 75 minutes (freitas-2017, marchetti-2020). "After the toilet" is a convention without a source. |
| Frequency | waist 7 days; limbs, chest and shoulders 14 to 28 days | App convention. Reasoning, not a finding: untrained people gained 7.9 % in upper-arm circumference in 16 weeks (cureton-1988), which on a 33 cm arm is about 0.7 cm in 4 weeks, less than the error in larsen-2025. A trained person's change is expected to be smaller. |
| "Measure again?", waist, chest, shoulders | difference above 1.0 cm | For the waist, WHO's rule (within 1 cm: take the mean; above: measure both again). Used for chest and shoulders by analogy. |
| "Measure again?", limbs | difference above 0.5 cm | App convention (plan §11 Q11, Kuba 2026-12-22): about the same share of a 35 to 60 cm limb as 1 cm is of a 90 cm waist. The ISAK manual was not available, so no rule of it is cited. |
| Usual difference between two readings, per site | shown from the 3rd day with two readings | App convention (M3g plan §4.6): one of the "enough data?" limits. An average of one or two differences says little; 3 is the smallest number that is more than a pair, not a finding. |
| Change since the first reading | from the 2nd measuring day | Arithmetic, not a finding. |

How often the question appears (own calculation, normally distributed errors):
with a technical error of 0.5 cm, two readings differ by more than 1.0 cm in
about 16 % of cases and by more than 0.5 cm in about 48 %; with 0.2 cm, in
under 1 % and about 8 %. If the limb limit asks too often in daily use, raise
it.

## Conventions: generic drinks (M3g)

Plan §4.2, Q8. All values are per 100 ml, quality `assumed`, source `own`.
Alcohol in g is % vol × 0.789 (*Conventions: food log*). kJ to kcal by 4.184.
Nothing here comes from NutriDatabáze.

| Drink | % vol | Alcohol g | kcal | Carbohydrate g | Protein g | Source of the value |
| --- | --- | --- | --- | --- | --- | --- |
| Beer 10° (pale, výčepní) | 4.1 | 3.23 | 34 | 2.9 | 0.4 | olsovska-2019: mean of 24 Czech beers of 9.00–10.99 % original extract (144 kJ) |
| Beer 12° (pale lager) | 4.9 | 3.87 | 42 | 3.5 | 0.5 | olsovska-2019: mean of 45 Czech beers of 11.00–12.99 % (175 kJ). **The group includes 11° beers**, so a 12° can be stronger |
| Cider | 4.7 | 3.71 | 50 | 6.6 | 0.0 | olsovska-2019: mean of 26 ciders from Czech producers (208 kJ; range 161 to 254) |
| White wine | 13.0 | 10.26 | 82 | 2.6 | 0.1 | usda-fdc-drinks, FDC 174837 |
| Red wine | 13.4 | 10.57 | 85 | 2.6 | 0.1 | usda-fdc-drinks, FDC 173190 |
| Spirits 40 % vol | 40 | 31.56 | 217 | 0 | 0 | % vol by definition; kcal from usda-fdc-drinks, FDC 174815. Not for liqueurs, which contain sugar |
| Cuba Libre | 11.1 | 8.77 | 91 | 7.7 | 0.0 | Recipe iba-cuba-libre: 50 ml rum, 120 ml cola, 10 ml lime juice; nutrients of the parts from usda-fdc-drinks |
| Gin and tonic | 10.7 | 8.44 | 84 | 6.7 | 0 | Recipe of usda-fdc-drinks (FDC 2710633): 2 fl oz gin (59 ml) and 5.5 fl oz tonic (163 ml); nutrients of the parts from the same source |

- **Beer and cider, % vol:** the paper gives alcohol by weight (3.19, 3.84 and
  3.67 g per 100 g). The % vol is converted with an assumed density of 1.00 to
  1.01 g/ml, which gives 4.0–4.1, 4.9 and 4.7. The PGI specification
  (eu-2008-ceske-pivo) allows 2.8–5.0 and 3.8–6.0 % vol, so both beers are
  inside it.
- **Wine:** US wines; no source for Czech or Moravian wine was read. A lighter
  wine of 11.5 % vol has about 9.1 g per 100 ml.
- **Mixed drinks:** the volumes of the parts are added up; ice, melting and
  shrinking on mixing are ignored; the spirit is taken as 40 % vol. Rough
  guesses, and the note on the food must say so. A bar or a home pour can be
  far from the recipe.
- **Aperol spritz: recipe yes, kcal no.** The IBA recipe is 90 ml prosecco,
  60 ml Aperol and a "splash" of soda without a volume. No producer
  declaration of Aperol's kcal was found, and food databases differ by a factor
  of two (64 to 125 kcal per 100 ml). Such a drink would need the values from
  Kuba's own bottle.
- **Fat** is 0 g in the USDA wine and spirit entries and "negligible" in beer
  (olsovska-2019). Added 2026-12-29: 0 g in the cider too (0 g in USDA's hard
  cider, FDC 2710621), 0.2 g in the Cuba Libre (from USDA's cola, by the
  arithmetic of its row) and 0 g in the gin and tonic. Fibre, saturated fat,
  sugars and salt are left not known, and so is the caffeine that the cola
  brings into a Cuba Libre.
- **Servings** (M3g plan §4.2): beer and cider 0.3 and 0.5 l, wine 0.2 l,
  spirits 0.04 l. Usual glass sizes, an app convention without a source. Cuba
  Libre 0.18 l and gin and tonic 0.22 l are the volumes of the recipes above,
  rounded, without ice.
- Check (again on 2026-12-24): the Atwater sum of every row is within 6 % of its
  rounded kcal (beer 10° 5.3 %, or 4 % of the unrounded 34.4 kcal; all others
  under 5 %), so none triggers the label check.

## Conventions: caffeine drinks (M3g, D36)

Per 100 ml, quality `assumed`, source `own`, like the generic alcoholic
drinks. The caffeine of a serving is EFSA's figure for that serving
(efsa-2015-caffeine, as listed by eufic-2015-caffeine); the per-100-ml value is
that figure divided by the serving volume and rounded to one decimal.

| Drink | EFSA serving | Caffeine of the serving | Caffeine mg per 100 ml | Serving in the app |
| --- | --- | --- | --- | --- |
| Espresso | 60 ml | 80 mg | 133.3 | 0.06 l |
| Filter coffee | 200 ml | 90 mg | 45.0 | 0.2 l |
| Black tea | 220 ml | 50 mg | 22.7 | 0.22 l |
| Energy drink | 250 ml | 80 mg | 32.0 | 0.25 l |
| Cola | 355 ml | 40 mg | 11.3 | 0.33 l (a Czech can) |

- **These are one figure for a wide range.** EFSA itself says the
  concentration depends on the beans and the preparation. A double espresso,
  a long black or a strong home brew can be far from the row, so any of these
  is a starting point until Kuba measures or reads a label. The note on each
  food says so. USDA's records (usda-fdc-drinks) give 40 mg per 100 g for
  brewed coffee, 20 for black tea, 29 for an energy drink and 9 for cola, 5 to
  17 % under the rows, but **212 for espresso, about 60 % more** than the row.

**Energy and macros** (Kuba, 2026-12-29, M3g plan §11), per 100 ml, `assumed`
like the caffeine. Until then they were left not known, but a food in the app
needs a kcal value.

| Drink | kcal | Protein g | Fat g | Carbohydrate g | Fibre g | Sugars g | Saturated fat g | Salt g | Alcohol g | Source of the value |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Espresso | 0 | 0 | 0 | 0 | 0 | 0 | 0 | not known | 0 | Kuba's choice, black without sugar |
| Filter coffee | 0 | 0 | 0 | 0 | 0 | 0 | 0 | not known | 0 | Kuba's choice, black without sugar |
| Black tea | 0 | 0 | 0 | 0 | 0 | 0 | 0 | not known | 0 | Kuba's choice, without sugar or milk |
| Energy drink | 45 | 0.5 | 0 | 10.7 | 0 | 10.7 | 0 | 0.10 | 0 | usda-fdc-drinks, FDC 2710756 (brand not specified) |
| Cola | 44 | 0 | 0.3 | 10.9 | 0 | 10.4 | 0 | 0.01 | 0 | usda-fdc-drinks, FDC 2710541 |

- **0 is a round figure, not a measurement.** USDA gives 9 kcal per 100 g for
  espresso, 1 for brewed coffee and 1 for black tea, so a cup of the sizes above
  has about 2 to 5 kcal. The macros are 0 with it: USDA's highest is 1.7 g
  carbohydrate, in the espresso. Sugar and milk are logged on their own.
- **Cola and the energy drink** are USDA's values per 100 g × 1.048 g/ml (31.0 g
  per fl oz of 29.57 ml); salt = sodium × 2.5 (*Conventions: food log*). They are
  for the kind with sugar; most energy drinks with sugar have 43 to 62 kcal per
  100 g there, and the ones without sugar 1 to 5. A label replaces the values,
  and the note on both says so.
- Check (2026-12-29): the Atwater sum is 46.3 kcal for the cola and 44.8 for the
  energy drink, within 6 % of their rows, so neither triggers the label check.
- **Green tea and matcha have no row.** EFSA's list does not hold them and no
  other source was read, so they are not seeded; a value typed from a package
  is `measured` as usual.
- **Cocoa powder** already carries 230 mg per 100 g from the USDA starter set
  (*Conventions: food log*), so no drink row repeats it.

## Conventions: yerba mate (M3g, D36)

Mate is drunk as many refills of one filling of leaf, each weaker than the
last, so a value per 100 ml of the drink would be wrong twice over: the first
refills are stronger and the leaf runs out.

- **Per gram of dry leaf:** 8.1 mg/g with stems and 9.1 mg/g stem-free, from
  fragale-2026: 30 g of yerba in a gourd gave 243 mg (with stems) and 273 mg
  (stem-free) over 15 successive servings of 50 ml. The app offers
  **8 mg/g with stems and 9 mg/g stem-free**, `assumed`, and one filling of
  50 g is then about 400 to 450 mg, at or above EFSA's 400 mg daily reference
  on its own.
- **One study, two brands.** The study used a simulated gourd (a straw under
  vacuum, water in a thermos, 20 s of contact per serving) and two Argentine
  brands. Czech or Brazilian leaf, colder water, a longer soak or a bigger
  gourd would all change the number.
- **Timing:** the filling is logged once, at the time the session starts, with
  an optional length ("drunk over … min", Kuba, 2026-12-29). With a length the
  dose is spread evenly over the session for the M4 residual, which is a
  convention. The measured shape is front-loaded: the first four servings held
  about as much caffeine as one espresso, so the real curve starts higher than
  the even spread. Without a length the whole dose counts at the start time.
  The app says which of the two it does.
- **Energy:** 0 kcal, with 0 g protein, fat, carbohydrate, fibre, sugars and
  saturated fat, `assumed` (Kuba, 2026-12-29): mate without sugar or milk, and
  the leaf is not eaten. No source was read for what little dissolves.
- **Limits against typos** (conventions): 0 to 100 mg per g, the same as the
  10,000 mg per 100 g of any other food, and a session of 1 to 720 min.
- **What is not known:** the filling's extraction stops when Kuba stops
  drinking, so a filling left half-drunk gives less than the rows say. The log
  takes the leaf weighed in, and the note says it counts the whole filling.

## Conventions: supplement log (M3g)

Plan: `docs/plans/2026-12-22-m3g.md` (§2, §4.3). App rules, not findings, level
`unknown` (`README.md`).

| Rule | Value | Status |
| --- | --- | --- |
| Quality of a dose | weighed or counted `measured`; a scoop `estimated` | App convention, like the portion rule of the food log. It is about the amount, not about what the product really contains |
| Caffeine of a dose | caffeine per unit from the label × dose, with the quality of the dose; empty = not known | App convention; a label value counts as `measured`, as in the food log |
| Label values | caffeine and other ingredients are typed for the usual dose and stored per unit, not rounded; when the usual dose changes, a stored value per unit stays and the amount in the dose follows; empty = not known | App convention (Kuba 2026-12-29); arithmetic only |
| Three states | *taken* and *skipped* are entries; *not logged* is no entry and is never counted as skipped or missed | App convention (rule 3; Kuba 2026-12-23) |
| One dose, one entry | a dose is logged once, as a food **or** as a supplement, never both, or its caffeine counts twice; the app says so and does not check it | App convention (`g-8`, Kuba 2026-12-25) |
| Caffeine of the day | the foods and the supplements taken in one sum, at best `estimated`, with the weakest quality of the day; a supplement whose caffeine is not known is named, not counted as 0, and makes the sum a lower bound | App convention, like the totals of the food log (Kuba 2026-12-29); arithmetic only |
| Time of a dose | now on the current day; none on a past day until one is typed, for *Take daily* too | App convention (M3d Q39) |
| Other ingredients | logged and shown with the dose; no engine gets them | D36; reasons in `circadian.md` |

## Sources

### morton-2018
- Morton RW, Murphy KT, McKellar SR, et al. A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults. *Br J Sports Med* 2018;52(6):376-384. doi:10.1136/bjsports-2017-097608. PMID 28698222.
- Type: Meta-analysis of 49 RCTs, 1,863 healthy adults.
- Found: Protein supplementation increased resistance-training gains in 1RM (+2.5 kg) and fat-free mass (+0.3 kg), more in trained people and less with age; beyond about 1.62 g/kg/day total protein, lean mass gains levelled off (break-point analysis). Full text: the break point's 95 % CI was 1.03–2.20 g/kg/day and the two-phase model was not statistically significant (p = 0.079; 42 study arms, intakes 0.9–2.4 g/kg); the authors suggest about 2.2 g/kg/day for people seeking the largest gains. The books' "~2.2 g/kg" is this upper confidence limit.
- Supports: the protein default 1.6–2.0 g/kg (D13). Lead: Nippard J, Barakat C, *The Ultimate Guide to Body Recomposition*.
- Level: high (protein aids RT gains); low (the 1.6 g/kg break point: exploratory and imprecise). Read: abstract and the break-point section of the full text.

### nunes-2022
- Nunes EA, Colenso-Semple L, McKellar SR, et al. Systematic review and meta-analysis of protein intake to support muscle mass and function in healthy adults. *J Cachexia Sarcopenia Muscle* 2022;13(2):795-810. doi:10.1002/jcsm.12922. PMID 35187864. PMC8978023.
- Type: Meta-analysis and meta-regression of 74 RCTs in healthy, non-obese adults, trained and untrained; weight-loss diets excluded. 62 trials with resistance training measured lean mass; most lasted 8–12 weeks.
- Found: More protein with training added a little lean mass (SMD 0.22, 95 % CI 0.14–0.30; about 0.5–0.7 kg more than control over all trials). By total intake, under 65: 0.30 (0.17–0.43) at ≥ 1.6 g/kg, 0.15 (−0.02 to 0.31) at 1.2–1.59 g/kg. As a continuous variable: 0.14 per g/kg (0.00–0.27). Leg strength rose at ≥ 1.6 g/kg (0.40, 0.23–0.57), bench press showed no dose-response. About 80 % of the trials started from at least 1.2 g/kg.
- Limits: ≥ 1.6 is one open group, so the paper cannot say whether 2.0 beats 1.6. The two intake groups were not tested against each other. Lean mass is not only muscle. Funded by ILSI Europe; three authors work for food or ingredient companies.
- Supports: the lower end of the protein default (1.6 g/kg). Says nothing about a cut.
- Level: moderate (the authors' own GRADE rating for lean mass is moderate, for strength low). Read: full text, without the supplement.

### tagawa-2020
- Tagawa R, Watanabe D, Ito K, et al. Dose-response relationship between protein intake and muscle mass increase: a systematic review and meta-analysis of randomized controlled trials. *Nutr Rev* 2020;79(1):66-75. doi:10.1093/nutrit/nuaa104. PMID 33300582. PMC7727026.
- Type: Meta-analysis of 105 RCTs, 5,402 adults, mean age 47; 53 articles with resistance training; 41 trials aimed at weight loss. Spline model of total protein against the change in lean mass of each study arm.
- Found: Extra protein added 0.51 kg of lean mass (95 % CI 0.36–0.65; I² 72 %). Over all trials the gain per extra 0.1 g/kg fell from 0.39 kg below 1.3 g/kg to 0.12 kg above it. **With resistance training there was no such bend**: 0.06 kg (0.03–0.08) below and 0.08 kg (0.06–0.09) above 1.3 g/kg, up to 3.5 g/kg. The often quoted 1.3 g/kg is therefore not a threshold for lifters.
- Our calculation, not the paper's: 0.08 kg per 0.1 g/kg makes about 0.3 kg of lean mass between 1.6 and 2.0 g/kg, over trials of about 20 weeks on average.
- Limits: the curve compares arms of different trials, so it is not a randomised comparison of doses; only 4 of the 105 articles tested several doses under the same conditions. High risk of bias from missing blinding in 58 trials. Five of the authors work for Meiji, a maker of protein products.
- Supports: no plateau at 1.6 g/kg, and only a small gain above it; a range, not one number.
- Level: moderate (extra protein adds lean mass); low (the shape of the curve for a trained adult: indirect population, comparison across trials). Read: full text, without the supplement; the curves themselves (Figure 2) not seen.

### refalo-2025
- Refalo MC, Trexler ET, Helms ER. Effect of Dietary Protein on Fat-Free Mass in Energy Restricted, Resistance-Trained Individuals: An Updated Systematic Review With Meta-Regression. *Strength Cond J* 2025 (online January 2025). doi:10.1519/SSC.0000000000000888. Not in PubMed; open-access PDF (ahead-of-print version, journal layout) at AUT (hdl.handle.net/10292/18694).
- Type: Bayesian meta-regression, 29 studies, 729 non-obese lifters (≥ 3 months of training, mean age about 25) who lost fat; mean 8 weeks.
- Found: Fat-free mass held up better with more protein, in a straight line from 0.8 to 3.2 g/kg: slope 0.07 standard deviations per g/kg (95 % HDI −0.01 to 0.14, 97 % probability of being above zero); per kg of fat-free mass 0.06 (0.01–0.12, 99 %). The line crosses "no loss" at 1.9 g/kg, or 2.5 g/kg of fat-free mass. Steeper in leaner people and in men, each with wide intervals. The authors suggest at least 1.9 g/kg where keeping lean mass matters, and call the findings exploratory.
- Our calculation: from 1.6 to 2.0 g/kg the line rises by about 0.03 standard deviations, which is very little. The size of the deficit and the training probably matter more, as the authors also say.
- Limits: only 5 studies compared a higher with a lower intake, too few to pool, so this is a comparison across studies, with 83–85 % of the variance between studies. The interval around the line includes zero over the whole range (Figure 4), so 1.9 is not a threshold. Protein was mostly self-reported. One author extracted the data; two authors co-write a paid research review.
- Supports: the upper part of the range, and more, in a cut.
- Level: low (exploratory meta-regression, lowered one step because the comparison is not randomised and the crossing point is imprecise). Read: full text, without the supplement.

### jager-2017
- Jäger R, Kerksick CM, Campbell BI, et al. International Society of Sports Nutrition Position Stand: protein and exercise. *J Int Soc Sports Nutr* 2017;14:20. doi:10.1186/s12970-017-0177-8. PMID 28642676.
- Type: Position stand (narrative), ISSN.
- Found: 1.4–2.0 g/kg/day is enough for most exercisers; 2.3–3.1 g/kg/day may be needed to keep lean mass in a deficit; 0.25 g/kg or 20–40 g per serving, spread every 3–4 h; timing around training is a matter of tolerance.
- Supports: the protein range and planner distribution.
- Level: moderate. Read: abstract.

### helms-2014-ijsnem
- Helms ER, Zinn C, Rowlands DS, Brown SR. A systematic review of dietary protein during caloric restriction in resistance trained lean athletes: a case for higher intakes. *Int J Sport Nutr Exerc Metab* 2014;24(2):127-38. doi:10.1123/ijsnem.2013-0054. PMID 24092765.
- Type: Systematic review, 6 studies, lean resistance-trained adults in a deficit.
- Found: Protein needs in a deficit are likely 2.3–3.1 g/kg of fat-free mass, higher with leaner bodies and larger deficits.
- Supports: an optional extended upper protein range in cut mode.
- Level: low (few small studies, not pooled). Read: abstract.

### helms-2014-jissn
- Helms ER, Aragon AA, Fitschen PJ. Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation. *J Int Soc Sports Nutr* 2014;11:20. doi:10.1186/1550-2783-11-20. PMID 24864135.
- Type: Narrative review, natural bodybuilding contest preparation.
- Found: Recommends losing about 0.5–1 % body weight per week, 2.3–3.1 g/kg of lean mass protein, 15–30 % of energy from fat; meal timing and frequency have little effect on fat loss or lean mass.
- Supports: cut-rate presets and the extended cut-mode protein range.
- Level: low. Read: abstract.

### devries-2018
- Devries MC, Sithamparapillai A, Brimble KS, et al. Changes in Kidney Function Do Not Differ between Healthy Adults Consuming Higher- Compared with Lower- or Normal-Protein Diets: A Systematic Review and Meta-Analysis. *J Nutr* 2018;148(11):1760-1775. doi:10.1093/jn/nxy197. PMID 30383278.
- Type: Meta-analysis of 28 RCTs, 1,358 healthy adults.
- Found: Higher-protein diets (≥ 1.5 g/kg or ≥ 20 % of energy) did not change GFR differently from lower-protein diets.
- Supports: no upper protein warning for healthy users; a fixed note for people with kidney disease.
- Level: moderate (unclear risk of selection bias). Read: abstract.

### antonio-2016
- Antonio J, Ellerbroek A, Silver T, et al. A High Protein Diet Has No Harmful Effects: A One-Year Crossover Study in Resistance-Trained Males. *J Nutr Metab* 2016;2016:9104792. doi:10.1155/2016/9104792. PMID 27807480.
- Type: Randomised crossover, 14 resistance-trained men, 1 year.
- Found: About 2.5–3.3 g/kg/day showed no harm to blood lipids, liver or kidney markers, and no fat gain despite more energy.
- Supports: the safety note above.
- Level: low. Read: abstract.

### schoenfeld-2013-timing
- Schoenfeld BJ, Aragon AA, Krieger JW. The effect of protein timing on muscle strength and hypertrophy: a meta-analysis. *J Int Soc Sports Nutr* 2013;10(1):53. doi:10.1186/1550-2783-10-53. PMID 24299050.
- Type: Multilevel meta-regression, about 20 RCTs.
- Found: After controlling for total protein, protein timing around training had no effect on strength or hypertrophy; total protein was the strongest predictor.
- Supports: no pre- or post-workout timing rule.
- Level: moderate. Read: abstract.

### kerksick-2017
- Kerksick CM, Arent S, Schoenfeld BJ, et al. International society of sports nutrition position stand: nutrient timing. *J Int Soc Sports Nutr* 2017;14:33. doi:10.1186/s12970-017-0189-4. PMID 28919842.
- Type: Position stand (narrative), ISSN.
- Found: Covers glycogen restoration and peri-workout intake; useful mainly for endurance or two-a-day training.
- Supports: optional peri-workout hints only.
- Level: moderate. Read: abstract.

### schoenfeld-2015-meals
- Schoenfeld BJ, Aragon AA, Krieger JW. Effects of meal frequency on weight loss and body composition: a meta-analysis. *Nutr Rev* 2015;73(2):69-82. doi:10.1093/nutrit/nuu017. PMID 26024494.
- Type: Meta-analysis, 15 studies.
- Found: More meals looked better for body composition, but the effect depended on one study.
- Supports: no meal-count rule; the planner uses the user's preferred meals per day. Leads: Nippard J, Barakat C, *The Ultimate Guide to Body Recomposition*; Česlík A, *Performance Lifestyle 3.0* (Praha, 2017).
- Level: moderate. Read: abstract.

### areta-2013, macnaughton-2016, trommelen-2023
- Areta JL, Burke LM, Ross ML, et al. Timing and distribution of protein ingestion during prolonged recovery from resistance exercise alters myofibrillar protein synthesis. *J Physiol* 2013;591(9):2319-31. doi:10.1113/jphysiol.2012.244897. PMID 23459753.
- Macnaughton LS, Wardle SL, Witard OC, et al. The response of muscle protein synthesis following whole-body resistance exercise is greater following 40 g than 20 g of ingested whey protein. *Physiol Rep* 2016;4(15). doi:10.14814/phy2.12893. PMID 27511985.
- Trommelen J, van Lieshout GAA, Nyakayiru J, et al. The anabolic response to protein ingestion during recovery from exercise has no upper limit in magnitude and duration in vivo in humans. *Cell Rep Med* 2023;4(12):101324. doi:10.1016/j.xcrm.2023.101324. PMID 38118410.
- Type: Acute muscle protein synthesis studies.
- Found: Areta (24 trained men): 4 × 20 g every 3 h beat 8 × 10 g and 2 × 40 g over 12 h. Macnaughton (30 trained men): 40 g beat 20 g after whole-body training. Trommelen: 100 g gave a larger and longer (> 12 h) response than 25 g, with no upper limit seen.
- Supports: the planner spreads protein over 3–5 meals by default with no per-meal cap.
- Level: low (acute MPS outcome, small samples). Read: abstract.

### lowe-2020, moro-2016
- Lowe DA, Wu N, Rohdin-Bibby L, et al. Effects of Time-Restricted Eating on Weight Loss and Other Metabolic Parameters in Women and Men With Overweight and Obesity: The TREAT Randomized Clinical Trial. *JAMA Intern Med* 2020;180(11):1491-1499. doi:10.1001/jamainternmed.2020.4153. PMID 32986097.
- Moro T, Tinsley G, Bianco A, et al. Effects of eight weeks of time-restricted feeding (16/8) on basal metabolism, maximal strength, body composition, inflammation, and cardiovascular risk factors in resistance-trained males. *J Transl Med* 2016;14(1):290. doi:10.1186/s12967-016-1044-0. PMID 27737674.
- Type: RCT, 116 adults with overweight (Lowe); 34 resistance-trained men, energy matched (Moro).
- Found: 16:8 time-restricted eating did no better than three meals for weight loss and lowered appendicular lean mass more (Lowe). In trained men it kept strength and lean mass, lowered fat mass slightly, and lowered testosterone and IGF-1 (Moro).
- Supports: no time-restricted eating mode or recommendation. Lead: Česlík A, *Performance Lifestyle 3.0* (Praha, 2017).
- Level: low. Read: abstract.

### hall-2011
- Hall KD, Sacks G, Chandramohan D, et al. Quantification of the effect of energy imbalance on bodyweight. *Lancet* 2011;378(9793):826-37. doi:10.1016/S0140-6736(11)60812-X. PMID 21872751.
- Type: Validated mathematical model of human energy balance.
- Found: Body weight responds slowly to a change in energy intake (half-time about one year); people with more body fat lose more for the same deficit; static per-kilogram rules misjudge long-term change.
- Supports: no linear weight forecasts from a deficit; 7700 kcal/kg stays an `assumed` constant only for turning short-term trend changes into a TDEE estimate (spec §6, issue 4). Lead: Nippard J, Barakat C, *The Ultimate Guide to Body Recomposition*, p64.
- Level: moderate. Read: abstract.

### dejonge-2007
- de Jonge L, DeLany JP, Nguyen T, et al. Validation study of energy expenditure and intake during calorie restriction using doubly labeled water and changes in body composition. *Am J Clin Nutr* 2007;85(1):73-9. doi:10.1093/ajcn/85.1.73. PMID 17209180.
- Type: Validation study, 10 adults in 30 % calorie restriction; 7 days in a respiratory chamber.
- Found: Energy expenditure by doubly labelled water matched the chamber (1.3 ± 8.9 %). Intake calculated as expenditure plus the change in energy stores (fat and fat-free mass) was 8.7 ± 36.7 % above the intake actually given: close for the group, too variable for individuals.
- Supports: the energy-balance identity behind the adaptive TDEE (intake = expenditure + change in stores), at group level; individual estimates over a week are imprecise even with reference methods.
- Level: low for the app's method (small study; reference methods, not logged intake and scale weight). Read: abstract.

### heymsfield-2017
- Heymsfield SB, Peterson CM, Thomas DM, et al. Establishing energy requirements for body weight maintenance: validation of an intake-balance method. *BMC Res Notes* 2017;10(1):220. doi:10.1186/s13104-017-2546-4. PMID 28651559.
- Type: Inpatient validation study, 6 non-obese adults, 10-day weight-stable period on a constant measured intake.
- Found: Measured intake during weight stability matched doubly labelled water expenditure for the group (2390 ± 543 vs 2373 ± 713 kcal/day; ratio 1.03 ± 0.15, range 0.87–1.27).
- Supports: at stable weight, intake estimates maintenance energy for a group; individual ratios spread by up to about a quarter.
- Level: low (six people, controlled inpatient intake, group outcome). Read: abstract.

### sanghvi-2015
- Sanghvi A, Redman LM, Martin CK, Ravussin E, Hall KD. Validation of an inexpensive and accurate mathematical method to measure long-term changes in free-living energy intake. *Am J Clin Nutr* 2015;102(2):353-8. doi:10.3945/ajcn.115.111070. PMID 26040640.
- Type: Validation study, 140 adults over 2 years of calorie restriction (CALERIE).
- Found: A model of human metabolism fed only demographics and repeated body weights gave mean changes in intake within 40 kcal/day of the doubly labelled water and DXA method; for individuals the root mean square deviation was 215 kcal/day.
- Supports: weight data can track intake change for groups; individual error stays around 200 kcal/day. The app does not use this model, so it does not validate the app's method.
- Level: low for the app's method (indirect: a different model, outcome is change in intake). Read: abstract.

### hall-chow-2011
- Hall KD, Chow CC. Estimating changes in free-living energy intake and its confidence interval. *Am J Clin Nutr* 2011;94(1):66-74. doi:10.3945/ajcn.111.014399. PMID 21562087.
- Type: Energy-balance model, tested on inpatient feeding data and simulated free-living subjects.
- Found: The method predicted intake changes in controlled inpatient studies. With realistic water and intake fluctuations, daily weights over more than 28 days were needed for a 95 % CI of the intake change under 300 kcal/day.
- Supports: a TDEE window longer than 28 days rather than a shorter one (42 days, `tdee-regression-v2`), and before it the 28-record rule for `moderate` confidence of `legacy-ewma-v0`.
- Level: low (model and simulation; the 28-day figure is for change in intake, not TDEE). Read: abstract.

### burrows-2019
- Burrows TL, Ho YY, Rollo ME, Collins CE. Validity of Dietary Assessment Methods When Compared to the Method of Doubly Labeled Water: A Systematic Review in Adults. *Front Endocrinol (Lausanne)* 2019;10:850. doi:10.3389/fendo.2019.00850. PMID 31920966.
- Type: Systematic review, 59 studies, 6,298 free-living adults, self-reported intake against doubly labelled water.
- Found: Most studies, including 16 with technology-based methods, found significant under-reporting of intake; over-reporting was rare; the degree of under-reporting varied widely within the same method.
- Supports: logged intake adds error to the adaptive TDEE (under-reported intake gives a TDEE that is too low).
- Level: moderate (that self-report misses intake); it lowers, not raises, the level of the TDEE method. Read: abstract.

### lichtman-1992
- Lichtman SW, Pisarska K, Berman ER, et al. Discrepancy between self-reported and actual caloric intake and exercise in obese subjects. *N Engl J Med* 1992;327(27):1893-8. doi:10.1056/NEJM199212313272701. PMID 1454084.
- Type: Clinical study, 10 obese adults with self-reported "diet resistance" (14 days) and 80 controls.
- Found: Energy expenditure was normal; intake was under-reported by 47 ± 16 % and activity over-reported by 51 ± 75 %.
- Supports: logged intake can be far below actual intake.
- Level: low (single small study, population mismatch). Read: abstract.

### hall-2008
- Hall KD. What is the required energy deficit per unit weight loss? *Int J Obes (Lond)* 2008;32(3):573-6. doi:10.1038/sj.ijo.0803720. PMID 17848938.
- Type: Mathematical model (modified Forbes equation), checked against published weight-loss data.
- Found: The energy per kg lost rises with initial body fat. The 3500 kcal/lb rule (≈ 7700 kcal/kg) roughly fits obese people with more than 30 kg of fat and overstates the deficit per kg for people with less fat.
- Supports: 7700 kcal/kg stays `assumed`; in a lean user it overstates the kcal behind a trend-weight change, so the TDEE correction is too large.
- Level: low (model). Read: abstract.

### warwick-1996
- Warwick PM, Baines J. Energy expenditure in free-living smokers and nonsmokers: comparison between factorial, intake-balance, and doubly labeled water measures. *Am J Clin Nutr* 1996;63(1):15-21. doi:10.1093/ajcn/63.1.15. PMID 8604664.
- Type: Method comparison, 21 free-living adults (11 smokers, 10 non-smokers).
- Found: Expenditure from recorded dietary intake plus the change in energy stores over 28 days (intake balance) was below doubly labelled water (8–12 days) by 13.8 ± 12.6 % in smokers (significant) and 6.2 ± 16.0 % in non-smokers (not significant). The authors say the discrepancies preclude conclusions about absolute expenditure.
- Supports: the closest published test of the app's method (recorded intake plus stores change); it ran low and varied widely between people. Energy stores were measured, not taken from a scale trend.
- Level: low (small study, method agreement inconsistent). Read: abstract.

### seale-1997
- Seale JL, Rumpler WV. Comparison of energy expenditure measurements by diet records, energy intake balance, doubly labeled water and room calorimetry. *Eur J Clin Nutr* 1997;51(12):856-63. doi:10.1038/sj.ejcn.1600498. PMID 9426361.
- Type: Cross-sectional method comparison, adults (sample size not given in the abstract).
- Found: Seven-day self-reported diet records gave intake 22 % below metabolizable intake balance and 23 % below doubly labelled water. Intake balance from metabolizable energy intake (not the diet records) matched doubly labelled water (0.3 % apart).
- Supports: the energy-balance identity holds when intake is not self-reported; self-recorded intake is too low by about a fifth, so a TDEE built on it runs low by the same amount.
- Level: low for the app's method (the balance arm did not use self-logged intake). Read: abstract.

### trexler-2014
- Trexler ET, Smith-Ryan AE, Norton LE. Metabolic adaptation to weight loss: implications for the athlete. *J Int Soc Sports Nutr* 2014;11(1):7. doi:10.1186/1550-2783-11-7. PMID 24571926.
- Type: Narrative review.
- Found: Energy restriction brings changes in hormones, mitochondrial efficiency and expenditure that shrink the deficit and favour regain.
- Supports: expecting TDEE to drift down in a deficit (the adaptive estimate tracks it).
- Level: low. Read: abstract.

### frankenfield-2005
- Frankenfield D, Roth-Yousey L, Compher C. Comparison of predictive equations for resting metabolic rate in healthy nonobese and obese adults: a systematic review. *J Am Diet Assoc* 2005;105(5):775-89. doi:10.1016/j.jada.2005.02.005. PMID 15883556.
- Type: Systematic review of resting-metabolic-rate equations, non-obese and obese adults.
- Found: Mifflin–St Jeor predicted RMR within 10 % of measured values in more people than Harris–Benedict, Owen or WHO/FAO/UNU, with the narrowest error range.
- Supports: if an equation seeds the first TDEE estimate before weight data exist: Mifflin–St Jeor with a ±10 % band.
- Level: moderate (validation study; not a trained population). Read: abstract.

### garthe-2011
- Garthe I, Raastad T, Refsnes PE, et al. Effect of two different weight-loss rates on body composition and strength and power-related performance in elite athletes. *Int J Sport Nutr Exerc Metab* 2011;21(2):97-104. doi:10.1123/ijsnem.21.2.97. PMID 21558571.
- Type: RCT, 24 elite athletes.
- Found: Losing 0.7 % of body weight per week let athletes gain lean mass and strength; at 1.4 % per week lean mass did not change.
- Supports: the cut-rate preset (about 0.5–1 % per week, default nearer 0.7).
- Level: low. Read: abstract.

### iraki-2019, slater-2019
- Iraki J, Fitschen P, Espinar S, Helms E. Nutrition Recommendations for Bodybuilders in the Off-Season: A Narrative Review. *Sports (Basel)* 2019;7(7). doi:10.3390/sports7070154. PMID 31247944.
- Slater GJ, Dieter BP, Marsh DJ, et al. Is an Energy Surplus Required to Maximize Skeletal Muscle Hypertrophy Associated With Resistance Training. *Front Nutr* 2019;6:131. doi:10.3389/fnut.2019.00131. PMID 31482093.
- Type: Narrative reviews.
- Found: Off-season: a 10–20 % energy surplus aiming for about 0.25–0.5 % body weight gain per week for novice and intermediate lifters (Iraki). The surplus that best builds muscle relative to fat is unknown (Slater).
- Supports: the bulk-rate preset. Lead: Nippard J, *Pure Bodybuilding Nutrition Booklet*, p1.
- Level: low. Read: abstract.

### whittaker-2021, wang-2005
- Whittaker J, Wu K. Low-fat diets and testosterone in men: Systematic review and meta-analysis of intervention studies. *J Steroid Biochem Mol Biol* 2021;210:105878. doi:10.1016/j.jsbmb.2021.105878. PMID 33741447.
- Wang C, Catlin DH, Starcevic B, et al. Low-fat high-fiber diet decreased serum and urine androgens in men. *J Clin Endocrinol Metab* 2005;90(6):3550-9. doi:10.1210/jc.2004-1530. PMID 15741266.
- Type: Meta-analysis of 6 intervention studies, 206 men (Whittaker); 39 men aged 50–60, 8 weeks (Wang).
- Found: Low-fat diets lowered total testosterone modestly (SMD −0.38, 95 % CI −0.75 to −0.01); a low-fat, high-fibre diet lowered androgens by about 12 %.
- Supports: keeping the fat floor as a nutritional constraint (D13); the hormone effect is real but small and uncertain, so copy makes no hormone claim.
- Level: low. Read: abstract.

### reynolds-2019
- Reynolds A, Mann J, Cummings J, et al. Carbohydrate quality and human health: a series of systematic reviews and meta-analyses. *Lancet* 2019;393(10170):434-445. doi:10.1016/S0140-6736(18)31809-9. PMID 30638909.
- Type: Series of systematic reviews and meta-analyses: 185 prospective studies, 58 trials.
- Found: The largest risk reductions came at 25–29 g/day of fibre, with signs that more helps further; certainty was moderate for fibre and low to very low for glycaemic index.
- Supports: fibre 14 g per 1000 kcal (≈ 28 g at 2,000 kcal); no glycaemic-index rule.
- Level: moderate. Read: abstract.

### kraft-2010, judelson-2007
- Kraft JA, Green JM, Bishop PA, et al. Impact of dehydration on a full body resistance exercise protocol. *Eur J Appl Physiol* 2010;109(2):259-67. doi:10.1007/s00421-009-1348-3. PMID 20066432.
- Judelson DA, Maresh CM, Anderson JM, et al. Hydration and muscular performance: does fluid balance affect strength, power and high-intensity endurance? *Sports Med* 2007;37(10):907-21. doi:10.2165/00007256-200737100-00006. PMID 17887814.
- Type: Crossover, 10 men at about 3 % dehydration (Kraft); narrative review (Judelson).
- Found: Dehydration of about 3 % cut 1–2 reps per exercise and raised effort ratings; across studies about −2 % strength and −3 % power.
- Supports: hydration copy; the water target itself stays low.
- Level: low. Read: abstract.

### kreider-2017
- Kreider RB, Kalman DS, Antonio J, et al. International Society of Sports Nutrition position stand: safety and efficacy of creatine supplementation in exercise, sport, and medicine. *J Int Soc Sports Nutr* 2017;14:18. doi:10.1186/s12970-017-0173-z. PMID 28615996.
- Type: Position stand (narrative), ISSN.
- Found: Loading about 0.3 g/kg/day (≈ 5 g four times daily) for 5–7 days, then 3–5 g/day maintains muscle stores; up to 30 g/day for 5 years was safe in healthy people.
- Supports: an evidence tag in the supplement log, if D16's log ships.
- Level: moderate. Read: abstract and the dosing passage of the full text.

### delpino-2022, lanhers-2017
- Delpino FM, Figueiredo LM, Forbes SC, Candow DG, Santos HO. Influence of age, sex, and type of exercise on the efficacy of creatine supplementation on lean body mass: A systematic review and meta-analysis of randomized clinical trials. *Nutrition* 2022;103-104:111791. doi:10.1016/j.nut.2022.111791. PMID 35986981.
- Lanhers C, Pereira B, Naughton G, et al. Creatine Supplementation and Upper Limb Strength Performance: A Systematic Review and Meta-Analysis. *Sports Med* 2017;47(1):163-173. doi:10.1007/s40279-016-0571-4. PMID 27328852.
- Type: Meta-analyses of RCTs: 35 trials, 1,192 adults (Delpino); 53 trials, about 1,140 adults (Lanhers).
- Found: With resistance training, creatine added about 1.1 kg of lean mass (95 % CI 0.56–1.65) regardless of age; the gain was clear in men (1.46 kg) and not significant in women (0.29 kg); without training it had no effect. Creatine improved upper-limb strength in efforts under 3 min (bench and chest press), independent of population, protocol, dose or duration.
- Supports: the evidence tag for creatine in the supplement log (D16); no recommendation in copy.
- Level: high (lean mass and strength with resistance training, in men). Read: abstract.

### guest-2021
- Guest NS, VanDusseldorp TA, Nelson MT, et al. International society of sports nutrition position stand: caffeine and exercise performance. *J Int Soc Sports Nutr* 2021;18(1):1. doi:10.1186/s12970-020-00383-4. PMID 33388079.
- Type: Position stand (narrative), ISSN.
- Found: 3–6 mg/kg caffeine, typically 60 min before exercise, improves many kinds of performance; about 9 mg/kg adds side effects without more benefit; responses vary, including effects on sleep.
- Supports: a D17 note that one pre-training dose of 3–6 mg/kg can reach the 400 mg/day reference.
- Level: moderate. Read: abstract.

### eufic-2015-caffeine
- European Food Information Council (EUFIC). EFSA opinion on the safety of caffeine. 2015 (updated page; read 2026-12-25). https://www.eufic.org/en/whats-in-food/article/efsa-opinion-on-the-safety-of-caffeine
- Read: the whole page.
- Found: the per-serving figures used above (tea 220 ml 50 mg, filter coffee 200 ml 90 mg, espresso 60 ml 80 mg, energy drink 250 ml 80 mg, cola 355 ml 40 mg, plain chocolate 50 g 25 mg, milk chocolate 50 g 10 mg), presented as EFSA's. The same figures are the bar chart of EFSA's own *EFSA explains caffeine* leaflet, whose text does not carry the numbers, which is why the secondary page is cited.
- Supports: the generic caffeine drinks. A summary of EFSA's opinion, not a measurement of its own.

### fragale-2026
- Fragale DJ, Ghirardelli I, Simon M, Villarreal M, Santana Smersu C, Verta M, Cirio M. Comparison of Caffeine Content in Coffee and Yerba Mate Prepared According to Traditional Consumption Methods in Argentina. *Beverages* 2026;12(112). (MDPI, open access; read on 2026-12-25.)
- Read: highlights, abstract, methods (the gourd simulation) and the servings table.
- Found: 30 g of yerba in a gourd, 50 ml of water per serving at a standardised 20 s of contact, 15 successive servings; total caffeine 243 mg with stems and 273 mg stem-free. The first four servings gave about as much as a single espresso, and the concentration fell with each serving (*mate lavado*).
- Supports: caffeine per gram of dry leaf, and logging a filling rather than a refill. Limits: two Argentine brands, a laboratory rig rather than a person drinking.

### haskell-2008
- Haskell CF, Kennedy DO, Milne AL, Wesnes KA, Scholey AB. The effects of L-theanine, caffeine and their combination on cognition and mood. *Biol Psychol* 2008;77(2):113-22. PMID 18006208.
- Read: abstract, read in a search result on 2026-12-25. **Not verified against PubMed.**
- Found: 250 mg L-theanine and 150 mg caffeine, alone and together, in 48 adults, randomised placebo-controlled crossover. The combination improved several measures that neither alone did; theanine did not significantly change jitteriness or alertness, and it antagonised caffeine's effect on blood pressure. The trial drinks were donated by a tea company.
- Supports: showing the dose beside caffeine with no claim on alertness or jitteriness. Does not report caffeine clearance.

### dodd-2015
- Dodd FL, Kennedy DO, Riby LM, Haskell-Ramsay CF. A double-blind, placebo-controlled study evaluating the effects of caffeine and L-theanine both alone and in combination on cerebral blood flow, cognition and mood. *Psychopharmacology* 2015;232(14):2563-76. PMID 25761837.
- Read: abstract, read in a search result on 2026-12-25. **Not verified against PubMed.** It is reported to have recorded salivary caffeine, which would bear on clearance; the full text is not read.
- Found: caffeine's effects on blood flow and alertness, with theanine attenuating part of the vascular effect.
- Supports: the same row. Flagged for the evidence track: read the full text for the salivary caffeine data, which is the closest thing found to a clearance measurement.

### baba-2021
- Baba Y, Takihara T, Okamura N. Theanine maintains sleep quality in healthy young women by suppressing the increase in caffeine-induced wakefulness after sleep onset. (Crossover trial of theanine 50 mg, caffeine 30 mg, both, and placebo.) Citation taken from a search result, abstract read there on 2026-12-25; **journal, year and PMID are not verified and the abstract alone was read.**
- Found: no difference in sleep-onset latency or the number of awakenings; with theanine, only the caffeine-related rise in wake time after sleep onset was suppressed.
- Supports: nothing in the app beyond one sentence of context. Small, one sex, doses far below what Kuba would take, and the measurement method is not confirmed. **The bedtime caffeine copy is not softened by a theanine dose.**

### efsa-2015-caffeine
- EFSA Panel on Dietetic Products, Nutrition and Allergies (NDA). Scientific Opinion on the safety of caffeine. *EFSA Journal* 2015;13(5):4102. doi:10.2903/j.efsa.2015.4102.
- Type: Scientific opinion (risk assessment) of the European Food Safety Authority, general healthy population.
- Found: Habitual intake up to 400 mg/day is of no safety concern for non-pregnant adults; up to 200 mg/day in pregnancy. Single doses up to 200 mg (about 3 mg/kg at 70 kg) are of no concern, including within 2 hours before intense exercise in normal conditions. Single doses of about 100 mg (1.4 mg/kg) may lengthen sleep latency and shorten sleep in some adults, mainly when taken close to bedtime.
- Supports: the D17 reference line (400 mg/day); a neutral note when one logged dose exceeds 200 mg; the bedtime-residual display.
- Level: high (400 mg/day and 200 mg single-dose references); moderate (sleep effect, few intervention studies). Read: abstract and the summary of the full text.

### efsa-2010-fibre
- EFSA Panel on Dietetic Products, Nutrition, and Allergies (NDA). Scientific Opinion on Dietary Reference Values for carbohydrates and dietary fibre. *EFSA Journal* 2010;8(3):1462. doi:10.2903/j.efsa.2010.1462.
- Type: Scientific opinion (dietary reference values), general population.
- Found: 25 g/day of fibre is adequate for normal laxation in adults. Reference intake range for carbohydrate 45–60 % of energy. Evidence that lower glycaemic index or load helps weight maintenance or disease prevention was inconclusive.
- Supports: the fibre target (14 g/1000 kcal reaches 25 g from about 1,800 kcal); no glycaemic-index rule. The carbohydrate range is for the general population and is not used for targets (carbs stay the remainder, D13).
- Level: moderate (adequate intake based on bowel function). Read: abstract.

### efsa-2010-water
- EFSA Panel on Dietetic Products, Nutrition, and Allergies (NDA). Scientific Opinion on Dietary Reference Values for water. *EFSA Journal* 2010;8(3):1459. doi:10.2903/j.efsa.2010.1459.
- Type: Scientific opinion (dietary reference values), general population.
- Found: Adequate intake of total water (drinking water, all beverages and food moisture) is 2.5 L/day for men and 2.0 L/day for women, set from observed intakes and urine osmolarity. It applies only at moderate temperature and moderate activity (PAL 1.6); losses from hard exercise and heat, up to about 8 L/day, must be replaced on top, with electrolytes.
- Supports: hydration copy and a reference for the water target; the target itself (35–45 ml/kg) remains a Trenda convention.
- Level: moderate (reference value from observed intakes, not health outcomes). Read: abstract and the summary of the full text.

### ludwig-1999
- Ludwig DS, Majzoub JA, Al-Zahrani A, et al. High glycemic index foods, overeating, and obesity. *Pediatrics* 1999;103(3):E26. doi:10.1542/peds.103.3.e26. PMID 10049982.
- Type: Crossover, 12 obese teenage boys.
- Found: After a high-GI meal, boys ate 53–81 % more at the next meal than after medium- or low-GI meals.
- Supports: nothing (no glycaemic-index rule). Lead: Nippard J, Barakat C, *The Ultimate Guide to Body Recomposition*, p148.
- Level: low (single small study, population mismatch). Read: abstract.

### morton-2016-hormones
- Morton RW, Oikawa SY, Wavell CG, et al. Neither load nor systemic hormones determine resistance training-mediated hypertrophy or strength gains in resistance-trained young men. *J Appl Physiol (1985)* 2016;121(1):129-38. doi:10.1152/japplphysiol.00154.2016. PMID 27174923.
- Type: Trial, 49 resistance-trained men, 12 weeks.
- Found: Acute post-exercise rises in testosterone, growth hormone and IGF-1 were not related to gains in muscle or strength.
- Supports: no 'anabolic hormone' claims in copy.
- Level: low. Read: abstract.

### ec-2012-tolerances
- European Commission, Health and Consumers Directorate-General. *Guidance document for competent authorities for the control of compliance with EU legislation on Regulation (EU) No 1169/2011 ... Council Directive 90/496/EEC ... Directive 2002/46/EC ... with regard to the setting of tolerances for nutrient values declared on a label.* December 2012, 15 pages. https://food.ec.europa.eu/system/files/2016-10/labelling_nutrition-vitamins_minerals-guidance_tolerances_1212_en.pdf (fetched 2026-12-21; PDF metadata: author Stephanie Bodenbach, European Commission, created 2013-02-27). No DOI.
- Type: Regulatory guidance agreed by the Commission services and the Member States for official controls. It states it has no formal legal status; only the Court of Justice of the European Union interprets the law.
- Found (section 3, Table 1, foods other than supplements; the tolerances include measurement uncertainty, per 100 g): carbohydrate, sugars, protein and fibre: ±2 g below 10 g, ±20 % from 10 to 40 g, ±8 g above 40 g. Fat: ±1.5 g below 10 g, ±20 % from 10 to 40 g, ±8 g above 40 g. Saturates, mono- and polyunsaturates: ±0.8 g below 4 g, ±20 % from 4 g. Sodium ±0.15 g below 0.5 g, ±20 % from 0.5 g; salt ±0.375 g below 1.25 g, ±20 % from 1.25 g. Vitamins +50 %/−35 %, minerals +45 %/−35 %. Declared values are meant to be averages (analysis, calculation from ingredients, or established data) and should hold over the shelf life. Tolerances are applied to the rounded bounds of the declared value (section 6).
- **Energy: the guidance gives no tolerance for energy (kcal or kJ).** Table 1 has no energy row, and energy appears only in the general principles and in the rounding table (declared to the nearest 1 kJ/kcal). The plan's wish for an energy deviation therefore has no source here, and the app states none. A label's kcal cannot be checked against these figures; the Atwater check is a separate convention.
- Limits: the figures say what an official control accepts as a labelling deviation, not how close real labels are to the food, and not how accurate a person's own reading or entry is. Table 3 (section 5, nutrition claims) uses wider tolerances and is not used by the app.
- Supports: the note that a typed label value is `measured` but not exact: the editor and the food screens may say "EU label tolerances apply" and give the bands above for macros per 100 g. The word `measured` itself is a quality convention (rule 3), not a finding.
- Level: low (a regulatory tolerance, not evidence that labels are accurate; no survey of label error was read). Read: full text (all 15 pages, text extracted and read; tables checked against the extracted text, not against page images).

### reg-1169-2011-annex-xiv
- Regulation (EU) No 1169/2011 of the European Parliament and of the Council of 25 October 2011 on the provision of food information to consumers, *OJ* L 304, 22.11.2011, p. 18, Annex XIV (conversion factors for the calculation of energy). Read in the consolidated text of 1 April 2025 (EUR-Lex CELEX 02011R1169-20250401), supplied by Kuba on 2026-12-21; the file states it is a documentation tool with no legal effect, and the Official Journal text is authentic.
- Type: EU regulation (legal text).
- Found: the energy value to be declared is calculated with these factors: carbohydrate (except polyols) 17 kJ/g – 4 kcal/g; polyols 10 kJ/g – 2.4 kcal/g; protein 17 kJ/g – 4 kcal/g; fat 37 kJ/g – 9 kcal/g; salatrims 25 – 6; alcohol (ethanol) 29 – 7; organic acid 13 – 3; fibre 8 kJ/g – 2 kcal/g; erythritol 0.
- Supports: the factors of `atwaterKcal` and of `macroEnergy` (the split in the week strip; the way of splitting is our convention): 4 protein, 4 carbohydrate, 9 fat, 2 fibre, 7 alcohol (ethanol) when it is known. Limit: the app's sum leaves out polyols, organic acids and salatrims, and alcohol or fibre that is not known, so the check can differ from a label for products that contain them (sugar-free sweets, drinks whose alcohol is not entered); the editor should word the warning as a possible typo, not as an error.
- Level: unknown (the factors are a legal convention for declaring energy, not evidence about physiology). Read: Annex XIV in full (the annex page and Article 31, which refers to it); it was read on 2026-12-21.

### verweij-2013
- Verweij LM, Terwee CB, Proper KI, Hulshof CT, van Mechelen W. Measurement error of waist circumference: gaps in knowledge. *Public Health Nutr* 2013;16(2):281-8. doi:10.1017/S1368980012002741. PMID 22626254.
- Type: Review of reproducibility studies (PubMed 1975 to February 2011).
- Found: The measurement error of the waist ran from 0.7 to 9.2 cm with the same observer and from 1.4 to 15 cm between observers. The studies were rated fair or poor. The authors conclude that a clinically relevant change is hard to tell from error in one person, and advise one protocol, training and repeated measurements.
- Supports: the tape-error row; two readings; never calling a small change real.
- Level: low for the size of Kuba's own error (wide range, weak studies, mostly trained observers). Read: abstract, and the results and Table 1 of the full text.

### larsen-2025
- Larsen GS, Jensen S, Von Heymann A, Rafn BS. Self-measured leg circumference for the detection of lymphedema among men with prostate cancer: a reliability study. *Acta Oncol* 2025;64:326-330. doi:10.2340/1651-226X.2025.42249. PMID 40013604.
- Type: Reliability study, 43 men (median age 69), each measuring his own legs in hospital and at home one or two days later (39 with both); sitting, time of day not fixed.
- Found: Standard error of measurement 0.8 to 2.7 cm and minimal detectable change 2.1 to 7.4 cm, by site; best 10 cm above and below the knee. Self-measurement agreed well with a physiotherapist (ICC ≥ 0.91).
- Supports: the only self-measured limb error in cm that was found; the difference between two readings in a row understates the error between days.
- Level: low (older patients, no fixed time of day, leg only). Read: full text.

### gomezcabello-2012
- Gómez-Cabello A, Vicente-Rodríguez G, Albers U, et al. Harmonization process and reliability assessment of anthropometric measurements in the elderly EXERNET multi-centre study. *PLoS One* 2012;7(7):e41752. doi:10.1371/journal.pone.0041752. PMID 22860013.
- Type: Reliability study, 98 older adults, trained observers, three measurements by the same observer.
- Found: Technical error of the waist 0.16 to 1.01 cm with the same observer; 3.09 cm between observers.
- Supports: the range of technical errors used in the "measure again?" calculation.
- Level: low (older adults, trained observers). Read: abstract, methods and Table 2 of the full text.

### carranza-leon-2016
- Carranza Leon BG, Jensen MD, Hartman JJ, Jensen TB. Self-Measured vs Professionally Measured Waist Circumference. *Ann Fam Med* 2016;14(3):262-6. doi:10.1370/afm.1896. PMID 27184997.
- Type: Agreement study, 585 women and 165 men, self-measurement from picture instructions.
- Found: In men, self-measured minus professional waist was −0.2 cm on average with an SD of 3.6 cm: right on average, off by several cm for many individuals.
- Supports: written how-to texts are not enough for an exact absolute value; the app shows change since the first measurement.
- Level: low. Read: abstract and Table 2 of the full text.

### who-2011-waist
- World Health Organization. *Waist circumference and waist–hip ratio: report of a WHO expert consultation, Geneva, 8–11 December 2008.* Geneva: WHO; 2011. ISBN 978 92 4 150149 1. https://iris.who.int/handle/10665/44583 (fetched 2026-12-22).
- Type: Expert consultation report.
- Found (sections 2.1 to 2.5): Measure halfway between the lowest palpable rib and the top of the iliac crest, relaxed, at the end of a normal expiration, tape snug and parallel to the floor. Take two measurements; within 1 cm, use the mean; more than 1 cm apart, repeat both. Food, water and gas change the reading; measuring fasted is suggested (citing Gibson 1990), but none of the compared protocols asks for it.
- Supports: the waist protocol and the 1.0 cm limit. The limit is an expert rule for waist and hip, not derived from data in the report.
- Level: unknown (a measuring protocol). Read: chapter 2 of the full text.

### nhanes-anthropometry
- US National Center for Health Statistics. *NHANES Anthropometry Procedures Manual*, May 2021 (upper arm, waist: sections 3.4.6 to 3.4.8), https://wwwn.cdc.gov/nchs/data/nhanes/public/2021/manuals/2021-Anthropometry-Procedures-Manual-508.pdf ; *Anthropometry and Physical Activity Monitor Procedures Manual*, 2005 (thigh, calf: sections 3.3.1.3, 3.3.1.4 and 3.3.1.8), https://wwwn.cdc.gov/nchs/data/nhanes/public/2005/manuals/BM.pdf (both fetched 2026-12-22).
- Type: Survey protocol for trained examiners.
- Found: Arm at the midpoint, hanging relaxed, because flexing gives a wrong value; mid-thigh with the weight on the other leg; largest calf circumference, sitting; tape snug without compressing the skin; read to 0.1 cm. The waist is measured at the top of the iliac crest, unlike WHO. No forearm, chest or shoulder circumference in these sections.
- Supports: the landmarks of upper arm, thigh and calf.
- Level: unknown (a measuring protocol). Read: the named sections.

### agarwal-2009
- Agarwal SK, Misra A, Aggarwal P, et al. Waist circumference measurement by site, posture, respiratory phase, and meal time: implications for methodology. *Obesity (Silver Spring)* 2009;17(5):1056-61. doi:10.1038/oby.2008.635. PMID 19165166.
- Type: Cross-sectional comparison of 11 ways to measure the waist, 123 healthy adults in India.
- Found: Site, posture, breathing and time since the last meal gave statistically different but mostly small differences; the authors ask for all four to be standardized.
- Supports: same place, same breathing phase, before eating.
- Level: low (one study; the abstract gives no size in cm). Read: abstract.

### freitas-2017, marchetti-2020
- Freitas EDS, Poole C, Miller RM, et al. Time Course Change in Muscle Swelling: High-Intensity vs. Blood Flow Restriction Exercise. *Int J Sports Med* 2017;38(13):1009-1016. doi:10.1055/s-0043-118342. PMID 28965344.
- Marchetti PH, Cook K, Neely RC, et al. Seated row and biceps curl exercises present similar acute responses on muscle thickness, arm circumference, and peak force for elbow flexors after a resistance training session in recreationally-trained subjects. *J Sports Med Phys Fitness* 2020;60(11):1415-1422. doi:10.23736/S0022-4707.20.10996-4. PMID 32586082.
- Type: Small crossover studies: 10 young men (Freitas); 14 resistance-trained men (Marchetti).
- Found: Thigh circumference was larger than at rest 15 and 75 minutes after heavy leg exercise; arm circumference rose after rows and curls.
- Supports: measure before training.
- Level: low (small, indirect; the abstracts give no size in cm). Read: abstract.

### cureton-1988
- Cureton KJ, Collins MA, Hill DW, McElhannon FM Jr. Muscle hypertrophy in men and women. *Med Sci Sports Exerc* 1988;20(4):338-44. doi:10.1249/00005768-198808000-00003. PMID 3173042.
- Type: Controlled trial, 7 men and 8 women who trained and 7 controls, 16 weeks.
- Found: Upper-arm circumference rose by 7.9 % in both sexes; thigh circumference did not change significantly (1.7 and 2.3 %).
- Supports: only the reasoning behind measuring limbs every 2 to 4 weeks.
- Level: low (very small). Read: abstract.

### pashayee-khamene-2024
- Pashayee-Khamene F, Heidari Z, Asbaghi O, et al. Creatine supplementation protocols with or without training interventions on body composition: a GRADE-assessed systematic review and dose-response meta-analysis. *J Int Soc Sports Nutr* 2024;21(1):2380058. doi:10.1080/15502783.2024.2380058. PMID 39042054.
- Type: Meta-analysis of 143 randomized trials.
- Found: Creatine raised body mass by 0.86 kg (95 % CI 0.76–0.96) and fat-free mass by 0.82 kg (0.57–1.06), and lowered body-fat percentage by 0.28 points. Fat-free mass includes water.
- Supports: "just under 1 kg on average" and "not body fat" in the creatine note.
- Level: moderate for the note (mixed populations, doses and durations; not specific to the first weeks). Read: abstract.

### deminice-2016, powers-2003
- Deminice R, Rosa FT, Pfrimer K, et al. Creatine Supplementation Increases Total Body Water in Soccer Players: a Deuterium Oxide Dilution Study. *Int J Sports Med* 2016;37(2):149-53. doi:10.1055/s-0035-1559690. PMID 26509366.
- Powers ME, Arnold BL, Weltman AL, et al. Creatine Supplementation Increases Total Body Water Without Altering Fluid Distribution. *J Athl Train* 2003;38(1):44-50. PMID 12937471.
- Type: Placebo-controlled trials with isotope dilution: 13 young soccer players, 0.3 g/kg/day for 7 days (Deminice); 32 resistance-trained men and women, 25 g/day for 7 days, then 5 g/day for 21 days (Powers).
- Found: Deminice: body water +2.3 L (SD 1.0) and weight +1.0 kg (SD 0.4) after 7 days. Powers: body water +1.4 L after 7 days and +2.0 L after 28 days (placebo about +0.9 L); weight +0.75 kg after 7 days (not significant), significant after 28 days; 4 people in the creatine group did not gain weight.
- Supports: body water rises in the first weeks. Both used a loading dose; without one, the rise may come more slowly (not checked here).
- Level: moderate (two consistent small trials with a good method). Read: abstract (Deminice); abstract, results and discussion (Powers).

### antonio-2021
- Antonio J, Candow DG, Forbes SC, et al. Common questions and misconceptions about creatine supplementation: what does the scientific evidence really show? *J Int Soc Sports Nutr* 2021;18(1):13. doi:10.1186/s12970-021-00412-w. PMID 33557850.
- Type: Narrative expert review.
- Found: Water retention in the first days is the most common side effect; several training studies of 5 to 10 weeks found no rise in body water relative to muscle mass. The loading phase typically adds 1 to 3 kg, mostly water.
- Supports: the limit "in the first weeks" and "disputed" for later. The app uses the meta-analysis mean, not the 1 to 3 kg.
- Level: low (narrative, no systematic search). Read: abstract and the water-retention section of the full text.

### olsovska-2019
- Olšovská J, Štěrba K, Vrzal T, Čejka P. Nutritional composition and energy value of different types of beer and cider. *Kvasny Prum* 2019;65(1):32-37. doi:10.18832/kp2019.65.32.
- Type: Laboratory analysis of 172 beers and ciders from Czech producers (Research Institute of Brewing and Malting, Prague).
- Found (Table 1, means): 9.00–10.99 % original extract: 144 kJ, 2.92 g carbohydrate and 0.38 g protein per 100 ml, 3.19 g alcohol per 100 g (range 2.87–3.50). 11.00–12.99 %: 175 kJ, 3.52 g, 0.48 g, 3.84 g (3.26–4.32). Cider: 208 kJ, 6.55 g, 0.04 g, 3.67 g (the printed maximum 0.36 is a misprint).
- Supports: the generic beers and the cider.
- Level: moderate for these Czech beers as a group; low for one glass. Read: full text; Table 1 is a picture and was read from the page image.

### eu-2008-ceske-pivo
- Publication of an application pursuant to Article 6(2) of Council Regulation (EC) No 510/2006, 'České pivo'. *OJ* C 16, 23.1.2008, p. 14-22 (CELEX 52008XC0123(03)).
- Type: Product specification of a protected geographical indication.
- Found (4.2): Pale lager 11.00–12.99 % original extract, 3.8–6.0 % vol; pale draught (výčepní) 8.00–10.99 %, 2.8–5.0 % vol.
- Supports: a plausibility check of the two beers, not their values.
- Level: unknown (a specification). Read: section 4.2, in the copy published by the UK government.

### usda-fdc-drinks
- U.S. Department of Agriculture, Agricultural Research Service. *FoodData Central*, https://fdc.nal.usda.gov (public domain, CC0). SR Legacy, April 2018 (the file used for the starter foods): 174837 white table wine, 173190 red table wine, 174815 spirits 80 proof, 171869 tonic water, 168156 lime juice. FNDDS survey foods, release 2024-10-31 (downloaded 2026-12-22): 2710541 cola, 2710633 gin and tonic with its ingredient list. The same release, read on 2026-12-29: 2710756 energy drink (brand not specified), 2710375 brewed coffee, 2710378 espresso, 2710488 black leaf tea, 2710621 hard cider, 2710541 again, and the kcal of the branded and sugar-free energy drinks (2710746 to 2710768).
- Type: Food composition database.
- Found: per 100 g; converted to 100 ml with the database's own weight of 1 fl oz (29.57 ml): wine 29.4 g, spirits 27.8 g, cola 31.0 g, energy drink 31.0 g, tonic 30.5 g. US 80 proof is 40 % vol. Energy drink: 43 kcal, 0.46 g protein, 0 g fat, 10.23 g carbohydrate, 10.22 g sugars, 39 mg sodium, 29 mg caffeine. Cola: 42 kcal, 0 g protein, 0.25 g fat, 10.36 g carbohydrate, 9.94 g sugars, 3 mg sodium, 9 mg caffeine. Neither has fibre, saturated fat or alcohol. Brewed coffee: 1 kcal, 40 mg caffeine. Espresso: 9 kcal, 1.67 g carbohydrate, 212 mg caffeine. Black tea: 1 kcal, 20 mg caffeine.
- Supports: wine and spirits, the parts of the mixed drinks, and the energy and macros of cola and the energy drink. Its caffeine is only a check: the rows keep EFSA's figures.
- Level: low (US products, typical values). Read: the named records in the downloaded files.

### iba-cuba-libre
- International Bartenders Association. *Cuba Libre*, https://iba-world.com/iba-cocktail/cuba-libre/ ; *Spritz*, https://iba-world.com/iba-cocktail/spritz/ (both fetched 2026-12-22).
- Type: Trade association recipe.
- Found: Cuba Libre: 50 ml white rum, 120 ml cola, 10 ml lime juice. Spritz: 90 ml prosecco, 60 ml Aperol, a splash of soda.
- Supports: the volumes of the mixed drinks.
- Level: unknown (a recipe is a convention). Read: the recipes.

### Verified but not read
- Hall KD, Chow CC. Why is the 3500 kcal per pound weight loss rule wrong? *Int J Obes (Lond)* 2013;37(12):1614. doi:10.1038/ijo.2013.112. PMID 23774459. A letter with no abstract.

### Secondary sources (not graded on their own)
- **Books (leads only):** Nippard J, Barakat C, *The Ultimate Guide to Body
  Recomposition*; Nippard J, *Pure Bodybuilding Nutrition Booklet*;
  Česlík A, *Performance Lifestyle 3.0* (Praha, 2017); Raimondi A, *Diet and
  Fitness* (2021); Ethier J, *Built With Science Custom Meal Plan Builder*
  (2021). Notes in the private library repo
  (`notes/verification-nutrition.md`). Level: low on their own.
