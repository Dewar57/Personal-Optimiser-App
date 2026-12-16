# Evidence register: circadian and caffeine timing

Sources for the circadian engine (M4: chronotype, DLMO window, alignment),
the caffeine model (§5.3), the light and sleep inputs (D20) and D17's
caffeine copy. Levels follow `README.md`. Citations were verified on
2026-12-16 against PubMed. "Read" says how far each one was read; unless
stated, the abstract.

This register also answers the spec's open question "DLMO offset constant
and its uncertainty (D21): short literature pass before M4".

## Summary: what the app does with it

| App feature | Rule | Level | Main sources |
| --- | --- | --- | --- |
| Chronotype (MSFsc) | MCTQ mid-sleep on free days, corrected for sleep debt, as the chronotype measure; shown as a time, not a category | moderate (correlates with measured circadian phase, r ≈ 0.68, and is stable over months) | roenneberg-2003, kantermann-2015, kantermann-2018 |
| DLMO window (D21) | Estimate placed about 2 h before habitual sleep onset, shown as a window of at least ±1.5 h, quality `estimated`, confidence `low`, and lower still when work-day and free-day sleep differ a lot. D21 was updated to this on 2026-12-16 | moderate (the ~2 h interval in people on self-chosen schedules); low (applied to work-constrained sleep, where sleep timing predicts phase much less well) | sletten-2010, burgess-2005, kantermann-2015, cheng-2021 |
| DLMO accuracy copy | Say the window can be off by hours; a measured CBTmin or melatonin profile overrides it | moderate | cheng-2021, burgess-2005 |
| Social jetlag | Shown as a descriptive number (work-day vs free-day mid-sleep), with no health claim attached | low (associations are observational) | roenneberg-2012 |
| Sleep regularity | Optional descriptive metric; irregular sleep goes with later circadian timing | low | phillips-2017 |
| Sleep duration reference | 7 or more hours per night for adults, as a reference line | high (consensus statement built on systematic reviews) | watson-2015 |
| Evening light (D20) | Categorical input only (bright / dim / filtered). Copy may say that ordinary room light in the hours before bed delays melatonin onset and shortens melatonin duration, and that light-emitting screens before bed delay sleep and circadian timing. No lux numbers | moderate (room light); low (screens) | gooley-2011, chang-2015 |
| Morning outdoor light | Minutes outdoors in the morning as an input; copy may say that light after the body-clock low point shifts the clock earlier and that more daylight goes with earlier sleep timing | moderate (direction of the light response); low (the size of any personal shift) | khalsa-2003, roenneberg-2003 |
| Caffeine half-life | Default 5 h is an `assumed` constant, shown as a range. Copy may say that clearance varies widely between people, that smoking speeds it up and oral contraceptives slow it down | moderate (that variation is large and these two factors matter); unknown (the 5 h value itself) | nehlig-2018, grzegorzewski-2021 |
| Caffeine and sleep (D17) | Keep the residual curve rather than one fixed cutoff, and add the measured guidance: about 107 mg (a cup of coffee) at least ~9 h before bed and about 220 mg (a pre-workout serving) at least ~13 h before bed to avoid losing sleep time; 400 mg still disturbed sleep when taken 6 h before bed | moderate | gardiner-2023, drake-2013 |
| Caffeine dose notes (D17) | 400 mg/day and 200 mg single-dose references; a note when one dose exceeds 200 mg; the ~100 mg near-bedtime finding | see `nutrition.md` | efsa-2015-caffeine, guest-2021 |

## Sources

### roenneberg-2003, kantermann-2015, kantermann-2018
- Roenneberg T, Wirz-Justice A, Merrow M. Life between clocks: daily temporal patterns of human chronotypes. *J Biol Rhythms* 2003;18(1):80-90. doi:10.1177/0748730402239679. PMID 12568247.
- Kantermann T, Sung H, Burgess HJ. Comparing the Morningness-Eveningness Questionnaire and Munich ChronoType Questionnaire to the Dim Light Melatonin Onset. *J Biol Rhythms* 2015;30(5):449-53. doi:10.1177/0748730415597520. PMID 26243627.
- Kantermann T, Eastman CI. Circadian phase, circadian period and chronotype are reproducible over months. *Chronobiol Int* 2018;35(2):280-288. doi:10.1080/07420528.2017.1400979. PMID 29148844.
- Type: Questionnaire development, 500 respondents (Roenneberg); validation against measured melatonin onset, 60 adults including 24 with delayed sleep phase disorder (Kantermann 2015); repeated laboratory measurement in 18 adults 9 months to 3 years apart (Kantermann 2018).
- Found: The MCTQ records sleep times on work and free days separately; late types build up sleep debt on work days and sleep longer on free days, and more time outdoors goes with earlier sleep. Corrected free-day mid-sleep (MSFsc) correlated with measured melatonin onset at r = 0.68, about the same as the older morningness questionnaire (r = −0.70); the two plus age explained 60 % of the variance in melatonin onset. Circadian phase, period and chronotype were reproducible over months.
- Supports: MSFsc as the app's chronotype measure, shown as a time with uncertainty.
- Level: moderate (validation against the reference measure, with wide individual scatter). Read: abstracts.

