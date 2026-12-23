# Kuba's own notes: programs, training theory, diet, hypertrophy plan (N1)

Sources: four files exported from the iPhone Notes app, read whole on 2026-12-23
(about 8,100 words, 39 links to 24 different addresses). Compared with the app repo at commit
`677d400` (`docs/evidence/`, `docs/roadmap.md`, the routine schema and the exercise library) and
with the library repo (`notes/verification-strength.md`, `verification-nutrition.md`,
`digest.md`, `workout-nutrition-pdfs.md`).

| Short name | File | What it is |
| --- | --- | --- |
| Programs | `Cvičení - programy.md` | seven training programs, two of them named after Will Tennyson |
| Theory | `Cvičení - teorie.md` | mostly three pasted English texts: a fitness FAQ by the maker of an app, a program-design answer, and "12 things I learned" |
| Plan | `HYPERTROFICKÝ PLÁN…md` | pasted Czech notes to a push/pull/legs plan; the linked videos are by Jakub Štěpánek, the author of the text is not named |
| Diet | `Strava.md` | own bullet points, a meal-timing article, and a pasted reply from a Czech diet service |

Left out on purpose: the working weights in the first program and the kcal and macro numbers
that belong to Kuba. This note ends in a public repo.

## 1. In short

- The pasted texts are a mix of ages. The basics hold (enough protein, enough sets, twice a week
  as a handy split, energy balance, sleep). What aged worst: full body as the best split, one-minute
  rests, a 30–60 s set with 8–15 reps, the 45-minute meal window, a low-GI diet as the best choice,
  stretching as a duty.
- Of 100 claims: 30 supported, 39 partly, 10 outdated, 3 debunked, 18 not checked (§4).
- **Nothing here changes a rule in our app.** Four points get new sources: deloads, sets per
  session, load or rep progression, and carbohydrate (§7).
- **The programs need five things our app cannot store yet** (§3): sets that differ within one
  exercise, weeks that differ, a set matched by myo-reps, a choice of exercises in one slot, and
  timed work. Weeks and timed holds are already in M3e; the rest are new or only partly planned.
- **Kuba decided on 2026-12-23:** not all seven programs have to go in, but the app must be able to
  run every *type* of workout in them. Everything still missing for that, myo-reps included, is
  approved for M3e (§3, last table).
- The diet service's kcal advice contradicts itself (D14), and the "hypertrophy plan" contains no
  exercises and no set counts.

## 2. The programs as structure

Set counts are mine, warm-ups not counted. Where a slot names two exercises, one is
picked (Kuba, 2026-12-23), so it counts once.

| # | Program | Days per week | Sets per session | Sets per week | Reps | Progression written down |
| --- | --- | --- | --- | --- | --- | --- |
| P1 | Full body | 3 | 22, 23, 26 | 71 | main lift 4–6, then 6–10, small muscles 10–15 | none |
| P2 | Upper/lower, longer | 4 | 25, 23, 25, 25 | 98 | main lifts 3–6, then 8, small muscles 12–15, one set pair of 20 | none |
| P3 | Upper/lower "strength" and "hypertrophy" | 4 | 16, 14, 13, 12 | 55 | 6–20 | none |
| P4 | Upper A / lower A | – | 23, 16 + 10 min abs | – | 6–8, 8–10, 12–15 | none; only the A days exist, Kuba found no B version |
| P5 | Will Tennyson, 4 days | 4 | 22–28 | 94, 98, 102 in weeks 1–3 | see below | yes |
| P6 | "Will Tenny", 5 days | 5 | 18, 20, 17–18, 17, 18 | 90–91 | 8–12 heavy, 12–15, 10–20 with myo-reps | none |
| P7 | Push/pull/legs + upper/lower, and PPL 2 | 5–6 | not given | not given | 5–8 and 8–12 | double progression, one example |

**P1.** Each day opens with one of deadlift, bench press or squat, then a second leg or push lift,
two back lifts, and arms and shoulders. Most large muscles come up two or three times a week; there is no calf or ab work.

**P2.** Two upper and two lower days, seven or eight exercises each. Two layouts of the week:
training on days 1, 2, 4, 6 or 1, 2, 5, 6. Lower B is the only day with jumps (three sets of
three) and with a set of 20.

**P3.** Every day starts with a full-body dynamic warm-up. The "strength" days use mostly 8–12 reps, so by our
register they are hypertrophy work: the strength reference is ≥ 80 % of 1RM (`currier-2026`). The names
should not be taken over.

**P5.** Three-week blocks. The first lift of the day goes from 4 sets of 8, to 5 of 6, to 6 of 5;
one to three further lifts keep 4 sets and go 12, 10, 8 reps; small exercises stay the same. After
week 3 the block starts again with 2.5–5 lb more. Loads rise inside the block while reps fall. No planned
deload, only when tired. One superset. Two rest days in a row at the end of the week.

**P6.** Upper, lower, upper, rest, lower, upper, rest. Arms are trained on leg days, side delts on
all three upper days. Many exercises are written "10–20 myo match": one hard set, then short-rest
mini-sets until the first set's reps are matched. Some slots have a heavy pair plus one lighter
set; pull-ups go from added weight to an assisted back-off set. Kuba's own remarks are in it: which
exercise to replace, grips, lowering tempo, how far to move.

**P7.** Only a frame: five-day and six-day orders of push, pull, legs, upper, lower, with the same advice
twice. The actual sets are "said in the video", which is not among the four links; Kuba does not know which one it
is and keeps the plan **only as inspiration**, so nothing has to be filled in.
Slips in the source:
- "6+1" says two rest days but has one.
- "5+1" and "3+1" of PPL 2 have no second legs day, so legs come once per round while push and
  pull come twice. That does not fit the "twice a week" rule in Kuba's theory note.
- "5+1" runs on a six-day round, so it moves through the week and cannot be tied to weekdays.

## 3. What our app needs to run them

| Need | From | Today | Verdict and reason |
| --- | --- | --- | --- |
| Weeks with their own sets and reps, "next session" instead of weekdays | P5, P7 | a routine is one session | **Adopt**; already approved for M3e (programs as multi-week blocks). P5 is a good test case because the *number of sets* changes too |
| Start the block again with more load | P5 | not planned as such | **Adapt**: at the end of a block offer "repeat with + x kg", typed by Kuba, rounded to loadable plates |
| Different sets inside one exercise: heavy pair + lighter set, top set + back-off | P6, P7 | one set count, one rep range and one RIR per routine item | **Adopt** set groups in one item. The Hevy note (S2 part) asks for the same |
| Change from added load to assistance inside one exercise | P6 pull-ups | `loadType` belongs to the exercise, so pull-up and assisted pull-up are two entries | **Adapt**: until body weight as load lands (M3e), use the two seeded exercises next to each other. With M3e, a signed load would solve it |
| Myo-rep match sets | P6 | set types are warm-up, working and drop | **Adapt**: a set type or tag, with a stated convention for how it counts in weekly volume. Evidence says it saves time for similar gains (T43), not that it is better |
| A choice in one slot ("barbell or dumbbell", "extension or curl", "hammer curl or triceps") | P2, P5, P6 | one exercise per item | **Adapt**: list alternatives in the item, pick in the session; records stay separate (as in the Ben Galper note). Confirmed by Kuba: in such a slot one exercise is picked |
| Timed work: planks, "abs 10 minutes", 60 s warm-up moves | P3, P4, Theory | reps only | **Adopt**; holds are approved for M3e. Free time blocks too (Kuba, 2026-12-23) |
| Warm-up moves before the first lift | P3, Theory | a warm-up is a set of a lift | **Adopt**; Kuba already asked for it (Hevy note). A short tick-off list is enough |
| Reps per leg, steps | P2, P5 | a number | **Adapt**: the proposed `perSide` load convention also needs "reps per side" |
| Tempo and pauses (4 s down, 1–2 s stop) | P6 | note field | **Skip** a default; the M3e tempo field from Ben Galper's programs covers it |
| "To failure, about 20–25 reps" | P6 | rep range + target 0 RIR | works today |
| Supersets, cues, own remarks | P5, P6 | superset groups, note up to 500 characters | works today |
| lb steps | P5, Theory | kg | **Skip** units; convert once when typing the plan in |

