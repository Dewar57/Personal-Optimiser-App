# Evidence register: strength

Sources for the strength engine (M3b) and logger (M3c). Levels follow
`README.md`. Citations were verified on 2026-12-13 against PubMed, Crossref
or arXiv. "Read" says how far each one was read.

## Summary: what the app does with it

| App feature | Rule | Level | Main sources |
| --- | --- | --- | --- |
| Weekly volume per muscle | Count working sets per muscle; a set counts 1 for muscles it trains directly, 0.5 for those it trains indirectly ("fractional") | moderate | pelland-2026 |
| Hypertrophy volume reference | ≥ 10 sets per muscle per week enhanced hypertrophy (population finding, not a personal optimum); more volume, more growth, with diminishing returns | high (≥ 10/wk); moderate (shape) | currier-2026, pelland-2026, schoenfeld-2017-volume |
| Strength reference | Loads ≥ 80 % 1RM, 2–3 sets, ≥ 2 sessions/wk enhanced strength; strength shows stronger diminishing returns to volume than size | high | currier-2026, pelland-2026, ralston-2017 |
| Frequency | No frequency target for hypertrophy at equal volume; frequency helps strength, with diminishing returns | moderate | schoenfeld-2019-frequency, pelland-2026, currier-2026 |
| Proximity to failure | Log RIR per set. Training to failure is not required; size gains rise as sets end closer to failure, strength gains do not depend on RIR | moderate (direction); low (exact slope) | currier-2026, robinson-2024, refalo-2023, refalo-2024 |
| RPE ↔ RIR | RPE 10 = 0 RIR, RPE 9 = 1 RIR, … | convention | zourdos-2016, helms-2016 |
| RIR accuracy | Self-reported RIR is off by about 1 rep on average (people underpredict reps left); better near failure and at ≤ 12 reps | moderate | halperin-2022 |
| Estimated 1RM | Epley/Brzycki-type equations, only from sets with ≤ 10 reps to failure; shown as a range | moderate (≤ 10 reps); low (beyond, or other exercises) | reynolds-2006, lesuer-1997, epley-1985, brzycki-1993, marzagao-2026 |
| Rest between sets | Default rest timer 2 min, adjustable; rest > 60 s gave slightly more growth, no clear difference beyond 90 s | low | singer-2024 |
| Volume landmarks (MEV/MAV/MRV) | Not used as targets; at most a labelled coaching heuristic in 1.1 planning | low | rp-landmarks |

## Sources

### currier-2026
Currier BS, D'Souza AC, Singh MAF, et al. American College of Sports Medicine
Position Stand. Resistance Training Prescription for Muscle Function,
Hypertrophy, and Physical Performance in Healthy Adults: An Overview of
Reviews. *Med Sci Sports Exerc.* 2026;58(4):851-872.
doi:10.1249/MSS.0000000000003897. PMID 41843416.
- Type: umbrella review (137 systematic reviews, > 30,000 participants,
  healthy adults, randomized trials ≥ 6 weeks). Updates the 2009 ACSM stand.
- Found: strength enhanced by loads ≥ 80 % 1RM, full range of motion, 2–3
  sets, exercise early in the session, ≥ 2 sessions/week. Hypertrophy
  enhanced by ≥ 10 sets/week and eccentric overload. Training to momentary
  fatigue, periodization, set structure and time under tension did not
  consistently change outcomes.
- Supports: volume and strength reference lines; no "train to failure" rule.
- Level: high. Read: abstract.

### pelland-2026
Pelland JC, Remmert JF, Robinson ZP, Hinson SR, Zourdos MC. The Resistance
Training Dose Response: Meta-Regressions Exploring the Effects of Weekly
Volume and Frequency on Muscle Hypertrophy and Strength Gains. *Sports Med.*
2026;56(2):481-505 (online 2025-12-04). doi:10.1007/s40279-025-02344-w.
PMID 41343037.
- Type: Bayesian multilevel meta-regressions, 67 studies, 2058 participants
  (79 % male, mean age 25). Data and code on OSF. Authors note they are
  fitness coaches and writers.
- Found: counting indirect sets as 0.5 ("fractional") fit best. Gains in size
  and strength rise with weekly volume, with diminishing returns, much more
  pronounced for strength. Frequency raised strength (diminishing returns);
  its effect on hypertrophy was compatible with negligible.
- Supports: fractional set counting; the shape of the volume reference.
- Level: moderate. Read: abstract.

### robinson-2024
Robinson ZP, Pelland JC, Remmert JF, et al. Exploring the Dose-Response
Relationship Between Estimated Resistance Training Proximity to Failure,
Strength Gain, and Muscle Hypertrophy: A Series of Meta-Regressions.
*Sports Med.* 2024;54(9):2209-2231. doi:10.1007/s40279-024-02069-2.
PMID 38970765.
- Type: exploratory meta-regressions; RIR was estimated from study
  descriptions.
- Found: hypertrophy increased as sets ended closer to failure; strength
  gains were similar across a wide RIR range. Authors urge caution.