### sletten-2010, burgess-2005
- Sletten TL, Vincenzi S, Redman JR, et al. Timing of sleep and its relationship with the endogenous melatonin rhythm. *Front Neurol* 2010;1:137. doi:10.3389/fneur.2010.00137. PMID 21188265.
- Burgess HJ, Eastman CI. The dim light melatonin onset following fixed and free sleep schedules. *J Sleep Res* 2005;14(3):229-37. doi:10.1111/j.1365-2869.2005.00470.x. PMID 16120097.
- Type: Laboratory melatonin assessment after 3 weeks on a chosen early or late schedule, 28 young adults (Sletten); 120 young adults on fixed or free sleep schedules plus a 23-person test sample (Burgess).
- Found: Melatonin onset came about 2 h before sleep onset on average, and that interval held when the whole schedule moved 2 h later, but the spread was much wider in the late group (4.5 h vs 2.4 h). Sleep times predicted melatonin onset well only in people sleeping at times of their own choosing (onset vs wake time r = 0.70, and a regression predicted it within 1.5 h in 96 % of an independent sample); in people on work-constrained schedules the correlation was much weaker (r = 0.44).
- Supports: the DLMO window placed about 2 h before habitual sleep onset (D21), with a wide window and low confidence, especially when sleep is work-constrained.
- Level: moderate (the interval itself); low (applying it to work-constrained sleep). Read: abstracts.

### cheng-2021
- Cheng P, Walch O, Huang Y, et al. Predicting circadian misalignment with wearable technology: validation of wrist-worn actigraphy and photometry in night shift workers. *Sleep* 2021;44(2):zsaa180. doi:10.1093/sleep/zsaa180. PMID 32918087.
- Type: Validation study, 45 night-shift workers, model predictions against measured melatonin onset.
- Found: A model using movement and light data agreed with measured melatonin onset about twice as well as using average sleep timing as a proxy, but still had an average error of 2.9 h, with 76 % of predictions within 2 h.
- Supports: showing the DLMO window as wide and clearly labelled as an estimate. The population is shift workers, so the error figures are an outer bound rather than a direct estimate for a day worker.
- Level: moderate (validation study, population mismatch). Read: abstract.

### roenneberg-2012, phillips-2017
- Roenneberg T, Allebrandt KV, Merrow M, Vetter C. Social jetlag and obesity. *Curr Biol* 2012;22(10):939-43. doi:10.1016/j.cub.2012.03.038. PMID 22578422.
- Phillips AJK, Clerx WM, O'Brien CS, et al. Irregular sleep/wake patterns are associated with poorer academic performance and delayed circadian and sleep/wake timing. *Sci Rep* 2017;7(1):3216. doi:10.1038/s41598-017-03171-4. PMID 28607474.
- Type: Large epidemiological survey (Roenneberg); 30-day observational study of 61 undergraduates with melatonin onset measured in two subgroups (Phillips).
- Found: Social jetlag went with higher BMI beyond sleep duration. Students with the most irregular sleep had melatonin onset about 2.6 h later and a lower day-night swing in light exposure than the most regular ones.
- Supports: social jetlag and a regularity metric shown as descriptive numbers, with no causal or health claim.
- Level: low (observational, and the student sample does not match the user). Read: abstracts.

### watson-2015
- Watson NF, Badr MS, Belenky G, et al. Joint Consensus Statement of the American Academy of Sleep Medicine and Sleep Research Society on the Recommended Amount of Sleep for a Healthy Adult: Methodology and Discussion. *Sleep* 2015;38(8):1161-83. doi:10.5665/sleep.4886. PMID 26194576.
- Type: Consensus statement built on systematic reviews of the sleep-duration literature.
- Found: Adults should sleep 7 or more hours a night regularly to promote optimal health.
- Supports: a 7-hour reference line on the sleep input; no claim about an individual optimum.
- Level: high. Read: abstract (the methodology paper; the one-page statement itself was not read separately).