**Workout types M3e has to cover** (Kuba, 2026-12-23). A type counts as covered when its example can be
typed in as a routine or program and logged without writing the plan into a note.

| Type of workout | Example | Needs | In the roadmap at `677d400`? |
| --- | --- | --- | --- |
| Fixed days, fixed sets, a rep range | P1, P2, P3, P4 | nothing new | works today |
| One exercise picked from two in a slot | P2, P5, P6 | alternatives in one item | no; **approved for M3e** (2026-12-23) |
| Block of weeks where sets and reps change | P5 | multi-week program | yes, M3e |
| Next block with more load | P5 | "repeat with + x kg" | no; **approved for M3e** (2026-12-23) |
| A round that does not fit the calendar week | P7 | "next session" instead of weekdays | yes, M3e |
| Double progression | P7 | rep range today; the suggestion itself | the suggestion is 1.1, not M3e |
| Heavy sets plus lighter or back-off sets | P6, P7 | set groups in one item | only drop sets with a % drop; set groups **approved for M3e** (2026-12-23) |
| Added weight, then assistance, in one exercise | P6 | signed load on body weight | partly: body weight as load; the change inside one exercise **approved for M3e** (2026-12-23) |
| Myo-rep match sets | P6 | set type and a counting convention | no; **approved for M3e** (2026-12-23) |
| Sets to failure | P6 | 0 RIR target | works today |
| Supersets | P5, P6 | superset groups | works today |
| Timed holds | P3 | seconds instead of reps | yes, M3e |
| Timed block ("abs 10 minutes") | P4 | a block with minutes | no; **approved for M3e** (2026-12-23) |
| Warm-up list before the first lift | P3 | tick-off list | no, only the warm-up *set* generator; **approved for M3e** (2026-12-23) |
| Reps per leg | P5 | "per side" | only proposed there; **approved for M3e** (2026-12-23) |
| Lowering tempo and pauses | P6 | tempo field | yes, M3e |

**For S19:** Kuba approved all eight rows marked "approved for M3e" on 2026-12-23. Write them into the M3e
table of the roadmap as approved, not as proposals, and into spec D29. How a myo-rep set counts in weekly volume
is still an open convention for the M3e plan. The suggestion for double progression was not part of this decision and stays in 1.1.

**Exercises missing in the seeded library** (each can be added by hand now): machine shoulder
press, rack pull, Pendlay row, T-bar row, seal row, trap-bar deadlift, landmine deadlift, dumbbell
Romanian deadlift, barbell split squat, single-leg press, Smith squat, Smith flat and incline press,
incline machine press, pec deck, dumbbell pull-over, close-grip and neutral-grip pulldown, cable
Y-raise, lateral raise into upright row, machine lateral raise, dumbbell curl, EZ-bar curl, cable
curl, dumbbell skull crusher, dumbbell overhead extension, plank, squat jump.

## 4. Claims with verdicts

*supported*, *partly*, *outdated* (was common advice or older evidence, newer evidence disagrees),
*debunked* (contradicted by a direct source), *not checked* (no study found or looked for, or it is a
convention or opinion). Ids in `code` are in our registers; ids marked **new** were
read today (abstract only) and are listed in §8. The level is what the claim would get in our app (D26).

### Training (Theory and Plan)