- Supports: recording RIR; RIR matters for size, not strength.
- Level: moderate for the direction, low for any exact slope. Read: abstract.

### refalo-2023
Refalo MC, Helms ER, Trexler ET, Hamilton DL, Fyfe JJ. Influence of
Resistance Training Proximity-to-Failure on Skeletal Muscle Hypertrophy: A
Systematic Review with Meta-analysis. *Sports Med.* 2023;53(3):649-665.
doi:10.1007/s40279-022-01784-y. PMID 36334240.
- Type: meta-analysis, 15 studies.
- Found: training to momentary failure was not superior to non-failure for
  hypertrophy (ES 0.12, 95 % CI −0.13 to 0.37); trivial advantage for "set
  failure" under any definition (ES 0.19); relationship possibly non-linear.
- Supports: no "train to failure" rule.
- Level: moderate. Read: abstract.

### refalo-2024
Refalo MC, Helms ER, Robinson ZP, Hamilton DL, Fyfe JJ. Similar muscle
hypertrophy following eight weeks of resistance training to momentary
muscular failure or with repetitions-in-reserve in resistance-trained
individuals. *J Sports Sci.* 2024;42(1):85-101.
doi:10.1080/02640414.2024.2321021. PMID 38393985.
- Type: within-subject randomized trial, 18 trained adults, 8 weeks.
- Found: quadriceps growth was the same when stopping at 1–2 RIR as at
  failure; failure caused more acute fatigue.
- Supports: stopping 1–2 RIR short is enough.
- Level: low (single small trial). Read: abstract.

### halperin-2022
Halperin I, Malleron T, Har-Nir I, et al. Accuracy in Predicting Repetitions
to Task Failure in Resistance Exercise: A Scoping Review and Exploratory
Meta-analysis. *Sports Med.* 2022;52(2):377-390.
doi:10.1007/s40279-021-01559-x. PMID 34542869.
- Type: scoping review and exploratory meta-analysis, 12 studies, 414
  participants.
- Found: people underpredicted reps to failure by 0.95 reps (95 % CI 0.17–
  1.73), with large heterogeneity (I² 97.9 %); between-person SD 1.45 reps.
  More accurate near failure, at ≤ 12 reps and in later sets; training status
  did not matter.
- Supports: an RIR uncertainty of about ±1 rep in e1RM ranges; trusting RIR
  more at low RIR and low reps.
- Level: moderate. Read: abstract.

### zourdos-2016
Zourdos MC, Klemp A, Dolan C, et al. Novel Resistance Training-Specific
Rating of Perceived Exertion Scale Measuring Repetitions in Reserve.
*J Strength Cond Res.* 2016;30(1):267-275. doi:10.1519/JSC.0000000000001049.
PMID 26049792.
- Type: cross-sectional, 29 participants (squat).
- Found: defines RPE 10 = 0 RIR, RPE 9 = 1 RIR, …; RPE related inversely to
  bar velocity (r = −0.88 experienced, −0.77 novices).
- Supports: the RPE ↔ RIR conversion (a convention).
- Level: low as validation. Read: abstract.

### helms-2016
Helms ER, Cronin J, Storey A, Zourdos MC. Application of the Repetitions in
Reserve-Based Rating of Perceived Exertion Scale for Resistance Training.
*Strength Cond J.* 2016;38(4):42-49. doi:10.1519/SSC.0000000000000218.
PMID 27531969.
- Type: practitioner article.
- Supports: how to use RIR/RPE in a training log.
- Level: low. Read: abstract.

### helms-2017
Helms ER, Storey A, Cross MR, et al. RPE and Velocity Relationships for the
Back Squat, Bench Press, and Deadlift in Powerlifters. *J Strength Cond Res.*
2017;31(2):292-297. doi:10.1519/JSC.0000000000001517. PMID 27243918.
- Type: cross-sectional, 15 powerlifters.
- Found: RPE related strongly to %1RM (r = 0.88–0.91) on all three lifts.
- Supports: RPE/RIR as an intensity signal.
- Level: low. Read: abstract.

### schoenfeld-2017-volume
Schoenfeld BJ, Ogborn D, Krieger JW. Dose-response relationship between
weekly resistance training volume and increases in muscle mass: A systematic
review and meta-analysis. *J Sports Sci.* 2017;35(11):1073-1082.
doi:10.1080/02640414.2016.1210197. PMID 27433992.
- Type: meta-regression, 15 studies.
- Found: each extra weekly set added about 0.37 % to the gain; graded
  dose-response.
- Supports: volume reference (now refined by pelland-2026).
- Level: moderate. Read: abstract.

### ralston-2017
Ralston GW, Kilgore L, Wyatt FB, Baker JS. The Effect of Weekly Set Volume on
Strength Gain: A Meta-Analysis. *Sports Med.* 2017;47(12):2585-2601.
doi:10.1007/s40279-017-0762-7. PMID 28755103.
- Type: meta-analysis, 9 studies.
- Found: graded dose-response between weekly sets and strength gain.
- Level: moderate. Read: abstract.

