# Evidence register: strength

Sources for the strength engine (M3b) and logger (M3c). Levels follow
`README.md`. Citations were verified on 2026-12-13 (batch 2026-12-16 added from the book digest) against PubMed, Crossref
or arXiv; the evidence run of 2026-12-24 on the pages named in each entry; reynolds-2006 was read in full on 2026-12-26. "Read" says how far each one was read.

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
| RIR ≤ 4 trust limit (e1RM confidence) | Confidence in an e1RM stays `moderate` only when RIR is known and ≤ 4 (`E1RM_MODERATE_MAX_RIR`). A convention, informed by halperin-2022, which gives no 4-RIR threshold (only better accuracy near failure and at ≤ 12 reps) | convention | halperin-2022 |
| Hard-set threshold | A set is hard at RIR ≤ 4 (adjustable in Settings; `hardSetMaxRir`; `volume.ts`, `effort.ts`, `VolumeTable.tsx`). A convention; no cited source gives this threshold | convention | none |
| Drop sets in volume | Drop sets count like working sets in weekly hard sets; only warm-ups are excluded (`strength-volume-v1`). A convention | convention | none |
| Estimated 1RM | Epley/Brzycki-type equations, shown as a range; Epley as the point value is a convention (`e1rm-v6`). Evidence: lift class (bench and leg press validated, other lifts extended) and ≤ 10 reps to failure (reynolds-2006: no more than 10 reps in linear equations), on the leg press ≤ 5 since `e1rm-v7`; sets with 11–15 reps to failure are still estimated, with `low` evidence; none beyond 15. Epley and Brzycki themselves were tested at 5 reps only; by the study's own averages at 10 reps they fit the bench press but run 6–7 % low on the leg press, so the leg press is `low` above 5 reps to failure, and the basis says why (decision 53). Confidence: RIR known and ≤ 4 (and, as before, ≤ 10 reps to failure) | moderate (bench press ≤ 10 reps to failure, leg press ≤ 5); low (beyond that, or other exercises) | reynolds-2006, lesuer-1997, epley-1985, brzycki-1993, marzagao-2026 |
| Progress flag (`stall-v1`) | "Progressing" when a record (e1RM, load at a rep count, reps at a load) was beaten in the last 4 weeks; "No new record lately" when there were ≥ 3 sessions in that window and none was beaten; otherwise "Not enough data". A heuristic: no new record is not proof that progress stopped. The 4-week window and the 3-session count are conventions (`DEFAULT_PROGRESS_CONFIG`, `progress.ts`); no cited source gives them | low (heuristic; window and session count are conventions) | none |
| Rest between sets | Default rest timer 2 min, adjustable; rest > 60 s gave slightly more growth, no clear difference beyond 90 s | low | singer-2024 |
| Volume landmarks (MEV/MAV/MRV) | Not used as targets; at most a labelled coaching heuristic in 1.1 planning | low | rp-landmarks |
| Tempo | No tempo default; optional tempo field. Rep durations of 0.5–8 s gave similar growth; very slow reps (> 10 s) probably worse | moderate | schoenfeld-2015-tempo |
| Range of motion | Exercise default = full ROM; "lengthened partials" only as a named variation. Full ROM is trivially better overall; a long-length partial advantage for growth is uncertain | moderate (default); low (partials) | wolf-2023, pinto-2012, bloomquist-2013, mcmahon-2014 |
| Load range | Hard sets count regardless of load; low-load sets count only when taken close to failure; heavy loads for strength | moderate (via schoenfeld-2017-load); low (failure at low load) | schoenfeld-2014-loads, lasevicius-2018, lasevicius-2022 |
| Minimum dose (1.1 planning) | A "minimum dose" template: about 1 hard set per lift 1–3×/week maintains or builds 1RM in trained men; growth needs more volume | moderate (strength); low (growth floor ≥ 4 sets/muscle/week) | androulakis-2020, schoenfeld-2019-volume, iversen-2021 |
| Autoregulation (1.1 planning) | RIR/RPE-based load targets may be offered; similar or slightly better strength than fixed %1RM | low | helms-2018-rpe, graham-2021 |
| Failure on main lifts | No failure rule; non-failure training gives equal or slightly better strength | moderate | davies-2016, pareja-blanco-2017 |
| Frequency and strength | Frequency raises strength mainly through extra volume; no frequency target | moderate | grgic-2018-freq |
| Warm-up stretching | Warm-up builder caps static stretching before lifting at < 60 s per muscle; longer stretching after training | moderate | kay-2012, chaabene-2019 |
| Machines vs free weights | Machine and free-weight versions are interchangeable for volume counting | low | hernandez-2023 |
| Self-selected loads | Prompt for RIR on each set; people tend to pick light loads (~53 % 1RM) when left to choose | moderate (exploratory) | steele-2022-loads |
| Valsalva caution | Exercise note for users reporting high blood pressure or heart disease: avoid long breath holds under heavy load; ask a doctor | low (conservative safety note) | narloch-1995 |
| Recovery tips | Foam rolling after hard sessions may reduce soreness; attentional focus and inter-set stretching are optional cues only | low | pearcey-2015, macdonald-2014, schoenfeld-2018-focus, evangelista-2019, vanevery-2022 |
| Myo-rep match set in volume (M3e) | One matched set (first set plus its mini-sets) counts as one hard set. No study supports "one": the only trial compared one myo-rep series with **three** straight sets and did not count sets. "One" is the cautious choice and probably counts too little | convention | none (bradshaw-2026 for context) |
| Myo-reps as a time saver (M3e copy) | Similar size and strength gains as three straight sets with about 29 % less volume load. Not "better" | low | bradshaw-2026 |
| Training load (`training-load-v1`, M3e) | Session minutes × session RPE (1–10, the whole session), in arbitrary units, compared only with Kuba's own earlier load | moderate (endurance and ball sports, against heart rate); low (lifting); low (climbing, `climbing.md`) | foster-2001, haddad-2017, mcguigan-2004 |
| Load inputs and split (D36 era, Kuba 2026-12-25) | A session RPE rated by Kuba counts as his own value; Apple's watch effort rating is used only where he rated nothing, `estimated`, with the number of such sessions stated next to the load. The 7- and 28-day figures are shown as a total and per area (climbing, lifting, other), each with its session count, and no verdict word or target band is attached | unknown (which rating fills a gap, and the per-area split: conventions); the load itself keeps the row above | foster-2001 |
| Training load: sums | Adding sports together, and the 7- and 28-day sums. No ratio, no risk number, no monotony or strain | convention | none |
| Training day or rest day (`training-day-v1`, M3g) | A day's type comes from the logged workouts, then a manual mark; a past day with neither counts as rest, `assumed`. Rules: *Conventions: training day* | convention | none |

