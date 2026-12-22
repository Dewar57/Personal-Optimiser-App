# Evidence register: nutrition

Sources for nutrition targets (`nutrition-targets-v6`, D13, D15), the energy
engine, goal presets, the food log and planner (D24, D25), and the caffeine
and supplement rules (D16, D17). Levels follow `README.md`. Citations were
verified on 2026-12-16 against PubMed or Crossref, and the sources for the
adaptive TDEE estimate (dejonge-2007 to seale-1997) on 2026-12-20. "Read"
says how far each one was read; unless stated, the abstract.

## Summary: what the app does with it

| App feature | Rule | Level | Main sources |
| --- | --- | --- | --- |
| Protein target | Range, default 1.6–2.0 g/kg (D13). About 1.6 g/kg is where extra protein stopped adding lean mass on average, but that break point is imprecise (95 % CI 1.03–2.20 g/kg, not statistically significant); the upper end allows for individual variation, and Morton et al. suggest about 2.2 g/kg for people who want to maximise gains | moderate (range); low (the 1.6 break point itself); high (protein aids training gains) | morton-2018, jager-2017 |
| Protein in cut mode | The range may extend upward (about 2.3–3.1 g/kg of lean mass, ≈ 2.0–2.7 g/kg body weight when lean) | low | helms-2014-ijsnem, helms-2014-jissn, jager-2017 |
| Protein safety note | No upper-limit warning for healthy users; fixed note: with kidney disease, ask a doctor about protein targets | moderate | devries-2018, antonio-2016 |
| Protein distribution (planner) | Spread protein over 3–5 meals by default; no per-meal cap; no timing rule around training | moderate (timing); low (per-meal amounts) | schoenfeld-2013-timing, jager-2017, areta-2013, macnaughton-2016, trommelen-2023 |
| Meals per day | No meal-count rule; user preference | moderate | schoenfeld-2015-meals |
| Time-restricted eating | Not offered or recommended | low | lowe-2020, moro-2016 |
| Weight forecasts | No linear forecast from a deficit; 7700 kcal/kg stays `assumed`, used only for short-term trend → TDEE | moderate | hall-2011 |
| Adaptive TDEE estimate | TDEE = trend intake minus the trend-weight change over 7 records × 7700 kcal/kg (`legacy-ewma-v0`); confidence `low` below 28 records. No study validates this method. The closest test, recorded intake plus measured change in energy stores over 28 days in 21 adults, came out 6–14 % below doubly labelled water, too inconsistent for the authors to judge absolute expenditure. Intake-balance studies (doubly labelled water plus body composition) and a weight-only model support the energy-balance identity for groups, but miss individuals by hundreds of kcal/day; self-logged intake is mostly under-reported (diet records about 22 % below measured intake) and varies widely; 7700 kcal/kg overstates the energy per kg lost in people with less body fat. Daily weights over more than 28 days are needed for a 95 % CI under 300 kcal/day, which backs the 28-record confidence rule; the 7-record lookback is shorter | low | dejonge-2007, heymsfield-2017, sanghvi-2015, hall-chow-2011, burrows-2019, lichtman-1992, hall-2008, warwick-1996, seale-1997 |
| Metabolic adaptation | Expect TDEE to drift down in a deficit; the adaptive estimate tracks it | low | trexler-2014 |
| Starting estimate | If an equation seeds TDEE before weight data exist: Mifflin–St Jeor, shown with a ±10 % band | moderate | frankenfield-2005 |
| Goal-rate presets | Cut about 0.5–1 % body weight per week (default nearer 0.7 %); bulk about 0.25–0.5 % per week | low | garthe-2011, helms-2014-jissn, iraki-2019, slater-2019 |
| Fat floor | 0.8 g/kg kept as a nutritional minimum without a hormone claim (D13). The day-type values (0.8 cut or maintain training day, 1.0 cut or maintain rest day and bulk training day, 1.2 bulk rest day) are Trenda defaults, conventions, not evidence | low (0.8 g/kg minimum); unknown (day-type values, convention) | whittaker-2021, wang-2005 |
| Carbohydrate target | The remainder of the kcal target after protein and fat, at 4 kcal/g (D13). A convention: the EFSA reference range for carbohydrate (45–60 % of energy) is for the general population and is not used for targets | unknown (convention) | efsa-2010-fibre |
| Fibre | 14 g per 1000 kcal (≈ 28 g at 2,000 kcal); at or above EFSA's 25 g/day adequate intake from about 1,800 kcal; benefits greatest from 25–29 g/day | moderate | reynolds-2019, efsa-2010-fibre |
| Hydration copy | About 3 % dehydration lowers reps and strength; the water target (35–45 ml/kg) stays low. Reference: EFSA adequate intake of total water (drinks plus food) 2.5 L/day for men, 2.0 L/day for women, at moderate activity and temperature; training and heat raise needs | low (per-kg target); moderate (EFSA reference) | kraft-2010, judelson-2007, efsa-2010-water |
| Creatine (supplement log, D16) | Evidence tag only, no recommendation: with resistance training, creatine adds lean mass (≈ 1 kg, clearer in men) and upper-body strength; 3–5 g/day, optional loading at 0.3 g/kg/day for 5–7 days; safe in healthy adults | high (effect with RT); moderate (dosing, safety) | delpino-2022, lanhers-2017, kreider-2017 |
| Caffeine (D17) | Reference line: habitual intake up to 400 mg/day is of no safety concern for healthy non-pregnant adults (200 mg/day in pregnancy). Single doses up to 200 mg (≈ 3 mg/kg) are of no concern, also within 2 h before hard exercise; the performance range of 3–6 mg/kg goes above that single-dose level and can reach 400 mg on its own | high (400 mg/day and 200 mg single-dose references); moderate (performance dose) | efsa-2015-caffeine, guest-2021 |
| Caffeine and sleep (D17, circadian) | About 100 mg taken close to bedtime can lengthen sleep latency and shorten sleep in some adults; supports showing bedtime residual from the half-life model. Using 100 mg as a residual threshold would be an extrapolation (EFSA describes a dose taken near bedtime, not a residual) | moderate (dose near bedtime); low (as a residual threshold) | efsa-2015-caffeine |
| Glycaemic index | No GI rule in the food log or planner | low | ludwig-1999, reynolds-2019 |
| Hormone claims | No "anabolic hormone" claims in copy | low | morton-2016-hormones |
| Food log: label values (M3d) | Values typed from a package label count as `measured` (convention). EU label tolerances apply to them: for carbohydrate, protein and fibre ±2 g per 100 g below 10 g, ±20 % from 10 to 40 g, ±8 g above 40 g; for fat ±1.5 g, ±20 %, ±8 g at the same bands; the guidance gives no tolerance for energy (kcal), so the app states none | unknown (convention: `measured`); low (how close a label is to the food) | ec-2012-tolerances |
| Food log: Atwater kcal check (M3d) | The editor warns when 4 × protein + 4 × carbohydrate + 9 × fat + 2 × fibre, plus 7 × alcohol when it is known (kcal per g, the factors of Reg. (EU) 1169/2011 Annex XIV; Q23), differs from the label kcal by more than 15 % of it and by more than 10 kcal per 100 g or ml (Q25). With protein, fat or carbohydrate not known, it warns only when the known ones exceed the label kcal by that much (Q24). Both limits are conventions; the warning never changes the label value | unknown (convention) | reg-1169-2011-annex-xiv |
| Food log: quality of an entry and of a day (M3d) | Food quality by source (label `measured`; USDA FDC and NutriDatabáze `estimated`; own estimate, quick add and an unchecked Open Food Facts product `assumed`; a product ticked "checked against the label" `measured`; a recipe, computed from its ingredients, the weakest ingredient capped at `estimated`, never `measured`, Q13; a density has its own quality, which counts where values are converted with it, Q60). Entry quality is the lower of the food and the portion (`weighed` keeps it, `serving` caps at `estimated`, `guess` caps at `assumed`). The day total is capped at `estimated` (M2 Q3) | unknown (convention) | none (convention) |
| Food log: day rules `food-intake-v1` (M3d) | A day with food entries counts as complete unless marked incomplete (Q3). An incomplete day and the current day (until it is over or marked complete, Q11) have intake missing, never a partial total. With both a manual value and food entries, the food total wins. Logged food stays an input (a `Reading`): it adds no evidence or confidence, and the TDEE keeps its own level (row *Adaptive TDEE estimate*) | unknown (convention) | none (convention); the TDEE row cites burrows-2019, seale-1997 for under-reported self-logged intake |