| # | Claim | Verdict | Why, and source | Level |
| --- | --- | --- | --- | --- |
| T1 | Breathe out on the hard part, in on the easy part | partly | Breath-holding gives the highest blood pressure; in 20 novices, breathing in while lifting was no worse than breathing out (linsenbardt-1992 **new**). On sets above about 80 % a short breath-hold is unavoidable (`hackett-2013`, `narloch-1995`) | low |
| T2 | 6–20, 10–20 or 5–20 sets per muscle per week (three versions in the notes) | supported | ≥ 10 a week helps growth, more adds less and less (`currier-2026`, `pelland-2026`). It is a population range, not a personal target. The 5–6 at the low end is a minimum (`iversen-2021`) | high (≥ 10); moderate (shape) |
| T3 | Beginners near 10 sets, advanced near 20 | not checked | Our registers have no source that ties the number to training age; coaching rule | low |
| T4 | 6 hard sets per muscle per session | partly | More sets in a session still add growth, up to about 11 (indirect sets counted as half) before the extra gain is too small to detect; for strength about 2 direct sets (remmert-2026 **new**). Six is a fair middle, not a limit | moderate |
| T5 | 15–25 sets in a whole session | not checked | Convention. One meta-analysis saw slightly less muscle gain with more sets per workout (benito-2020 **new**), which gives no such range | low |
| T6 | Train each muscle at least twice a week | partly | At equal weekly volume it makes no clear difference for size (`schoenfeld-2019-frequency`, `pelland-2026`); it helps strength and helps to fit the sets in | moderate |
| T7 | Training 5 times a week is ideal | not checked | No source for a best number of days; T6 speaks against one | low |
| T8 | At least one rest day a week | not checked | Convention | low |
| T9 | Push to failure in the last week before a deload | not checked | No study of this order was found or looked for. Growth rises nearer to failure, strength does not need it (`robinson-2024`, `refalo-2023`) | low |
| T10 | Train to failure or close to it | partly | Close is enough: 1–2 reps short grew the same (`refalo-2024`); no failure rule in our app | moderate |
| T11 | 0, 2 and 3–4 RIR equal 100, 90–95 and 80–90 % effort | not checked | A way of speaking. Not a % of 1RM, so the app must not convert it | – |
| T12 | Only working sets count; the second may be a lighter back-off set | supported | Same as our rule: warm-ups out, hard sets count whatever the load (`schoenfeld-2017-load`) | moderate |
| T13 | High-intensity cardio 3–5 times a week | partly | Cardio next to lifting does not cost size or maximal strength, only some explosive strength (schumann-2022 **new**); no source for this number or for "high intensity" only | moderate |
| T14 | HIIT and circuits are superior cardio | partly | Slightly more VO2max (milanovic-2015 **new**); no difference for fat or lean mass (steele-2021 **new**). It saves time; taste decides | moderate |
| T15 | Stretch, or tissue clumps and you lose range of motion | outdated | Lifting with load improves range of motion as much as stretching (alizadeh-2023, afonso-2021-rom, both **new**); stretching shows no effect on injuries (afonso-2026 **new**, very low certainty). The "clumps" were not checked | moderate (range); low (injury) |
| T16 | Stretch statically at the end, about 60 s per muscle | partly | Fine for flexibility; it does not speed up recovery or reduce soreness (afonso-2021-recovery **new**, very low certainty) | low |
| T17 | No static stretching before lifting, it costs strength | outdated | Holds under 60 s per muscle cost about 1–2 %, longer ones more (`kay-2012`, `chaabene-2019`) | moderate |
| T18 | Foam rolling is another form of the same upkeep | partly | Two small trials: less soreness (`pearcey-2015`, `macdonald-2014`). Nothing about tissue release | low |
| T19 | Warming up is essential | supported | Better performance on 79 % of the measures in 32 trials (fradkin-2010 **new**). Whether it prevents injuries is open: 3 of 5 trials (fradkin-2006 **new**) | moderate (performance); low (injury) |
| T20 | Warm up with the same movement at minimal weight, 5–10 min of light work | partly | The same movement, yes. But a heavier last warm-up set beats light ones: about 80 % of the working load gave more work or speed in two small trials (ribeiro-2020, viveiros-2024, both **new**) | low |
| T21 | Light cardio, yoga or stretching on rest days speeds recovery | partly | An active cool-down right after training does little for soreness or later performance (vanhooren-2018 **new**, review); rest-day activity itself was not checked | low |
| T22 | One-minute finishers after the workout (push-up, row, squat, pike push-up, toes to bar) | not checked | A routine, not a claim | – |
| T23 | Full body with compound lifts is best for most people | outdated | At equal volume split and full body give the same strength and size (ramos-campo-2024 **new**). Choose by taste and time | moderate |
| T24 | Body-part splits are for the advanced, who need more stimulus | outdated | Same source as T23 | moderate |
| T25 | Compound lifts give the most for the time and should be the base | supported | Same growth in the arms with or without isolation work (gentil-2017 **new**, review); leg press grew the thigh like leg extension and the glutes too (kinoshita-2026 **new**) | low |
| T26 | Isolation work is only for bodybuilders | partly | Not needed for most muscles, but the rectus femoris grew 13 % with leg extensions and 1 % with leg press (kinoshita-2026 **new**) | low |
| T27 | Start with the biggest lifts, small and ab work last | supported | True for strength in the lift that comes first; for size the order does not matter (nunes-2021 **new**) | moderate |
| T28 | Traps, abs and forearms on leg days | not checked | A matter of planning time | – |
| T29 | Rest about 60 s | outdated | Rest above 60 s gives slightly more growth, not clearly more beyond 90 s (`singer-2024`); trained people need over 2 min for the most strength (grgic-2018-rest **new**, `schoenfeld-2016-rest`) | low |
| T30 | Rest 2–3 min for strength, 3 min ideal, most important early in the session | partly | 2–3 min agrees with T29; for size, 3 min is not clearly better than 90 s. The "early" part was not checked | low |
| T31 | Workouts of 45–60 min with 6–8 exercises, 3–4 times a week | not checked | Convention; P2 and P5 in the same notes go over it | low |
| T32 | A set must last 30–60 s, about 8–15 reps | outdated | Similar growth over a wide range of loads when sets are hard (`schoenfeld-2017-load`, `lasevicius-2018`); time under tension did not matter consistently (`currier-2026`) | moderate |
| T33 | Slow reps: 1 s up, 2–3 s down, with pauses, full range | partly | 0.5–8 s per rep gives similar growth (`schoenfeld-2015-tempo`). Full range as the default holds (`wolf-2023`) | moderate |
| T34 | Static holds build little muscle | partly | Isometric training does build muscle, more so at long muscle length (oranchuk-2019 **new**). Planks themselves were not checked | low |
| T35 | After about a year, 1–6 reps make you stronger faster | supported | ≥ 80 % of 1RM is the strength reference (`currier-2026`, `schoenfeld-2017-load`). The "one year" is a convention | high (heavy loads) |
| T36 | For strength stop 1–2 reps before failure | supported | Failure adds nothing to strength (`davies-2016`, `robinson-2024`) | moderate |
| T37 | One sloppy rep ruins strength for the rest of the workout; heavier means more injuries | not checked | No source found in the registers; risk factors for lifting injuries are hardly studied (`aasa-2017`). Do not use this wording | low |
| T38 | A quarter to a third of the sets at 1–6 reps for size, the reverse for strength | not checked | Coaching split. The direction fits (heavy for strength, any load for size), the fractions have no source | low |
| T39 | "3 × 10 and 10 × 3 built the same muscle, 10 × 3 more strength and fatigue" | partly | The closest study we have is 3 × 10 against **7 × 3** in 17 trained men: same biceps growth, more bench strength (`schoenfeld-2014-loads`). The 10 × 3 study was not found | low |
| T40 | Progress as fast as you can; add weight every week for 3–4 weeks | partly | Progress is needed, but adding reps works as well as adding load (plotkin-2022, chaves-2024, both **new**). No source for a weekly rate | low |
| T41 | Linear progression for compounds, wave loading for isolation | partly | No source for this pairing. In trained people varying the load beat a straight line for 1RM; for size no difference (moesgaard-2022 **new**) | low |
| T42 | A deload every 4–6 weeks | partly | Coaches agree on it and athletes do it (bell-2023, rogerson-2024, both **new**), but in the one trial with trained people a week off in the middle gave no extra growth and **less** strength (coleman-2024 **new**); in untrained men a lighter week cost nothing (pancar-2026 **new**) | low |
| T43 | Myo-rep match sets and "to failure" sets (P6) | supported | As a time saver: same size and strength as normal sets with about 30 % less volume load in 22 trained men (bradshaw-2026 **new**) | low |
| T44 | The best core work is stability work, not crunches | partly | Compound free-weight lifts are enough to train the trunk, says one review (martuscello-2013 **new**, muscle activity only); core training helps balance and jumps (rodriguez-perea-2023 **new**), no lifting result in the abstract. The list also contradicts itself on leg raises | low |
| T45 | Kettlebells are a game changer | partly | 10 weeks improved bench press strength, not the jump (manocchia-2013 **new**). A good tool, no sign that it is better | low |
| T46 | Mobility work is extremely important | partly | Useful when a position is missing; loaded lifting already improves range (T15). No injury promise (`weppler-2010`) | low |
| T47 | Follow a written program and log it | supported | Tracking progress helps people reach goals, more when it is written down (harkin-2016 **new**, 138 trials, not about lifting) | moderate |
| T48 | Better numbers do not prove good technique | not checked | Sensible advice. Our records view must not claim it either | – |
| T49 | Learn anatomy; elbows close in dips takes the chest out | partly | Dips work chest and triceps (mckenzie-2022 **new**, muscle activity, 15 men). The elbow position was not compared there | low |
| T50 | Sleep and nutrition matter as much as people say | supported | Sleep loss lowers performance (craven-2022, easow-2025, both **new**) and, after a night without sleep, muscle protein synthesis by 18 % (lamon-2021 **new**, 13 people); ≥ 7 h (`watson-2015`) | moderate |
| T51 | Diaphragm breathing (90/90) changes nearly every exercise | not checked | The search gave nothing usable | low |
| T52 | Film yourself from the side | not checked | Only two trials on learning the snatch turned up, titles read only | low |
| T53 | You cannot choose where fat goes first | supported | 13 studies pooled: no local fat loss (ramirez-campillo-2022 **new**); ab training did not reduce belly fat (vispute-2011 **new**). One trial with 16 men found some (brobakken-2023 **new**) | moderate |
| T54 | Muscle fibres do not have to tear to grow (video title only) | not checked | Video not watched. Close to our line that soreness is not required (`schoenfeld-contreras-2013`) | low |

### Energy and body composition (Theory)

| # | Claim | Verdict | Why, and source | Level |
| --- | --- | --- | --- | --- |
| E1 | Calories decide weight; a deficit works for everyone | supported | `hall-2011` | moderate |
| E2 | 250–500 kcal below maintenance gives 0.5–1 lb a week | partly | A fine start, but the loss is not a straight line and slows down (`hall-2011`); our app makes no linear forecast. From about 500 kcal a day, muscle gain stops (murphy-2022 **new**) | moderate |
| E3 | 200–300 kcal above maintenance to gain | supported | Reviews suggest a small surplus (`iraki-2019`, `slater-2019`). In 17 lifters faster gain mostly added fat (helms-2023 **new**) | low |
| E4 | Set maintenance by a calculator, or log what you eat and adjust | supported | The second way is what our adaptive estimate does; the calculator only to start (`frankenfield-2005`) | low (method); moderate (start) |
| E5 | Harris–Benedict calculator (linked in Diet) | outdated | Mifflin–St Jeor was the most reliable formula (`frankenfield-2005`); our app uses it | moderate |
| E6 | Losing fat and gaining muscle at once is possible, easiest for beginners | supported | Also shown in trained people (barakat-2020 **new**, review); a deficit slows muscle gain but not strength (murphy-2022 **new**) | low |
| E7 | Men can gain 1–2 lb of lean mass a month | partly | On average 1.5 kg over whole training studies (benito-2020 **new**; the abstract does not give their length). Do not show it as an expectation | low |
| E8 | Cardio burns little, diet does more; 1–2 h a week is enough | supported | Exercise alone took off 1.5–3.5 kg (bellicha-2021 **new**), and the body makes up part of it (riou-2015 **new**). The hours are a convention | moderate |
| E9 | Lift while losing weight to keep muscle | supported | 0.8 kg less lean mass lost (bellicha-2021 **new**, people with overweight) | moderate |
| E10 | Weekly averages of body weight | supported | Same idea as our trend weight; one day says little. A method, not a finding | convention |
| E11 | Take a food's weight raw and use the raw entry | supported | Measuring logic: cooking changes water. A cooked weight is as good with a cooked entry; our recipes use raw ingredients plus the cooked yield | convention |

### Diet (Diet and Theory)