## Conventions: training day (`training-day-v1`, M3g)

App rules, not findings, so each is a convention (level `unknown`,
`README.md`). Plan: `docs/plans/2026-12-22-m3g.md` (§3). The first rule that
fits decides.

| Order | Rule | Result | Status |
| --- | --- | --- | --- |
| 1 | A workout is logged on that day | training, `measured`, source `workout-log`; a mark cannot undo it | App convention. Any logged workout counts, whatever its length or load. |
| 2 | The day has a manual mark | as marked, `measured`, source `manual` | App convention (D33): for a planned session, and for climbing or running until M3f. |
| 3 | The current day, with neither | not known (`missing`); the targets use the rest-day fat value, as before | App convention: the day is not over. |
| 4 | A past day on or after the first logged workout, with neither | rest, `assumed`, source `default` | Owner decision (plan §11 Q1, Kuba 2026-12-22). A session nobody logged or marked is counted as rest. |
| 5 | An earlier day, with neither | not known (`missing`) | App convention, as before. |

- `measured` here means "logged or marked by Kuba", not a measured training
  load. The rules say nothing about recovery or about how hard a day was.
- What depends on it: the day-type fat values and so the carbohydrate
  remainder, both conventions themselves (`nutrition.md`, *Fat floor* and
  *Carbohydrate target*), and the training and rest averages. The TDEE does
  not use it.

## Conventions: myo-reps and training load (M3e)

App rules, not findings, unless the last column names a source.

| Rule | Status |
| --- | --- |
| A myo-rep match set counts as **one** hard set | App convention (Kuba, 2026-12-24), level `unknown`. In bradshaw-2026 one series replaced three straight sets per exercise without a clear difference, which points to more than one. But 11 men per group cannot show that they are equal, so no other number follows from it either. Its protocol also differs from ours: mini-sets of 2 to 5 reps until the target was missed, at most five; ours go on until the first set's reps are matched. The basis text says that the count may be too low (confirmed by Kuba, 2026-12-24) |
| A set with partial reps counts as **one**, a whole cluster set as **one**, a stretch as **zero** | App conventions (Kuba, 2026-12-23 for partials and stretches, 2026-12-25 for clusters), level `unknown`. No study was found that says how to count them |
| Load = minutes × session RPE | Method of foster-2001, who rates 0 to 10. The app keeps 1 to 10, as the spec and the stored records do, because 0 means rest (Kuba, 2026-12-24). Rated for the whole session. **Not** the RPE of a set, where 10 means 0 RIR: two different questions, so the form must not mix or prefill them |
| When it is asked: at the finish | App convention. The method asks about 30 minutes later (foster-2001, mcguigan-2004). In one study of high-intensity functional training, ratings given 0 to 20 minutes after were higher than at 30 (tibana-2018). Always asking at the same moment keeps the numbers comparable; the value stays editable |
| Minutes or RPE missing: no load | Rule 3; never filled in from an average |
| Lifting and climbing in one sum | App convention, level `unknown`. No study read here tests a sum over different sports. Each sport is shown on its own, with the sum next to it, labelled a convention (Kuba, 2026-12-24) |
| 7 and 28 days | App convention, level `unknown` |
| No ratio of the two, no monotony or strain, no injury risk | foster-2001 describes monotony and strain in a diary example and does not test them against an outcome. Studies on load ratios were not looked for |