### gooley-2011, chang-2015
- Gooley JJ, Chamberlain K, Smith KA, et al. Exposure to room light before bedtime suppresses melatonin onset and shortens melatonin duration in humans. *J Clin Endocrinol Metab* 2011;96(3):E463-72. doi:10.1210/jc.2010-2098. PMID 21193540.
- Chang AM, Aeschbach D, Duffy JF, Czeisler CA. Evening use of light-emitting eReaders negatively affects sleep, circadian timing, and next-morning alertness. *Proc Natl Acad Sci U S A* 2015;112(4):1232-7. doi:10.1073/pnas.1418490112. PMID 25535358.
- Type: Comparison of melatonin profiles in 116 adults living under room light (< 200 lux) or dim light (< 3 lux) in a research unit (Gooley); controlled crossover of an e-reader versus a printed book before bed (Chang).
- Found: Room light in the 8 h before bed delayed melatonin onset in 99 % of people and shortened melatonin duration by about 90 min; light during usual sleep hours suppressed melatonin by more than half in most trials. Reading from a light-emitting device before bed lengthened time to fall asleep, suppressed melatonin, delayed circadian timing and left people less alert the next morning.
- Supports: the categorical evening-light input (D20) and its copy, with no lux estimates.
- Level: moderate (room light); low (screens: small controlled sample). Read: abstracts.

### khalsa-2003
- Khalsa SB, Jewett ME, Cajochen C, Czeisler CA. A phase response curve to single bright light pulses in human subjects. *J Physiol* 2003;549(Pt 3):945-52. doi:10.1113/jphysiol.2003.040477. PMID 12717008.
- Type: Laboratory study, 21 entrained adults, single bright-light pulses across the circadian cycle.
- Found: Light before the body-temperature minimum shifted the clock later, light after it shifted the clock earlier, and the total swing was about 5 h. No prolonged insensitive stretch during the subjective day.
- Supports: the direction of the morning-light and evening-light alignment hints. The study used 6.7 h of very bright light, so it says nothing about how much a short time outdoors shifts a person's clock.
- Level: moderate (controlled, but the dose is far above everyday exposure). Read: abstract.

### nehlig-2018, grzegorzewski-2021
- Nehlig A. Interindividual Differences in Caffeine Metabolism and Factors Driving Caffeine Consumption. *Pharmacol Rev* 2018;70(2):384-411. doi:10.1124/pr.117.014407. PMID 29514871.
- Grzegorzewski J, Bartsch F, Köller A, König M. Pharmacokinetics of Caffeine: A Systematic Analysis of Reported Data for Application in Metabolic Phenotyping and Liver Function Testing. *Front Pharmacol* 2021;12:752826. doi:10.3389/fphar.2021.752826. PMID 35280254.
- Type: Narrative pharmacology review (Nehlig); systematic data analysis of 141 publications, about 4,700 individuals (Grzegorzewski).
- Found: Caffeine pharmacokinetics vary widely between people, mostly through the CYP1A2 enzyme that handles about 95 % of it, and are affected by age, sex and hormones, smoking, liver disease, obesity, diet and many medicines. Pooled data show smoking speeds up clearance and shortens the elimination half-life, while oral contraceptives do the opposite, consistently across 50 years of studies.
- Supports: showing the half-life as a user-editable range rather than one number, and naming smoking and hormonal contraceptives as modifiers. Neither abstract gives a single population half-life, and the pooled values sit in figures that were not read, so the 5 h default stays an `assumed` app constant.
- Level: moderate (that variation is large and what drives it); unknown (the 5 h value itself). Read: abstracts, plus the methods and results text of Grzegorzewski (figures not read).

### gardiner-2023, drake-2013
- Gardiner C, Weakley J, Burke LM, et al. The effect of caffeine on subsequent sleep: A systematic review and meta-analysis. *Sleep Med Rev* 2023;69:101764. doi:10.1016/j.smrv.2023.101764. PMID 36870101.
- Drake C, Roehrs T, Shambroom J, Roth T. Caffeine effects on sleep taken 0, 3, or 6 hours before going to bed. *J Clin Sleep Med* 2013;9(11):1195-200. doi:10.5664/jcsm.3170. PMID 24235903.
- Type: Meta-analysis of 24 studies (Gardiner); placebo-controlled trial of 400 mg at three times of day, sleep measured at home (Drake).
- Found: Caffeine cut total sleep time by 45 min and sleep efficiency by 7 %, added 9 min to falling asleep and 12 min of waking in the night, and shifted sleep towards lighter stages. To avoid losing sleep time, the review's models put a 107 mg coffee at least 8.8 h before bed and a 217.5 mg pre-workout serving at least 13.2 h before bed. In the trial, 400 mg disturbed sleep even 6 h before bedtime.
- Supports: the D17 copy and the bedtime residual display: the cutoff is dose-dependent, which is why the app models the residual rather than naming one hour. The review's hour figures are derived from its models, not measured directly.
- Level: moderate. Read: abstracts.

### Secondary sources (not graded on their own)
- The Rise by Performance sleep and routine chapters (Česlík A, *Performance
  Lifestyle 3.0*) and the caffeine chat behind D17 were leads only; notes in
  the private library repo (`notes/verification-circadian.md`). Level: low on
  their own.