### schoenfeld-2019-frequency
Schoenfeld BJ, Grgic J, Krieger J. How many times per week should a muscle be
trained to maximize muscle hypertrophy? A systematic review and meta-analysis
of studies examining the effects of resistance training frequency.
*J Sports Sci.* 2019;37(11):1286-1295. doi:10.1080/02640414.2018.1555906.
PMID 30558493.
- Type: meta-analysis, 25 studies.
- Found: at equal volume, frequency did not meaningfully change hypertrophy.
- Supports: no frequency target for hypertrophy.
- Level: moderate. Read: abstract.

### schoenfeld-2017-load
Schoenfeld BJ, Grgic J, Ogborn D, Krieger JW. Strength and Hypertrophy
Adaptations Between Low- vs. High-Load Resistance Training: A Systematic
Review and Meta-analysis. *J Strength Cond Res.* 2017;31(12):3508-3523.
doi:10.1519/JSC.0000000000002200. PMID 28834797.
- Type: meta-analysis, 21 studies (all sets to failure).
- Found: 1RM gains favoured heavy loads (> 60 % 1RM); hypertrophy similar
  across loads.
- Supports: volume counted regardless of load; e1RM tracks strength, not
  size.
- Level: moderate. Read: abstract.

### reynolds-2006
Reynolds JM, Gordon TJ, Robergs RA. Prediction of one repetition maximum
strength from multiple repetition maximum testing and anthropometry.
*J Strength Cond Res.* 2006;20(3):584-592. doi:10.1519/R-15304.1.
PMID 16937972.
- Type: validation study, 70 adults aged 18–69, bench and leg press.
- Found: load falls non-linearly with reps; 5RM predicted 1RM best; no more
  than 10 reps should be used in linear equations.
- Supports: e1RM only from sets with ≤ 10 reps to failure.
- Level: moderate for chest and leg press; low when extended to other lifts.
  Read: abstract.

### lesuer-1997
LeSuer DA, McCormick JH, Mayhew JL, Wasserstein RL, Arnold MD. The Accuracy
of Prediction Equations for Estimating 1-RM Performance in the Bench Press,
Squat, and Deadlift. *J Strength Cond Res.* 1997;11(4):211-213.
doi:10.1519/00124278-199711000-00001.
- Not in PubMed; citation verified on Crossref. Secondary sources report that
  the equations underestimated deadlift 1RM. **Not yet read**; no level until
  read (abstract or the library copy).

### epley-1985, brzycki-1993
- Brzycki M. Strength Testing—Predicting a One-Rep Max from Reps-to-Fatigue.
  *J Phys Educ Recreat Dance.* 1993;64(1):88-90.
  doi:10.1080/07303084.1993.10606684. Citation verified; not read.
- Epley B. *Poundage Chart.* Boyd Epley Workout, 1985. Widely attributed;
  could not be verified online.
- Both equations were published without validation data of their own;
  their use rests on later validation studies (reynolds-2006). In the app
  they are conventions with a stated rep limit.

### marzagao-2026
Marzagao T. A Weight-Dependent 1RM Prediction Equation Optimized on 303,494
Near-Failure Sets Across 388 Exercises. arXiv:2603.17495, 2026-03-18
(preprint).
- Type: observational data from a consumer fitness app; no measured 1RMs;
  fitted for internal consistency.
- Found: a conversion factor that depends on load was 17–22 % more
  consistent than four classical equations; classical equations miss how the
  reps-to-%1RM relation changes with load.
- Supports: a candidate for a later e1RM version, compared side by side.
- Level: low. Read: abstract.

### singer-2024
Singer A, Wolf M, Generoso L, et al. Give it a rest: a systematic review with
Bayesian meta-analysis on the effect of inter-set rest interval duration on
muscle hypertrophy. *Front Sports Act Living.* 2024;6:1429789.
doi:10.3389/fspor.2024.1429789. PMID 39205815.
- Type: Bayesian meta-analysis, 9 randomized studies (19 measurements),
  healthy adults, all other variables controlled.
- Found: large overlap between rest durations with high heterogeneity; a
  small benefit to resting more than 60 s, possibly through more volume load;
  no appreciable difference beyond 90 s.
- Supports: default rest timer of 2 min (above 90 s), freely adjustable.
- Level: low (few small studies, wide intervals). Read: abstract.

### Secondary sources (not graded on their own)
- **nuckols-2025:** Nuckols G. More Training, More Gaining: Everything You
  Need to Know About Training Volume. *Stronger by Science*, 2025-06-23
  (updated 2026-01-27). https://www.strongerbyscience.com/volume/ . Read:
  title and summary only; to read for its primary sources.
- **rp-landmarks:** Renaissance Periodization. Training Volume Landmarks for
  Muscle Growth (MV, MEV, MAV, MRV).
  https://rpstrength.com/blogs/articles/training-volume-landmarks-muscle-growth .
  Coaching heuristics; the per-muscle numbers are not validated. Level: low.
  Read: summary only.