## Sources

### bradshaw-2026
Bradshaw JT, Sanzo K, Barakat C, et al. Similar Strength and Hypertrophic
Adaptations in Less Time? Myo-Reps vs. Traditional Straight-Sets in
Resistance-Trained Men. *J Strength Cond Res.* 2026;40(6):638-649.
doi:10.1519/JSC.0000000000005388. PMID 42112925 (DOI and PMID from
`docs/research/notes/kuba-notes.md`; the rest checked on the journal's page).
- Type: randomized parallel-group trial, 22 trained men (11 per group), 8
  weeks, twice a week, flat and incline bench press and cable fly; plus an
  acute crossover with 9 men.
- Protocol: myo-reps = one set to failure at a 6–12RM load, 40 s rest, then
  mini-sets with 20 s rest until the target was missed, at most five.
  Straight sets = three sets to failure at the same load, 2 min rest.
- Found: 1RM rose by 4.9 % (myo-reps) and 4.6 %; no significant difference in
  muscle thickness, but the two sites pointed in opposite directions (+13.3
  against +3.4 %, and +2.7 against +6.7 %). Total volume load was 29 % lower
  with myo-reps.
- **How sets were counted: not stated.** The authors matched relative load and
  effort and report volume load instead of set counts.
- Limits: small, exploratory, chest only, food not monitored; a sponsor of one
  author supplied supplements. The reported acute times look too short for the
  stated rests, so they are not used here.
- Supports: offering myo-reps as a time saver. Not a set count.
- Level: low (single small trial). Read: full text (authors' copy on
  ResearchGate), by extracts.

### foster-2001
Foster C, Florhaug JA, Franklin J, et al. A New Approach to Monitoring
Exercise Training. *J Strength Cond Res.* 2001;15(1):109-115.
doi:10.1519/00124278-200102000-00019. PMID 11708692.
- Type: method comparison against summed heart-rate zones; 12 recreational
  cyclists (6 women), 14 male college basketball players.
- Found: session RPE × minutes followed the heart-rate score in steady and
  interval cycling and in basketball, with nearly overlapping regression
  lines, but was higher in absolute terms. The text gives no correlation.
- On lifting: **not tested.** The authors say heart rate cannot measure very
  intense work such as weight training and suggest that session RPE may.
- Supports: the formula, the 0–10 scale and the question about the whole
  session. The unit is arbitrary: not comparable with heart-rate loads.
- Level: moderate (validation of a method, small). Read: full text, by
  extracts.

### haddad-2017
Haddad M, Stylianides G, Djaoui L, Dellal A, Chamari K. Session-RPE Method for
Training Load Monitoring: Validity, Ecological Usefulness, and Influencing
Factors. *Front Neurosci.* 2017;11:612. doi:10.3389/fnins.2017.00612.
PMID 29163016.
- Type: mini review of 36 studies on validity and reliability; no
  meta-analysis and no quality rating.
- Found: agreement with heart-rate loads in many sports, ages and both sexes,
  but very uneven: from about r = 0.14 (intermittent taekwondo work, not
  significant) to 0.97 (karate). For resistance sessions in one listed study
  (Alexiou and Coutts 2008, not read itself) only about 0.25 to 0.52.
- Climbing: not mentioned.
- Supports: the method across endurance and ball sports; caution for lifting,
  where heart rate is itself a poor reference.
- Level: moderate (many validation studies that point the same way, but uneven
  in size; a review without a quality rating). Read: full text, checked 2026-12-24 for the points above.

### mcguigan-2004
McGuigan MR, Egan AD, Foster C. Salivary Cortisol Responses and Perceived
Exertion during High Intensity and Low Intensity Bouts of Resistance Exercise.
*J Sports Sci Med.* 2004;3(1):8-15. PMID 24497815. PMC3896117. No DOI.
- Type: randomized crossover, 17 young adults (9 women) with at least
  three weeks of lifting behind them; squat and bench press on a Smith machine.
- Found: session RPE 30 min after was 7.1 for 6 × 10 at 75 % 1RM and 1.9 for
  3 × 10 at 30 %; repeated sessions agreed closely (ICC 0.95, 95 % CI
  0.90–0.97).
- What it does not show: **minutes × RPE was not tested.** The authors
  multiplied RPE by sets, reps and weight, and that load did not correlate
  with cortisol. The two sessions also differed in volume.
- Supports: that a session RPE separates very hard from very easy lifting and
  repeats well. One author (Foster) developed the method.
- Level: low (small; an extreme contrast; indirect for our formula). Read:
  full text, by extracts.

### tibana-2018
Tibana RA, de Sousa NMF, Cunha GV, et al. Validity of Session Rating Perceived
Exertion Method for Quantifying Internal Training Load during High-Intensity
Functional Training. *Sports (Basel).* 2018;6(3):68.
doi:10.3390/sports6030068. PMC6162408.
- Type: validation against heart-rate zones in two short functional workouts,
  13 trained men.
- Found: the load followed the heart-rate load whether asked 0, 10, 20 or 30
  min after; the rating itself was lowest at 30 min.
- Supports: asking always at the same moment.
- Level: low. Read: full text, checked 2026-12-24 for the points above.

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
- Why ±1 rep and not the SD (`E1RM_RIR_ERROR_REPS = 1`; M3b plan,
  `docs/plans/2026-12-13-m3b.md`): the ±1 rep reflects how far self-reported
  RIR is off on average (about 1 rep, the 0.95 above). The point value is not
  shifted for that bias, because it varies widely between people and studies
  (I² 97.9 %; SD 1.45), so one correction would be wrong for most of them.
  The range carries the uncertainty instead.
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
- Type: validation study, 70 adults aged 18–69 (16 untrained, 37 circuit-
  trained, 17 volume-trained), barbell bench press and one plate-loaded Cybex
  leg press, 1, 5, 10 and 20RM to failure at a fixed pace of 30 reps a minute;
  a separate group of 20 for checking the equations.
- Found: load falls non-linearly with reps; 5RM predicted 1RM best; no more
  than 10 reps should be used in linear equations.
- **Were Epley and Brzycki tested? Yes, both** (Table 5, p. 591), in the 20
  people of the second group and **at 5RM only**; other equations were also run
  at 10RM. Scatter (S y.x) at 5RM: bench press 1.85 kg (Epley) and 1.79 kg
  (Brzycki), leg press 14.05 and 13.56 kg, close to the study's own equations
  (1.78 and 13.23 kg). In the text, Epley had among the smallest mean errors
  and Brzycki underestimated the leg press (p. 589).
- The printed formulas are the app's: Epley 1 + 0.033 × reps (the app: reps /
  30), Brzycki 1 / (1.0278 − 0.0278 × reps), which is 36 / (37 − reps).