## Conventions: legacy energy constants

These constants come from Trenda's `MathEngine` (`legacy-ewma-v0`, rule 5) or
are app choices. None is a finding of a study, so none carries an evidence
level; each is labelled a convention (`README.md`, level `unknown`). They are
kept unchanged for golden parity. Values are in
`src/engines/energy/legacy-ewma-v0/config.ts`.

| Constant | Value | Status |
| --- | --- | --- |
| `calFloor` (daily kcal floor) | 1500 kcal | Trenda convention. The app calls it an "app floor (convention)", not a safety threshold or a minimum intake. |
| `baselineCals` (starting intake before data) | 2500 kcal | Trenda convention. |
| `alpha` (trend-weight smoothing) | 0.1 | Trenda convention. |
| Outlier threshold and its smoothing | 1.5 % of trend weight, with alpha 0.02 | Trenda convention (the 0.02 is hard-coded in Trenda). |
| TDEE lookback | 7 records (not days) | Trenda convention. The TDEE-estimate row above covers the method's evidence. |
| Moderate TDEE confidence from 28 records | 28 records | App rule: an internal check on synthetic golden scenarios, not on real people. It sets confidence only, never evidence. |

## Conventions: food log (M3d)

The food-log rules in the summary rows above are app choices, not findings
of a study, so each is labelled a convention (level `unknown`, `README.md`).
Only the label tolerances and the Atwater factors have a source (ec-2012-tolerances, reg-1169-2011-annex-xiv). Plan:
`docs/plans/2026-12-18-m3d.md` (§3, §4, §5).