| # | Claim | Verdict | Why, and source | Level |
| --- | --- | --- | --- | --- |
| D1 | 1.6–1.8 g/kg of protein is enough for naturals | supported | Inside our 1.6–2.0 range (`morton-2018`, `jager-2017`). Strength stopped rising at 1.5 g/kg (tagawa-2022 **new**); lean mass kept rising slowly above 1.3 (tagawa-2020 **new**); young lifters gained with ≥ 1.6 (nunes-2022 **new**) | moderate |
| D2 | 1 g per pound of lean mass | supported | 2.2 g/kg of lean mass is close to D1 for a lean person; the "for any goal" is too broad | moderate |
| D3 | 60–70 % of protein from whole food, the rest from powder | not checked | No source found in our registers | low |
| D4 | Whey is the best protein; plants need mixing | partly | Animal protein has a small edge in people under 50 (lim-2021 **new**); at 1.6 g/kg vegans and omnivores gained the same (hevia-larrain-2021 **new**, untrained men). Total amount first | low |
| D5 | Protein keeps you full | partly | Yes after a meal; long-term trials are unclear (kohanmoo-2020 **new**) | moderate (acute) |
| D6 | 15 g of fibre per 1000 kcal | supported | Our rule is 14 g (`reynolds-2019`, `efsa-2010-fibre`) | moderate |
| D7 | About half of the energy from carbohydrate, more if lean or training hard | partly | 45–60 % is a reference for the public (`efsa-2010-fibre`). More carbohydrate did not add muscle (henselmans-2026 **new**) or strength in fed sessions of up to 10 sets per muscle (henselmans-2022 **new**) | low |
| D8 | Eat a full meal 2–3 h before, or a small carb snack 15–60 min before | partly | No exact window (`kerksick-2017`). Skipping breakfast cost regular breakfast eaters reps (naharudin-2019 **new**), but a placebo breakfast helped as much as a real one (in henselmans-2022 **new**) | low |
| D9 | Eat within 45 min after training | outdated | Total protein counts, timing does not once it is equal (`schoenfeld-2013-timing`). The FAQ in the same notes says not to worry | moderate |
| D10 | 20–30 g of protein after training | partly | A fine portion, but 40 g beat 20 g after full-body work and there is no ceiling (`macnaughton-2016`, `trommelen-2023`) | low |
| D11 | A big meal hours before training sends calories into muscle instead of fat | not checked | No source for the "instead of fat" part | low |
| D12 | A questionnaire shows that a low-GI diet suits you best | outdated | Low GI gives little or no difference in weight against any other diet in people with overweight (chekima-2023 **new**, Cochrane). The 2007 version still favoured low GI (thomas-2007 **new**), so this advice was once defensible. No source was found for picking a diet by questionnaire | low |
| D13 | Macro split of 45/25/30 % | partly | Workable, but a percentage is the wrong handle: our app sets protein and fat in g/kg and leaves the rest to carbohydrate (D13 in the spec) | convention |
| D14 | The recommended kcal are a surplus for gaining weight | debunked | By the notes themselves: the amount is **below** the expenditure written higher up in the same file, so it would be a deficit. Which of the two numbers was right is not known | – |
| D15 | Every meal must hold carbohydrate, fat and protein | partly | Spreading protein over 3–5 meals is a fair default (`jager-2017`); all three in every meal is no requirement. Fat and protein do go with a smaller glucose rise (jenkins-1981 **new**, healthy people) | low |
| D16 | Add one or two snacks | partly | Meal count itself does not matter (`schoenfeld-2015-meals`); as a way to eat more it is practical | moderate |
| D17 | Drinking brings nutrients where they belong, removes waste, decides cravings and digestion | partly | Losing about 3 % of body water costs reps (`kraft-2010`). Constipation went with little fibre, not little water (shen-2019 **new**); few benefits of extra water are shown (hakam-2024 **new**) | low |
| D18 | 2–3 l of water a day | supported | The reference is 2.5 l for men and 2.0 l for women, food included (`efsa-2010-water`) | moderate |
| D19 | Starchy foods such as pasta and rice raise glucose far more than others; idea by Jenkins, 1981 | partly | The paper is real, and glucose rises differ widely (jenkins-1981 **new**). No GI rule in our app (`reynolds-2019`). The same text then recommends pasta, rice and potatoes | low |
| D20 | "Balanced diet" comes from the scientist Atwater of Munich University | debunked | Wilbur O. Atwater was an American who worked at Wesleyan, Storrs and the USDA (beecher-2009 **new**) | – |
| D21 | Less salt | supported | Lower sodium lowers blood pressure, more so when it is high or in older people (huang-2020 **new**) | moderate (blood pressure only) |
| D22 | At most 35 % of energy from fat | not checked | We use a floor (0.8 g/kg), not a ceiling | – |
| D23 | Oily fish at least once a week | supported | Lowest risk at about 20 g a day in Western cohorts, which is one portion a week (jayedi-2018 **new**, observational); a slight benefit for the heart in trials, mostly of supplements (abdelhamid-2020 **new**) | low |
| D24 | Five portions of fruit and vegetables | supported | The benefit levels off at about five; juice and potatoes do not count (wang-2021 **new**, cohorts) | low |
| D25 | Whole grains at least twice a day | supported | Lower risk up to about seven servings (aune-2016 **new**, `reynolds-2019`) | moderate |
| D26 | Avoid white flour and everything made from it | partly | Whole grain is better, but refined grain and white rice showed little link with disease (aune-2016 **new**) | low |
| D27 | Avoid sausages, hardened fats, highly processed food | supported | Processed meat (schwingshackl-2017 **new**), industrial trans fat (desouza-2015 **new**), ultra-processed food: about 500 kcal a day more eaten in a trial with 20 people (hall-2019 **new**, lane-2024 **new**) | moderate (trans fat); low (the rest) |
| D28 | Food frozen for a long time has little nutritional value | debunked | Frozen fruit and vegetables kept vitamins as well as fresh, sometimes better; beta-carotene dropped in some (bouzari-2015 **new**) | low |
| D29 | Avoid additives, sweeteners included | partly | Sweeteners: mostly no difference in health outcomes (toews-2019 **new**). Preservatives: some linked with cancer in one cohort, 11 of 17 not (hasenbohler-2026 **new**). "Additives" as one group is too coarse; facts per product, no score, as decided for M3d | low |
| D30 | Foods with a positive effect: dark chocolate, coffee, curry, pumpkin seeds, oranges | partly | Cocoa: better mood in short trials (fusar-poli-2022 **new**). Coffee: safe at usual amounts (poole-2017 **new**). Curry: only curcumin **supplements** eased soreness (fang-2021 **new**). Pumpkin seeds: not checked. Oranges: fine as food, see S5 | low |

### Supplements (facts and evidence only, no advice; spec D16)

| # | Claim | Verdict | Why, and source | Level |
| --- | --- | --- | --- | --- |
| S1 | With a good diet you need none | supported | Vitamins and minerals gave little or no protection against heart disease, cancer or death (oconnor-2022 **new**) | moderate |
| S2 | Most people would benefit from a multivitamin | outdated | A small effect on cancer incidence in trials (oconnor-2022 **new**), no lower mortality in 390,000 people (loftfield-2024 **new**). A proven deficiency is another matter, not checked | moderate |
| S3 | Most people would benefit from omega-3 | partly | Slightly fewer coronary events and lower triglycerides (abdelhamid-2020 **new**). For muscle nothing clear: no effect on mass, tiny or none on strength (santoandre-2023, silva-2027, both **new**) | low |
| S4 | Protein powder is only a handy way to reach the total | supported | `morton-2018`, `schoenfeld-2013-timing` | moderate |
| S5 | Vitamin C is good (as oranges) | partly | High-dose vitamin C + E pills seemed to blunt upper-body gains in trained men (martinez-ferran-2023 **new**, one trial). Oranges were not tested | low |

Creatine and caffeine are not mentioned in any of the four files; both are in our registers.

## 5. Where the notes contradict themselves