- Our calculation for 10 reps, not the paper's. The average 10RM was 75.65 %
  of 1RM on the bench press and 70.10 % on the leg press (p. 587). Epley and
  Brzycki agree at 10 reps (load × 1.333), so on average they give 101 % of the
  true 1RM on the bench press but only 93–94 % on the leg press. The app's range
  for 10 reps to failure ends at load × 1.385; the average leg press needed
  × 1.43, outside it. At 5 reps both lifts are inside the range.
- Scatter at 10RM, also ours: at one rep count every linear equation is the
  load times a constant, so S y.x scales with that constant (this reproduces the
  Table 5 values). It gives about 3.8 kg on the bench press and 24 kg on the
  leg press for both equations, roughly double the 5RM values. For the same
  reason S y.x and R² do not show which equation is best.
- Limits: the 10RM was lifted in the same session as the 20RM, with 10 minutes
  between sets, so fatigue may have lowered it. The authors advise against using their
  own leg press equation on other machines.
- Supports: e1RM only from sets with ≤ 10 reps to failure on the bench press;
  on the leg press the support is good at 5 reps and weak at 10.
- Level: moderate for the bench press up to 10 reps to failure and for the leg
  press up to 5; low above that and when extended to other lifts (decision 53,
  2026-12-26; `e1rm-v7`).
  Read: full text (the published article on the author's university page,
  unm.edu/~rrobergs/478RMStrengthPrediction.pdf).

