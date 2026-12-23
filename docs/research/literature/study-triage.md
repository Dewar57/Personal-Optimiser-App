# Study triage: Stronger by Science studies archive (2026 lists)

Scope: the studies from the owner's list taken from the Stronger by
Science (SBS) studies archive (two 2026 lists, 541 study links, 497 unique
studies) that are **relevant to the app**: 141 of the 497, classified from
the title by topic, likely design, app area and relevance. The other 356
(not relevant, or out of scope by the spec) are listed with their reason in
`excluded-studies.md`. 21 of the 38 priority-A studies were checked against
their abstracts (PubMed, or Crossref where PubMed had no record yet); all
other rows are **title only, not verified**. This file is a reading list,
not an evidence register: nothing here changes a rule until it is entered
in `docs/evidence/<area>.md` under the evidence policy
(`docs/evidence/README.md`, D26).

Date: 2026-12-17; cut to relevant studies 2026-12-18. Sources: owner's link list (SBS archive), PubMed
E-utilities (eutils.ncbi.nlm.nih.gov), Crossref (api.crossref.org).

## How to read this file

- **Relevance**: A = could change or confirm a rule, constant or register
  entry in the app; B = useful context (background, UI copy, 1.1+
  planning, method caveats). C (not relevant) and out-of-scope studies
  were moved to `excluded-studies.md`.
- **Design** is read from the title for unverified rows. Many titles do not
  state a design ("Unclear"). A design label is not an evidence level:
  the level is set per use in the register, after reading at least the
  abstract (README).
- **Out of scope** follows the spec and is listed in `excluded-studies.md`:
  supplements (D16; never turned into recommendations; only the two
  supplement studies that bear on the existing creatine evidence tag stay
  here), GLP-1 and other drugs, clinical
  populations, older adults and youth (population mismatch for the single
  adult user), menstrual cycle and contraception (cycle module is out of
  scope for 1.0), and sport-specific performance (jumps, sprints, PAPE,
  elite athletes).
- Two areas were added to the requested list because many titles fit
  nowhere else: *Strength: exercise selection, technique, warm-up* and
  *Methods and meta-science*.
- SBS is a secondary source (D26). Inclusion in its archive says nothing
  about quality; several entries are in journals flagged in
  `journals.md`.

## Key takeaways for our app

1. **Nothing in the 2026 lists overturns a current rule.** The verified
   studies confirm the strength rules (no failure rule, 2-min rest default,
   full ROM default with lengthened partials as a variation, load range),
   the protein rule, "no time-restricted eating", D17's caffeine and sleep
   copy, and the no-injury-promise mobility copy.
2. **PR and stall detection should respect measurement noise.** Near-max
   singles in trained lifters vary by about 2 % day to day (amdi-2026). A
   "new PR" inside that band is not a detectable change. Candidate for a
   versioned change (`stall-v2` or a PR rule), with a changelog entry.
3. **Progressive overload matters, and a non-progressed set drifts away
   from failure** (ferrari-2026: RIR rose from about 1.5 to 4 when load
   stayed fixed). That supports logging RIR per set and the stall flag, and
   gives the 1.1 double-progression heuristic a primary source (still low:
   untrained people, single-joint lifts).
4. **Fixed ~2-min rest is as good as self-selected rest and saves time**
   (mohan-2026, trained adults). With singer-2024 this may justify raising
   the rest-timer rule from low toward moderate after a full-text read.
5. **Wearable workout calories are not usable as measured energy
   expenditure** (yun-2026: agreement with calorimetry near zero for four
   watches during lifting). When Apple Health import arrives (D12, 1.1),
   active energy must not feed TDEE as `measured`.
6. **Circadian pillar: no "best time to exercise" claim for body
   composition** (xie-2026, overweight adults) and late meals did not
   change 24-h energy expenditure (hatamoto-2026, n = 8). Both support
   AGENTS rule 6 ("no optimal window claims").
7. **Slower weight loss loses less protein** (siervo-2026, obesity,
   low protein): directionally supports moderate cut-rate presets, but the
   population is far from the owner's; level stays low.
8. **Creatine tag can mention that serum creatinine can rise without a
   measured fall in kidney function** (almeida-2026 umbrella). Useful for
   someone reading blood tests; still an evidence tag only (D16).
9. **Gaps in the SBS list**: almost nothing on chronobiology, DLMO, light or
   sleep timing, and little on energy balance. The M4 circadian work needs
   its own sources (see the saved queries in `journals.md`).

## Priority A shortlist (38)

Verified rows give the register id we propose, the design, population and
main finding as read in the abstract. Unverified rows are title only.

### Verified against the abstract (21)

