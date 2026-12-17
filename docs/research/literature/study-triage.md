# Study triage: Stronger by Science studies archive (2026 lists)

Scope: every study link in the owner's list taken from the Stronger by
Science (SBS) studies archive (two 2026 lists, 541 study links, 497 unique
studies), classified from its title by topic, likely design, app area and
relevance to the app. 21 of the 38 priority-A studies were checked against
their abstracts (PubMed, or Crossref where PubMed had no record yet); all
other rows are **title only, not verified**. This file is a reading list,
not an evidence register: nothing here changes a rule until it is entered
in `docs/evidence/<area>.md` under the evidence policy
(`docs/evidence/README.md`, D26).

Date: 2026-12-17. Sources: owner's link list (SBS archive), PubMed
E-utilities (eutils.ncbi.nlm.nih.gov), Crossref (api.crossref.org).

## How to read this file

- **Relevance**: A = could change or confirm a rule, constant or register
  entry in the app; B = useful context (background, UI copy, 1.1+
  planning, method caveats); C = not relevant to the app (other
  populations, sport-specific performance, mechanisms, out of scope).
- **Design** is read from the title for unverified rows. Many titles do not
  state a design ("Unclear"). A design label is not an evidence level:
  the level is set per use in the register, after reading at least the
  abstract (README).
- **Out of scope** follows the spec: supplements (D16; logged here for
  completeness, never turned into recommendations, creatine being the one
  existing evidence-tag exception), GLP-1 and other drugs, clinical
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