| Topic | One place | Another place | What to keep |
| --- | --- | --- | --- |
| Sets per muscle per week | 6–20 and 10–20 (Theory) | 5–20 (Plan) | ≥ 10 as a population reference (T2) |
| Rest | about 60 s (FAQ) | 2–3 min for strength (FAQ), 3 min (Plan) | our 2 min default, longer per exercise (T29) |
| Reps for size | 8–15 (FAQ) | 7–20 plus some 1–6 (design answer), 5–12 (Plan) | any hard set counts (T32) |
| Meal after training | within 45 min (Diet) | within an hour, "don't worry" (FAQ) | no rule (D9) |
| Snack before training | 45–60 min before (Diet) | 15–30 min before (FAQ) | no rule (D8) |
| Leg raises | useless for the core | hanging leg raises are on the good list, same paragraph | see T44 |
| Rice, pasta, potatoes | good carbohydrate (food list, "suitable foods") | named as raising glucose too much | no GI rule (D19) |
| Calories | expenditure written at the top of Diet | a "surplus" below it | neither; use our own estimate (D14) |
| Twice a week per muscle | rule in Theory | legs once per round in two PPL 2 layouts | T6: weekly sets matter more |

## 6. Links

The 39 links are 24 addresses, opened only far enough to read their titles on 2026-12-23. No video was
watched and no linked article was read, so nothing in §4 rests on them.

| Links | State | Verdict |
| --- | --- | --- |
| Four videos by Jakub Štěpánek in Plan: warming up, glute exercises, sets per week, "muscles do not have to tear" | live | **Skip** as evidence; Kuba can keep them as tutorial links on exercises (M3e field) |
| THENX video on dynamic stretching (Theory) | live; its title is about what *not* to do before a workout | **Skip** |
| Static stretching video (Theory, youtu.be) | gone (404) | delete from the notes |
| **mobility-101.com** | the address now forwards to an unrelated tracking site | **do not open**; delete from the notes |
| perfect-fit.app | live, but now "executive screening", no longer the fitness app of the FAQ | delete |
| stack.com/c/training | does not load | delete |
| fitnesspainfree.com | refused an automated request; may work in a browser | not checked |
| ericcressey.com, breakingmuscle.com, movement-as-medicine.com (a massage clinic), onnit.com (shop) | live | **Skip**; popular pages do not settle a claim |
| YouTube channels: Kelly Starrett, Eric Cressey, Matthew Ibrahim, STACK, Alan Thrall, Todd Durkin, Mark Rippetoe | addresses answer; content not looked at | leads for technique notes only |
| myfitnesspal.com | live | already decided: not used (roadmap, M3d) |
| Omni Calculator, Harris–Benedict | live | **Skip** (E5) |
| ferpotravina.cz/ecka | live | already covered by the FÉR Potravina note |

Programs named without a link: 5/3/1, Starting Strength, PHAT. Website named without a link:
getbodysmart.com (anatomy).

## 7. For our app

**No change needed.** Volume, rest, frequency, failure, tempo, stretching, protein, fibre, water, meal
timing, GI and the Mifflin start all stay as they are.

**Leads for the evidence track** (abstracts read, not added to any register):

1. **Deloads** are listed as "not yet settled". There are now two trials: coleman-2024 (trained: no extra
   growth, less strength) and pancar-2026 (untrained: no difference). Both fit our plan: a deload only as a
   suggestion, never by the calendar. Note that coleman-2024 tested a full week off, not lighter training.
2. **Sets per session**: remmert-2026 is new for our register. Possible use in 1.1: a quiet note when one session
   holds far more than about 11 sets for a muscle. Its authors ask for caution, so `low` to `moderate`.
3. **Load or reps**: plotkin-2022 and chaves-2024 support double progression as one valid way, not as the best.
4. **Protein** (open decision 14): tagawa-2020, tagawa-2022 and nunes-2022 do not contradict 1.6–2.0 g/kg.
5. **Carbohydrate**: henselmans-2022 and -2026 support leaving it as the remainder.
6. **Warm-up generator** (M3e): two small trials favour a last warm-up set near 80 % of the working load over
   light sets only. Our percentage ramp can end there; it stays a convention.
7. **Cardio next to lifting** (1.1, M3r): schumann-2022, and for intervals steele-2021 and milanovic-2015.
8. **Exercise order and split**: nunes-2021 and ramos-campo-2024, for template texts: no order or split is "best".
9. **Myo-reps**: bradshaw-2026, if the set type is built.

**Wording to avoid in the app**, all found in these notes: "optimal" or "ideal" splits, "bad form ruins your
strength", muscle gain per month as an expectation, percent of effort next to RIR, foods as forbidden.

## 8. New studies

All found on PubMed on 2026-12-23, or on Crossref where stated. **Read: abstract only, for every one.** One
(silva-2027) carries the year of an issue that is not out yet.