| Constant or rule | Value | Status |
| --- | --- | --- |
| Atwater factors (`atwaterKcal`) | 4 protein, 4 carbohydrate, 9 fat, 2 fibre, 7 alcohol when it is known, kcal per g | The factors of Reg. (EU) 1169/2011 Annex XIV (read, reg-1169-2011-annex-xiv); alcohol since plan §11 Q23; polyols, organic acids and salatrims are left out. Used only as a typo check, never to replace a label value. |
| Atwater check threshold (`checkLabelKcal`) | more than 15 % of the label kcal and more than 10 kcal per 100 g or ml | App convention (plan §11 Q25, Kuba 2026-12-21): 15 % of a few kcal is label rounding. The food editor does not warn about unchanged USDA values (Q81, Kuba 2026-12-22): USDA's specific energy factors differ by food. |
| Atwater check with a missing macro | with protein, fat or carbohydrate not known, warn only when the known ones exceed the label by the threshold | App convention (plan §11 Q24, Kuba 2026-12-21): the sum is then a lower bound. Fibre or alcohol not known does not change the check. |
| kJ to kcal (`kcalFromKj`, reverse `kjFromKcal`) | 4.184 kJ per kcal | Unit definition (thermochemical calorie), not a finding. |
| Alcohol from % vol (`alcoholGFromPercentVol`) | g per 100 ml = % vol × 0.789 (`ETHANOL_G_PER_ML`) | Physical constant, not a finding: density of ethanol 0.7893 g/cm³ at 20 °C (*CRC Handbook of Chemistry and Physics*, 95th ed., p. 3-246, as quoted by PubChem CID 702, fetched 2026-12-21; the handbook itself was not read). Used only when Kuba types % vol in the food editor (plan §11 Q51); stored to two decimals. The reverse (`percentVolFromAlcoholG`) only shows a stored value in % vol. |
| USDA starter set (`tools/build-fdc-starter.mjs`) | available carbohydrate = FDC carbohydrate by difference − total fibre; salt = sodium × 2.5; kcal as published, or from the specific Atwater factors where FDC publishes only calculated values; caffeine as FDC states it, its 0 mg too (320 foods; cocoa 230 mg), and not known for the 31 foods without a value | Definitions, not findings; storing the stated 0 is Kuba's decision (plan §11 Q78, 2026-12-22, replacing Q73). FDC's carbohydrate includes fibre, a label's does not. Salt: Reg. (EU) 1169/2011 Annex I point 11 (read at legislation.gov.uk, 2026-12-22). A food without energy, protein, fat, carbohydrate or fibre in FDC is not in the set; other missing values stay `null`. |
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
| Food total over manual value | the food total wins when both exist | App convention (plan §4 rule 4). |