| # | Proposed id | Citation | Design and population | Main finding (our words) | Rule or register entry it affects |
| ---: | --- | --- | --- | --- | --- |
| 289 | pang-2026 | Pang K, Li Z. Life (Basel) 2026;16(11):1847. doi:10.3390/life16111847. PMID 43090668 | Umbrella review, 33 reviews (30 critically low confidence), healthy adults | Acute fatigue and effort favour stopping short of failure; some hypertrophy estimates favour failure or higher velocity loss; acute and chronic findings could not be combined | strength.md "Proximity to failure" and "Failure on main lifts": confirms (no failure rule; moderate direction, low slope). Adds nothing to the level because the underlying reviews are weak |
| 43 | vasconcelos-2026 | Vasconcelos T et al. J Strength Cond Res 2026;40(10):1205-13. doi:10.1519/JSC.0000000000005494. PMID 42617172 | RCT, within-participant, 19 trained men and women, 8 weeks leg extension | Failure vs 1–3 RIR gave negligible differences in muscle thickness and 1RM | strength.md proximity to failure: supporting source alongside refalo-2023/2024; single small trial, one exercise (low on its own) |
| 128 | varovic-2026 | Varovic D, Larsen S, Grgic J. Front Physiol 2026;17:1953601. doi:10.3389/fphys.2026.1953601. PMID 42903128 | SR and multilevel meta-regression, 8 studies, 195 participants | Possible fibre-type-specific pattern (light loads favour type I, heavy type II), but every contrast's CI includes zero | strength.md "Load range": confirms that hard sets count regardless of load; no fibre-type claim in copy |
| 257 | ferrari-2026 | Ferrari O et al. Int J Sports Med 2026, ahead of print. doi:10.1055/a-2980-6473. PMID 42880344 | RCT, within-participant (leg vs leg), 31 untrained young adults, 12 weeks knee extension | Both legs grew; progressed load added growth only in the last 6 sessions; with fixed load RIR rose from ~1.5 to ~4 | stall-v1 and the 1.1 double-progression heuristic (low): first primary support; also supports strength-volume-v1's "hard = RIR ≤ 4" convention and per-set RIR logging |
| 200 | kassiano-2026 | Kassiano W et al. J Strength Cond Res 2026, ahead of print. doi:10.1519/JSC.0000000000005659. PMID 42873141 | RCT, arms randomised, 41 untrained women, 8 weeks elbow flexion | Progressive overload (add load at top of rep range) grew more than constant load, likely by keeping muscle use high | Same as above: double progression (1.1) has two small trials in untrained people; level stays low for a trained user |
| 418 | enes-2026 | Enes A et al. J Strength Cond Res 2026, ahead of print. doi:10.1519/JSC.0000000000005747. PMID 43044063 | RCT, within-participant, 21 recreationally trained women, 12 weeks | Adding 2 sets/week every 2 vs every 4 weeks made no detectable difference to 1RM or thickness | 1.1 planning: no rule for how often to add volume; supports not auto-escalating volume; rp-landmarks stays a labelled heuristic |
| 411 | mohan-2026 | Mohan AE et al. Int J Sports Med 2026, ahead of print. doi:10.1055/a-2999-0052. PMID 42994440 | RCT, 40 resistance-trained adults, 8 weeks lower body | Self-selected rest gave the same hypertrophy, strength and endurance as fixed ~2 min; fixed sessions were ~29 % shorter. One author declares an advisory role with a fitness-equipment maker | strength.md "Rest between sets" (singer-2024, low) and D27's 2-min default: confirms; consider raising to moderate after full-text read |
| 454 | mcmahon-2026 | McMahon G et al. J Strength Cond Res 2026;40(12):1493-1505. doi:10.1519/JSC.0000000000005561. PMID 42392615 | RCT, 4 arms, 45 participants, 8 weeks knee extension (training status not stated in abstract) | Long-length partials at 55 % 1RM grew as much as full ROM at 80 %, more than short-length partials; longer fascicles | strength.md "Range of motion": supports full-ROM default plus "lengthened partials" as a named variation; stays low (single trial). Note: different paper from the registered mcmahon-2014 |
| 210 | amdi-2026 | Amdi CH et al. J Strength Cond Res 2026, ahead of print. doi:10.1519/JSC.0000000000005591. PMID 42862018 | Reliability of training singles (16–19 male powerlifters) plus IPF results 2010–2025 | Standard error of measurement of near-max singles ≈ 2 % (squat 2.2 %, bench 2.1 %, deadlift 1.95 %) | e1rm-v1, stall-v1 and PR detection: a PR within ~2 % is inside day-to-day noise; candidate rule change (new algorithmVersion) |
| 144 | espinosa-retamal-2026 | Espinosa-Retamal M et al. J Funct Morphol Kinesiol 2026;11(4):429. doi:10.3390/jfmk11040429. PMID 42924708 | Cross-sectional, 25 highly trained rowers, prone bench pull | Reps to failure at a fixed %1RM varied a lot between people (CV 14–26 %) | e1rm-v1: supports showing a range and never prescribing reps from %1RM tables; population and exercise mismatch (low) |
| 355 | meehan-2026 | Meehan CM et al. J Strength Cond Res 2026, ahead of print. doi:10.1519/JSC.0000000000005740. PMID 43050263 | Randomised crossover, 20 resistance-trained men and women, back squat | Inter-repetition rest allowed more reps at the same RPE with less velocity loss, but RPE was less accurate than in traditional sets | strength.md "RIR accuracy" (halperin-2022): RIR logged on cluster or rest-pause sets is less reliable; if such set types are added, mark their RIR as lower quality |
| 202 | zhang-2026 | Zhang C, Wang Y, Huang W. Front Nutr 2026;13:1946052. doi:10.3389/fnut.2026.1946052. PMID 42947921 | MA of 23 RCTs, 611 healthy young adults | Protein supplementation with training added ~2.6 kg bench and ~7.4 kg squat; effect conditional on duration and timing (subgroups) | nutrition.md protein target, "high (protein aids training gains)": confirms; timing subgroups are exploratory, so no timing rule |
| 508 | lopez-gil-2026 | López-Moreno M, Quesada G, López-Gil JF. Sports Med 2026;56(12):2955-60. doi:10.1007/s40279-026-02494-5. PMID 42560437 | Current Opinion with an exploratory re-analysis of an existing meta-regression (title suggested an MA; it is not) | Higher baseline protein intake may mean smaller returns from extra protein for fat-free mass in a deficit | nutrition.md "Protein in cut mode" (low): stays low; the meta-regression it re-analyses (Refalo et al.) should be looked up and verified as a primary source for the cut-mode row |
| 259 | verdi-2026 | Verdi AMOH et al. An Acad Bras Cienc 2026;98(3):e20240672. doi:10.1590/0001-3765202620240672. PMID 42879592 | MA of 5 RCTs, 120 healthy adults doing RT (search ended Nov 2023) | Time-restricted feeding did not change fat-free mass vs normal feeding (−0.48 kg, CI −2.52 to 1.56) | nutrition.md "Time-restricted eating: not offered" (lowe-2020, moro-2016): confirms; small and dated |
| 98 | xie-2026 | Xie J, Lin X, Wang S. J Sci Med Sport 2026, ahead of print. doi:10.1016/j.jsams.2026.10.014. PMID 42982690 | MA of 10 RCTs, 402 adults with overweight or obesity | No difference between morning and afternoon/evening exercise for weight, waist, fat or lean mass; certainty moderate to very low | circadian.md (new row): no "best time to train" rule for body composition; timing set by preference. Population mismatch, so low for the owner |
| 158 | hatamoto-2026 | Hatamoto Y et al. Clin Nutr 2026;67:106771. doi:10.1016/j.clnu.2026.106771. PMID 42945603 | Randomised crossover, 8 healthy young men, 7 days per condition, room calorimetry | Late meals did not change 24-h energy expenditure or activity; night-time RER was higher | Energy engine: meal timing need not enter TDEE; circadian copy: no claim that late eating burns fewer calories (low, n = 8) |
| 486 | siervo-2026 | Siervo M, Faber P, Johnstone AM. Clin Nutr 2026;67:106856. doi:10.1016/j.clnu.2026.106856. PMID 43103334 | Controlled residential trial, 18 men with obesity, fasting vs VLCD vs LCD (~50 g protein/day) | Bigger deficits lost more body protein; slower loss with a moderate deficit minimised it | nutrition.md "Goal-rate presets" (low; garthe-2011): directional support for moderate default cut rates; population and protein intake differ from the owner's |
| 58 | yun-2026 | Yun JH, Ko JM, Lee TH. Bioengineering (Basel) 2026;13(10):1099. doi:10.3390/bioengineering13101099. PMID 42938956 | Validation, 70 healthy men, 4 smartwatches vs ECG and indirect calorimetry during lifting | HR mostly acceptable (worse right after sets); session energy expenditure agreed poorly with calorimetry for every watch (ICC ≈ 0.02–0.03) | Energy pillar and D12 (Apple Health import, 1.1): wearable workout kcal is `estimated`, low confidence, and must not be used as measured TDEE input |
| 282 | al-sowayan-2026 | Al-Sowayan et al. Front Physiol 2026 (published 2026-12-11). doi:10.3389/fphys.2026.1960273 (Crossref; not in PubMed yet) | SR of 10 randomised crossover trials, 115 participants, mostly young men | Caffeine before evening exercise may worsen perceived sleep (objective data scarce); no evidence that caffeine speeds recovery | D17 and circadian.md caffeine-and-sleep row: consistent; supports not making recovery claims for caffeine |
| 417 | afonso-2026 | Afonso J et al. Sports Med 2026, ahead of print. doi:10.1007/s40279-026-02559-5. PMID 43066902 | SR and MA, 15 studies, 9,002 participants (> 80 % male), GRADE very low to low | No injury-prevention effect of stretching (OR 0.945, CI 0.83–1.08) | injury-recovery.md "Mobility: no promises of fewer injuries": confirms; warm-up builder copy stays free of injury claims |
| 333 | almeida-2026 | Almeida NR et al. Nutrients 2026;18(22):3776. doi:10.3390/nu18223776. PMID 43092893 | Umbrella review, 45 systematic reviews; none rated high by AMSTAR-2 | Benefits for strength, power, lean mass, function, most consistent with resistance training; serum creatinine rises but measured GFR and kidney-injury markers did not change; long-term renal data limited | nutrition.md creatine evidence tag (D16): confirms delpino-2022/lanhers-2017; optional note on serum creatinine. Supplement: evidence tag only, no recommendation |

### Title only, not verified (17)