The source holds two lists: an unlabelled list of 277 study links and a list headed "November 2026 studies" with 264 study links, followed by 2 image-search links for app UIs (ignored). 44 study links are duplicates (the November list repeats many titles of the first list, and a few titles appear twice with different dash characters), leaving **497 unique studies**. Numbers (#) below are positions in the combined source list, 1–541. Relevance: **A = 38**, B = 102, C = 357.

| App area | Studies | A | B | C |
| --- | ---: | ---: | ---: | ---: |
| Energy | 9 | 7 | 2 | 0 |
| Nutrition / food | 33 | 5 | 16 | 12 |
| Body composition | 16 | 1 | 8 | 7 |
| Strength: volume and load | 3 | 1 | 2 | 0 |
| Strength: effort / RIR / set termination | 13 | 4 | 8 | 1 |
| Strength: 1RM, reps-to-failure, VBT | 13 | 3 | 5 | 5 |
| Progression and programming | 11 | 3 | 5 | 3 |
| Strength: exercise selection, technique, warm-up (added area) | 51 | 3 | 9 | 39 |
| Circadian / sleep | 9 | 3 | 5 | 1 |
| Caffeine | 16 | 1 | 7 | 8 |
| Recovery / HRV / monitoring | 20 | 3 | 8 | 9 |
| Injury / rehab / mobility | 19 | 1 | 7 | 11 |
| Cardio / VO2max / concurrent | 12 | 0 | 3 | 9 |
| Psychology / adherence | 30 | 2 | 5 | 23 |
| Methods and meta-science (added area) | 13 | 0 | 10 | 3 |
| Out of scope: supplements (D16) | 38 | 1 | 1 | 36 |
| Out of scope: GLP-1 and weight-loss drugs | 9 | 0 | 0 | 9 |
| Out of scope: ageing / older adults | 31 | 0 | 0 | 31 |
| Out of scope: children and adolescents | 6 | 0 | 0 | 6 |
| Out of scope: clinical populations | 20 | 0 | 0 | 20 |
| Out of scope: menstrual cycle / contraception (cycle module, spec) | 13 | 0 | 1 | 12 |
| Out of scope: other drugs and substances | 5 | 0 | 0 | 5 |
| Out of scope: sport-specific performance (jump, sprint, PAPE, athletes) | 50 | 0 | 0 | 50 |
| Out of scope: mechanistic, animal, other | 57 | 0 | 0 | 57 |
| **Total** | **497** | **38** | **102** | **357** |

In scope for the app's pillars: 268 studies; out of scope: 229.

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

### Nutrition / food (33)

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
| 75 | [Effect of diet macronutrient content on the cardiometabolic response to weight loss: A …](https://www.cell.com/cell-metabolism/fulltext/S1550-4131(26) | Diet macronutrients and cardiometabolic response to weight loss | RCT | B | title |
| 117 | [Exercise-Induced Dehydration Limits the Effectiveness of Post-Exercise Whey Protein …](https://www.mdpi.com/2072-6643/18/19/3267) | Dehydration and post-exercise whey | RCT (likely crossover) | B | title |
| 147 | [Interpreting intermittent fasting physiology in the context of behaviour](https://www.cambridge.org/core/journals/proceedings-of-the-nutrition-society/article/interpreting-intermittent-fasting-physiology-in-the-context-of-behaviour/8CFFF5384791D0C18A7E6A20F264D2F3) | Interpreting intermittent fasting physiology via behaviour | Narrative review | B | title |
| 217 | [Satiety responsiveness following dietary exposure to ultra-processed foods differing in …](https://link.springer.com/article/10.1007/s00394-026-04111-7) | Ultra-processed food texture, eating rate and satiety | Crossover RCT (secondary) | B | title |
| 258 | [Time-restricted eating with energy restriction modestly improves fat mass loss in severe …](https://www.cambridge.org/core/journals/british-journal-of-nutrition/article/abs/timerestricted-eating-with-energy-restriction-modestly-improves-fat-mass-loss-in-severe-obesity-the-macro-randomised-clinical-trial/0C5728776382884635D9867CA1D20DEA) | Time-restricted eating + energy restriction in severe obesity (MACRO) | RCT | B | title |
| 307 | [Beyond hunger and satiety: a review of motivation to eat and implications for weight management](https://www.cambridge.org/core/journals/proceedings-of-the-nutrition-society/article/beyond-hunger-and-satiety-a-review-of-motivation-to-eat-and-implications-for-weight-management/564791CB771A6D7764609B13E8A466E3) | Motivation to eat beyond hunger and satiety | Narrative review | B | title |
| 366 | [Effects of carbohydrate ingestion during workload-matched resistance exercise: a randomised, …](https://pubmed.ncbi.nlm.nih.gov/43104578/) | Carbohydrate during workload-matched RE | Crossover pilot RCT | B | title |
| 427 | [Independent and combined effects of time-restricted eating and moderate walking on …](https://www.sciencedirect.com/science/article/abs/pii/S0765159726001176) | Time-restricted eating + walking, 24 weeks | Trial (RCT likely) | B | title |
| 464 | [On the interpretation of diet-specific metabolic effects following weight loss](https://www.cell.com/cell-metabolism/abstract/S1550-4131(26) | Interpreting diet-specific metabolic effects after weight loss | Commentary | B | title |
| 466 | [Optimal Nutrition and Supplements for Human Performance](https://www.mdpi.com/2072-6643/18/23/3915) | Optimal nutrition and supplements for performance | Narrative review | B | title |
| 528 | [The Influence of Protein on Beverage Hydration Efficacy: A Systematic Review and Meta-analysis](https://link.springer.com/article/10.1007/s40279-026-02577-3) | Protein and beverage hydration efficacy | MA | B | title |
| 102 | [Effects of Protein Intake on Gut Microbiota in Physically Active Individuals: A Systematic …](https://academic.oup.com/nutritionreviews/advance-article-abstract/doi/10.1093/nutrit/nuag156/8943767?redirectedFrom=fulltext) | Protein intake and gut microbiota, active people | MA | C | title |
| 121 | [Exogenous Carbohydrate Metabolism Under Energy Deficit and Environmental Stress](https://www.ovid.com/jnls/acsm-essr/abstract/10.1249/jes.0000000000000397~exogenous-carbohydrate-metabolism-under-energy-deficit-and?redirectionsource=fulltextview) | Exogenous carbohydrate under deficit and stress | Narrative review | C | title |
| 136 | [Impact of dietary protein intake on gut microbiota: a narrative review of biological effects …](https://www.cambridge.org/core/journals/british-journal-of-nutrition/article/abs/impact-of-dietary-protein-intake-on-gut-microbiota-a-narrative-review-of-biological-effects-and-clinical-relevance/F060D52B5F07259FE301CF6048714AFC) | Dietary protein and gut microbiota | Narrative review | C | title |
| 340 | [Differential effects of pea protein isolate, pea protein concentrate, and whey protein isolate …](https://link.springer.com/article/10.1007/s00394-026-04143-z) | Pea vs whey protein: gut microbiota and metabolic markers | RCT | C | title |
| 344 | [Divergent Glycemic and Appetite-Regulating Hormone Responses Do Not Translate to Differences …](https://journals.humankinetics.com/view/journals/ijsnem/aop/article-10.1123-ijsnem.2026-0103/article-10.1123-ijsnem.2026-0103.xml) | Glycaemic/appetite hormones vs appetite after exercise | Crossover | C | title |
| 354 | [Effect of Fermented Food Consumption on the Gut Microbiota and Intestinal Health Markers in …](https://academic.oup.com/nutritionreviews/advance-article-abstract/doi/10.1093/nutrit/nuag172/9136669?redirectedFrom=fulltext) | Fermented foods and gut health in women | SR of RCTs | C | title |
| 414 | [Glucose and insulin responses to monk fruit-based sweetener formulations and their effects on …](https://link.springer.com/article/10.1007/s00394-026-04142-0) | Monk-fruit sweetener: glucose, appetite, intake | RCT (crossover) | C | title |
| 440 | [Liking, wanting and the limits of satiety: unravelling food reward mechanisms in human …](https://www.cambridge.org/core/journals/proceedings-of-the-nutrition-society/article/liking-wanting-and-the-limits-of-satiety-unravelling-food-reward-mechanisms-in-human-nutrition/F049F987165A34C9483E62A18BB95D57) | Liking, wanting and satiety limits | Narrative review | C | title |
| 474 | [Postprandial response prediction after high-carbohydrate and high-fat standardised meals using …](https://www.nature.com/articles/s41430-026-01851-x) | Predicting postprandial responses with scores | Modelling/cohort | C | title |
| 492 | [Repeated sugar exposure reshapes cue-potentiated motivation without a detectable change in …](https://www.cell.com/cell-metabolism/fulltext/S1550-4131(26) | Repeated sugar exposure and cue-potentiated motivation | Experiment | C | title |
| 504 | [Sex Differences in Dietary Protein Sources, Preferences, and Body Composition: A …](https://www.mdpi.com/2072-6643/18/23/4008) | Sex differences in protein sources and body composition | Cross-sectional | C | title |
| 539 | [Weight loss during intermittent fasting, not Mediterranean diet quality alone, is associated …](https://www.cell.com/cell-metabolism/fulltext/S1550-4131(26) | Intermittent fasting vs Mediterranean diet: inflammation | RCT | C | title |

### Body composition (16)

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
| 12 | [Adipocyte Lipolysis is a Determinant of Skeletal Muscle Size During Fasting and Feeding](https://journals.physiology.org/doi/abs/10.1152/ajpendo.00262.2026) | Adipocyte lipolysis and muscle size in fasting/feeding | Mechanistic | C | title |
| 22 | [Anthropometric Profiling, Somatotype Differentiation, and Methodological Discrepancies in Body …](https://www.mdpi.com/2411-5142/11/4/435) | Body-fat equations across combat sports | Cross-sectional | C | title |
| 64 | [Different body components associate differently with diet quality and physical activity in men …](https://peerj.com/articles/21821/) | Body components vs diet quality and activity | Cross-sectional | C | title |
| 295 | [Agreement Between Segmental Bioelectrical Impedance Analysis and Dual-Energy X-Ray …](https://pubmed.ncbi.nlm.nih.gov/43081351/) | Segmental BIA vs DXA for limb lean-mass asymmetry | Validation | C | title |
| 312 | [Body Composition Changes over a 7-Month Period in Midlife Women Participating in a …](https://www.mdpi.com/2411-5142/11/4/481) | Body composition change in midlife women: assessment methods | Cohort | C | title |
| 325 | [Comparative Effects of Resistance Training and High-Intensity Interval Training on Body …](https://pubmed.ncbi.nlm.nih.gov/43055231/) | RT vs HIIT for body composition in overweight adults | SR/MA (likely) | C | title |
| 327 | [Comparing Dual-Energy X-Ray Absorptiometry with Anthropometry to Determine the Lean …](https://www.thieme-connect.com/products/ejournals/abstract/10.1055/a-2986-8752) | DXA vs anthropometry for lean mass-to-bone ratio | Validation | C | title |

### Strength: volume and load (3)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 128 | [Heavy or light: is muscle fiber growth load-specific? A systematic review and meta-regression](https://pubmed.ncbi.nlm.nih.gov/42903128/) | Heavy vs light loads: muscle-fibre growth | SR + meta-regression (8 studies) | A | abstract (varovic-2026) |
| 41 | [Can Resistance Training-Induced Skeletal Muscle Growth Improve Local Muscular Endurance?](https://link.springer.com/article/10.1007/s40279-026-02539-9) | Does hypertrophy improve local muscular endurance? | Unclear (trial or review) | B | title |
| 42 | [Changes in Strength and Muscle Thickness in Physically Active Males and Females in Response to …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005640~changes-in-strength-and-muscle-thickness-in-physically?redirectionsource=fulltextview) | Absolute vs relative strength and thickness change, men vs women | Secondary analysis | B | title |

### Strength: effort / RIR / set termination (13)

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
| 415 | [Gotta Go Fast: Intended Concentric Effort Produces Divergent Myoelectric Spectral Profiles …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005722~gotta-go-fast-intended-concentric-effort-produces-divergent?redirectionsource=fulltextview) | Intended concentric effort and myoelectric profiles | Experiment | C | title |

### Strength: 1RM, reps-to-failure, VBT (13)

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
| 48 | [Comparison Between Concentric-Only and Eccentric-Concentric Load-Velocity Relationships and …](https://pubmed.ncbi.nlm.nih.gov/42945128/) | Concentric-only vs eccentric-concentric load-velocity profiles | Validation | C | title |
| 209 | [Reliability of a functional electromechanical dynamometer for a bilateral standing press …](https://pubmed.ncbi.nlm.nih.gov/42894704/) | Electromechanical dynamometer reliability (standing press) | Reliability | C | title |
| 399 | [Evaluating Lifting Velocity for Predicting One-Repetition Maximum in the Clean and Jerk](https://ojs.srce.hr/kinesiology/article/view/39655) | Lifting velocity to predict 1RM in clean and jerk | Validation | C | title |
| 437 | [Isometric Floor Press: A Valid, Reliable, and Practical Field-Based Assessment of Upper-Body …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005585~isometric-floor-press-a-valid-reliable-and-practical?redirectionsource=fulltextview) | Isometric floor press as field strength test | Validation | C | title |
| 536 | [Unilateral Versus Bilateral Squat Velocity-Based Training in Recreationally Trained Men: …](https://pubmed.ncbi.nlm.nih.gov/43078077/) | Unilateral vs bilateral VBT squat | RCT | C | title |

### Progression and programming (11)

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
| 68 | [Does a dedicated optimal power phase enhance performance outcomes in trained athletes? A …](https://pubmed.ncbi.nlm.nih.gov/42873348/) | Optimal power phase vs max-strength periodisation | Trial | C | title |
| 225 | [Structuring Variability in Functional Fitness: Implications for Training Prescription and …](https://journals.humankinetics.com/view/journals/ijspp/aop/article-10.1123-ijspp.2026-0215/article-10.1123-ijspp.2026-0215.xml) | Structuring variability in functional fitness | Narrative review | C | title |
| 416 | [High-Intensity Functional Training and Health-Related Outcomes in Women: A Systematic Review](https://www.mdpi.com/2411-5142/11/4/496) | High-intensity functional training in women | SR | C | title |

### Strength: exercise selection, technique, warm-up (added area) (51)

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
| 16 | [An exploratory survey of the application of accentuated eccentric loading in resistance …](https://journals.sagepub.com/doi/full/10.1177/17479541261434081) | Accentuated eccentric loading practice | Survey | C | title |
| 21 | [Angle-torque relationship and muscular activity patterns during concentric contractions with a …](https://pubmed.ncbi.nlm.nih.gov/42870857/) | Variable cam: angle-torque and muscle activity | Acute experiment | C | title |
| 34 | [Beyond the pump: a narrative review of the acute molecular, metabolic, and neuropsychological …](https://peerj.com/articles/21827/) | Acute molecular/metabolic responses to a RE bout | Narrative review | C | title |
| 49 | [Comparison Between Eccentric-Concentric and Eccentric-Only Dumbbell Arm Curl Exercise Training …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005685~comparison-between-eccentric-concentric-and-eccentric-only?redirectionsource=fulltextview) | Eccentric-only vs eccentric-concentric curl training | Trial | C | title |
| 50 | [Comparison of lower limb muscle activities during eccentric lunge walking in three different …](https://link.springer.com/article/10.1007/s00421-026-06449-6) | Lunge EMG at three step lengths | Acute experiment | C | title |
| 51 | [Comparison of pectoralis major and serratus anterior activity during scapular protraction with …](https://journals.sagepub.com/doi/abs/10.1177/09593020261486221) | Pec/serratus activity with reciprocal inhibition | Acute experiment | C | title |
| 53 | [Control of Posture During Lifting: Effects of Weight Knowledge and Load Position Asymmetry](https://journals.humankinetics.com/view/journals/mcj/30/4/article-p312.xml) | Posture during lifting: load knowledge and asymmetry | Acute experiment | C | title |
| 54 | [Core Muscle Activation and Perceived Exertion Across Side Plank and Copenhagen Plank Variations](https://pubmed.ncbi.nlm.nih.gov/42895560/) | Core activation in side/Copenhagen planks | Acute experiment | C | title |
| 63 | [Differences in knee axis behaviour and muscle activity between open- and closed-chain knee …](https://pubmed.ncbi.nlm.nih.gov/42887374/) | Open vs closed-chain knee exercise mechanics | Acute experiment | C | title |
| 82 | [Effects of Attachment Type on Phase-Specific Surface Electromyographic Amplitude During The …](https://www.jssm.org/jssm-25-934.xml-Fulltext) | Lat-pulldown attachment and EMG | Crossover | C | title |
| 91 | [Effects of Elbow Angle and Forearm Rotation on Elbow Flexion Torque and Elbow-Flexor Surface …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1741384/abstract) | Elbow angle/forearm rotation and flexor EMG | Acute experiment | C | title |
| 92 | [Effects of fatigue on lumbar biomechanics and muscle activation across different lifting …](https://pubmed.ncbi.nlm.nih.gov/42871125/) | Lumbar mechanics under fatigue (OpenSim) | Modelling | C | title |
| 94 | [Effects of grip width and angle on sEMG, joint kinematics and moments during pull-ups](https://www.tandfonline.com/doi/full/10.1080/14763141.2026.2743113) | Pull-up grip width/angle EMG and kinematics | Acute experiment | C | title |
| 106 | [Effects of Unilateral Leg Training Using Elastic and Inelastic Barbells on Dynamic Balance and …](https://pubmed.ncbi.nlm.nih.gov/42931587/) | Elastic vs inelastic barbell unilateral training | RCT | C | title |
| 113 | [Execution Velocity as a Task Constraint Modulates Motor Variability and Movement Complexity in …](https://pubmed.ncbi.nlm.nih.gov/42884486/) | Execution velocity and motor variability | Acute experiment | C | title |
| 127 | [Heated Resistance Exercise Recommendations, Rewards, and Risks](https://www.ovid.com/jnls/nsca-scj/abstract/10.1519/ssc.0000000000001004~heated-resistance-exercise-recommendations-rewards-and-risks?redirectionsource=fulltextview) | Heated resistance exercise | Narrative review | C | title |
| 143 | [Inter-day ranking of biceps brachii sEMG amplitude during four arm curl exercises](https://www.sciencedirect.com/science/article/pii/S1050641126001173) | Inter-day ranking of biceps EMG in four curls | Reliability | C | title |
| 168 | [Morphological and Functional Adaptations of the Triceps Surae Complex to Eccentric …](https://www.jssm.org/jssm-25-960.xml-Fulltext) | Eccentric quasi-isometric vs eccentric training, triceps surae | Trial | C | title |
| 222 | [Squat Performance in Elite Powerlifters: Biomechanical Analyses of Maximal and Near Maximal …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005532~squat-performance-in-elite-powerlifters-biomechanical?redirectionsource=fulltextview) | Squat biomechanics at maximal vs near-max loads, elite powerlifters | Cross-sectional | C | title |
| 230 | [The Acute Effects of a Cycling Warm-Up With and Without Foam Rolling on Biceps Femoris …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005513~the-acute-effects-of-a-cycling-warm-up-with-and-without-foam?redirectionsource=fulltextview) | Cycling warm-up with/without foam rolling: hamstring stiffness | Crossover | C | title |
| 237 | [The Effects of Choice over External-Focus Instructional Cues on Countermovement Jump …](https://journals.sagepub.com/doi/full/10.1177/00315125261498286) | Choice over external-focus cues and jump | Exploratory experiment | C | title |
| 250 | [The preceding eccentric phase enhances mechanical output within the sticking region during the …](https://www.sciencedirect.com/science/article/pii/S1728869X26000663) | Eccentric phase and sticking region in the squat | Biomechanical experiment | C | title |
| 276 | [Whole-Repetition Quadriceps sEMG During Flywheel Squat and Leg Press: A Randomized Crossover …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1982568/abstract) | Quadriceps EMG in flywheel squat vs leg press | Crossover | C | title |
| 280 | [A Narrative Review of Sport Specific Focus of Attention Instructions on Athlete Sport Skill …](https://journals.sagepub.com/doi/full/10.1177/00315125261510276) | Focus-of-attention instructions in sport | Narrative review | C | title |
| 288 | [Acute Effects of Work-Matched Concentric versus Eccentric Resistance Exercise on Gastrocnemius …](https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2026.1978077/abstract) | Concentric vs eccentric RE: gastrocnemius architecture | Acute experiment | C | title |
| 294 | [Agreement between and test–retest reliability within Theia3D markerless and Vicon marker-based …](https://www.tandfonline.com/doi/full/10.1080/02640414.2026.2760586) | Markerless vs marker-based motion capture in squats | Validation | C | title |
| 298 | [Artificial intelligence and markerless motion capture in kinesiology: a systematic review](https://ojs.srce.hr/kinesiology/article/view/39368) | AI and markerless motion capture in kinesiology | SR | C | title |
| 310 | [Biomechanical, Anthropometric, Body Composition, Psychological, and Training-Related …](https://pubmed.ncbi.nlm.nih.gov/43050255/) | Correlates of deadlift strength | Cross-sectional | C | title |
| 319 | [Central and Peripheral Fatigue Following Free-Weight and Smith Machine Squat Training: …](https://journals.humankinetics.com/view/journals/ijspp/aop/article-10.1123-ijspp.2026-0301/article-10.1123-ijspp.2026-0301.xml) | Central/peripheral fatigue: free-weight vs Smith squat | Experiment | C | title |
| 329 | [Comparing Sumo and Conventional Deadlift Techniques in Competitive Powerlifters: Insights From …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005770~comparing-sumo-and-conventional-deadlift-techniques-in?redirectionsource=fulltextview) | Sumo vs conventional deadlift at IPF Worlds | Cross-sectional | C | title |
| 339 | [Differential Effects of Hip- and Knee-Based Stretches on Torque and Motor Unit Activity in the …](https://www.ovid.com/jnls/acsm-msse/abstract/10.1249/mss.0000000000004204~differential-effects-of-hip--and-knee-based-stretches-on?redirectionsource=fulltextview) | Hip- vs knee-based hamstring stretches: torque, motor units | Experiment | C | title |
| 364 | [Effects of bench press grip width on acute muscle swelling](https://journals.sagepub.com/doi/abs/10.1177/17479541261507612) | Bench grip width and acute muscle swelling | Crossover | C | title |
| 424 | [Impact of Lever Length and Added External Weight on Hip Adduction Torque During Isometric …](https://journals.humankinetics.com/view/journals/jsr/aop/article-10.1123-jsr.2026-0177/article-10.1123-jsr.2026-0177.xml) | Copenhagen adduction lever length and torque | Experiment | C | title |
| 426 | [Increasing Efficiency in Resistance Training? Exploring a Minimalistic Approach in …](https://link.springer.com/article/10.1007/s40279-026-02578-2) | Minimalist supramaximal AEL | Narrative review | C | title |
| 438 | [Knee Joint Contact Force and Muscle Contributions in Back vs. Front Squats Across Different …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005728~knee-joint-contact-force-and-muscle-contributions-in-back-vs?redirectionsource=fulltextview) | Knee contact force: back vs front squat | Modelling | C | title |
| 447 | [Lower-limb biomechanics during high-load back squats with device-restricted ankle dorsiflexion](https://pubmed.ncbi.nlm.nih.gov/43115299/) | Squat biomechanics with restricted ankle dorsiflexion | Experiment | C | title |
| 457 | [Muscle activity and thickness during abdominal hollowing and abdominal bracing: a scoping …](https://www.pagepressjournals.org/bam/article/view/16135) | Abdominal hollowing vs bracing | Scoping review | C | title |
| 461 | [Nordic hamstring exercise performance following coaching cues with external compared to …](https://journals.sagepub.com/doi/full/10.1177/17479541261512223) | External vs internal focus cues for Nordics | Crossover RCT | C | title |
| 533 | [Trapezius Muscle Activity During Bilateral Scapular Retraction With Shoulder External …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005631~trapezius-muscle-activity-during-bilateral-scapular?redirectionsource=fulltextview) | Trapezius activity in scapular retraction | Experiment | C | title |

### Circadian / sleep (9)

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
| 112 | [Evening high-intensity interval exercise attenuates the next-morning decline in flow-mediated …](https://link.springer.com/article/10.1007/s00421-026-06468-3) | Evening HIIT and next-morning vascular function | Crossover | C | title |

### Caffeine (16)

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
| 87 | [Effects of Combined Music and Caffeine on Psychophysiological Responses During Exercise: A …](https://pubmed.ncbi.nlm.nih.gov/42943012/) | Music plus caffeine during exercise | MA (exploratory) | C | title |
| 283 | [Acute effects of arabica and chicory coffee on exercise performance and post-exercise …](https://physoc.onlinelibrary.wiley.com/doi/10.14814/phy2.71200) | Arabica vs chicory coffee: performance and biomarkers | Crossover | C | title |
| 315 | [Caffeine and Experimental Pain Sensitivity in Humans—Systematic Review and Meta-Analysis](https://www.mdpi.com/2072-6643/18/22/3769) | Caffeine and experimental pain sensitivity | MA | C | title |
| 361 | [Effects of acute caffeine ingestion on sport-specific skills, physical performance, on-field …](https://pubmed.ncbi.nlm.nih.gov/43101109/) | Acute caffeine in team-sport athletes | SR (+MA likely) | C | title |
| 365 | [Effects of Caffeine Mouth Rinse on Cognitive Performance and Psychological Responses in …](https://www.mdpi.com/2072-6643/18/21/3695) | Caffeine mouth rinse and cognition | SR | C | title |
| 475 | [Pre-Exercise Protein and Caffeine Ingestion Has No Detectable Effect on Respiratory Exchange …](https://pubmed.ncbi.nlm.nih.gov/43081442/) | Pre-exercise protein + caffeine and RER (overweight females) | RCT | C | title |
| 525 | [The Effects of Caffeine on Eccentric Skeletal Muscle Function: An Integrated In Vitro and In …](https://www.mdpi.com/2072-6643/18/23/3921) | Caffeine and eccentric muscle function (in vitro + in vivo) | Experiment | C | title |
| 531 | [Thermal Responses During Sequential Carbohydrate Gel and Caffeine Intake Assessed by Infrared …](https://www.mdpi.com/2072-6643/18/22/3880) | Thermal responses to carb gel and caffeine | Experiment | C | title |

### Recovery / HRV / monitoring (20)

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
| 10 | [Acute Recovery Responses Following Nordic Hamstring and Razor Curl Exercises](https://link.springer.com/article/10.1007/s42978-026-00406-7) | Recovery after Nordic hamstring vs razor curl | Acute experiment | C | title |
| 11 | [Acute Systolic and Diastolic Blood Pressure Responses to Resistance Exercise Followed by …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005681~acute-systolic-and-diastolic-blood-pressure-responses-to?redirectionsource=fulltextview) | Blood pressure after RE with massage or compression (women) | Acute crossover (likely) | C | title |
| 142 | [Influence of Sex on the Recovery Response Following Isometric Exercise Performed at Long …](https://www.ovid.com/jnls/nsca-jscr/fulltext/10.1519/jsc.0000000000005521~influence-of-sex-on-the-recovery-response-following) | Sex and recovery after long-length isometrics | Experiment | C | title |
| 178 | [Neurophysiological and neuromuscular responses associated with the repeated bout effect …](https://link.springer.com/article/10.1007/s00421-026-06442-z) | Repeated-bout effect: neuro responses | MA | C | title |
| 205 | [Reduction in Force Complexity Following Eccentric Exercise That Elicits Exercise-Induced …](https://journals.humankinetics.com/view/journals/mcj/30/4/article-p328.xml) | Force complexity after damaging eccentric exercise | Experiment | C | title |
| 229 | [Temporal dynamics of the repeated bout effect on exercise-induced muscle damage: a systematic …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1815013/full) | Time course of the repeated-bout effect | MA (three-level) | C | title |
| 231 | [The Duration of the Repeated-Bout Effect After Eccentric Exercise](https://onlinelibrary.wiley.com/doi/10.1111/sms.70381) | Duration of the repeated-bout effect | Review/unclear | C | title |
| 293 | [Age-Specific Signatures of Exercise-Induced Muscle Damage and the Neuromodulatory Efficacy of …](https://www.ovid.com/jnls/acsm-msse/abstract/10.1249/mss.0000000000004109~age-specific-signatures-of-exercise-induced-muscle-damage?redirectionsource=fulltextview) | Age-specific muscle damage and foam rolling | Trial | C | title |
| 388 | [Effects of repeated isometric exercise on pain-related and physical recovery outcomes …](https://www.sciencedirect.com/science/article/abs/pii/S1440244026006456) | Repeated isometrics for DOMS recovery | RCT | C | title |

### Injury / rehab / mobility (19)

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
| 39 | [Can in-season Nordic hamstring exercise microdosing retain eccentric hamstring strength?](https://pubmed.ncbi.nlm.nih.gov/42887562/) | In-season Nordic hamstring microdosing | Trial | C | title |
| 155 | [Knee Flexion Angle at Peak Torque Changes Following Eccentric Hamstring Resistance Training in …](https://pubmed.ncbi.nlm.nih.gov/42876231/) | Eccentric hamstring training and angle of peak torque | SR | C | title |
| 166 | [Mechanisms Influencing Maximum Joint Range of Motion and Stiffness: A Narrative Review](https://link.springer.com/article/10.1007/s40279-026-02491-8) | Mechanisms of max ROM and stiffness | Narrative review | C | title |
| 174 | [Muscle amnesia: a hypothesized framework for motor-pattern accessibility in exercise …](https://pubmed.ncbi.nlm.nih.gov/42876583/) | "Muscle amnesia" framework for rehabilitation | Hypothesis paper | C | title |
| 180 | [NSAID use as a shared decision-making variable in musculoskeletal rehabilitation and strength …](https://pubmed.ncbi.nlm.nih.gov/42876664/) | NSAID use as shared decision in rehab/S&C | Commentary | C | title |
| 328 | [Comparing Knee Kinematics After Progressive Hip Abductor Resistance Training and Neuromuscular …](https://pubmed.ncbi.nlm.nih.gov/43101921/) | Hip-abductor RT vs neuromuscular exercise: knee kinematics | RCT | C | title |
| 358 | [Effectiveness of stretching techniques in piriformis syndrome management: a systematic review](https://www.pagepressjournals.org/bam/article/view/14765) | Stretching for piriformis syndrome | SR | C | title |
| 369 | [Effects of Core-Related Exercise Interventions on Chronic Non-Specific Low Back Pain: A …](https://www.mdpi.com/2075-4663/14/11/492) | Core exercise for chronic low-back pain | SR | C | title |
| 398 | [Emerging Physiotherapy and Rehabilitation Strategies for Patellofemoral Pain Syndrome: A …](https://pubmed.ncbi.nlm.nih.gov/43081195/) | Rehab strategies for patellofemoral pain | SR | C | title |
| 444 | [Low-load versus high-load cervical resistance training within a multimodal physiotherapy …](https://pubmed.ncbi.nlm.nih.gov/43110707/) | Low vs high-load neck RT in chronic neck pain | RCT | C | title |
| 507 | [Shoulder-Focused Exercise for External-Rotator Capacity and Rotator-Cuff Strength Balance in …](https://pubmed.ncbi.nlm.nih.gov/43091336/) | Shoulder external-rotator exercise in overhead athletes | MA | C | title |

### Cardio / VO2max / concurrent (12)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 101 | [Effects of Prolonged Combined Aerobic and Strength Training on Movement Velocities During a …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005595~effects-of-prolonged-combined-aerobic-and-strength-training?redirectionsource=fulltextview) | Concurrent training: same vs separate muscle groups | Trial | B | title |
| 161 | [Lower-Body Strength and Hypertrophy Adaptations in Response to Concurrent Training in Trained …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005698~lower-body-strength-and-hypertrophy-adaptations-in-response?redirectionsource=fulltextview) | Concurrent training: lower-body strength/hypertrophy, trained males | Trial | B | title |
| 439 | [Lean Body Mass Accounts for the Sex Dimorphism of the Circulatory System and Aerobic Exercise …](https://link.springer.com/article/10.1007/s40279-026-02552-y) | Lean mass explains sex differences in aerobic capacity | Cross-sectional | B | title |
| 4 | [Accelerating endogenous carbohydrate oxidation impairs durability of the moderate-to-heavy …](https://journals.physiology.org/doi/abs/10.1152/japplphysiol.90100.2026) | Carbohydrate oxidation and intensity-domain durability | Acute experiment | C | title |
| 73 | [Effect of a Whole-Body HIIT Session on Psychophysiological Responses, Muscle Damage, and …](https://www.mdpi.com/2075-4663/14/10/418) | Whole-body HIIT pilot: damage, oxidative stress | Pilot trial | C | title |
| 123 | [Feasibility and Effects of Exercise Snacks on Fitness and Body Composition in Women With …](https://pubmed.ncbi.nlm.nih.gov/42887881/) | Exercise snacks in women with overweight | RCT | C | title |
| 149 | [Investigation of muscle oxygen saturation response according to quadriceps muscle strength …](https://journals.sagepub.com/doi/abs/10.1177/09593020261480974) | Muscle oxygen saturation by quadriceps strength level | Cross-sectional | C | title |
| 172 | [Multivariate Analysis of the Relationships among Muscle Strength, Muscle Endurance, and Muscle …](https://www.ovid.com/jnls/ajpmr/abstract/10.1097/phm.0000000000003184~multivariate-analysis-of-the-relationships-among-muscle?redirectionsource=fulltextview) | Strength, endurance and muscle oxygenation (multivariate) | Cross-sectional | C | title |
| 175 | [Musculoskeletal Stretching and Arterial Stiffness: Systematic Review and Meta-analysis of …](https://link.springer.com/article/10.1007/s40279-026-02483-8) | Stretching and arterial stiffness | MA | C | title |
| 232 | [The effect of concurrent strength training on multi-discipline sports performance: A …](https://journals.sagepub.com/doi/full/10.1177/17479541261488006) | Concurrent strength training in multi-discipline sports | MA | C | title |
| 243 | [The effects of long-term concurrent training versus endurance training on body composition in …](https://www.sciencedirect.com/science/article/abs/pii/S0765159726001279) | Concurrent vs endurance training: body composition in young people | MA | C | title |
| 264 | [Training-Induced Adaptations in Skeletal Muscle Oxygenation in Athletes and Healthy …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005600~training-induced-adaptations-in-skeletal-muscle-oxygenation?redirectionsource=fulltextview) | Training adaptations in muscle oxygenation | Network MA | C | title |

### Psychology / adherence (30)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 30 | [Better at what cost? The contrasting effect of norm feedback on exercise behaviours and body …](https://www.sciencedirect.com/science/article/pii/S1469029226002104) | Norm feedback: exercise behaviour vs body image | Experiment (likely RCT) | A | title |
| 491 | [Regulatory Differentiation in Postexercise Reflection: Effects of Journaling Style on …](https://journals.humankinetics.com/view/journals/jsep/aop/article-10.1123-jsep.2026-0032/article-10.1123-jsep.2026-0032.xml) | Post-exercise journaling style and adherence | RCT/experiment | A | title |
| 116 | [Exercise Reinforcement: The Motivation to be Physically Active](https://www.ovid.com/jnls/acsm-essr/abstract/10.1249/jes.0000000000000394~exercise-reinforcement-the-motivation-to-be-physically?redirectionsource=fulltextview) | Exercise reinforcement and motivation | Narrative review | B | title |
| 244 | [The effects of resistance exercise snacks via a mobile health app on musculoskeletal strength …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1926054/full) | RT exercise snacks via mobile app, sedentary women | RCT | B | title |
| 299 | [Artificial Intelligence in Exercise Prediction, Monitoring, and Personalization: A Systematic …](https://pubmed.ncbi.nlm.nih.gov/43081365/) | AI in exercise prediction, monitoring, personalisation | SR | B | title |
| 453 | [Mental Fatigue Impairs Training Performance in Resistance-Trained Males and Females: A …](https://journals.humankinetics.com/view/journals/ijspp/aop/article-10.1123-ijspp.2025-0638/article-10.1123-ijspp.2025-0638.xml) | Mental fatigue and velocity in resistance training | Crossover | B | title |
| 479 | [Prevalence of Risk for Exercise Dependence: An Updated Systematic Review with Meta-Analysis](https://link.springer.com/article/10.1007/s40279-026-02588-0) | Prevalence of exercise-dependence risk | MA | B | title |
| 23 | [Anxieties Amplifier: The Effects of Anxiety on Pain Perception for Those With Delayed Onset …](https://www.ovid.com/jnls/nsca-scj/abstract/10.1519/ssc.0000000000000957~anxieties-amplifier-the-effects-of-anxiety-on-pain?redirectionsource=fulltextview) | Anxiety and pain perception with DOMS | Experiment | C | title |
| 27 | [Beliefs about emotions, emotion regulation, and mental health outcomes in athletes](https://www.sciencedirect.com/science/article/pii/S1469029226001639) | Beliefs about emotions and mental health in athletes | Cross-sectional | C | title |
| 37 | [Building exercise intention through nostalgia: The roles of intrinsic motivation and cognitive …](https://journals.sagepub.com/doi/abs/10.1177/17479541261432097) | Nostalgia and exercise intention | Experiment | C | title |
| 97 | [Effects of mental fatigue on lower-limb explosive power and anaerobic capacity: a systematic …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1916804/full) | Mental fatigue and explosive power | MA | C | title |
| 134 | [If Not All Paths Lead to Mental Fatigue, Perhaps Mental Fatigue Is Not the Destination](https://link.springer.com/article/10.1007/s40279-026-02548-8) | Mental fatigue as a construct | Commentary | C | title |
| 150 | [Is Better Diet Quality Linked to Better Competitive Functioning? An Integrative Multi-Analytic …](https://www.mdpi.com/2072-6643/18/20/3385) | Diet quality, sleep difficulty and vitality in students | Cross-sectional | C | title |
| 176 | [Navigating Nutrition Information in the Digital Era: How Tourism and Recreation Students …](https://www.mdpi.com/2072-6643/18/19/3165) | How students evaluate online dietary advice | Survey | C | title |
| 190 | [Physical inactivity is not laziness: from individual blame to structural determinants](https://bjsm.bmj.com/content/early/2026/10/12/bjsports-2026-112204) | Physical inactivity is not laziness | Commentary | C | title |
| 204 | [Reconceptualising Mental Fatigue via Perceptual Control: From Concept Label to Constitutive …](https://link.springer.com/article/10.1007/s40279-026-02544-y) | Mental fatigue via perceptual control theory | Theory paper | C | title |
| 246 | [The gift of the grind: Reframing extra exercise in sport as opportunity, not punishment](https://journals.sagepub.com/doi/abs/10.1177/17479541261490428) | Reframing extra exercise as opportunity | Commentary | C | title |
| 251 | [The social dimensions of health behavior framework in physical activity: a bibliometric review](https://www.tandfonline.com/doi/full/10.1080/1750984X.2026.2745794) | Social dimensions of PA behaviour | Bibliometric review | C | title |
| 269 | [Verbal Cue Use and Domains of Pre-Competitive Confidence in Competitive Weightlifters](https://www.mdpi.com/2075-4663/14/10/434) | Verbal cues and confidence in weightlifters | Survey | C | title |
| 273 | [When dietary patterns become identities: a new challenge for nutrition science](https://www.nature.com/articles/s41430-026-01837-9) | Dietary patterns as identities | Commentary | C | title |
| 279 | [A Hitchhiker’s Guide to Physical and Cognitive Effort](https://link.springer.com/article/10.1007/s40279-026-02510-8) | Physical and cognitive effort | Narrative review | C | title |
| 304 | [Athletic identity and eating disorder psychopathology: a systematic review and meta-analysis](https://www.tandfonline.com/doi/full/10.1080/1750984X.2026.2766856) | Athletic identity and eating-disorder psychopathology | MA | C | title |
| 348 | [Does Mental Fatigue Negatively Impact Physical Performance Fatiguability?](https://www.ovid.com/jnls/acsm-msse/abstract/10.1249/mss.0000000000004076~does-mental-fatigue-negatively-impact-physical-performance?redirectionsource=fulltextview) | Mental fatigue and physical fatigability | Review/unclear | C | title |
| 425 | [Impact of verbal encourager's sex on exercise performance during an incremental load test](https://pubmed.ncbi.nlm.nih.gov/43108055/) | Encourager's sex and incremental test performance | Crossover | C | title |
| 469 | [Physical Activity in Daily Life and Mental Health: Investigating Aerobic Intensity and …](https://pubmed.ncbi.nlm.nih.gov/43044579/) | Daily PA, aerobic intensity, strength training and mental health | Cross-sectional | C | title |
| 482 | [Psychophysiological and Muscular Strength Profiles of Boutique Training Centre Users According …](https://pubmed.ncbi.nlm.nih.gov/43089283/) | Boutique gym users by training goal | Cross-sectional | C | title |
| 506 | [Sex Differences in Psychological Traits, Training Volume, and Dietary Food-Frequency Patterns …](https://www.mdpi.com/2075-4663/14/11/530) | Sex differences: psychology, volume, diet and body dissatisfaction | Cross-sectional | C | title |
| 527 | [The impact of observing dynamic vs. isometric fatiguing contractions on subsequent strength …](https://www.tandfonline.com/doi/full/10.1080/02640414.2026.2757297) | Observing fatiguing contractions and strength | Experiment | C | title |
| 529 | [The power of words: The effects of swearing as a form of motivational self-talk on physical …](https://www.sciencedirect.com/science/article/abs/pii/S1469029226002244) | Swearing as motivational self-talk | Crossover | C | title |
| 540 | [When physical activity becomes a personal choice: How psychological ownership in physical …](https://www.sciencedirect.com/science/article/abs/pii/S1469029226002049) | Psychological ownership and PA participation | Cross-sectional | C | title |

### Methods and meta-science (added area) (13)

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
| 20 | [Analytical approaches to account for muscle size when evaluating strength](https://link.springer.com/article/10.1007/s00421-026-06376-6) | Accounting for muscle size when evaluating strength | Methods | C | title |
| 211 | [Reliability of multilevel functional data in resistance training biomechanics - a pointwise …](https://pubmed.ncbi.nlm.nih.gov/42913125/) | Reliability of functional biomechanics data (methods) | Methods | C | title |
| 483 | [Putting Performance First: Measuring What Matters in Sports Science Research](https://journals.humankinetics.com/view/journals/ijspp/21/12/article-p1349.xml) | Measuring what matters in sport science | Commentary | C | title |

### Out of scope: supplements (D16) (38)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 333 | [Creatine Supplementation Across Health and Performance Outcomes: An Umbrella Review of …](https://pubmed.ncbi.nlm.nih.gov/43092893/) | Creatine across health and performance outcomes | Umbrella review (45 SRs) | A | abstract (almeida-2026) |
| 331 | [Creatine Beyond Muscle: Pleiotropic Effects with and Without Exercise-A Critical Narrative …](https://pubmed.ncbi.nlm.nih.gov/43092857/) | Creatine beyond muscle | Critical narrative review | B | title |
| 1 | [A Scoping Review of Creatine Supplementation in Alzheimer’s Disease: Evidence from Preclinical …](https://www.mdpi.com/2072-6643/18/21/3477) | Creatine in Alzheimer's disease | Scoping review | C | title |
| 28 | [Beta-Alanine Supplementation Improves Isotonic Strength Endurance Performance Without Altering …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005500~beta-alanine-supplementation-improves-isotonic-strength?redirectionsource=fulltextview) | Beta-alanine and strength endurance | RCT | C | title |
| 29 | [Betaine Contribution to Performance Enhancement in Sport](https://www.mdpi.com/2072-6643/18/20/3317) | Betaine and performance | Narrative review | C | title |
| 56 | [Creatine Supplementation and Cognition: Aligning Methodological Concerns with Recent Evidence](https://academic.oup.com/nutritionreviews/article-abstract/84/10/2213/8382472?redirectedFrom=fulltext) | Creatine and cognition: methods | Narrative review | C | title |
| 57 | [Creatine supplementation effects on cognition, sleep, and menopause symptoms in response to …](https://link.springer.com/article/10.1007/s00421-026-06481-6) | Creatine in perimenopausal females | RCT | C | title |
| 62 | [Dietary Nitrate Supplementation and Exercise Performance in Athletes: A Systematic Review and …](https://www.mdpi.com/2075-4663/14/10/466) | Dietary nitrate and performance | MA | C | title |
| 81 | [Effects of Ashwagandha (Withania somnifera) on Body Composition: A Narrative Review](https://www.mdpi.com/2075-4663/14/10/442) | Ashwagandha and body composition | Narrative review | C | title |
| 86 | [Effects of Coenzyme Q10 Supplementation on Muscle Health and Physical Capacity in Middle-Aged …](https://pubmed.ncbi.nlm.nih.gov/42939793/) | CoQ10 in middle-aged and older adults | MA | C | title |
| 107 | [Effects of Yeast Protein–Whey Protein Composite Supplementation on Recovery from …](https://www.mdpi.com/2072-6643/18/20/3358) | Yeast-whey composite and muscle damage recovery | RCT | C | title |
| 133 | [Human serum collected after fermented whey protein supplementation stimulates myocellular …](https://www.sciencedirect.com/science/article/pii/S0531556526003451) | Serum after fermented whey and myocellular growth | Crossover (ex vivo) | C | title |
| 135 | [Impact of beetroot juice ingestion on upper- and lower-body muscular endurance in …](https://pubmed.ncbi.nlm.nih.gov/42864982/) | Beetroot juice and muscular endurance | Crossover | C | title |
| 154 | [Ketones and Sleep: A Narrative Review of Mechanisms, Preclinical Models, and Human Evidence](https://www.mdpi.com/2072-6643/18/20/3437) | Ketones and sleep | Narrative review | C | title |
| 173 | [Multivitamins – A Scoping Review of Clinical Trials Examining Their Efficacy and Safety](https://www.tandfonline.com/doi/full/10.1080/19390211.2025.2597204) | Multivitamins: efficacy and safety | Scoping review | C | title |
| 181 | [Nutraceutical Periodization for eXercise (NPX): Matching Bioactives to Training Load, Recovery …](https://pubmed.ncbi.nlm.nih.gov/42942910/) | Nutraceutical periodisation matched to training load | Narrative review/framework | C | title |
| 195 | [Potential Role of Oral Nitrate Bioactivation in Interindividual Exercise Responses to Dietary …](https://www.mdpi.com/2072-6643/18/20/3315) | Oral nitrate bioactivation and response variability | Narrative review | C | title |
| 218 | [Should athletes take omega-3 supplements? Current evidence for recovery, adaptation and …](https://pubmed.ncbi.nlm.nih.gov/42935441/) | Omega-3 for athletes | Narrative review | C | title |
| 233 | [The effect of dietary nitrite/nitrate on glycaemic control: a systematic review of randomized …](https://link.springer.com/article/10.1186/s12986-026-01231-z) | Nitrate/nitrite and glycaemic control | SR | C | title |
| 238 | [The effects of chronic beetroot juice supplementation with resistance training on skeletal …](https://link.springer.com/article/10.1007/s00421-026-06460-x) | Beetroot juice + RT in older adults | RCT | C | title |
| 239 | [The Effects of Combined Caffeine and Sodium Bicarbonate Supplementation on Exercise …](https://www.mdpi.com/2072-6643/18/19/3171) | Caffeine + sodium bicarbonate | SR (+MA likely) | C | title |
| 271 | [Vitamin B6 in Elite Athletes: Potential Implications of High Intakes](https://link.springer.com/article/10.1007/s40279-026-02534-0) | Vitamin B6 in elite athletes | Narrative review | C | title |
| 300 | [Ashwagandha Supplementation Enhances Endurance Performance and Muscle Recovery in Healthy …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1906625/abstract) | Ashwagandha, endurance and recovery | RCT | C | title |
| 308 | [Beyond singular effectors: The futile creatine cycle from molecular mechanism to integrated …](https://www.cell.com/cell-metabolism/fulltext/S1550-4131(26) | Futile creatine cycle in adipocyte thermogenesis | Mechanistic review | C | title |
| 322 | [Citrulline Malate Ingestion Enhances Muscular Performance During a Selected Hypertrophy Hack …](https://pubmed.ncbi.nlm.nih.gov/43070796/) | Citrulline malate and hack-squat performance | Crossover | C | title |
| 353 | [Effect of Catechin Supplementation on Muscle Fatigue and Physical Performance: A Systematic …](https://academic.oup.com/nutritionreviews/advance-article-abstract/doi/10.1093/nutrit/nuag170/9103556?redirectedFrom=fulltext) | Catechins and fatigue | MA | C | title |
| 370 | [Effects of Creatine Supplementation During Eight Weeks of Low-Load Blood Flow Restriction …](https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2026.1993370/abstract) | Creatine with low-load BFR in women | RCT | C | title |
| 371 | [Effects of creatine supplementation on lean mass, muscle size and muscle performance during …](https://physoc.onlinelibrary.wiley.com/doi/10.1113/EP093965) | Creatine during immobilisation and rehab | SR | C | title |
| 372 | [Effects of Dietary Supplements on High-Sensitivity C-Reactive Protein Levels in Healthy …](https://www.mdpi.com/2072-6643/18/23/3984) | Supplements and hs-CRP | Network MA | C | title |
| 379 | [Effects of House Cricket (Acheta domesticus) Supplementation on Muscle Recovery following an …](https://pubmed.ncbi.nlm.nih.gov/43080850/) | Cricket protein and muscle recovery | RCT | C | title |
| 385 | [Effects of Polyphenol Supplementation Combined with Exercise Training Beyond Exercise Alone on …](https://www.mdpi.com/2072-6643/18/22/3853) | Polyphenols plus exercise in older adults | SR/MA | C | title |
| 391 | [Effects of Resveratrol Supplementation on Exercise-Induced Muscle Damage: A Narrative Review](https://academic.oup.com/nutritionreviews/advance-article-abstract/doi/10.1093/nutrit/nuag103/9063608?redirectedFrom=fulltext) | Resveratrol and muscle damage | Narrative review | C | title |
| 392 | [Effects of Short-Term Rhodiola rosea Supplementation on Anaerobic Performance and Serial …](https://www.mdpi.com/2072-6643/18/22/3851) | Rhodiola and anaerobic performance | RCT | C | title |
| 423 | [Impact of acute inorganic nitrate ingestion on the Jackie CrossFit® benchmark performance in …](https://www.sciencedirect.com/science/article/pii/S0765159726001590) | Nitrate and CrossFit benchmark (females) | Crossover | C | title |
| 448 | [Lower-limb performance and muscle soreness after short-term dark chocolate intake in …](https://pubmed.ncbi.nlm.nih.gov/43056144/) | Dark chocolate and soreness (CrossFit women) | Secondary analysis | C | title |
| 463 | [Olive-Derived Nutritional Interventions in Exercise: Effects on Performance, Fatigue, …](https://www.mdpi.com/2072-6643/18/21/3699) | Olive-derived interventions in exercise | SR | C | title |
| 490 | [Reduced-dose alternate-day oral iron supplementation in women with iron deficiency: a …](https://link.springer.com/article/10.1007/s00394-026-04139-9) | Alternate-day iron in iron-deficient women | RCT | C | title |
| 513 | [Stronger Through the Transition: Evaluating the Effect of Creatine and Resistance Training on …](https://www.mdpi.com/2072-6643/18/23/3923) | Creatine + RT in perimenopause | RCT | C | title |

### Out of scope: GLP-1 and weight-loss drugs (9)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 17 | [An RNA thermogenic therapy to preserve lean mass and enhance metabolic health during GLP-1 …](https://www.pnas.org/doi/10.1073/pnas.2618845123) | RNA thermogenic therapy during GLP-1 weight loss | Mechanistic/preclinical | C | title |
| 35 | [Body Composition and Quality of Weight Loss During Liraglutide 3.0 mg Therapy: Association …](https://www.mdpi.com/2075-4663/14/11/473) | Liraglutide body composition with exercise | Cohort/trial | C | title |
| 93 | [Effects of GLP-1 medications on skeletal muscle and exercise as a countermeasure](https://www.sciencedirect.com/science/article/pii/S2095254626000761) | GLP-1 medication, muscle, exercise | Narrative review | C | title |
| 125 | [GLP-1-Based Pharmacotherapies and Skeletal Muscle Health in Obesity: A Narrative Review of …](https://www.mdpi.com/2072-6643/18/19/3247) | GLP-1 therapies and muscle health | Narrative review | C | title |
| 137 | [Impact of GLP-1 Receptor Agonists on Cognitive Performance in Adults at Risk of Alzheimer’s …](https://www.mdpi.com/2072-6643/18/20/3312) | GLP-1 RAs and cognition | MA | C | title |
| 320 | [Changes in Eating Behavior and Food Preferences After Semaglutide or Tirzepatide Initiation: A …](https://www.mdpi.com/2072-6643/18/21/3675) | Eating behaviour after semaglutide/tirzepatide | Observational pilot | C | title |
| 323 | [Clinical Evidence on the Effects of GLP-1 Receptor Agonists and Dual GIP/GLP-1 Receptor …](https://www.mdpi.com/2072-6643/18/22/3800) | GLP-1 and dual agonists: appetite and food preference | Narrative review | C | title |
| 501 | [Sarcopenic obesity in the era of incretin-based weight-loss therapy: mechanisms, clinical …](https://pubmed.ncbi.nlm.nih.gov/43105617/) | Sarcopenic obesity in incretin era | Narrative review | C | title |
| 520 | [Targeting the Glucagon Receptor to Promote Energy Expenditure and Weight Loss](https://journals.physiology.org/doi/abs/10.1152/ajpendo.90089.2026) | Glucagon receptor targeting for weight loss | Narrative review | C | title |

### Out of scope: ageing / older adults (31)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 13 | [Aging concomitantly reduces skeletal muscle proteome plasticity and hypertrophic responses to …](https://physoc.onlinelibrary.wiley.com/doi/10.14814/phy2.71141) | Ageing, muscle proteome and hypertrophy | Trial (older vs young) | C | title |
| 25 | [Association Between Animal-to-Plant Protein Intake and Low Skeletal Muscle Mass Among Lebanese …](https://www.mdpi.com/2072-6643/18/20/3333) | Animal-to-plant protein ratio and low muscle mass, older adults | Cross-sectional | C | title |
| 26 | [Association between motor unit remodeling and interindividual variability in muscle strength …](https://journals.physiology.org/doi/full/10.1152/japplphysiol.90002.2026) | Motor-unit remodelling and strength variability, older adults | Cross-sectional | C | title |
| 44 | [Comparative Effectiveness of Nutritional Strategies for Sarcopenia-Related Outcomes in Older …](https://www.mdpi.com/2072-6643/18/20/3368) | Nutrition strategies for sarcopenia | Network MA | C | title |
| 55 | [Corn protein alone, or in blends, stimulates muscle protein synthesis comparable to milk …](https://pubmed.ncbi.nlm.nih.gov/42933646/) | Corn protein MPS vs milk protein, older adults | RCT | C | title |
| 72 | [Effect of 12-week unstable surfaces resistance training on muscle stiffness, muscle …](https://pubmed.ncbi.nlm.nih.gov/42928108/) | Unstable-surface RT in older adults | RCT | C | title |
| 80 | [Effects of ageing on fatigue resistance and neuromuscular control of the trunk extensor …](https://journals.physiology.org/doi/abs/10.1152/japplphysiol.90066.2026) | Ageing and trunk extensor fatigue | Cross-sectional | C | title |
| 83 | [Effects of Body-Mass-Scaled Protein and Leucine Supplementation on Body Composition and …](https://www.mdpi.com/2072-6643/18/19/3255) | Protein + leucine during weight loss, older men | RCT | C | title |
| 99 | [Effects of muscle length and age on neuromuscular responses to maximal eccentric contractions …](https://www.sciencedirect.com/science/article/pii/S0531556526003396) | Muscle length, age and eccentric responses | Acute experiment | C | title |
| 118 | [Exercise-induced irisin–BDNF signaling in aging: implications for cognitive decline, …](https://www.pagepressjournals.org/bam/article/view/15846) | Irisin-BDNF in ageing | Narrative review | C | title |
| 153 | [Joint association of leukocyte telomere length and muscle mass with mortality: a longitudinal …](https://link.springer.com/article/10.1186/s12986-026-01199-w) | Telomere length, muscle mass and mortality | Cohort | C | title |
| 162 | [Lower-Body Strength, Lean Mass, and Bone Mineral Density Across the Adult Lifespan: Age- and …](https://www.ovid.com/jnls/acsm-msse/abstract/10.1249/mss.0000000000004074~lower-body-strength-lean-mass-and-bone-mineral-density?redirectionsource=fulltextview) | Strength, lean mass and BMD across lifespan | Cross-sectional | C | title |
| 203 | [Protein-Based Strategies and Mediterranean-Style Diets Show the Most Consistent Benefits for …](https://pubmed.ncbi.nlm.nih.gov/42906854/) | Protein and Mediterranean diets for sarcopenia | SR/umbrella (unclear) | C | title |
| 215 | [Resistance Training Improves Respiratory Muscle Strength and Immune Response in Older Adults: …](https://www.mdpi.com/2411-5142/11/4/434) | RT, respiratory muscles and immunity, older adults | RCT | C | title |
| 219 | [Skeletal Muscle Aging Is a Significant Contributor to Systemic Aging](https://pubmed.ncbi.nlm.nih.gov/42939781/) | Muscle ageing and systemic ageing | Narrative review | C | title |
| 248 | [The Potential for Fermented Plant-Based Foods to Aid in the Prevention and Management of …](https://academic.oup.com/nutritionreviews/advance-article/doi/10.1093/nutrit/nuag142/8876169) | Fermented plant foods for sarcopenia | Narrative review | C | title |
| 254 | [The triad of muscle health: gut–muscle axis in the context of sarcopenia and exercise, a …](https://link.springer.com/article/10.1007/s11332-026-01947-8) | Gut-muscle axis in sarcopenia | Narrative review | C | title |
| 265 | [Ultraprocessed Foods and the Aging Brain: State of the Science](https://www.annualreviews.org/content/journals/10.1146/annurev-nutr-061824-053453) | Ultra-processed foods and brain ageing | Narrative review | C | title |
| 297 | [Appetite responses over 24 hours before and after 12-weeks of resistance exercise in older …](https://www.sciencedirect.com/science/article/pii/S0031938426002957) | Appetite before/after 12 weeks RE, older men | Secondary analysis of RCT | C | title |
| 336 | [Dietary Protein or Amino Acid Supplementation and Its Impact on Sarcopenia and Frailty: A …](https://pubmed.ncbi.nlm.nih.gov/43091765/) | Protein/amino acids for sarcopenia and frailty | Narrative review | C | title |
| 352 | [Effect of ageing on human skeletal muscle nitrate and nitrite metabolism](https://physoc.onlinelibrary.wiley.com/doi/10.1113/JP291863) | Ageing and muscle nitrate metabolism | Experiment | C | title |
| 373 | [Effects of Dual-Task Strength Training on Physical and Cognitive Outcomes in Older Adults: A …](https://pubmed.ncbi.nlm.nih.gov/43082577/) | Dual-task strength training in older adults | MA | C | title |
| 403 | [Exercise as a standardized stressor: what post-exercise recovery reveals about physiological …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.2037816/full) | Post-exercise recovery as resilience marker in older adults | Cohort | C | title |
| 410 | [Free-living daily myofibrillar protein synthesis rates do not differ between vegan and …](https://pubmed.ncbi.nlm.nih.gov/43098422/) | Vegan vs omnivore daily MPS at RDA, older adults | RCT | C | title |
| 460 | [Neural, contractile, and muscular determinants associated with lower strength in …](https://link.springer.com/article/10.1007/s00421-026-06491-4) | Determinants of lower strength in older men | Cross-sectional | C | title |
| 480 | [Proteomic interrogation of the acute response to muscle damage in untrained middle-aged and …](https://journals.physiology.org/doi/full/10.1152/japplphysiol.90213.2026) | Proteomics of muscle damage, older females | Experiment | C | title |
| 495 | [Resistance Training Combined with Nutritional Supplementation in Older Adults with Sarcopenia: …](https://pubmed.ncbi.nlm.nih.gov/43092945/) | RT + supplements in sarcopenia | MA | C | title |
| 499 | [Resistance Training to Failure Improves Strength and Performance in Frail Older Adults …](https://pubmed.ncbi.nlm.nih.gov/43095819/) | Training to failure in frail older adults | RCT | C | title |
| 515 | [Structured effects of exercise on circulating brain-derived neurotrophic factor (BDNF) in …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1953636/full) | Exercise and BDNF in postmenopausal women | MA | C | title |
| 526 | [The Effects of Force-Velocity Profile-Based Load Prescription on Muscle Power and Functional …](https://onlinelibrary.wiley.com/doi/10.1111/sms.70392) | Force-velocity profile-based loading in older adults | RCT | C | title |
| 530 | [The Repeated Bout Effect in Young and Older Adults: Mechanisms, Age-Related Differences and …](https://www.mdpi.com/2075-4663/14/11/526) | Repeated-bout effect in young vs older adults | Narrative review | C | title |

### Out of scope: children and adolescents (6)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 104 | [Effects of Resistance Training on Isometric Force and Muscle Thickness in Prepubertal and …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005680~effects-of-resistance-training-on-isometric-force-and-muscle?redirectionsource=fulltextview) | RT in prepubertal/pubertal boys | RCT | C | title |
| 105 | [Effects of Resistance Training on Muscle Hypertrophy in Children and Adolescents: A Systematic …](https://link.springer.com/article/10.1007/s40279-026-02499-0) | RT hypertrophy in children and adolescents | MA | C | title |
| 213 | [Resistance Exercise for Body Composition in Children Who Are Overweight or Obese](https://pubmed.ncbi.nlm.nih.gov/42906887/) | RT for body composition in children with obesity | Review/unclear | C | title |
| 389 | [Effects of Resistance Training on Bone Health in Children and Adolescents: A Systematic Review …](https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2026.2007500/abstract) | RT and bone health in youth | MA | C | title |
| 436 | [Is the association between muscle strength and bone parameters in adolescents moderated by …](https://link.springer.com/article/10.1007/s11332-026-02010-2) | Strength and bone in adolescents by fat distribution | Cross-sectional | C | title |
| 512 | [Strength Training in Youth: A Scoping Review with Evidence Gap Map](https://pubmed.ncbi.nlm.nih.gov/43052581/) | Strength training in youth | Scoping review (evidence gap map) | C | title |

### Out of scope: clinical populations (20)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 59 | [Cross-Education Effect on Force Production Capacity After Unilateral Resistance Training in …](https://link.springer.com/article/10.1007/s40279-026-02476-7) | Cross-education in clinical populations | MA | C | title |
| 115 | [Exercise in pregnant elite athletes: Physiological considerations, risks, and benefits](https://physoc.onlinelibrary.wiley.com/doi/10.14814/phy2.71148) | Exercise in pregnant elite athletes | Narrative review | C | title |
| 126 | [Heart rate variability and cortisol responses to acute low- and moderate-intensity exercise in …](https://link.springer.com/article/10.1007/s00421-026-06467-4) | HRV and cortisol in stress-related exhaustion | Experiment (clinical) | C | title |
| 146 | [Intermittent Fasting in Metabolic Syndrome: Clinical Evidence, Molecular Mechanisms, and …](https://academic.oup.com/nutritionreviews/advance-article-abstract/doi/10.1093/nutrit/nuag155/8980887?redirectedFrom=fulltext) | Intermittent fasting in metabolic syndrome | Narrative review | C | title |
| 182 | [Nutrition and Depression: A Narrative Review of Biological Mechanisms and Evidence from …](https://www.mdpi.com/2072-6643/18/21/3479) | Nutrition and depression | Narrative review | C | title |
| 198 | [Preserved anabolic skeletal muscle capacity in response to exercise and protein intake after …](https://pubmed.ncbi.nlm.nih.gov/42934773/) | Anabolic capacity after critical illness | Trial | C | title |
| 201 | [Protein Intake and Resistance Training Across Clinical Populations: A PRISMA-Guided Rapid …](https://pubmed.ncbi.nlm.nih.gov/42884710/) | Protein and RT across clinical populations | Rapid review | C | title |
| 214 | [Resistance training for migraine in females: mechanistic review of hormonal, CGRP, autonomic, …](https://journals.physiology.org/doi/full/10.1152/jn.00195.2026) | RT for migraine in females: mechanisms | Narrative review | C | title |
| 216 | [Resistance training volume for major depressive disorder: the MoveMind randomized controlled …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1943543/full) | RT volume for major depression (MoveMind protocol) | RCT protocol | C | title |
| 268 | [Uric acid to high-density lipoprotein cholesterol ratio (UHR) as a potential biomarker for …](https://link.springer.com/article/10.1186/s12986-026-01216-y) | Uric acid/HDL ratio and visceral fat | Cross-sectional | C | title |
| 285 | [Acute Effects of Resistance Exercise Volume on Physiological and Psychological Outcomes in …](https://pubmed.ncbi.nlm.nih.gov/43081352/) | RE volume and outcomes in major depression | Crossover | C | title |
| 296 | [An Artificial Intelligence-Assisted Umbrella Review of Eating Disorder Meta-Analyses …](https://www.mdpi.com/2072-6643/18/21/3650) | AI-assisted umbrella review of eating-disorder MAs | Umbrella review | C | title |
| 324 | [Comparative Effects of Isometric and Dynamic Resistance Training on Blood Pressure in Older …](https://pubmed.ncbi.nlm.nih.gov/43070368/) | Isometric vs dynamic RT for BP in hypertensive older adults | MA | C | title |
| 343 | [Distinguishing hepatic metabolic effects from overall cardiometabolic benefit after matched …](https://www.cell.com/cell-metabolism/abstract/S1550-4131(26) | Hepatic vs cardiometabolic effects after matched weight loss | Trial | C | title |
| 390 | [Effects of resistance training on subjective sleep quality, excessive daytime sleepiness, and …](https://pubmed.ncbi.nlm.nih.gov/43104155/) | RT and sleep quality in obstructive sleep apnoea | Secondary analysis of RCT | C | title |
| 407 | [Fasting-Related Dietary Patterns and Mental Health: Breakfast Skipping, Ramadan Fasting, and …](https://www.mdpi.com/2072-6643/18/23/3909) | Fasting patterns and mental health | Scoping review | C | title |
| 413 | [From Fasting to Caloric Restriction: State of the Art and Clinical Implications](https://www.mdpi.com/2072-6643/18/21/3660) | Fasting to caloric restriction: clinical implications | Narrative review | C | title |
| 470 | [Post-Exercise Hypotension is Greater after Dynamic Resistance Exercise than after Isometric …](https://www.thieme-connect.com/products/ejournals/abstract/10.1055/a-2998-8252) | Post-exercise hypotension: dynamic vs isometric | Crossover | C | title |
| 476 | [Preoperative oral whey protein supplementation improves postoperative inflammatory and …](https://pubmed.ncbi.nlm.nih.gov/43111633/) | Pre-operative whey protein | MA | C | title |
| 493 | [Resistance Exercise Training for Depressive Symptoms: A Meta-Analysis and Meta-Regression …](https://pubmed.ncbi.nlm.nih.gov/43037982/) | RT for depressive symptoms | MA + meta-regression | C | title |

### Out of scope: menstrual cycle / contraception (cycle module, spec) (13)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 167 | [Menstrual Cycle Phase Is Associated With Changes in Body Weight, Bioimpedance, and …](https://journals.humankinetics.com/view/journals/ijsnem/36/6/article-p678.xml) | Menstrual phase: body weight, BIA, carb intake, RMR | Cohort (repeated measures) | B | title |
| 109 | [Elevated fasting glucose and triglycerides in combined oral contraceptive users compared to …](https://physoc.onlinelibrary.wiley.com/doi/10.14814/phy2.71135) | Oral contraceptives and fasting glucose/TG | Cross-sectional | C | title |
| 131 | [Hormonal rhythms, performance and injury in female athletes: A narrative reviewRythmes …](https://www.sciencedirect.com/science/article/abs/pii/S076515972600122X) | Hormonal rhythms, performance, injury in female athletes | Narrative review | C | title |
| 132 | [Hormone cycle-related symptom management in international female athletes: A qualitative study …](https://journals.sagepub.com/doi/full/10.1177/17479541261492185) | Cycle symptom management in female athletes | Qualitative | C | title |
| 157 | [Lactate metabolic plasticity across the menopausal transition: a hypothesis-generating …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1954454/full) | Lactate plasticity across menopause | Hypothesis paper | C | title |
| 169 | [Motor unit discharge properties are modestly influenced by menstrual cycle–related …](https://physoc.onlinelibrary.wiley.com/doi/10.1113/JP291036) | Menstrual hormones and motor-unit discharge | Cohort | C | title |
| 199 | [Progesterone does not modulate myofibrillar protein synthesis at rest or following acute …](https://pubmed.ncbi.nlm.nih.gov/42924924/) | Progesterone and myofibrillar protein synthesis | Trial | C | title |
| 247 | [The Influence of Menstrual Cycle Phase and Cramp Severity on Psychological Responses and …](https://www.ovid.com/jnls/acsm-msse/abstract/10.1249/mss.0000000000004184~the-influence-of-menstrual-cycle-phase-and-cramp-severity-on?redirectionsource=fulltextview) | Menstrual phase, cramps, psychological responses and capacity | Cohort/crossover | C | title |
| 313 | [Bone biomarker concentrations at baseline and 24 h after resistance and interval running …](https://pubmed.ncbi.nlm.nih.gov/43038515/) | Bone biomarkers after exercise: cycling vs OC users | Experiment | C | title |
| 314 | [Bone Health in Female Athletes Using Hormonal Contraceptives](https://cdnsciencepub.com/doi/abs/10.1139/apnm-2026-0090) | Bone health and hormonal contraceptives in female athletes | Review | C | title |
| 381 | [Effects of menstrual cycle on appetite-regulating hormones in response to sprint exercise in …](https://cdnsciencepub.com/doi/abs/10.1139/apnm-2026-0107) | Menstrual cycle and appetite hormones after sprints | Crossover | C | title |
| 451 | [Menstrual Cycle Disorders in Female Athletes: A Cross-Sectional Study](https://www.mdpi.com/2075-4663/14/11/515) | Menstrual disorders in female athletes | Cross-sectional | C | title |
| 452 | [Menstrual cycle time-point variations in performance, physiological, perceptual, and …](https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2026.1996358/full) | Menstrual time-points and performance | Within-subject repeated measures | C | title |

### Out of scope: other drugs and substances (5)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 19 | [Analgesics and Exercise Performance in Pain-Free Situations: A Systematic Review and …](https://www.thieme-connect.com/products/ejournals/abstract/10.1055/a-2957-1021) | Analgesics and exercise performance | MA | C | title |
| 249 | [The Potential Impact of Selective Serotonin Reuptake Inhibitors on Delayed Onset Muscle …](https://pubmed.ncbi.nlm.nih.gov/42873143/) | SSRIs and DOMS | Cohort | C | title |
| 255 | [The uncontrolled rise of performance peptides: reasons for concern and a call for scientific …](https://link.springer.com/article/10.1007/s00421-026-06398-0) | Rise of performance peptides | Commentary | C | title |
| 321 | [Chronic co-use of cannabis and tobacco on short-term recovery from eccentric exercise-induced …](https://www.termedia.pl/Chronic-co-use-of-cannabis-and-tobacco-on-short-term-recovery-from-eccentric-exercise-induced-muscle-damage-A-pilot-study,78,58472,0,1.html) | Cannabis and tobacco co-use and recovery | Pilot | C | title |
| 393 | [Effects of single-dose and short-term cannabidiol administration on cardiovascular, metabolic, …](https://link.springer.com/article/10.1007/s11332-026-02020-0) | Cannabidiol and exercise outcomes | SR | C | title |

### Out of scope: sport-specific performance (jump, sprint, PAPE, athletes) (50)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 7 | [Acute effects of maximal-effort isometric push-ups on upper-body ballistic performance in …](https://journals.sagepub.com/doi/full/10.1177/09593020261488642) | Isometric push-ups and ballistic performance | Crossover | C | title |
| 8 | [Acute effects of random, serial and constant intensities of isometric knee extensions on …](https://link.springer.com/article/10.1007/s00421-026-06450-z) | Isometric knee-extension intensity patterns and fatigability | Acute experiment | C | title |
| 9 | [Acute Post-Activation Performance Enhancement (PAPE) Effects of A Ballistic Medicine Ball …](https://www.jssm.org/jssm-25-903.xml-Fulltext) | PAPE: med-ball throw vs heavy activation | Acute crossover (likely) | C | title |
| 15 | [An Automated Blood Flow Restriction Device Is Reliable, but Not Valid, for Determining Lower …](https://pubmed.ncbi.nlm.nih.gov/42911671/) | Automated BFR device occlusion pressure | Validation | C | title |
| 24 | [Are Asymmetry-Focused Training Interventions More Effective than General Programs in Reducing …](https://pubmed.ncbi.nlm.nih.gov/42870065/) | Asymmetry-focused training vs general programmes | SR (+MA likely) | C | title |
| 46 | [Comparative effects of suspension-based and dynamometer-based isometric training on …](https://pubmed.ncbi.nlm.nih.gov/42903089/) | Suspension vs dynamometer isometric training | RCT | C | title |
| 88 | [Effects of combining blood flow restriction with whole-body vibration training on muscle …](https://journals.sagepub.com/doi/abs/10.1177/09593020261475759) | BFR combined with whole-body vibration | MA | C | title |
| 90 | [Effects of eccentric training on athletes’ explosive power: a systematic review and …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1960414/full) | Eccentric training and explosive power | MA | C | title |
| 95 | [Effects of high-intensity resistance training within concurrent training programs on athletic …](https://pubmed.ncbi.nlm.nih.gov/42866183/) | Heavy RT within concurrent training, elite athletes | SR | C | title |
| 96 | [Effects of Isolated Eccentric Squat Training at Different Velocities on Countermovement Jump …](https://www.ovid.com/jnls/nsca-jscr/fulltext/10.1519/jsc.0000000000005516~effects-of-isolated-eccentric-squat-training-at-different) | Isolated eccentric squat at different velocities | RCT | C | title |
| 100 | [Effects of Olympic Weightlifting and Weightlifting-Derivative Training on Vertical Jump …](https://pubmed.ncbi.nlm.nih.gov/42892897/) | Weightlifting derivatives and vertical jump | Network MA | C | title |
| 122 | [Explaining High-Velocity Movement: Do Isometric or Heavy Strength Measures Show Stronger …](https://journals.humankinetics.com/view/journals/ijspp/21/11/article-p1222.xml) | Isometric vs heavy strength and high-velocity movement | MA | C | title |
| 138 | [Impact of the Magnitude and Duration of Weight Loss Procedures in Combat Sports Athletes: A …](https://www.mdpi.com/2072-6643/18/21/3474) | Weight-loss procedures in combat sports | SR | C | title |
| 152 | [Ischemic preconditioning at moderate and high pressures does not attenuate muscle fatigue](https://www.thieme-connect.com/products/ejournals/abstract/10.1055/a-2964-6481) | Ischaemic preconditioning and fatigue | Crossover | C | title |
| 159 | [Longitudinal Associations Between Isometric Peak Force in Key Pull Positions With …](https://journals.humankinetics.com/view/journals/ijspp/21/11/article-p1280.xml) | Isometric pull force and weightlifting performance (female) | Cohort | C | title |
| 177 | [Neuromuscular Plasticity Induced by Resistance Training Under Different Hypoxic Environments](https://pubmed.ncbi.nlm.nih.gov/42939296/) | RT in hypoxia: neuromuscular plasticity | Review/unclear | C | title |
| 183 | [On Equal Footing? Sex-Moderated Post-Activation Performance Enhancement in Trained Individuals](https://pubmed.ncbi.nlm.nih.gov/42899828/) | Sex and PAPE in trained individuals | Crossover | C | title |
| 186 | [Passive Blood Flow Restriction Accelerates Muscle Recovery After Exercise-Induced Muscle …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005518~passive-blood-flow-restriction-accelerates-muscle-recovery?redirectionsource=fulltextview) | Passive BFR and recovery after muscle damage (females) | RCT | C | title |
| 189 | [Phase-specific load–velocity slopes during the snatch and clean in elite weightlifters](https://journals.sagepub.com/doi/abs/10.1177/17479541261498599) | Load-velocity slopes in snatch/clean | Cross-sectional | C | title |
| 196 | [Power Training Methods Across the Load-Velocity Continuum: Mechanisms, Applications, and …](https://pubmed.ncbi.nlm.nih.gov/42931601/) | Power training across the load-velocity continuum | Narrative review | C | title |
| 208 | [Relationships Between Isometric Belt Squat Force and Vertical Jump Performance Across Knee …](https://pubmed.ncbi.nlm.nih.gov/42904765/) | Isometric belt-squat force and vertical jump | Cross-sectional | C | title |
| 224 | [Strength and Jump Responses to Distinct Repetition Volumes Produced by Peak-Velocity-Decline …](https://www.jssm.org/jssm-25-858.xml-Fulltext) | Velocity-decline vs failure set termination with BFR | Trial | C | title |
| 227 | [Supramaximal Isometric Holds Enhance Squat Performance: An Integrated Analysis of Barbell …](https://www.mdpi.com/2075-4663/14/9/413) | Supramaximal isometric holds and squat performance | Experiment | C | title |
| 236 | [The effect of sprint training on hamstring strength and biceps femoris architecture: A scoping …](https://journals.sagepub.com/doi/full/10.1177/17479541261494850) | Sprint training and hamstring strength/architecture | Scoping review | C | title |
| 240 | [The effects of different exercise approaches on muscle mechanical properties, strength, and …](https://link.springer.com/article/10.1007/s00421-026-06473-6) | Exercise approaches: muscle mechanics, strength, jump | RCT | C | title |
| 242 | [The effects of intermittent vs. continuous blood-flow restriction methods combined with acute …](https://journals.sagepub.com/doi/abs/10.1177/09593020261474386) | Intermittent vs continuous BFR and PAP | Crossover | C | title |
| 245 | [The fast–slow stretch-shortening cycle classification: provenance, transmission and evidential …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1981174/full) | Fast-slow SSC 250 ms boundary: provenance | Critical review | C | title |
| 284 | [Acute effects of back squat and barbell hip thrust post-activation performance enhancement …](https://pubmed.ncbi.nlm.nih.gov/43054139/) | Squat vs hip-thrust PAPE: jump, COD, sprint | Crossover | C | title |
| 286 | [Acute effects of resistance–plyometric exercise order on the time course of post-activation …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.2029636/full) | Resistance-plyometric order and PAPE time course | Crossover | C | title |
| 292 | [Acute Time Course of Reactive Strength Index Following French Contrast Training](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.2009553/abstract) | Reactive strength index after French contrast training | Acute experiment | C | title |
| 326 | [Comparative effects of weightlifting derivatives and traditional resistance training on …](https://www.tandfonline.com/doi/full/10.1080/02640414.2026.2760036) | Weightlifting derivatives vs RT in MMA athletes | Trial | C | title |
| 341 | [Dimensionality Reduction of Full-Body Strength-Power Metrics to Identify Distinct Strength …](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005712~dimensionality-reduction-of-full-body-strength-power-metrics?redirectionsource=fulltextview) | Strength-power domains in rugby players | Cross-sectional | C | title |
| 347 | [Does Lighter Mean Faster? Dietary Restriction and Fasting in Athletics: A Systematic Review](https://www.mdpi.com/2072-6643/18/23/3904) | Dietary restriction and fasting in athletics | SR | C | title |
| 349 | [Drop-Under Kinematics in the Snatch: A Systematic Review](https://pubmed.ncbi.nlm.nih.gov/43083838/) | Snatch drop-under kinematics | SR | C | title |
| 351 | [Eccentric–Concentric Load Pairing and Concentric Power Output in Accentuated Eccentric Loading …](https://journals.humankinetics.com/view/journals/ijspp/aop/article-10.1123-ijspp.2026-0253/article-10.1123-ijspp.2026-0253.xml) | Eccentric-concentric load pairing in AEL squats | Experiment | C | title |
| 367 | [Effects of complex training on physical performance in active individuals: an umbrella review](https://peerj.com/articles/21972/) | Complex training in active individuals | Umbrella review | C | title |
| 380 | [Effects of Ischemic Preconditioning on Post-exercise Injury Biomarkers, DOMS, and Endothelial …](https://link.springer.com/article/10.1007/s40279-026-02554-w) | Ischaemic preconditioning: damage markers and DOMS | MA | C | title |
| 394 | [Effects of Varying Chain Load Ratios in Chain Squats on Post-Activation Performance …](https://www.jssm.org/jssm-25-1066.xml-Fulltext) | Chain load ratios and PAPE | Crossover | C | title |
| 428 | [Individualized Amplitude-Time Models of Post-activation Performance Enhancement Using the …](https://pubmed.ncbi.nlm.nih.gov/43050046/) | Individualised PAPE models via velocity loss | SR + IPD MA | C | title |
| 445 | [Lower limb interjoint coordination in maximal successful snatch attempts during competition: a …](https://www.tandfonline.com/doi/full/10.1080/14763141.2026.2758627) | Snatch inter-joint coordination | Cross-sectional | C | title |
| 449 | [Maximum Mechanical Power in the Jump Squat and in Multi-joint Isokinetic Leg Extensions Cannot …](https://link.springer.com/article/10.1007/s42978-026-00408-5) | Jump-squat vs isokinetic power not interchangeable | Validation | C | title |
| 458 | [Musculoskeletal Demands, Injuries, Rehabilitation, and Return to Sport in HYROX Athletes: A …](https://www.mdpi.com/2075-4663/14/11/528) | HYROX demands, injuries and rehab | Narrative review | C | title |
| 462 | [Normative soleus strength in sports: A cross-sectional study of seated ankle plantar flexion …](https://www.sciencedirect.com/science/article/pii/S1466853X26001288) | Normative soleus strength in 700 athletes | Cross-sectional | C | title |
| 467 | [Optimal power load ranges for the power clean and hang power clean weight-lifting derivatives: …](https://physoc.onlinelibrary.wiley.com/doi/10.14814/phy2.71154) | Optimal power loads for clean derivatives | MA | C | title |
| 468 | [Performance-Centred Weight Management: A Harm-Reduction Framework for Emerging Body Mass …](https://www.mdpi.com/2411-5142/11/4/484) | Harm-reduction framework for body-mass interventions in sport | Framework paper | C | title |
| 472 | [Postactivation Performance Enhancement in Highly Trained Sprinters: Effects of Different Jump …](https://pubmed.ncbi.nlm.nih.gov/43070619/) | PAPE loading in sprinters | Crossover | C | title |
| 489 | [Recovery in HYROX: A Theoretical Framework Informed by Functional Fitness and Endurance …](https://www.mdpi.com/2411-5142/11/4/501) | Recovery framework for HYROX | Theory paper | C | title |
| 494 | [Resistance Training and Drop Jump Derived Reactive Strength Index: A Systematic Review and …](https://www.mdpi.com/2075-4663/14/11/524) | RT modality and reactive strength index | MA | C | title |
| 500 | [Rethinking the Minimum Standards for Medaling in National, Regional, and International Para …](https://journals.humankinetics.com/view/journals/ijspp/21/11/article-p1335.xml) | Para powerlifting medal standards | Cross-sectional | C | title |
| 502 | [sEMG amplitude of core muscles under specialized core and snatch pull exercise conditions](https://pubmed.ncbi.nlm.nih.gov/43060600/) | Core EMG in snatch pulls | Experiment | C | title |

### Out of scope: mechanistic, animal, other (57)

| # | Title | Topic (our words) | Design | Rel. | Read |
| ---: | --- | --- | --- | :---: | --- |
| 32 | [Beyond the Hangover: Associations Between Binge Drinking, Health, and Performance in Young …](https://pubmed.ncbi.nlm.nih.gov/42868342/) | Binge drinking in resistance-trained females | Cross-sectional | C | title |
| 33 | [Beyond the Limits of Human Muscle Hypertrophy: A Case Study of a Mr. Olympia Competitor …](https://www.ovid.com/jnls/nsca-jscr/fulltext/10.1519/jsc.0000000000005519~beyond-the-limits-of-human-muscle-hypertrophy-a-case-study) | Hypertrophy limits: Mr. Olympia competitor | Case study | C | title |
| 40 | [Can photobiomodulation therapy attenuate delayed-onset muscle soreness and strength loss after …](https://www.sciencedirect.com/science/article/abs/pii/S0765159726001140) | Photobiomodulation for DOMS | MA | C | title |
| 65 | [Differential alternative splicing in skeletal muscle after 14 days immobilization-induced …](https://link.springer.com/article/10.1007/s00424-026-03221-9) | Splicing after 14-day immobilisation | Mechanistic | C | title |
| 66 | [Do Putative Human Reticulospinal Tract Properties Adapt Following Short-Term Isometric …](https://www.ovid.com/jnls/acsm-msse/abstract/10.1249/mss.0000000000004188~do-putative-human-reticulospinal-tract-properties-adapt?redirectionsource=fulltextview) | Reticulospinal adaptation to isometric training | Trial | C | title |
| 71 | [EEG-Based Characterization of Cortical Dynamics during Graded Resistance Exercise](https://pubmed.ncbi.nlm.nih.gov/42900612/) | EEG during graded resistance exercise | Acute experiment | C | title |
| 110 | [Ets2 Is an Activity-Dependent Transcriptional Regulator of a Fast-Twitch Muscle Program](https://faseb.onlinelibrary.wiley.com/doi/10.1096/fj.202602267R) | Ets2 and fast-twitch programme | Mechanistic | C | title |
| 119 | [Exercise-induced metabolites Messengers linking epigenetic enzymes and cell remodeling in …](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2026.1885709/abstract) | Exercise metabolites and epigenetics in regeneration | Narrative review | C | title |
| 129 | [Heterologous contralateral repeated bout effect: eccentric knee extensor conditioning enhances …](https://pubmed.ncbi.nlm.nih.gov/42898315/) | Contralateral repeated-bout effect | Experiment | C | title |
| 145 | [Inter-Muscle, -Limb, and -Day, Effects on Motor Unit Discharge Rates of the Superficial …](https://www.ovid.com/jnls/acsm-msse/abstract/10.1249/mss.0000000000004160~inter-muscle--limb-and--day-effects-on-motor-unit-discharge?redirectionsource=fulltextview) | Motor-unit discharge rates across quadriceps muscles | Experiment | C | title |
| 148 | [Intracellular Calcium Handling and Not Contraction Type Determines Task-Dependent Skeletal …](https://journals.physiology.org/doi/abs/10.1152/ajpregu.90070.2026) | Calcium handling and task-dependent fatigue | Mechanistic | C | title |
| 151 | [Is There a Relationship Between the Gut Microbiome and the Functional Capabilities of Skeletal …](https://www.mdpi.com/2072-6643/18/19/3300) | Gut microbiome and muscle function | Narrative review | C | title |
| 156 | [Korean Buddhist Temple Food: A Traditional Plant-Based Dietary Pattern Linking Gut Microbiota, …](https://www.mdpi.com/2072-6643/18/20/3331) | Korean temple food dietary pattern | Narrative review | C | title |
| 160 | [Low-intensity endurance training promotes skeletal muscle injury repair](https://www.sciencedirect.com/science/article/abs/pii/S0765159726001516) | Low-intensity endurance training and muscle injury repair | Mechanistic (likely animal) | C | title |
| 163 | [Maximal deadlift strength is an independent predictor of femoral neck BMD in young active men](https://pubmed.ncbi.nlm.nih.gov/42945896/) | Deadlift strength predicts femoral-neck BMD, young men | Cross-sectional | C | title |
| 170 | [MRI-Compatible Ex-Vivo Tensile Testing for Assessment of Passive Mechanical Properties of …](https://journals.physiology.org/doi/abs/10.1152/japplphysiol.90163.2026) | Ex-vivo tensile testing of whole muscle (MRI) | Methods | C | title |
| 171 | [Multiple Sessions of Transcranial Direct Current Stimulation Combined With Squat Training …](https://pubmed.ncbi.nlm.nih.gov/42906120/) | tDCS combined with squat training | RCT | C | title |
| 179 | [Non-steady-state modelling reveals reduced skeletal muscle protein synthesis as the primary …](https://pubmed.ncbi.nlm.nih.gov/42936986/) | Disuse atrophy driven by lower MPS (young females) | Experiment | C | title |
| 191 | [Physiological temperature attenuates fibre-type differences in human single-fibre contractile …](https://physoc.onlinelibrary.wiley.com/doi/10.1113/JP292187) | Temperature and fibre-type differences in single fibres | Mechanistic | C | title |
| 193 | [Polydeoxyribonucleotide attenuates dexamethasone-induced skeletal muscle atrophy by …](https://link.springer.com/article/10.1007/s10974-026-09740-3) | Polydeoxyribonucleotide and dexamethasone atrophy | Mechanistic (animal) | C | title |
| 207 | [Relationship between rectus femoris stiffness, muscle activity, and force production during …](https://www.tandfonline.com/doi/full/10.1080/02640414.2026.2750627) | Rectus femoris stiffness via myotonometry | Cross-sectional | C | title |
| 212 | [Repetitive Bimanual Force Control and Tensiomyography-Derived Muscle Contractile Properties](https://www.ovid.com/jnls/nsca-jscr/abstract/10.1519/jsc.0000000000005495~repetitive-bimanual-force-control-and?redirectionsource=fulltextview) | Bimanual force control and tensiomyography | Experiment | C | title |
| 220 | [Skeletal Muscle Mass and Explosive Strength in Young, Healthy Adults: Associations with Gait …](https://www.mdpi.com/2411-5142/11/4/404) | Muscle mass, explosive strength, gait in young adults | Cross-sectional | C | title |
| 226 | [Supporting physiological resilience to climate change through anthropology, environmental …](https://link.springer.com/article/10.1007/s00421-026-06457-6) | Climate change and exercise physiology | Commentary | C | title |
| 235 | [The effect of infrared radiation-emitting garments on the acute skeletal muscle molecular …](https://journals.physiology.org/doi/full/10.1152/japplphysiol.00258.2026) | Infrared garments and HIIT signalling | Experiment | C | title |
| 253 | [The stretch-shortening cycle effect: History-dependent muscle properties matter](https://www.ovid.com/jnls/acsm-essr/abstract/10.1249/jes.0000000000000400~the-stretch-shortening-cycle-effect-history-dependent-muscle?redirectionsource=fulltextview) | Stretch-shortening cycle and history-dependent properties | Narrative review | C | title |
| 267 | [Unilateral Lower Limb Suspension Impairs Balance and Firing Rate of Soleus Small Motor Unit …](https://www.ovid.com/jnls/acsm-msse/abstract/10.1249/mss.0000000000004080~unilateral-lower-limb-suspension-impairs-balance-and-firing?redirectionsource=fulltextview) | Unilateral limb suspension, balance, motor units | Experiment | C | title |
| 275 | [Whole-body electromyostimulation during an energy restrictive diet: is there a modifying …](https://link.springer.com/article/10.1007/s11332-026-01961-w) | Whole-body EMS during energy restriction | Secondary analysis | C | title |
| 277 | [β-Adrenergic receptors do not impact exercise hyperemia during rhythmic handgrip exercise in …](https://journals.physiology.org/doi/full/10.1152/japplphysiol.00497.2026) | Beta-adrenergic receptors and exercise hyperaemia | Experiment | C | title |
| 287 | [Acute effects of transcranial direct current stimulation on repetition volume, blood lactate …](https://pubmed.ncbi.nlm.nih.gov/43043379/) | tDCS and repetition volume in squats | Crossover | C | title |
| 302 | [Assessing Skeletal Muscle Reactive Hyperemia with Intramuscular Doppler Ultrasound: Insights …](https://pubmed.ncbi.nlm.nih.gov/43055139/) | Reactive hyperaemia via intramuscular Doppler | Methods | C | title |
| 309 | [Biological aging or dietary biomarkers? Interpreting associations between dietary patterns and …](https://www.sciencedirect.com/science/article/abs/pii/S0261561426002505) | Dietary patterns and "biological age" acceleration | Commentary/review | C | title |
| 335 | [Cross bridges, tendons and titin: evolving roles in muscle mechanics](https://www.sciencedirect.com/science/article/abs/pii/S0021929026004987) | Cross-bridges, tendons and titin | Narrative review | C | title |
| 342 | [Distinct time-course responses of mTOR signaling, mitochondria, and glycolytic …](https://pubmed.ncbi.nlm.nih.gov/43080110/) | Time course of mTOR/mitochondrial proteins in RT | Trial (mechanistic) | C | title |
| 356 | [Effect Of Joint-Angle Configuration on Hamstring Torque-Duration Relationship Parameters and …](https://www.ovid.com/jnls/acsm-msse/abstract/10.1249/mss.0000000000004206~effect-of-joint-angle-configuration-on-hamstring?redirectionsource=fulltextview) | Joint angle and hamstring torque-duration | Experiment | C | title |
| 357 | [Effect of Muscle Length on Biceps Femoris Long Head Stiffness During Isometric Knee Flexion at …](https://www.mdpi.com/2411-5142/11/4/478) | Muscle length and biceps femoris stiffness | Experiment | C | title |
| 376 | [Effects of exergames on brain-derived neurotrophic factor (BDNF): a systematic review](https://link.springer.com/article/10.1007/s11332-026-01896-2) | Exergames and BDNF | SR | C | title |
| 396 | [Eight weeks of increased daily walking are associated with changes in circulating exosomal …](https://physoc.onlinelibrary.wiley.com/doi/10.14814/phy2.71209) | Daily walking and exosomal miRNA | Pilot | C | title |
| 397 | [Electrical pulse stimulation of skeletal muscle in vitro: A systematic review of the methods …](https://pubmed.ncbi.nlm.nih.gov/43064828/) | Electrical pulse stimulation in vitro methods | SR | C | title |
| 401 | [Exercise and insulin independently stimulate galactose uptake into human skeletal muscle](https://physoc.onlinelibrary.wiley.com/doi/10.1113/JP292497) | Exercise and insulin: galactose uptake | Mechanistic | C | title |
| 408 | [Fatigue response of the quadriceps to neuromuscular electrical stimulation in resistance …](https://pubmed.ncbi.nlm.nih.gov/43042895/) | NMES fatigue: trained vs untrained | Experiment | C | title |
| 409 | [Fatigue-induced reorganization of intramuscular connectivity and spatial heterogeneity across …](https://www.sciencedirect.com/science/article/abs/pii/S1050641126001252) | Fatigue and intramuscular connectivity | Experiment | C | title |
| 419 | [Human Multi-Omics Meta-Analysis Identifies Molecular Layer-Specific Responses to Resistance …](https://www.ovid.com/jnls/acsm-msse/abstract/10.1249/mss.0000000000004211~human-multi-omics-meta-analysis-identifies-molecular?redirectionsource=fulltextview) | Multi-omics MA: resistance vs endurance responses | MA (molecular) | C | title |
| 422 | [Imidazole-4-acetic acid targets the histamine H3 receptor on AgRP neurons to suppress appetite …](https://www.cell.com/cell-metabolism/abstract/S1550-4131(26) | Imidazole-4-acetic acid and appetite (AgRP neurons) | Mechanistic (animal) | C | title |
| 431 | [Intense unimanual contractions increase muscle excitation and local metabolic activity in the …](https://physoc.onlinelibrary.wiley.com/doi/10.1113/EP094221) | Unimanual contractions and contralateral forearm activity | Experiment | C | title |
| 435 | [Is participation in muscle-strengthening exercise or aerobic physical activity associated with …](https://bjsm.bmj.com/content/early/2026/11/17/bjsports-2026-112051) | Muscle-strengthening/aerobic activity and fracture risk | Cohort | C | title |
| 441 | [Load Range During Isokinetic Knee Extension and Flexion Exercise in Strength-Matched Male and …](https://pubmed.ncbi.nlm.nih.gov/43044068/) | Isokinetic load range by sex | Experiment | C | title |
| 459 | [MyotonPRO-derived hamstring mechanical properties across testing positions and their …](https://www.sciencedirect.com/science/article/abs/pii/S0021929026005038) | MyotonPRO hamstring properties and strength | Cross-sectional | C | title |
| 473 | [Postprandial Glucose and GLP-1 Responses Following Pre-Meal Gum Chewing: A Randomized …](https://www.mdpi.com/2072-6643/18/22/3845) | Pre-meal gum chewing, glucose and GLP-1 | Crossover RCT | C | title |
| 484 | [Quadriceps Muscle Oxygenation and Blood Supply Undulate During Each Repetition of Squatting …](https://www.mdpi.com/2075-4663/14/11/527) | Quadriceps oxygenation within squat reps | Experiment | C | title |
| 485 | [Random practice enhances 24-h motor skill retention across levels of baseline task performance](https://www.sciencedirect.com/science/article/abs/pii/S0167945726000849) | Random practice and motor-skill retention | Experiment | C | title |
| 488 | [Reappraising Training Exposure in Sports Genomics: A Multidimensional Training Status …](https://pubmed.ncbi.nlm.nih.gov/43037577/) | Training exposure in sports genomics | Framework paper | C | title |
| 505 | [Sex Differences in Lower-Limb Strength Qualities Among Recreationally Active Adults: …](https://www.mdpi.com/2075-4663/14/11/482) | Sex differences in lower-limb strength qualities | Cross-sectional | C | title |
| 510 | [Steady state or not? Understanding muscle protein turnover during disuse atrophy](https://physoc.onlinelibrary.wiley.com/doi/10.1113/JP292782) | Muscle protein turnover in disuse | Review | C | title |
| 516 | [Superimposed Tendon Vibration Increases Time to Task Failure During Intermittent Isometric …](https://www.ovid.com/jnls/acsm-msse/abstract/10.1249/mss.0000000000004072~superimposed-tendon-vibration-increases-time-to-task-failure?redirectionsource=fulltextview) | Tendon vibration and time to task failure | Experiment | C | title |
| 518 | [Systematic Review with Meta-analysis of Laboratory-Based Exercise Performance Tests in …](https://cdnsciencepub.com/doi/abs/10.1139/apnm-2025-0520) | Performance tests in transgender women | MA | C | title |
| 523 | [The act of balancing excitability: Novel approaches to combat skeletal muscle …](https://physoc.onlinelibrary.wiley.com/doi/10.1113/JP292785) | Muscle hyper-excitability approaches | Narrative review | C | title |

## Duplicates in the source list

Listed once above under the number of their first appearance.

| # | Duplicate of # |
| ---: | ---: |
| 69 | 68 |
| 197 | 196 |
| 290 | 9 |
| 291 | 10 |
| 306 | 31 |
| 311 | 35 |
| 316 | 38 |
| 318 | 39 |
| 330 | 48 |
| 332 | 331 |
| 334 | 57 |
| 337 | 63 |
| 338 | 64 |
| 345 | 66 |
| 359 | 78 |
| 362 | 80 |
| 363 | 82 |
| 377 | 93 |
| 378 | 94 |
| 383 | 98 |
| 384 | 99 |
| 386 | 102 |
| 402 | 114 |
| 404 | 122 |
| 429 | 428 |
| 430 | 141 |
| 432 | 143 |
| 434 | 148 |
| 443 | 160 |
| 446 | 161 |
| 450 | 164 |
| 455 | 168 |
| 456 | 170 |
| 471 | 194 |
| 497 | 496 |
| 498 | 214 |
| 509 | 223 |
| 511 | 224 |
| 517 | 228 |
| 521 | 229 |
| 524 | 234 |
| 532 | 261 |
| 534 | 266 |
| 541 | 276 |