### lesuer-1997
LeSuer DA, McCormick JH, Mayhew JL, Wasserstein RL, Arnold MD. The Accuracy
of Prediction Equations for Estimating 1-RM Performance in the Bench Press,
Squat, and Deadlift. *J Strength Cond Res.* 1997;11(4):211-213.
doi:10.1519/00124278-199711000-00001.
- Not in PubMed; citation verified on Crossref. Crossref has no abstract; the
  abstract text was read via OpenAlex and checked against the publisher's
  abstract page (Ovid) on 2026-12-20.
- Type: validation study, 67 untrained college students (40 men, 27 women)
  in weight-training classes, after four practice sessions; 7 equations
  predicting 1RM from reps to fatigue on bench press, squat and deadlift.
- Found: predicted and achieved 1RM correlated highly on all three lifts
  (r > 0.95), but the mean difference was significantly different from zero
  for all but 2 equations on bench press and all but 1 on squat, and every
  equation underestimated the deadlift. The abstract does not name the
  equations, say which ones were accurate, or give the rep range.
- Supports: deadlift e1RM stays an extension and is likely biased low; the
  extended basis of the conventional deadlift (the lift tested; not Romanian
  or other variants) says that equations tend to underestimate deadlift 1RM
  (`e1rm-v5`). It does not support counting back squat as validated: 6 of
  the 7 equations were biased on squat in an untrained population, and
  reynolds-2006 validates bench and leg press only, so back squat stays
  `extended` (review-fixes plan §9 F5, Q1).
- Level: low (Kuba, 2026-12-21): one study, 67 untrained college students,
  abstract only. Read: abstract.

### epley-1985, brzycki-1993
- Brzycki M. Strength Testing—Predicting a One-Rep Max from Reps-to-Fatigue.
  *J Phys Educ Recreat Dance.* 1993;64(1):88-90.
  doi:10.1080/07303084.1993.10606684. Citation verified; not read.
- Epley B. Poundage chart. In: *Boyd Epley Workout.* Lincoln, NE: Body
  Enterprises; 1985:86. Citation as given by reynolds-2006 (reference 11); the
  original was not found online and is not read.
- Both equations were published without validation data of their own;
  their use rests on later validation studies (reynolds-2006, which tested both
  at 5RM). In the app
  they are conventions with a stated rep limit.
- Choosing Epley (rather than Brzycki or an average) for the point value is a
  convention; the e1RM basis says "Epley (convention) for the value"
  (`e1rm-v6`, review-fixes plan §9 F10).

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

### schoenfeld-2015-tempo
Schoenfeld BJ, Ogborn DI, Krieger JW. Effect of repetition duration during
resistance training on muscle hypertrophy: a systematic review and
meta-analysis. *Sports Med.* 2015;45(4):577-85.
doi:10.1007/s40279-015-0304-0. PMID 25601394.
- Type: meta-analysis, 8 studies, sets to failure.
- Found: similar growth with rep durations of 0.5–8 s; very slow reps
  (> 10 s) probably inferior; few controlled studies.
- Supports: no tempo default. Lead: Nippard, *Powerbuilding Technique
  Handbook* (2020), p13.
- Level: moderate. Read: abstract.

### wolf-2023
Wolf M, Androulakis-Korakakis P, Fisher J, Schoenfeld B, Steele J. Partial
Vs Full Range of Motion Resistance Training: A Systematic Review and
Meta-Analysis. *Int J Strength Cond.* 2023;3(1).
doi:10.47206/ijsc.v3i1.182. Not in PubMed; verified on Crossref.
- Type: pre-registered Bayesian multilevel meta-analysis.
- Found: trivial advantage of full over partial ROM (SMD 0.12, 95 % CI
  −0.02 to 0.26) across outcomes; possible growth benefit of partials at long
  muscle lengths (−0.28, CI −0.81 to 0.16); strength is ROM-specific.
- Supports: full ROM default; lengthened partials as a variation only.
  Lead: Nippard, *The Hypertrophy Handbook*.
- Level: moderate (default); low (partials). Read: abstract.

### pinto-2012, bloomquist-2013, mcmahon-2014
- Pinto RS, Gomes N, Radaelli R, et al. Effect of range of motion on muscle
  strength and thickness. *J Strength Cond Res.* 2012;26(8):2140-5.
  doi:10.1519/JSC.0b013e31823a3b15. PMID 22027847. RCT, 40 young men,
  elbow flexors: full ROM gave more 1RM; thickness similar.
- Bloomquist K, Langberg H, Karlsen S, et al. Effect of range of motion in
  heavy load squatting on muscle and tendon adaptations. *Eur J Appl
  Physiol.* 2013;113(8):2133-42. doi:10.1007/s00421-013-2642-7.
  PMID 23604798. RCT, 17 male students: deep squats gave more front-thigh
  growth than shallow squats.