| # | Title (short) | Likely design | Rule or register entry it could affect |
| ---: | --- | --- | --- |
| 30 | Norm feedback: exercise behaviour vs body image | Experiment | AGENTS rule 6 (baseline-relative statements) and how population references such as "≥ 10 sets/week" are shown; check whether comparison with norms harmed body image |
| 52 | Readiness-to-train frameworks in endurance exercise | SR | AGENTS rule 6, recovery pillar (1.1): how "readiness" is defined and measured; supports no readiness score |
| 70 | Pre-training static stretching and long-term strength | RCT | strength.md warm-up (kay-2012, chaabene-2019; < 60 s per muscle): would test whether the acute loss carries over to training adaptations |
| 103 | RPE-based deadlift training | Trial | strength.md "Autoregulation (1.1)" (helms-2018-rpe, graham-2021; low) |
| 130 | High protein intake and kidney function | Narrative review | nutrition.md protein safety note (devries-2018, antonio-2016) |
| 139 | Individualised HRV-guided strength programme | Trial | Recovery pillar (1.1): HRV baseline display; must stay a baseline-relative number, not a score |
| 184 | Subjective measures in athlete monitoring | Narrative review | Recovery pillar (1.1) wellness inputs; low on its own |
| 187 | New regression equation for energy expenditure | Validation | nutrition.md "Starting estimate" (Mifflin–St Jeor ± 10 %, frankenfield-2005): possible alternative seed equation |
| 256 | Why load-velocity profiles should stay personal | Trial/analysis | e1rm-v1 and any later VBT input: individual over group profiles |
| 281 | Step-count accuracy vs walking activity (wearables) | Validation | Energy pillar, D12: step data quality tags when imported |
| 346 | Serum testosterone and hypertrophy | Structured narrative review | nutrition.md "Hormone claims: none in copy" (morton-2016-hormones) |
| 360 | High-protein hypocaloric diet + RT: resting energy expenditure | RCT | Energy engine (adaptation in a deficit, trexler-2014) and protein in a cut |
| 374 | Energy/carbohydrate availability and testosterone/cortisol | MA | D13 fat floor without hormone claim; low energy availability copy |
| 382 | Moderate weight loss and thermic effect of food | Trial | Energy engine: metabolic adaptation component (low) |
| 478 | Pre-sleep nutrition and objective sleep | MA of RCTs | Circadian pillar: late-meal and sleep copy (M4/M5) |
| 491 | Post-exercise journaling style and adherence | RCT/experiment | Workout notes and reflection prompt in the logger (UX, not physiology) |
| 514 | Quality of weight loss: lean mass, strength, function | MA | nutrition.md goal rates and protein in a cut; body-composition copy |

## Suggested register updates

These are proposals for whoever next edits the registers; each needs the
usual verification line ("Read: abstract") and, for a level change, an
owner decision.

**strength.md**
- Add as supporting sources (no level change): vasconcelos-2026 and
  pang-2026 (proximity to failure), varovic-2026 (load range),
  mcmahon-2026 (ROM, lengthened partials), espinosa-retamal-2026 (e1RM
  range), meehan-2026 (RIR accuracy on cluster or rest-pause sets).
- Rest between sets: add mohan-2026. With singer-2024 this may meet
  "several consistent randomised trials" for "about 2 min does not
  compromise adaptations"; read the full text before raising low →
  moderate.
- Progression (1.1): add ferrari-2026, kassiano-2026 and enes-2026 as the
  first primary sources for double progression and volume progression;
  level stays low (untrained or single-joint, small samples).
- PR / stall detection: add amdi-2026 and propose a noise band of about
  2 % for near-max singles (and wider for e1RM from rep sets). Shipping it
  needs a new `algorithmVersion` (e.g. `stall-v2`) and a changelog entry
  (AGENTS rule 4).

**nutrition.md**
- Protein target: add zhang-2026 as supporting "protein aids training
  gains" (high stays).
- Protein in cut mode: add lopez-gil-2026 (opinion, low) and look up the
  meta-regression it re-analyses as a candidate primary source.
- Time-restricted eating: add verdi-2026 (confirms "not offered").
- Goal-rate presets: add siervo-2026 (directional, population mismatch,
  low).
- Creatine tag: add almeida-2026; optional sentence that serum creatinine
  can rise without a measured change in kidney function.

**circadian.md**
- New row "Exercise timing": no optimal training time for body
  composition; xie-2026, low for the owner (population mismatch).
- Meal timing: hatamoto-2026 (24-h energy expenditure unchanged by late
  eating; low).
- Caffeine and sleep (D17): add al-sowayan-2026 (consistent; no recovery
  claim for caffeine).

**injury-recovery.md**
- Mobility row: add afonso-2026 (no injury-prevention effect of
  stretching; certainty very low to low).

**Spec / 1.1 notes (not registers)**
- D12 (Apple Health import): yun-2026 shows wearable workout energy is
  not a measured input; tag it `estimated` with low confidence, or keep
  it out of TDEE (the adaptive estimate uses the weight trend anyway).

## Supplements note (D16)

Supplement studies (38 unique, plus caffeine studies under their own area)
are listed for completeness only. The app makes no supplement
recommendations (D16). Creatine is the one existing exception, and only as
an evidence tag in the supplement log; almeida-2026 is the only
supplement study on the A list, because it bears on that tag.
Caffeine is handled under D17 (intake references and sleep timing), not as
a performance supplement.

## Counts