- **abdelhamid-2020**: Abdelhamid AS, Brown TJ, et al. Omega-3 fatty acids for the primary and secondary prevention of cardiovascular disease. *Cochrane Database Syst Rev* 2020;3(3):CD003177. doi:10.1002/14651858.CD003177.pub5. PMID 32114706
- **afonso-2021-recovery**: Afonso J, Clemente FM, et al. The Effectiveness of Post-exercise Stretching in Short-Term and Delayed Recovery of Strength, Range of Motion and Delayed Onset Muscle Soreness: A Systematic Review and Meta-Analysis of Randomized Controlled Trials. *Front Physiol* 2021;12:677581. doi:10.3389/fphys.2021.677581. PMID 34025459
- **afonso-2021-rom**: Afonso J, Ramirez-Campillo R, et al. Strength Training versus Stretching for Improving Range of Motion: A Systematic Review and Meta-Analysis. *Healthcare (Basel)* 2021;9(4). doi:10.3390/healthcare9040427. PMID 33917036
- **afonso-2026**: Afonso J, Martins R, et al. How Effective is Stretching for Injury Prevention? A Large-Scale Systematic Review with Meta-analysis. *Sports Med* 2026, ahead of print. doi:10.1007/s40279-026-02559-5. PMID 43066902
- **alizadeh-2023**: Alizadeh S, Daneshjoo A, et al. Resistance Training Induces Improvements in Range of Motion: A Systematic Review and Meta-Analysis. *Sports Med* 2023;53(3):707-722. doi:10.1007/s40279-022-01804-x. PMID 36622555
- **aune-2016**: Aune D, Keum N, et al. Whole grain consumption and risk of cardiovascular disease, cancer, and all cause and cause specific mortality: systematic review and dose-response meta-analysis of prospective studies. *BMJ* 2016;353:i2716. doi:10.1136/bmj.i2716. PMID 27301975
- **barakat-2020**: Barakat C, Pearson J, Escalante G, et al. Body Recomposition: Can Trained Individuals Build Muscle and Lose Fat at the Same Time? *Strength Cond J* 2020;42(5):7-21. doi:10.1519/ssc.0000000000000584 (Crossref)
- **beecher-2009**: Beecher GR, Stewart KK, et al. Legacy of Wilbur O. Atwater: human nutrition research expansion at the USDA--interagency development of food composition research. *J Nutr* 2009;139(1):178-84. doi:10.3945/jn.108.095547. PMID 19056813
- **bell-2023**: Bell L, Strafford BW, et al. Integrating Deloading into Strength and Physique Sports Training Programmes: An International Delphi Consensus Approach. *Sports Med Open* 2023;9(1):87. doi:10.1186/s40798-023-00633-0. PMID 37730925
- **bellicha-2021**: Bellicha A, van Baak MA, et al. Effect of exercise training on weight loss, body composition changes, and weight maintenance in adults with overweight or obesity: An overview of 12 systematic reviews and 149 studies. *Obes Rev* 2021;22 Suppl 4(Suppl 4):e13256. doi:10.1111/obr.13256. PMID 33955140
- **benito-2020**: Benito PJ, Cupeiro R, et al. A Systematic Review with Meta-Analysis of the Effect of Resistance Training on Whole-Body Muscle Growth in Healthy Adult Males. *Int J Environ Res Public Health* 2020;17(4). doi:10.3390/ijerph17041285. PMID 32079265
- **bouzari-2015**: Bouzari A, Holstege D, et al. Vitamin retention in eight fruits and vegetables: a comparison of refrigerated and frozen storage. *J Agric Food Chem* 2015;63(3):957-62. doi:10.1021/jf5058793. PMID 25526594
- **bradshaw-2026**: Bradshaw JT, Sanzo K, et al. Similar Strength and Hypertrophic Adaptations in Less Time? Myo-Reps vs. Traditional Straight-Sets in Resistance-Trained Men. *J Strength Cond Res* 2026;40(6):638-649. doi:10.1519/JSC.0000000000005388. PMID 42112925
- **brobakken-2023**: Brobakken MF, Krogsaeter I, et al. Abdominal aerobic endurance exercise reveals spot reduction exists: A randomized controlled trial. *Physiol Rep* 2023;11(22):e15853. doi:10.14814/phy2.15853. PMID 38010201
- **chaves-2024**: Chaves TS, Scarpelli MC, et al. Effects of Resistance Training Overload Progression Protocols on Strength and Muscle Mass. *Int J Sports Med* 2024;45(7):504-510. doi:10.1055/a-2256-5857. PMID 38286426
- **chekima-2023**: Chekima K, Yan SW, et al. Low glycaemic index or low glycaemic load diets for people with overweight or obesity. *Cochrane Database Syst Rev* 2023;6(6):CD005105. doi:10.1002/14651858.CD005105.pub3. PMID 37345841
- **coleman-2024**: Coleman M, Burke R, et al. Gaining more from doing less? The effects of a one-week deload period during supervised resistance training on muscular adaptations. *PeerJ* 2024;12:e16777. doi:10.7717/peerj.16777. PMID 38274324
- **craven-2022**: Craven J, McCartney D, et al. Effects of Acute Sleep Loss on Physical Performance: A Systematic and Meta-Analytical Review. *Sports Med* 2022;52(11):2669-2690. doi:10.1007/s40279-022-01706-y. PMID 35708888
- **desouza-2015**: de Souza RJ, Mente A, et al. Intake of saturated and trans unsaturated fatty acids and risk of all cause mortality, cardiovascular disease, and type 2 diabetes: systematic review and meta-analysis of observational studies. *BMJ* 2015;351:h3978. doi:10.1136/bmj.h3978. PMID 26268692
- **easow-2025**: Easow J, Bommasamudram T, et al. Implications of sleep loss or sleep deprivation on muscle strength: a systematic review. *Sleep Breath* 2025;29(4):242. doi:10.1007/s11325-025-03413-0. PMID 40663194
- **fang-2021**: Fang W, Nasir Y. The effect of curcumin supplementation on recovery following exercise-induced muscle damage and delayed-onset muscle soreness: A systematic review and meta-analysis of randomized controlled trials. *Phytother Res* 2021;35(4):1768-1781. doi:10.1002/ptr.6912. PMID 33174301
- **fradkin-2006**: Fradkin AJ, Gabbe BJ, et al. Does warming up prevent injury in sport? The evidence from randomised controlled trials? *J Sci Med Sport* 2006;9(3):214-20. doi:10.1016/j.jsams.2006.03.026. PMID 16679062
- **fradkin-2010**: Fradkin AJ, Zazryn TR, et al. Effects of warming-up on physical performance: a systematic review with meta-analysis. *J Strength Cond Res* 2010;24(1):140-8. doi:10.1519/JSC.0b013e3181c643a0. PMID 19996770
- **fusar-poli-2022**: Fusar-Poli L, Gabbiadini A, et al. The effect of cocoa-rich products on depression, anxiety, and mood: A systematic review and meta-analysis. *Crit Rev Food Sci Nutr* 2022;62(28):7905-7916. doi:10.1080/10408398.2021.1920570. PMID 33970709
- **gentil-2017**: Gentil P, Fisher J, et al. A Review of the Acute Effects and Long-Term Adaptations of Single- and Multi-Joint Exercises during Resistance Training. *Sports Med* 2017;47(5):843-855. doi:10.1007/s40279-016-0627-5. PMID 27677913
- **grgic-2018-rest**: Grgic J, Schoenfeld BJ, et al. Effects of Rest Interval Duration in Resistance Training on Measures of Muscular Strength: A Systematic Review. *Sports Med* 2018;48(1):137-151. doi:10.1007/s40279-017-0788-x. PMID 28933024
- **hakam-2024**: Hakam N, Guzman Fuentes JL, et al. Outcomes in Randomized Clinical Trials Testing Changes in Daily Water Intake: A Systematic Review. *JAMA Netw Open* 2024;7(11):e2447621. doi:10.1001/jamanetworkopen.2024.47621. PMID 39585691
- **hall-2019**: Hall KD, Ayuketah A, et al. Ultra-Processed Diets Cause Excess Calorie Intake and Weight Gain: An Inpatient Randomized Controlled Trial of Ad Libitum Food Intake. *Cell Metab* 2019;30(1):67-77.e3. doi:10.1016/j.cmet.2019.05.008. PMID 31105044
- **harkin-2016**: Harkin B, Webb TL, et al. Does monitoring goal progress promote goal attainment? A meta-analysis of the experimental evidence. *Psychol Bull* 2016;142(2):198-229. doi:10.1037/bul0000025. PMID 26479070
- **hasenbohler-2026**: Hasenböhler A, Javaux G, et al. Intake of food additive preservatives and incidence of cancer: results from the NutriNet-Santé prospective cohort. *BMJ* 2026;392:e084917. doi:10.1136/bmj-2025-084917. PMID 41500678
- **helms-2023**: Helms ER, Spence AJ, et al. Effect of Small and Large Energy Surpluses on Strength, Muscle, and Skinfold Thickness in Resistance-Trained Individuals: A Parallel Groups Design. *Sports Med Open* 2023;9(1):102. doi:10.1186/s40798-023-00651-y. PMID 37914977
- **henselmans-2022**: Henselmans M, Bjørnsen T, et al. The Effect of Carbohydrate Intake on Strength and Resistance Training Performance: A Systematic Review. *Nutrients* 2022;14(4). doi:10.3390/nu14040856. PMID 35215506
- **henselmans-2026**: Henselmans M, Vårvik FT, et al. The Effect of Carbohydrate Intake on Muscle Hypertrophy: A Systematic Review and Meta-analysis. *Sports Med* 2026;56(3):691-702. doi:10.1007/s40279-025-02341-z. PMID 41712097
- **hevia-larrain-2021**: Hevia-Larraín V, Gualano B, et al. High-Protein Plant-Based Diet Versus a Protein-Matched Omnivorous Diet to Support Resistance Training Adaptations: A Comparison Between Habitual Vegans and Omnivores. *Sports Med* 2021;51(6):1317-1330. doi:10.1007/s40279-021-01434-9. PMID 33599941
- **huang-2020**: Huang L, Trieu K, et al. Effect of dose and duration of reduction in dietary sodium on blood pressure levels: systematic review and meta-analysis of randomised trials. *BMJ* 2020;368:m315. doi:10.1136/bmj.m315. PMID 32094151
- **jayedi-2018**: Jayedi A, Shab-Bidar S, et al. Fish consumption and risk of all-cause and cardiovascular mortality: a dose-response meta-analysis of prospective observational studies. *Public Health Nutr* 2018;21(7):1297-1306. doi:10.1017/S1368980017003834. PMID 29317009
- **jenkins-1981**: Jenkins DJ, Wolever TM, et al. Glycemic index of foods: a physiological basis for carbohydrate exchange. *Am J Clin Nutr* 1981;34(3):362-6. doi:10.1093/ajcn/34.3.362. PMID 6259925
- **kinoshita-2026**: Kinoshita M, Maeo S, et al. Hypertrophic Effects of Single- versus Multi-Joint Exercise: A Direct Comparison between Knee Extension and Leg Press. *Med Sci Sports Exerc* 2026;58(7):1566-1580. doi:10.1249/MSS.0000000000003957. PMID 41630124
- **kohanmoo-2020**: Kohanmoo A, Faghih S, et al. Effect of short- and long-term protein consumption on appetite and appetite-regulating gastrointestinal hormones, a systematic review and meta-analysis of randomized controlled trials. *Physiol Behav* 2020;226:113123. doi:10.1016/j.physbeh.2020.113123. PMID 32768415
- **lamon-2021**: Lamon S, Morabito A, et al. The effect of acute sleep deprivation on skeletal muscle protein synthesis and the hormonal environment. *Physiol Rep* 2021;9(1):e14660. doi:10.14814/phy2.14660. PMID 33400856
- **lane-2024**: Lane MM, Gamage E, et al. Ultra-processed food exposure and adverse health outcomes: umbrella review of epidemiological meta-analyses. *BMJ* 2024;384:e077310. doi:10.1136/bmj-2023-077310. PMID 38418082
- **lim-2021**: Lim MT, Pan BJ, et al. Animal Protein versus Plant Protein in Supporting Lean Mass and Muscle Strength: A Systematic Review and Meta-Analysis of Randomized Controlled Trials. *Nutrients* 2021;13(2). doi:10.3390/nu13020661. PMID 33670701
- **linsenbardt-1992**: Linsenbardt ST, Thomas TR, et al. Effect of breathing techniques on blood pressure response to resistance exercise. *Br J Sports Med* 1992;26(2):97-100. doi:10.1136/bjsm.26.2.97. PMID 1623367
- **loftfield-2024**: Loftfield E, O'Connell CP, et al. Multivitamin Use and Mortality Risk in 3 Prospective US Cohorts. *JAMA Netw Open* 2024;7(6):e2418729. doi:10.1001/jamanetworkopen.2024.18729. PMID 38922615
- **manocchia-2013**: Manocchia P, Spierer DK, et al. Transference of kettlebell training to strength, power, and endurance. *J Strength Cond Res* 2013;27(2):477-84. doi:10.1519/JSC.0b013e31825770fe. PMID 22549084
- **martinez-ferran-2023**: Martínez-Ferrán M, Berlanga LA, et al. Antioxidant vitamin supplementation on muscle adaptations to resistance training: A double-blind, randomized controlled trial. *Nutrition* 2023;105:111848. doi:10.1016/j.nut.2022.111848. PMID 36283241
- **martuscello-2013**: Martuscello JM, Nuzzo JL, et al. Systematic review of core muscle activity during physical fitness exercises. *J Strength Cond Res* 2013;27(6):1684-98. doi:10.1519/JSC.0b013e318291b8da. PMID 23542879
- **mckenzie-2022**: McKenzie A, Crowley-McHattan Z, et al. Fatigue Increases Muscle Activations but Does Not Change Maximal Joint Angles during the Bar Dip. *Int J Environ Res Public Health* 2022;19(21). doi:10.3390/ijerph192114390. PMID 36361276
- **milanovic-2015**: Milanović Z, Sporiš G, et al. Effectiveness of High-Intensity Interval Training (HIT) and Continuous Endurance Training for VO2max Improvements: A Systematic Review and Meta-Analysis of Controlled Trials. *Sports Med* 2015;45(10):1469-81. doi:10.1007/s40279-015-0365-0. PMID 26243014
- **moesgaard-2022**: Moesgaard L, Beck MM, et al. Effects of Periodization on Strength and Muscle Hypertrophy in Volume-Equated Resistance Training Programs: A Systematic Review and Meta-analysis. *Sports Med* 2022;52(7):1647-1666. doi:10.1007/s40279-021-01636-1. PMID 35044672
- **murphy-2022**: Murphy C, Koehler K. Energy deficiency impairs resistance training gains in lean mass but not strength: A meta-analysis and meta-regression. *Scand J Med Sci Sports* 2022;32(1):125-137. doi:10.1111/sms.14075. PMID 34623696
- **naharudin-2019**: Bin Naharudin MN, Yusof A, et al. Breakfast Omission Reduces Subsequent Resistance Exercise Performance. *J Strength Cond Res* 2019;33(7):1766-1772. doi:10.1519/JSC.0000000000003054. PMID 30707135
- **nunes-2021**: Nunes JP, Grgic J, et al. What influence does resistance exercise order have on muscular strength gains and muscle hypertrophy? A systematic review and meta-analysis. *Eur J Sport Sci* 2021;21(2):149-157. doi:10.1080/17461391.2020.1733672. PMID 32077380
- **nunes-2022**: Nunes EA, Colenso-Semple L, et al. Systematic review and meta-analysis of protein intake to support muscle mass and function in healthy adults. *J Cachexia Sarcopenia Muscle* 2022;13(2):795-810. doi:10.1002/jcsm.12922. PMID 35187864
- **oconnor-2022**: O'Connor EA, Evans CV, et al. Vitamin and Mineral Supplements for the Primary Prevention of Cardiovascular Disease and Cancer: Updated Evidence Report and Systematic Review for the US Preventive Services Task Force. *JAMA* 2022;327(23):2334-2347. doi:10.1001/jama.2021.15650. PMID 35727272
- **oranchuk-2019**: Oranchuk DJ, Storey AG, et al. Isometric training and long-term adaptations: Effects of muscle length, intensity, and intent: A systematic review. *Scand J Med Sci Sports* 2019;29(4):484-503. doi:10.1111/sms.13375. PMID 30580468
- **pancar-2026**: Pancar Z, Ilhan MT, et al. Effects of deload periods in resistance training on muscle hypertrophy and strength endurance in untrained young men using a randomized within subject design. *Sci Rep* 2026;16(1). doi:10.1038/s41598-026-40612-5. PMID 41730991
- **plotkin-2022**: Plotkin D, Coleman M, et al. Progressive overload without progressing load? The effects of load or repetition progression on muscular adaptations. *PeerJ* 2022;10:e14142. doi:10.7717/peerj.14142. PMID 36199287
- **poole-2017**: Poole R, Kennedy OJ, et al. Coffee consumption and health: umbrella review of meta-analyses of multiple health outcomes. *BMJ* 2017;359:j5024. doi:10.1136/bmj.j5024. PMID 29167102
- **ramirez-campillo-2022**: Ramirez-Campillo R, Andrade DC, Clemente FM, et al. A proposed model to test the hypothesis of exercise-induced localized fat reduction (spot reduction), including a systematic review with meta-analysis. *Hum Mov* 2022;23(3):1-14. doi:10.5114/hm.2022.110373 (Crossref)
- **ramos-campo-2024**: Ramos-Campo DJ, Benito-Peinado PJ, et al. Efficacy of Split Versus Full-Body Resistance Training on Strength and Muscle Growth: A Systematic Review With Meta-Analysis. *J Strength Cond Res* 2024;38(7):1330-1340. doi:10.1519/JSC.0000000000004774. PMID 38595233
- **remmert-2026**: Remmert JF, Pelland JC, et al. Is There Too Much of a Good Thing? Meta-regressions of the Effect of Per-Session Volume on Hypertrophy and Strength: A Systematic Review. *Sports Med* 2026, ahead of print. doi:10.1007/s40279-026-02590-6. PMID 43155272
- **ribeiro-2020**: Ribeiro B, Pereira A, et al. The Role of Specific Warm-up during Bench Press and Squat Exercises: A Novel Approach. *Int J Environ Res Public Health* 2020;17(18). doi:10.3390/ijerph17186882. PMID 32971729
- **riou-2015**: Riou MÈ, Jomphe-Tremblay S, et al. Predictors of Energy Compensation during Exercise Interventions: A Systematic Review. *Nutrients* 2015;7(5):3677-704. doi:10.3390/nu7053677. PMID 25988763
- **rodriguez-perea-2023**: Rodríguez-Perea Á, Reyes-Ferrada W, et al. Core training and performance: a systematic review with meta-analysis. *Biol Sport* 2023;40(4):975-992. doi:10.5114/biolsport.2023.123319. PMID 37867742
- **rogerson-2024**: Rogerson D, Nolan D, et al. Deloading Practices in Strength and Physique Sports: A Cross-sectional Survey. *Sports Med Open* 2024;10(1):26. doi:10.1186/s40798-024-00691-y. PMID 38499934
- **santoandre-2023**: Santo André HC, Esteves GP, et al. The Influence of n-3PUFA Supplementation on Muscle Strength, Mass, and Function: A Systematic Review and Meta-Analysis. *Adv Nutr* 2023;14(1):115-127. doi:10.1016/j.advnut.2022.11.005. PMID 36811583
- **schumann-2022**: Schumann M, Feuerbacher JF, et al. Compatibility of Concurrent Aerobic and Strength Training for Skeletal Muscle Size and Function: An Updated Systematic Review and Meta-Analysis. *Sports Med* 2022;52(3):601-612. doi:10.1007/s40279-021-01587-7. PMID 34757594
- **schwingshackl-2017**: Schwingshackl L, Schwedhelm C, et al. Food groups and risk of all-cause mortality: a systematic review and meta-analysis of prospective studies. *Am J Clin Nutr* 2017;105(6):1462-1473. doi:10.3945/ajcn.117.153148. PMID 28446499
- **shen-2019**: Shen L, Huang C, et al. Lower dietary fibre intake, but not total water consumption, is associated with constipation: a population-based analysis. *J Hum Nutr Diet* 2019;32(4):422-431. doi:10.1111/jhn.12589. PMID 31087475
- **silva-2027**: Silva AMF, Simões MO, et al. Omega-3 supplementation shows no clear benefit for fat-free mass or muscle strength in healthy adults: a systematic review and meta-analysis of randomized controlled trials. *Nutrition* 2027;153:113378. doi:10.1016/j.nut.2026.113378. PMID 42735611
- **steele-2021**: Steele J, Plotkin D, et al. Slow and Steady, or Hard and Fast? A Systematic Review and Meta-Analysis of Studies Comparing Body Composition Changes between Interval Training and Moderate Intensity Continuous Training. *Sports (Basel)* 2021;9(11). doi:10.3390/sports9110155. PMID 34822354
- **tagawa-2020**: Tagawa R, Watanabe D, et al. Dose-response relationship between protein intake and muscle mass increase: a systematic review and meta-analysis of randomized controlled trials. *Nutr Rev* 2020;79(1):66-75. doi:10.1093/nutrit/nuaa104. PMID 33300582
- **tagawa-2022**: Tagawa R, Watanabe D, et al. Synergistic Effect of Increased Total Protein Intake and Strength Training on Muscle Strength: A Dose-Response Meta-analysis of Randomized Controlled Trials. *Sports Med Open* 2022;8(1):110. doi:10.1186/s40798-022-00508-w. PMID 36057893
- **thomas-2007**: Thomas DE, Elliott EJ, et al. Low glycaemic index or low glycaemic load diets for overweight and obesity. *Cochrane Database Syst Rev* 2007;2007(3):CD005105. doi:10.1002/14651858.CD005105.pub2. PMID 17636786
- **toews-2019**: Toews I, Lohner S, et al. Association between intake of non-sugar sweeteners and health outcomes: systematic review and meta-analyses of randomised and non-randomised controlled trials and observational studies. *BMJ* 2019;364:k4718. doi:10.1136/bmj.k4718. PMID 30602577
- **vanhooren-2018**: Van Hooren B, Peake JM. Do We Need a Cool-Down After Exercise? A Narrative Review of the Psychophysiological Effects and the Effects on Performance, Injuries and the Long-Term Adaptive Response. *Sports Med* 2018;48(7):1575-1595. doi:10.1007/s40279-018-0916-2. PMID 29663142
- **vispute-2011**: Vispute SS, Smith JD, et al. The effect of abdominal exercise on abdominal fat. *J Strength Cond Res* 2011;25(9):2559-64. doi:10.1519/JSC.0b013e3181fb4a46. PMID 21804427
- **viveiros-2024**: Viveiros L, Gioia K, et al. High-load and low-volume warm-up increases performance in a resistance training session. *J Bodyw Mov Ther* 2024;40:1487-1491. doi:10.1016/j.jbmt.2024.08.004. PMID 39593476
- **wang-2021**: Wang DD, Li Y, et al. Fruit and Vegetable Intake and Mortality: Results From 2 Prospective Cohort Studies of US Men and Women and a Meta-Analysis of 26 Cohort Studies. *Circulation* 2021;143(17):1642-1654. doi:10.1161/CIRCULATIONAHA.120.048996. PMID 33641343