- McMahon GE, Morse CI, Burden A, et al. Impact of range of motion during
  ecologically valid resistance training protocols on muscle size,
  subcutaneous fat, and strength. *J Strength Cond Res.* 2014;28(1):245-55.
  doi:10.1519/JSC.0b013e318297143a. PMID 23629583. RCT, 26 adults: longer
  ROM gave greater adaptations.
- Level: low each. Read: abstract.

### schoenfeld-2014-loads, lasevicius-2018, lasevicius-2022
- Schoenfeld BJ, Ratamess NA, Peterson MD, et al. Effects of different
  volume-equated resistance training loading strategies on muscular
  adaptations in well-trained men. *J Strength Cond Res.*
  2014;28(10):2909-18. doi:10.1519/JSC.0000000000000480. PMID 24714538.
  RCT, 17 trained men: 3 × 10RM and 7 × 3RM gave similar biceps growth;
  more 1RM bench with 3RM sets.
- Lasevicius T, Ugrinowitsch C, Schoenfeld BJ, et al. Effects of different
  intensities of resistance training with equated volume load on muscle
  strength and hypertrophy. *Eur J Sport Sci.* 2018;18(6):772-780.
  doi:10.1080/17461391.2018.1450898. PMID 29564973. Within-subject, 30 men:
  40–80 % 1RM grew alike; 20 % 1RM less.
- Lasevicius T, Schoenfeld BJ, Silva-Batista C, et al. Muscle Failure
  Promotes Greater Muscle Hypertrophy in Low-Load but Not in High-Load
  Resistance Training. *J Strength Cond Res.* 2022;36(2):346-351.
  doi:10.1519/JSC.0000000000003454. PMID 31895290. 25 untrained men: at
  30 % 1RM growth needed failure; at 80 % failure added nothing.
- Supports: hard sets counted regardless of load, with the low-load caveat.
  Lead: Nippard, *Specialization* programmes.
- Level: low each (consistent with schoenfeld-2017-load). Read: abstract.

### schoenfeld-2016-rest
Schoenfeld BJ, Pope ZK, Benik FM, et al. Longer Interset Rest Periods
Enhance Muscle Strength and Hypertrophy in Resistance-Trained Men.
*J Strength Cond Res.* 2016;30(7):1805-12. doi:10.1519/JSC.0000000000001272.
PMID 26605807.
- Type: RCT, 21 trained men, 8 weeks, 3 vs 1 min rest.
- Found: 3 min gave more squat and bench 1RM and more anterior-thigh growth.
- Supports: the 2-min default (with singer-2024); programmes with very short
  rest (e.g. Rise PT Zero) are flagged as departing from it.
- Level: low. Read: abstract.

### androulakis-2020
Androulakis-Korakakis P, Fisher JP, Steele J. The Minimum Effective Training
Dose Required to Increase 1RM Strength in Resistance-Trained Men: A
Systematic Review and Meta-Analysis. *Sports Med.* 2020;50(4):751-765.
doi:10.1007/s40279-019-01236-0. PMID 31797219.
- Type: systematic review and meta-analysis, 6 studies, trained men.
- Found: a single set (6–12 reps, about 70–85 % 1RM, to failure) 1–3×/week
  raised 1RM (overall about +12 kg, 95 % CI 8–16) over the short term.
- Supports: a "minimum dose" template for strength.
- Level: moderate (small meta-analysis). Read: abstract.

### schoenfeld-2019-volume, iversen-2021, androulakis-2021
- Schoenfeld BJ, Contreras B, Krieger J, et al. Resistance Training Volume
  Enhances Muscle Hypertrophy but Not Strength in Trained Men. *Med Sci
  Sports Exerc.* 2019;51(1):94-103. doi:10.1249/MSS.0000000000001764.
  PMID 30153194. RCT, 34 trained men: 1, 3 or 5 sets per exercise gave
  similar strength; growth rose with volume. Level: low.
- Iversen VM, Norum M, Schoenfeld BJ, Fimland MS. No Time to Lift?
  Designing Time-Efficient Training Programs for Strength and Hypertrophy:
  A Narrative Review. *Sports Med.* 2021;51(10):2079-2095.
  doi:10.1007/s40279-021-01490-1. PMID 34125411. Suggests ≥ 4 weekly sets
  per muscle (6–15 RM) as a time-efficient minimum. Level: low.
- Androulakis-Korakakis P, Michalopoulos N, Fisher JP, et al. The Minimum
  Effective Training Dose Required for 1RM Strength in Powerlifters. *Front
  Sports Act Living.* 2021;3:713655. doi:10.3389/fspor.2021.713655.
  PMID 34527944. Mixed methods; about 3–6 sets of 1–5 reps per lift per week
  at > 80 % 1RM, RPE 7.5–9.5. Level: low.