The source holds two lists: an unlabelled list of 277 study links and a list headed "November 2026 studies" with 264 study links, followed by 2 image-search links for app UIs (ignored). 44 study links are duplicates, leaving **497 unique studies**. Numbers (#) are positions in the combined source list, 1–541.

**Relevant (kept in this file): 141** — A = 38, B = 103. **Excluded: 356**, listed with the reason in `excluded-studies.md` (not relevant to the app, or out of scope by the spec). Update 2026-12-18: the list was cut to relevant studies at Kuba's request; climbing is his main sport, so #94 (pull-up grip) and #507 (shoulder external-rotator training in overhead athletes) were moved from C to B as climbing context. No study in the list is about climbing itself; a separate climbing literature search is needed for the climbing module.

| App area | A | B | Total |
| --- | ---: | ---: | ---: |
| Energy | 7 | 2 | 9 |
| Nutrition / food | 5 | 16 | 21 |
| Body composition | 1 | 8 | 9 |
| Strength: volume and load | 1 | 2 | 3 |
| Strength: effort / RIR / set termination | 4 | 8 | 12 |
| Strength: 1RM, reps-to-failure, VBT | 3 | 5 | 8 |
| Progression and programming | 3 | 5 | 8 |
| Strength: exercise selection, technique, warm-up (added area) | 3 | 10 | 13 |
| Circadian / sleep | 3 | 5 | 8 |
| Caffeine | 1 | 7 | 8 |
| Recovery / HRV / monitoring | 3 | 8 | 11 |
| Injury / rehab / mobility | 1 | 8 | 9 |
| Cardio / VO2max / concurrent | 0 | 3 | 3 |
| Psychology / adherence | 2 | 5 | 7 |
| Methods and meta-science (added area) | 0 | 10 | 10 |
| Supplements: log only, no recommendations (D16) | 1 | 1 | 2 |
| **Total** | **38** | **103** | **141** |

## Triage by app area

"Read" is `abstract` (PubMed or Crossref abstract checked on 2026-12-17; register id in brackets) or `title` (title only, not verified: design and topic are guessed from the title). Design for `title` rows is a best guess; "(likely)" marks a guess from typical practice.

### Energy (9)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 58 | [Criterion Validity of Smartwatches for Measuring Heart Rate and Energy Expenditure During …](https://pubmed.ncbi.nlm.nih.gov/42938956/) | Smartwatch validity for HR and energy expenditure during RE | Validation (n = 70 men) | A | abstract (yun-2026) |
| 187 | [Performance of a new regression equation for predicting energy expenditure and its potential …](https://www.cambridge.org/core/journals/british-journal-of-nutrition/article/performance-of-a-new-regression-equation-for-predicting-energy-expenditure-and-its-potential-for-identifying-dietary-reference-values-for-energy/B13B13E2C8C64328302F8DC01539C0F2) | New regression equation for energy expenditure (reference values) | Validation | A | title |
| 281 | [Accuracy in Step Counting Is Not Accuracy in Quantifying Walking Activity: A Criterion …](https://www.ovid.com/jnls/acsm-msse/abstract/10.1249/mss.0000000000004111~accuracy-in-step-counting-is-not-accuracy-in-quantifying?redirectionsource=fulltextview) | Step-count accuracy vs walking activity, wearables free-living | Validation | A | title |
| 360 | [Effects of a high-protein hypocaloric diet combined with resistance training on resting energy …](https://www.sciencedirect.com/science/article/abs/pii/S0765159726000900) | High-protein hypocaloric diet + RT: REE and body composition | RCT | A | title |
| 374 | [Effects of Energy and Carbohydrate Availability on Testosterone, Cortisol, and …](https://www.mdpi.com/2072-6643/18/23/4024) | Energy/carbohydrate availability and testosterone/cortisol | MA | A | title |
| 382 | [Effects of Moderate Weight Loss on the Thermic Effect of Food and Postprandial Substrate …](https://cdnsciencepub.com/doi/abs/10.1139/apnm-2026-0072) | Moderate weight loss and thermic effect of food | Trial | A | title |
| 486 | [Rate and extent of weight loss determine the severity and adaptation of nitrogen loss in men …](https://www.sciencedirect.com/science/article/pii/S0261561426002839) | Rate/extent of weight loss and nitrogen (lean) loss, men with obesity | Controlled residential trial (n = 18 men with obesity) | A | abstract (siervo-2026) |
| 36 | [Bone biomarker and inflammatory cytokine responses to short-term low energy availability with …](https://link.springer.com/article/10.1007/s00421-026-06461-w) | Low energy availability, bone and inflammation, protein preserved | RCT (crossover) | B | title |
| 278 | [“Don’t Throw the Baby Out With the Bathwater”: Why Physical Activity Questionnaires Still …](https://journals.humankinetics.com/view/journals/jpah/aop/article-10.1123-jpah.2026-0802/article-10.1123-jpah.2026-0802.xml) | Why physical-activity questionnaires still matter vs wearables | Commentary | B | title |

### Nutrition / food (21)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 130 | [High-Protein Intake Impact on Human and Animal Kidney Function Across the Lifespan: Clinical …](https://www.mdpi.com/2072-6643/18/19/3209) | High protein intake and kidney function | Narrative review | A | title |
| 202 | [Protein supplementation and resistance training-induced strength gains in young adults: a …](https://pubmed.ncbi.nlm.nih.gov/42947921/) | Protein supplementation and strength gains, young adults | MA of 23 RCTs (n = 611) | A | abstract (zhang-2026) |
| 259 | [Time-restricted feeding with resistance training is not superior to conventional feeding for …](https://pubmed.ncbi.nlm.nih.gov/42879592/) | Time-restricted feeding + RT: body composition and strength | MA of 5 RCTs (n = 120) | A | abstract (verdi-2026) |
| 346 | [Do Serum Testosterone Values Potentiate or Predict Muscle Hypertrophy? A Structured Narrative …](https://www.mdpi.com/2075-4663/14/11/484) | Serum testosterone and hypertrophy | Structured narrative review | A | title |
| 508 | [Starting Point Matters: Baseline Protein Intake as a Moderator of the Protein-Fat-Free Mass …](https://link.springer.com/article/10.1007/s40279-026-02494-5) | Baseline protein intake moderates protein-FFM relation in energy restriction | Current Opinion with exploratory re-analysis (not an MA) | A | abstract (lopez-gil-2026) |
| 2 | [A Supplement Dose Is Not a Nutrient Requirement: When the Same Units Answer Different Questions](https://academic.oup.com/nutritionreviews/advance-article-abstract/doi/10.1093/nutrit/nuag165/9003130?redirectedFrom=fulltext) | Supplement dose vs nutrient requirement (units) | Commentary | B | title |
| 18 | [Anabolic inequality among whole protein foods](https://cdnsciencepub.com/doi/abs/10.1139/apnm-2026-0070) | Anabolic response differs among whole protein foods | Unclear | B | title |
| 45 | [Comparative Effects of Different Carbohydrate–Protein Formulations on Resistance Training …](https://www.mdpi.com/2072-6643/18/21/3513) | Carbohydrate-protein formulations and RT adaptations | RCT | B | title |
| 61 | [Dietary Carbohydrate Intake and Skeletal Muscle Glycogen: A Systematic Review and …](https://onlinelibrary.wiley.com/doi/10.1111/sms.70379) | Carbohydrate intake and muscle glycogen (loading) | MA | B | title |
| 74 | [Effect of Carbohydrate-Restricted Dietary Patterns Based on Prescribed and Self-Reported …](https://www.sciencedirect.com/science/article/abs/pii/S2212267226001255) | Carbohydrate-restricted diets, prescribed vs self-reported | MA | B | title |
| 75 | [Effect of diet macronutrient content on the cardiometabolic response to weight loss: A …](https://www.cell.com/cell-metabolism/fulltext/S1550-4131%2826%2900293-7) | Diet macronutrients and cardiometabolic response to weight loss | RCT | B | title |
| 117 | [Exercise-Induced Dehydration Limits the Effectiveness of Post-Exercise Whey Protein …](https://www.mdpi.com/2072-6643/18/19/3267) | Dehydration and post-exercise whey | RCT (likely crossover) | B | title |
| 147 | [Interpreting intermittent fasting physiology in the context of behaviour](https://www.cambridge.org/core/journals/proceedings-of-the-nutrition-society/article/interpreting-intermittent-fasting-physiology-in-the-context-of-behaviour/8CFFF5384791D0C18A7E6A20F264D2F3) | Interpreting intermittent fasting physiology via behaviour | Narrative review | B | title |
| 217 | [Satiety responsiveness following dietary exposure to ultra-processed foods differing in …](https://link.springer.com/article/10.1007/s00394-026-04111-7) | Ultra-processed food texture, eating rate and satiety | Crossover RCT (secondary) | B | title |
| 258 | [Time-restricted eating with energy restriction modestly improves fat mass loss in severe …](https://www.cambridge.org/core/journals/british-journal-of-nutrition/article/abs/timerestricted-eating-with-energy-restriction-modestly-improves-fat-mass-loss-in-severe-obesity-the-macro-randomised-clinical-trial/0C5728776382884635D9867CA1D20DEA) | Time-restricted eating + energy restriction in severe obesity (MACRO) | RCT | B | title |
| 307 | [Beyond hunger and satiety: a review of motivation to eat and implications for weight management](https://www.cambridge.org/core/journals/proceedings-of-the-nutrition-society/article/beyond-hunger-and-satiety-a-review-of-motivation-to-eat-and-implications-for-weight-management/564791CB771A6D7764609B13E8A466E3) | Motivation to eat beyond hunger and satiety | Narrative review | B | title |
| 366 | [Effects of carbohydrate ingestion during workload-matched resistance exercise: a randomised, …](https://pubmed.ncbi.nlm.nih.gov/43104578/) | Carbohydrate during workload-matched RE | Crossover pilot RCT | B | title |
| 427 | [Independent and combined effects of time-restricted eating and moderate walking on …](https://www.sciencedirect.com/science/article/abs/pii/S0765159726001176) | Time-restricted eating + walking, 24 weeks | Trial (RCT likely) | B | title |
| 464 | [On the interpretation of diet-specific metabolic effects following weight loss](https://www.cell.com/cell-metabolism/abstract/S1550-4131%2826%2900385-2) | Interpreting diet-specific metabolic effects after weight loss | Commentary | B | title |
| 466 | [Optimal Nutrition and Supplements for Human Performance](https://www.mdpi.com/2072-6643/18/23/3915) | Optimal nutrition and supplements for performance | Narrative review | B | title |
| 528 | [The Influence of Protein on Beverage Hydration Efficacy: A Systematic Review and Meta-analysis](https://link.springer.com/article/10.1007/s40279-026-02577-3) | Protein and beverage hydration efficacy | MA | B | title |

### Body composition (9)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 514 | [Structural and Functional Quality of Weight Loss: A Systematic Review and Meta-Analysis of …](https://www.mdpi.com/2072-6643/18/22/3878) | Quality of weight loss: lean mass, strength, function | MA | A | title |
| 14 | [Agreement of Bioelectrical Impedance Analysis Prediction Equations with Dual-Energy X-Ray …](https://www.mdpi.com/2075-4663/14/10/421) | BIA equations vs DXA for tracking FFM change | Validation | B | title |
| 185 | [Pairwise Agreement Among Field-Based Body-Fat Estimation Methods in Physically Active Adults: …](https://www.mdpi.com/2411-5142/11/4/401) | Agreement among field body-fat methods, active adults | Cross-sectional method comparison | B | title |
| 234 | [The Effect of Hydration Status and Carbohydrate Restriction on Ultrasound-Derived Muscle …](https://www.mdpi.com/2411-5142/11/4/444) | Hydration and carb restriction distort ultrasound muscle measures | Experiment | B | title |
| 262 | [Tracking changes in body composition in athletes: are rapid four-compartment models valid?](https://www.cambridge.org/core/journals/british-journal-of-nutrition/article/tracking-changes-in-body-composition-in-athletes-are-rapid-fourcompartment-models-valid/84A99CBA387A860AD8005A80C8B34DF2) | Rapid four-compartment body-composition models in athletes | Validation | B | title |
| 375 | [Effects of Exercise Modalities on Overweight and Obesity across the Life Course - An Umbrella …](https://pubmed.ncbi.nlm.nih.gov/43100642/) | Exercise modalities for overweight across life course | Umbrella review | B | title |
| 420 | [Hydration of fat-free mass: mechanistic basis of classic body composition constant](https://journals.physiology.org/doi/full/10.1152/ajpendo.90102.2026) | Hydration of fat-free mass constant | Narrative/mechanistic review | B | title |
| 421 | [Hydration Status of Australian Athletes Presenting for a Total Body Composition Dual-Energy …](https://journals.humankinetics.com/view/journals/ijsnem/aop/article-10.1123-ijsnem.2026-0047/article-10.1123-ijsnem.2026-0047.xml) | Hydration status at DXA scans and body composition (athletes) | Cross-sectional | B | title |
| 442 | [Localized extracellular water responses to low-and high-load resistance exercise assessed by …](https://pubmed.ncbi.nlm.nih.gov/43056700/) | Extracellular water after low vs high-load RE (BIS) | Experiment | B | title |

### Strength: volume and load (3)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 128 | [Heavy or light: is muscle fiber growth load-specific? A systematic review and meta-regression](https://pubmed.ncbi.nlm.nih.gov/42903128/) | Heavy vs light loads: muscle-fibre growth | SR + meta-regression (8 studies) | A | abstract (varovic-2026) |
| 41 | [Can Resistance Training-Induced Skeletal Muscle Growth Improve Local Muscular Endurance?](https://link.springer.com/article/10.1007/s40279-026-02539-9) | Does hypertrophy improve local muscular endurance? | Unclear (trial or review) | B | title |
| 42 | [Changes in Strength and Muscle Thickness in Physically Active Males and Females in Response to …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005640~changes-in-strength-and-muscle-thickness-in-physically?redirectionsource=fulltextview) | Absolute vs relative strength and thickness change, men vs women | Secondary analysis | B | title |

### Strength: effort / RIR / set termination (12)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 43 | [Comparative Adaptations to Different Leg Extension Set-termination Strategies in Trained Men …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005494~comparative-adaptations-to-different-leg-extension?redirectionsource=fulltextview) | Leg-extension set-termination strategies (failure vs RIR), trained | RCT, within-participant (n = 19 trained) | A | abstract (vasconcelos-2026) |
| 103 | [Effects of Rating of Perceived Exertion-based Deadlift Training on Muscle Performance: A …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005690~effects-of-rating-of-perceived-exertion-based-deadlift?redirectionsource=fulltextview) | RPE-based deadlift training | Trial | A | title |
| 289 | [Acute Fatigue and Chronic Adaptations with Set-Termination and Intra-Set Rest Strategies in …](https://pubmed.ncbi.nlm.nih.gov/43090668/) | Set-termination and intra-set rest strategies: fatigue and adaptations | Umbrella review (33 SRs) | A | abstract (pang-2026) |
| 355 | [Effect of Interrepetition Rest Set Structures on Total Volume, Velocity Loss, and Rating of …](https://pubmed.ncbi.nlm.nih.gov/43050263/) | Inter-repetition rest: volume, velocity loss, RPE accuracy | Randomised crossover (n = 20 trained) | A | abstract (meehan-2026) |
| 78 | [Effects of 10% Versus 30% Velocity Loss Thresholds on Strength and Explosive Performance in …](https://www.jssm.org/jssm-25-838.xml-Fulltext) | 10 % vs 30 % velocity-loss thresholds, female athletes | RCT | B | title |
| 89 | [Effects of different velocity loss thresholds during resistance training on jump and sprint …](https://pubmed.ncbi.nlm.nih.gov/42903080/) | Velocity-loss thresholds: jump and sprint | MA (three-level) | B | title |
| 141 | [Influence of Sex and Fatigue on Velocity Loss as a Set Termination Criterion in the Bench Press](https://pubmed.ncbi.nlm.nih.gov/42926124/) | Sex and fatigue: velocity loss as set-termination criterion (bench) | Acute experiment | B | title |
| 164 | [Mechanical Output and Post-exercise Jump Responses to Percentage-Based, …](https://www.jssm.org/jssm-25-915.xml-Fulltext) | Percentage vs RIR vs velocity-based squat training, sprinters | RCT | B | title |
| 165 | [Mechanical, Neuromuscular, and Hypertrophic Adaptations Through Different Velocity Loss …](https://www.ovid.com/jnls/nsca-jscr/fulltext/10.1519/jsc.0000000000005491~mechanical-neuromuscular-and-hypertrophic-adaptations) | Velocity-loss thresholds with moderate loads: hypertrophy | Trial (likely RCT) | B | title |
| 228 | [Systematic Differences in Mean Rating of Perceived Exertion and Session Rating of Perceived …](https://journals.humankinetics.com/view/journals/ijspp/21/11/article-p1233.xml) | Mean RPE vs session RPE, training vs competition | Cohort | B | title |
| 241 | [The Effects of Fatigue-Induced Velocity Loss on Performance and Neuromuscular Responses During …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005672~the-effects-of-fatigue-induced-velocity-loss-on-performance?redirectionsource=fulltextview) | Fatigue-induced velocity loss in leg extensions | Acute experiment | B | title |
| 395 | [Effort Revealed: A Scoping Review Toward a Systematic Synthesis of Definitions, Delimitation …](https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2026.1951169/abstract) | Definitions and operationalisation of effort | Scoping review | B | title |

### Strength: 1RM, reps-to-failure, VBT (8)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 144 | [Inter-Individual Variability in Repetitions to Failure Across Relative Loads During the Prone …](https://pubmed.ncbi.nlm.nih.gov/42924708/) | Reps to failure across loads: inter-individual variability (bench pull, rowers) | Cross-sectional (n = 25 rowers) | A | abstract (espinosa-retamal-2026) |
| 210 | [Reliability of Maximal Strength in Powerlifters and Performance Differences Required to …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005591~reliability-of-maximal-strength-in-powerlifters-and?redirectionsource=fulltextview) | Reliability of max strength in powerlifters; smallest meaningful change | Reliability + competition-data analysis | A | abstract (amdi-2026) |
| 256 | [Time course of individual adaptations and group comparison: why should the load-velocity …](https://link.springer.com/article/10.1007/s11332-026-01983-4) | Why load-velocity profiles should stay personal | Trial/analysis | A | title |
| 47 | [Comparing Repetition-Velocity Output from a Motor-Integrated Magnetic Sensing System with That …](https://pubmed.ncbi.nlm.nih.gov/42944328/) | Magnetic rep-velocity sensor vs linear transducer | Validation | B | title |
| 76 | [Effect of different load-velocity profile testing procedures on 1-RM load and velocity at 1-RM …](https://journals.sagepub.com/doi/full/10.1177/17479541261492680) | Load-velocity testing procedure and 1RM (Smith bench) | Validation | B | title |
| 387 | [Effects of Real-Time Quantitative Feedback and Verbal Encouragement on Maximal Strength and …](https://pubmed.ncbi.nlm.nih.gov/43083348/) | Real-time velocity feedback and encouragement in squat training | RCT | B | title |
| 503 | [Sensitivity of Load–velocity Relationship Variables to a Resistance Training Mesocycle](https://www.thieme-connect.com/products/ejournals/abstract/10.1055/a-2879-3417) | Sensitivity of load-velocity variables to a mesocycle | Trial | B | title |
| 538 | [Variability in back squat repetitions performed before exceeding different velocity loss …](https://ojs.srce.hr/kinesiology/article/view/41520) | Reps before velocity-loss thresholds: variability (squat) | Cross-sectional | B | title |

### Progression and programming (8)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 200 | [Progressive Overload and Muscle Hypertrophy: Its Relation to Muscle Use in Training Session](https://pubmed.ncbi.nlm.nih.gov/42873141/) | Progressive overload and hypertrophy relative to muscle use | RCT, arm-randomised (41 untrained women) | A | abstract (kassiano-2026) |
| 257 | [Time course of muscle hypertrophy with and without progressive overload](https://pubmed.ncbi.nlm.nih.gov/42880344/) | Hypertrophy time course with and without progressive overload | RCT, within-participant (n = 31 untrained) | A | abstract (ferrari-2026) |
| 418 | [How Often Should Volume Increase? Effects of Different Volume-Progression Frequencies on …](https://pubmed.ncbi.nlm.nih.gov/43044063/) | Volume-progression frequency: strength and hypertrophy in women | RCT, within-participant (n = 21 trained women) | A | abstract (enes-2026) |
| 124 | [Fragmented versus traditional resistance training: a randomized controlled trial on muscular …](https://www.sciencedirect.com/science/article/pii/S1728869X26000821) | Fragmented vs traditional RT | RCT | B | title |
| 305 | [Before Changing an Exercise Prescription: A Delivery-First Approach to Apparent Nonresponse](https://www.mdpi.com/2411-5142/11/4/474) | Delivery-first approach to apparent non-response | Commentary | B | title |
| 465 | [One Step Further in Resistance Training Prescription: Do Recent Updates Require …](https://www.ovid.com/jnls/acsm-msse/abstract/10.1249/mss.0000000000004058~one-step-further-in-resistance-training-prescription-do?redirectionsource=fulltextview) | Do recent updates require reconsidering RT prescription? | Narrative review | B | title |
| 496 | [Resistance Training for Hypertrophy in Trained Populations: A Narrative Review and …](https://pubmed.ncbi.nlm.nih.gov/43081354/) | Hypertrophy in trained populations: fatigue-management framework (2020-2026) | Narrative review | B | title |
| 519 | [Tapering and Peaking in the Weight Lifting Sports: A Systematic Review of Athletes’ …](https://link.springer.com/article/10.1007/s40279-026-02500-w) | Tapering and peaking in weightlifting sports (self-reported) | SR | B | title |

### Strength: exercise selection, technique, warm-up (added area) (13)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 70 | [Does an Acute Squat-Velocity Decrement Induced by Brief Pre-Training Static Stretching …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1999479/abstract) | Pre-training static stretching and long-term strength | RCT | A | title |
| 411 | [Freedom of Choice? Effects of Self-Selected Rest Intervals on Muscular Adaptations](https://www.thieme-connect.com/products/ejournals/abstract/10.1055/a-2999-0052) | Self-selected vs fixed rest intervals: muscular adaptations | RCT (n = 40 trained) | A | abstract (mohan-2026) |
| 454 | [Moderate Intensity Resistance Training With Partial Range-of-Motion at Long Muscle Lengths …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005561~moderate-intensity-resistance-training-with-partial?redirectionsource=fulltextview) | Long-length partial ROM at moderate intensity vs high-intensity full RT | RCT, 4 arms (n = 45) | A | abstract (mcmahon-2026) |
| 5 | [Acute effects of four stretching modalities on range of motion, agility, and power](https://www.jhse.es/index.php/jhse/article/view/acute-stretching-rom-agility-power) | Four stretching modalities: ROM, agility, power | Acute crossover (likely) | B | title |
| 6 | [Acute Effects of Interset Proprioceptive Neuromuscular Facilitation Stretching on Repetition …](https://journals.humankinetics.com/view/journals/ijspp/aop/article-10.1123-ijspp.2025-0684/article-10.1123-ijspp.2025-0684.xml) | Inter-set PNF stretching and rep performance | Acute crossover (likely) | B | title |
| 31 | [Beyond Exercise Labels: A Critical Review of Constraint- and Phase-Dependent Biomechanics in …](https://www.mdpi.com/2075-4663/14/11/471) | Squat and deadlift variation biomechanics | Narrative review | B | title |
| 85 | [Effects of cluster-set vs. traditional resistance exercise with equated total rest on muscular …](https://link.springer.com/article/10.1007/s11332-026-01944-x) | Cluster vs traditional sets with equated rest | Crossover | B | title |
| 120 | [Exercise-specific preferential hypertrophy of individual elbow flexor muscles after incline …](https://www.tandfonline.com/doi/full/10.1080/02640414.2026.2741751) | Incline vs preacher curl regional hypertrophy | RCT (within-participant) | B | title |
| 206 | [Regional Hypertrophy of the Gluteal Muscles Is Task-Specific: Differential Responses to 10 …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005701~regional-hypertrophy-of-the-gluteal-muscles-is-task-specific?redirectionsource=fulltextview) | Gluteal regional hypertrophy: hip extension vs abduction | RCT | B | title |
| 223 | [Static Stretching and Human Movement: An Integrative Narrative Review of Tissue Mechanics, …](https://www.mdpi.com/2411-5142/11/4/436) | Static stretching and movement | Narrative review | B | title |
| 350 | [Dumbbell Bench Press and Dumbbell Fly Elicit Similar Pectoralis Major Muscle Hypertrophy in …](https://pubmed.ncbi.nlm.nih.gov/43044059/) | Dumbbell bench vs fly: pec hypertrophy | RCT | B | title |
| 537 | [Unlocking Greater Load Potential: How Cluster Sets Enable Higher External Loads](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005579~unlocking-greater-load-potential-how-cluster-sets-enable?redirectionsource=fulltextview) | Cluster sets enable higher loads | Review/unclear | B | title |
| 94 | [Effects of grip width and angle on sEMG, joint kinematics and moments during pull-ups](https://www.tandfonline.com/doi/full/10.1080/14763141.2026.2743113) | Pull-up grip width/angle EMG and kinematics (climbing context: pulling technique) | Acute experiment | B | title |

### Circadian / sleep (8)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 98 | [Effects of morning versus afternoon-evening exercise on body weight and body composition in …](https://www.sciencedirect.com/science/article/pii/S1440244026006389) | Morning vs afternoon/evening exercise and body weight (overweight) | MA of 10 RCTs (n = 402) | A | abstract (xie-2026) |
| 158 | [Late-timed eating alters the diurnal pattern of fuel selection and lowers metabolic …](https://www.sciencedirect.com/science/article/abs/pii/S0261561426001986) | Late-timed eating: fuel selection, 24-h energy expenditure | Randomised crossover (n = 8 men) | A | abstract (hatamoto-2026) |
| 478 | [Presleep Nutrition and Objective Sleep Outcomes in Athletic, Trained, and Physically Active …](https://journals.humankinetics.com/view/journals/ijsnem/aop/article-10.1123-ijsnem.2026-0111/article-10.1123-ijsnem.2026-0111.xml) | Pre-sleep nutrition and objective sleep | MA of RCTs | A | title |
| 194 | [Post-Exercise Thermal Interventions and Nocturnal Sleep in Athletes: A Narrative Review of the …](https://link.springer.com/article/10.1007/s40279-026-02555-9) | Post-exercise thermal interventions and sleep | Narrative review | B | title |
| 221 | [Sleep-related complaints and mental health symptoms among gym users: associations with …](https://link.springer.com/article/10.1007/s11332-026-01953-w) | Sleep complaints, mental health and chronotype in gym users | Cross-sectional (survey) | B | title |
| 405 | [Exploratory observations of sleep during contest preparation in a natural bodybuilder: a case …](https://pubmed.ncbi.nlm.nih.gov/43094318/) | Sleep during contest prep, natural bodybuilder | Case study | B | title |
| 481 | [Psychological responses to acute physical exercise in sleep-deprived healthy individuals: a …](https://link.springer.com/article/10.1007/s11332-026-02019-7) | Psychological responses to exercise when sleep-deprived | MA | B | title |
| 535 | [Understanding the Complexity of Athlete Sleep: A Systems Approach to Modelling the Athlete …](https://link.springer.com/article/10.1007/s40279-026-02568-4) | Systems model of athlete sleep environment | Narrative review/model | B | title |

### Caffeine (8)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 282 | [Acute Caffeine and Subsequent Sleep or Post-Exercise Recovery in Adults: A Systematic Review …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1960273/abstract) | Acute caffeine and subsequent sleep or recovery | SR of 10 randomised crossover trials | A | abstract (al-sowayan-2026) |
| 38 | [Caffeine as a Context-Dependent Metabolic, Perceptual, and Recovery Modulator in Exercise: …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1932524/abstract) | Caffeine as context-dependent modulator in exercise | Narrative review | B | title |
| 79 | [Effects of Acute Caffeine Supplementation on Isokinetic Strength and Fatigue in …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005702~effects-of-acute-caffeine-supplementation-on-isokinetic?redirectionsource=fulltextview) | Caffeine and isokinetic strength, trained vs untrained | Crossover | B | title |
| 84 | [Effects of Caffeine–Taurine Co-Supplementation on Exercise Performance: A Systematic Review …](https://www.mdpi.com/2072-6643/18/20/3434) | Caffeine-taurine co-supplementation | MA | B | title |
| 140 | [Influence of Caffeine Consumption on Maximal Strength Performance in Resistance-Trained …](https://www.tandfonline.com/doi/full/10.1080/02701367.2026.2733283) | Caffeine and max strength across menstrual phases | Crossover | B | title |
| 192 | [Placebo effects of caffeine on sport performance: a systematic review and meta-analysis](https://pubmed.ncbi.nlm.nih.gov/42897966/) | Placebo effects of caffeine on performance | MA | B | title |
| 303 | [Associations of Artificially Sweetened and Sugar-Sweetened Carbonated Beverages and …](https://www.mdpi.com/2072-6643/18/23/3890) | Sweetened/high-caffeine drinks, sleep duration and mental health | Cross-sectional | B | title |
| 317 | [Caffeine consumption and its effects among athletes: a scoping review](https://link.springer.com/article/10.1007/s11332-026-02004-0) | Caffeine consumption among athletes | Scoping review | B | title |

### Recovery / HRV / monitoring (11)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 52 | [Conceptual Frameworks and Assessment of Readiness to Train in Endurance Exercise: A Systematic …](https://journals.humankinetics.com/view/journals/ijspp/aop/article-10.1123-ijspp.2025-0699/article-10.1123-ijspp.2025-0699.xml) | Readiness-to-train frameworks in endurance exercise | SR | A | title |
| 139 | [Individualized heart rate variability on a strength 6-week training program: A remote-coaching …](https://journals.sagepub.com/doi/full/10.1177/17479541261436950) | Individualised HRV-guided strength programme (remote coaching) | Trial (effectiveness) | A | title |
| 184 | [Optimizing the implementation of subjective measures in athlete monitoring: Psychological …](https://journals.sagepub.com/doi/full/10.1177/17479541261494925) | Subjective measures in athlete monitoring | Narrative review | A | title |
| 108 | [Efficacy of a Meta-Analysis-Recommended Immersion Protocol vs. Field-Practical Cold-Water …](https://pubmed.ncbi.nlm.nih.gov/42873185/) | Meta-analysis-based vs field cold-water immersion | Crossover | B | title |
| 114 | [Exercise and the autonomic nervous system: from acute responses to recovery and adaptation](https://www.e-jer.org/journal/view.php?number=2013601124) | Exercise and the autonomic nervous system | Narrative review | B | title |
| 260 | [Timing Matters: Assessing Fatigue During and After Resistance Training](https://pubmed.ncbi.nlm.nih.gov/42881562/) | Assessing fatigue during and after RT | Review/unclear | B | title |
| 270 | [Vibration foam rolling enhances ankle dorsiflexion and dynamic balance recovery following …](https://www.sciencedirect.com/science/article/abs/pii/S1360859226003451) | Vibration foam rolling after DOMS | RCT (split-body) | B | title |
| 301 | [Assessing Heart-Rate Display Reliability and Agreement Error Between Four Smartwatches and an …](https://pubmed.ncbi.nlm.nih.gov/43087994/) | Smartwatch HR display reliability after RE (4 watches vs ECG) | Validation | B | title |
| 368 | [Effects of contrast water therapy on fatigue recovery in athletes: systematic review and …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.2004923/full) | Contrast water therapy for recovery | MA (three-level) | B | title |
| 400 | [Evaluating Reliability and Validity of Heart Rate from the Garmin Instinct 2 During Deadlift …](https://pubmed.ncbi.nlm.nih.gov/43081371/) | Garmin Instinct 2 HR during deadlifts | Validation | B | title |
| 433 | [Internal Training Load, Exercise Exposure, Monotony, and Well-Being Across Eight Weeks of …](https://www.mdpi.com/2075-4663/14/11/495) | Training load, monotony and well-being in CrossFit prep | Case study | B | title |

### Injury / rehab / mobility (9)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 417 | [How Effective is Stretching for Injury Prevention? A Large-Scale Systematic Review with …](https://link.springer.com/article/10.1007/s40279-026-02559-5) | Stretching for injury prevention | SR + MA (15 studies, n = 9,002) | A | abstract (afonso-2026) |
| 3 | [A Systematic Review with Meta-analysis of the Association between Changes in Muscle Strength …](https://link.springer.com/article/10.1007/s40279-026-02473-w) | Strength change vs patellofemoral pain outcomes | MA | B | title |
| 67 | [Do Strength and Tendon Stiffness Adapt in Parallel? A Systematic Review and Multilevel …](https://pubmed.ncbi.nlm.nih.gov/42924672/) | Strength and tendon stiffness adaptation | MA (multilevel) | B | title |
| 111 | [Evaluating treatment efficacy for Iliotibial Band Syndrome: A comparison of combined foam …](https://pubmed.ncbi.nlm.nih.gov/42945197/) | ITBS: foam rolling + stretching + strengthening vs strengthening | RCT | B | title |
| 188 | [Periodized Resistance Training Versus Aerobic Training in Managing Nonspecific Chronic Low …](https://pubmed.ncbi.nlm.nih.gov/42908089/) | Periodised RT vs aerobic training for chronic low-back pain | RCT | B | title |
| 263 | [Training Status and Valsalva Maneuver Effects on Cerebrovascular Regulation during Acute …](https://www.ovid.com/jnls/acsm-msse/abstract/10.1249/mss.0000000000004163~training-status-and-valsalva-maneuver-effects-on?redirectionsource=fulltextview) | Training status, Valsalva and cerebrovascular regulation | Acute experiment | B | title |
| 412 | [From Evidence to Application: An Operational Extension of Existing Sports Injury Frameworks …](https://link.springer.com/article/10.1007/s40279-026-02496-3) | Operational sports-injury framework for practitioners | Narrative review | B | title |
| 522 | [Tendon morphological and mechanical responses to eccentric and heavy-slow resistance training …](https://pubmed.ncbi.nlm.nih.gov/43108098/) | Tendon responses to eccentric and heavy-slow RT in tendinopathy | Scoping review | B | title |
| 507 | [Shoulder-Focused Exercise for External-Rotator Capacity and Rotator-Cuff Strength Balance in …](https://pubmed.ncbi.nlm.nih.gov/43091336/) | Shoulder external-rotator exercise in overhead athletes (climbing context: shoulder) | MA | B | title |

### Cardio / VO2max / concurrent (3)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 101 | [Effects of Prolonged Combined Aerobic and Strength Training on Movement Velocities During a …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005595~effects-of-prolonged-combined-aerobic-and-strength-training?redirectionsource=fulltextview) | Concurrent training: same vs separate muscle groups | Trial | B | title |
| 161 | [Lower-Body Strength and Hypertrophy Adaptations in Response to Concurrent Training in Trained …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005698~lower-body-strength-and-hypertrophy-adaptations-in-response?redirectionsource=fulltextview) | Concurrent training: lower-body strength/hypertrophy, trained males | Trial | B | title |
| 439 | [Lean Body Mass Accounts for the Sex Dimorphism of the Circulatory System and Aerobic Exercise …](https://link.springer.com/article/10.1007/s40279-026-02552-y) | Lean mass explains sex differences in aerobic capacity | Cross-sectional | B | title |

### Psychology / adherence (7)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 30 | [Better at what cost? The contrasting effect of norm feedback on exercise behaviours and body …](https://www.sciencedirect.com/science/article/pii/S1469029226002104) | Norm feedback: exercise behaviour vs body image | Experiment (likely RCT) | A | title |
| 491 | [Regulatory Differentiation in Postexercise Reflection: Effects of Journaling Style on …](https://journals.humankinetics.com/view/journals/jsep/aop/article-10.1123-jsep.2026-0032/article-10.1123-jsep.2026-0032.xml) | Post-exercise journaling style and adherence | RCT/experiment | A | title |
| 116 | [Exercise Reinforcement: The Motivation to be Physically Active](https://www.ovid.com/jnls/acsm-essr/abstract/10.1249/jes.0000000000000394~exercise-reinforcement-the-motivation-to-be-physically?redirectionsource=fulltextview) | Exercise reinforcement and motivation | Narrative review | B | title |
| 244 | [The effects of resistance exercise snacks via a mobile health app on musculoskeletal strength …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1926054/full) | RT exercise snacks via mobile app, sedentary women | RCT | B | title |
| 299 | [Artificial Intelligence in Exercise Prediction, Monitoring, and Personalization: A Systematic …](https://pubmed.ncbi.nlm.nih.gov/43081365/) | AI in exercise prediction, monitoring, personalisation | SR | B | title |
| 453 | [Mental Fatigue Impairs Training Performance in Resistance-Trained Males and Females: A …](https://journals.humankinetics.com/view/journals/ijspp/aop/article-10.1123-ijspp.2025-0638/article-10.1123-ijspp.2025-0638.xml) | Mental fatigue and velocity in resistance training | Crossover | B | title |
| 479 | [Prevalence of Risk for Exercise Dependence: An Updated Systematic Review with Meta-Analysis](https://link.springer.com/article/10.1007/s40279-026-02588-0) | Prevalence of exercise-dependence risk | MA | B | title |

### Methods and meta-science (added area) (10)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 60 | [Degrees of certainty: beyond threshold thinking in sport and exercise science](https://bjsm.bmj.com/content/early/2026/10/13/bjsports-2026-112159) | Degrees of certainty beyond threshold thinking | Commentary | B | title |
| 77 | [Effect Size Calculation Procedures in Exercise Intervention Meta-Analyses: A Scoping Review](https://link.springer.com/article/10.1007/s40279-026-02549-7) | Effect-size calculation in exercise MAs | Scoping review | B | title |
| 252 | [The Strength Training Research Paradox: Are We Studying the Right People?](https://www.mdpi.com/2075-4663/14/10/440) | Strength research paradox: are we studying the right people? | Commentary/review | B | title |
| 261 | [Towards Reflexivity: Observing the Estimation of Replicability of Sports and Exercise Science …](https://link.springer.com/article/10.1007/s40279-026-02551-z) | Estimating replicability of sport science research | Meta-research | B | title |
| 266 | [Ultrasound Muscle Thickness Is a Poor Index of Criterion Magnetic Resonance Imaging Measures …](https://www.ovid.com/jnls/acsm-msse/fulltext/10.1249/mss.0000000000004078~ultrasound-muscle-thickness-is-a-poor-index-of-criterion) | Ultrasound thickness vs MRI for RT-induced growth | Validation | B | title |
| 272 | [We need article reporting standards for quantitative research in sport and exercise science: …](https://link.springer.com/article/10.1007/s00421-026-06435-y) | Reporting standards for quantitative sport science | Narrative review | B | title |
| 274 | [Where are the female participants in resistance training and muscle hypertrophy research? A …](https://pubmed.ncbi.nlm.nih.gov/42879811/) | Female representation in hypertrophy research | Review (meta-research) | B | title |
| 406 | [Expression of concern: Front vs Back and Barbell vs Machine Overhead Press: An …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.2072897/abstract) | Expression of concern: overhead press EMG study | Editorial notice | B | title |
| 477 | [Preparing OpenPowerlifting competition records for scientific analysis: a transparent and …](https://pubmed.ncbi.nlm.nih.gov/43115470/) | Preparing OpenPowerlifting records for analysis | Methods | B | title |
| 487 | [Real Change or Assay Noise? A Critical Review of Molecular and Cellular Outcome Measures in …](https://pubmed.ncbi.nlm.nih.gov/43081612/) | Real change or assay noise in molecular outcomes | Critical review | B | title |

### Supplements: log only, no recommendations (D16) (2)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 333 | [Creatine Supplementation Across Health and Performance Outcomes: An Umbrella Review of …](https://pubmed.ncbi.nlm.nih.gov/43092893/) | Creatine across health and performance outcomes | Umbrella review (45 SRs) | A | abstract (almeida-2026) |
| 331 | [Creatine Beyond Muscle: Pleiotropic Effects with and Without Exercise-A Critical Narrative …](https://pubmed.ncbi.nlm.nih.gov/43092857/) | Creatine beyond muscle | Critical narrative review | B | title |