## 9. Answers from Kuba (2026-12-23)

1. **Which programs go into the app?** Not all seven as such. The app has to cover all the types of workouts in
   them. All the missing items, myo-reps included, go into M3e (§3, last table).
2. **P4, B days:** not found. P4 stays as two single workouts.
3. **Slots with two exercises** in P2 and P5: pick one.
4. **Video with the set counts of P7:** not known; leave it out, the plan is only inspiration.
5. **"Tlaky kozy" in P1:** dumbbell bench press, which the library already has.

Still open, for the M3e plan: how a myo-rep set counts in weekly volume.

## 10. Everything in the files, one line each

**`Cvičení - programy.md`**
- Full body, 3 days: P1; working weights left out.
- Upper/lower, sessions 1–4: P2.
- Option A and option B: the two week layouts of P2.
- Monday to Friday, "strength" and "hypertrophy" days: P3.
- Upper Body A, Lower Body A: P4.
- Will Tennyson, 4 days: P5, with its four rules at the top.
- Will Tenny training program, Monday to Sunday: P6, with Kuba's remarks and a one-line summary of the split;
  myo-rep sets: T43.

**`Cvičení - teorie.md`**
- Breathing: T1.
- Dynamic stretching: a video link and 14 body areas to go through; no claim. A lead for the warm-up list.
- Warm Up: jumping jacks, mountain climbers, burpees, 60 s each; timed warm-up, §3.
- After workout: five one-minute exercises, T22.
- Static stretching: a dead link; rest or active recovery: T21.
- Short rules on sets, frequency, failure, cardio: T2, T4–T6, T9, T13.
- FAQ, supplements: S1–S4, D4.
- FAQ, stretching: T15–T18.
- FAQ, warming up: T19, T20.
- FAQ, raw or cooked weight: E11.
- FAQ, what to eat: E1–E3, D2, D5, D7, D18.
- FAQ, when to eat: D8–D11.
- FAQ, lose fat and build muscle together: E6.
- FAQ, structure of workouts: T23–T27, T29, T31; an advert for the author's app.
- FAQ, fat loss in one place: T53.
- FAQ, gaining muscle: T32–T34, E3, E7.
- FAQ, getting stronger: T30, T35–T37.
- FAQ, losing weight: E1, E2, E4, E8, E9.
- Websites and channels: §6.
- Traps, abs and forearms on leg days; sets per session: T5, T28.
- What makes a good program, six variables in order: T3, T6, T27, T38, T40, T42; the order itself is an opinion.
- Linear and wave progression with examples: T40–T42.
- Share of heavy sets, with a chest example: T38.
- What intensity means, the 3 × 10 study: T39.
- Twelve lessons: 1 technique T48 · 2 mobility T46 · 3 warming up T19 · 4 compounds T25 · 5 core T44 ·
  6 kettlebells T45 · 7 cardio T14 · 8 written program T47 · 9 anatomy T49 · 10 sleep and nutrition T50 ·
  11 breathing T51 · 12 filming T52.