- Lead: Nippard, *The Essentials Program*. Read: abstract.

### helms-2018-rpe, graham-2021
- Helms ER, Byrnes RK, Cooke DM, et al. RPE vs. Percentage 1RM Loading in
  Periodized Programs Matched for Sets and Repetitions. *Front Physiol.*
  2018;9:247. doi:10.3389/fphys.2018.00247. PMID 29628895. RCT, 21 trained
  men: similar gains; probable small strength edge for RPE loading.
- Graham T, Cleather DJ. Autoregulation by "Repetitions in Reserve" Leads to
  Greater Improvements in Strength Over a 12-Week Training Program Than Fixed
  Loading. *J Strength Cond Res.* 2021;35(9):2451-2456.
  doi:10.1519/JSC.0000000000003164. PMID 31009432. RCT, 31 trained men:
  RIR-based squat loading beat fixed loading (back squat +10.8 % vs +7.1 %),
  with heavier average loads. Abstract read on Crossref.
- Supports: optional RIR-based load targets in 1.1. Lead: Nippard,
  *Powerbuilding 3.0*.
- Level: low (two small trials). Read: abstract.

### davies-2016, pareja-blanco-2017
- Davies T, Orr R, Halaki M, Hackett D. Effect of Training Leading to
  Repetition Failure on Muscular Strength: A Systematic Review and
  Meta-Analysis. *Sports Med.* 2016;46(4):487-502.
  doi:10.1007/s40279-015-0451-3. PMID 26666744. Meta-analysis, 8 studies:
  small advantage for non-failure training (ES 0.34); none when volume was
  matched. Level: moderate.
- Pareja-Blanco F, Rodríguez-Rosell D, Sánchez-Medina L, et al. Effects of
  velocity loss during resistance training on athletic performance, strength
  gains and muscle adaptations. *Scand J Med Sci Sports.* 2017;27(7):724-735.
  doi:10.1111/sms.12678. PMID 27038416. RCT, 22 men: 20 % velocity loss gave
  the same squat strength as 40 % with 40 % fewer reps (less vastus growth).
  Level: low.
- Read: abstract.

### grgic-2018-freq
Grgic J, Schoenfeld BJ, Davies TB, et al. Effect of Resistance Training
Frequency on Gains in Muscular Strength: A Systematic Review and
Meta-Analysis. *Sports Med.* 2018;48(5):1207-1220.
doi:10.1007/s40279-018-0872-x. PMID 29470825.
- Type: meta-analysis, 22 studies.
- Found: strength rose with frequency (ES 0.74 → 1.08 for 1 → 4+ ×/week),
  but not in volume-equated studies.
- Level: moderate. Read: abstract.

### kay-2012, chaabene-2019
- Kay AD, Blazevich AJ. Effect of acute static stretch on maximal muscle
  performance: a systematic review. *Med Sci Sports Exerc.*
  2012;44(1):154-64. doi:10.1249/MSS.0b013e318225cb27. PMID 21659901.
  Systematic review, 106 studies: < 30 s no effect (−1.1 %), 30–45 s no
  significant effect (−1.9 %), ≥ 60 s likely losses; many weak designs.
- Chaabene H, Behm DG, Negra Y, Granacher U. Acute Effects of Static
  Stretching on Muscle Strength and Power: An Attempt to Clarify Previous
  Caveats. *Front Physiol.* 2019;10:1468. doi:10.3389/fphys.2019.01468.
  PMID 31849713. Review: ≤ 60 s per muscle costs about 1–2 %, > 60 s about
  4–7.5 %.
- Supports: warm-up stretching cap. Lead: Horschig & Sonthana, *Rebuilding
  Milo* (2021), pp. 159–171.
- Level: moderate. Read: abstract.

### hernandez-2023
Hernández-Belmonte A, Martínez-Cava A, Buendía-Romero Á, et al. Free-Weight
and Machine-Based Training Are Equally Effective on Strength and Hypertrophy:
Challenging a Traditional Myth. *Med Sci Sports Exerc.*
2023;55(12):2316-2327. doi:10.1249/MSS.0000000000003271. PMID 37535335.
- Type: RCT, 38 trained men, 8 weeks.
- Found: equal strength and growth; joint discomfort fell in both groups.
- Level: low. Read: abstract.