## Sources

### morton-2018
- Morton RW, Murphy KT, McKellar SR, et al. A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults. *Br J Sports Med* 2018;52(6):376-384. doi:10.1136/bjsports-2017-097608. PMID 28698222.
- Type: Meta-analysis of 49 RCTs, 1,863 healthy adults.
- Found: Protein supplementation increased resistance-training gains in 1RM (+2.5 kg) and fat-free mass (+0.3 kg), more in trained people and less with age; beyond about 1.62 g/kg/day total protein, lean mass gains levelled off (break-point analysis). Full text: the break point's 95 % CI was 1.03–2.20 g/kg/day and the two-phase model was not statistically significant (p = 0.079; 42 study arms, intakes 0.9–2.4 g/kg); the authors suggest about 2.2 g/kg/day for people seeking the largest gains. The books' "~2.2 g/kg" is this upper confidence limit.
- Supports: the protein default 1.6–2.0 g/kg (D13). Lead: Nippard J, Barakat C, *The Ultimate Guide to Body Recomposition*.
- Level: high (protein aids RT gains); low (the 1.6 g/kg break point: exploratory and imprecise). Read: abstract and the break-point section of the full text.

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
- Supports: the 28-record rule for `moderate` TDEE confidence (`estimateEnergy.ts`); the 7-record lookback that each TDEE value uses is much shorter than that.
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
- Supports: `atwaterKcal` factors 4 protein, 4 carbohydrate, 9 fat, 2 fibre, 7 alcohol (ethanol) when it is known. Limit: the app's sum leaves out polyols, organic acids and salatrims, and alcohol or fibre that is not known, so the check can differ from a label for products that contain them (sugar-free sweets, drinks whose alcohol is not entered); the editor should word the warning as a possible typo, not as an error.
- Level: unknown (the factors are a legal convention for declaring energy, not evidence about physiology). Read: Annex XIV in full (the annex page and Article 31, which refers to it).

### Verified but not read
- Hall KD, Chow CC. Why is the 3500 kcal per pound weight loss rule wrong? *Int J Obes (Lond)* 2013;37(12):1614. doi:10.1038/ijo.2013.112. PMID 23774459. A letter with no abstract.

### Secondary sources (not graded on their own)
- **Books (leads only):** Nippard J, Barakat C, *The Ultimate Guide to Body
  Recomposition*; Nippard J, *Pure Bodybuilding Nutrition Booklet*;
  Česlík A, *Performance Lifestyle 3.0* (Praha, 2017); Raimondi A, *Diet and
  Fitness* (2021); Ethier J, *Built With Science Custom Meal Plan Builder*
  (2021). Notes in the private library repo
  (`notes/verification-nutrition.md`). Level: low on their own.