**`HYPERTROFICKÝ PLÁN  PUSH, PULL, LEGs + UPPER  LOWER.md`**
- Context, overload, sets, intensity, rests: T2, T7, T10–T12, T30, T40.
- Three week layouts (5+2, 3+1/2+1, 6+1): P7.
- Second plan, PPL 2: the same advice again, one example of double progression, two layouts (5+1, 3+1), rest day T8.
- Four videos: §6, T54.

**`Strava.md`**
- Protein, whole food, fibre, weekly weight averages: D1, D3, D6, E10.
- BMR calculator and own expenditure: E5; the number left out.
- Meals before training, three time windows with examples: D8; the examples are menu ideas.
- After training: D9.
- Lists of carbohydrate, protein and fat foods: shopping list, no claim; leafy greens and trail mix sit oddly in it.
- Foods with a positive effect: D30, S5.
- Reply from the diet service, diet type, macros, kcal: D12–D14; numbers left out.
- Reply, balanced meals, snacks, drinking: D15–D17.
- Low-GI and balanced diet, history and principles: D19, D20.
- Rules (salt, fat, fish, fruit and vegetables, whole grains): D21–D25.
- Suitable foods: whole grains, rice, potatoes, cheese, meat, milk, legumes, fish, eggs; no separate claim.
- Unsuitable foods: D26–D29. Sugar and sauces are on the list too; not checked.
- Typical breakfast, lunch, dinner, snacks: menu ideas for the planner (1.2), no claim.