### steele-2022-loads, steele-2017-rir
- Steele J, Malleron T, Har-Nir I, et al. Are Trainees Lifting Heavy Enough?
  Self-Selected Loads in Resistance Exercise: A Scoping Review and
  Exploratory Meta-analysis. *Sports Med.* 2022;52(12):2909-2923.
  doi:10.1007/s40279-022-01717-9. PMID 35790622. 18 studies, 368 people:
  self-selected loads averaged 53 % 1RM (CrI 49–58 %). Level: moderate
  (exploratory).
- Steele J, Endres A, Fisher J, et al. Ability to predict repetitions to
  momentary failure is not perfectly accurate, though improves with
  resistance training experience. *PeerJ.* 2017;5:e4105.
  doi:10.7717/peerj.4105. PMID 29204323. 141 people: reps to failure were
  underpredicted; accuracy tended to improve with experience. Level: low
  (halperin-2022 is the main RIR-accuracy source).
- Read: abstract.

### narloch-1995
Narloch JA, Brandstater ME. Influence of breathing technique on arterial
blood pressure during heavy weight lifting. *Arch Phys Med Rehabil.*
1995;76(5):457-62. doi:10.1016/s0003-9993(95)80578-8. PMID 7741618.
- Type: acute study, 10 male athletes, intra-arterial pressure, leg press.
- Found: mean 311/284 mmHg at 1RM with Valsalva vs 198/175 when exhaling.
- Supports: a caution note for users reporting high blood pressure; no
  treatment claim. Lead: Nippard, *Powerbuilding Technique Handbook*, p15.
- Level: low. Read: abstract.

### Recovery and cue sources (low, optional tips only)
- Pearcey GE, Bradbury-Squires DJ, Kawamoto JE, et al. Foam rolling for
  delayed-onset muscle soreness and recovery of dynamic performance
  measures. *J Athl Train.* 2015;50(1):5-13. doi:10.4085/1062-6050-50.1.01.
  PMID 25415413. 8 men, crossover.
- Macdonald GZ, Button DC, Drinkwater EJ, Behm DG. Foam rolling as a
  recovery tool after an intense bout of physical activity. *Med Sci Sports
  Exerc.* 2014;46(1):131-42. doi:10.1249/MSS.0b013e3182a123db.
  PMID 24343353. RCT, 20 trained men: less soreness, better ROM.
- Schoenfeld BJ, Vigotsky A, Contreras B, et al. Differential effects of
  attentional focus strategies during long-term resistance training. *Eur J
  Sport Sci.* 2018;18(5):705-712. doi:10.1080/17461391.2018.1447020.
  PMID 29533715. RCT, 30 untrained men: more elbow-flexor growth with an
  internal focus.
- Evangelista AL, De Souza EO, Moreira DCB, et al. Interset Stretching vs.
  Traditional Strength Training: Effects on Muscle Strength and Size in
  Untrained Individuals. *J Strength Cond Res.* 2019;33 Suppl 1:S159-S166.
  doi:10.1519/JSC.0000000000003036. PMID 30688865.
- Van Every DW, Coleman M, Rosa A, et al. Loaded inter-set stretch may
  selectively enhance muscular adaptations of the plantar flexors. *PLoS
  One.* 2022;17(9):e0273451. doi:10.1371/journal.pone.0273451.
  PMID 36048793.
- Aasa U, Svartholm I, Andersson F, Berglund L. Injuries among weightlifters
  and powerlifters: a systematic review. *Br J Sports Med.*
  2017;51(4):211-219. doi:10.1136/bjsports-2016-096037. PMID 27707741.
  Observational, low quality: 1.0–4.4 injuries per 1,000 h in powerlifting,
  similar to other non-contact sports. Used only to keep injury copy
  non-alarmist.
- Level: low each. Read: abstract.

### Leads for training load in lifting (abstracts only)
Sweet TW, Foster C, McGuigan MR, Brice G, *J Strength Cond Res* 2004;18(4):796-802
(PMID 15574104), and Day ML and others, *J Strength Cond Res* 2004;18(2):353-358
(PMID 15142026). Abstracts read 2026-12-24: in both, the session RPE rises with
the load in % 1RM, although the total work falls. So it follows the *intensity*
of lifting; neither abstract tests minutes × RPE. Sweet adds that it can come out lower
than the average of the ratings after each set. Read both in full before raising
the level for lifting.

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
- **Books (leads only):** Nippard J, *Powerbuilding Technique Handbook*
  (2020); Nippard J, *The Hypertrophy Handbook*; Nippard J, *The Essentials
  Program*; Nippard J, *Powerbuilding 3.0*; Horschig A, Sonthana K,
  *Rebuilding Milo* (Victory Belt, 2021). Notes in the private library repo
  (`notes/verification-strength.md`). Level: low on their own.
