# Merge of the open-source reviews

Date: 2026-12-24. Step 6 of `docs/plans/2026-12-23-repo-search.md`. Research only: no
app code, no register entry, no change to the spec. The roadmap got short notes after Kuba's
answers (*Decided by Kuba*, at the end). Where an answer differs from a proposal here, the answer counts.

The ideas are in [`feature-matrix.md`](feature-matrix.md), last section. This file has the rest:
contradictions, the list for the evidence run, what to drop, and where the plan is too
complicated. Codes such as B1 or E17 are explained there.

**How sure this is**

- **Checked** = looked up in this session in our code, plans, spec, roadmap or registers.
- **Review** = taken from a review file, not checked again. This covers everything about
  other projects' code and all counts in food databases.
- Of each review I read the summary, the decisions and the ideas, plus a few answers they
  point to. No other project's code was opened.

## In short

1. **M3g hardly waits for the evidence run.** None of its ideas from the reviews needs a study before
   it can be built. One study pair would improve the wording about watch sleep.
2. **Training load (sRPE) does not exist,** and the spec, the roadmap and the analysis export all count on it.
3. **A 14-day window for the TDEE conflicts with our own register,** which says more
   than 28 days of daily weights are needed for a useful precision.
4. **Three decisions of the last days are more complicated than needed:** the stored
   estimate from before the update, the period pages for tape measurements, and three
   food databases with up to 350 links.
5. **"Round down" goes the wrong way for assisted lifts.** Less assistance is harder.

## Contradictions

### Asked and answered on 2026-12-24

The last column is what I proposed; Kuba agreed with every row.

| # | What | Where | Checked | Proposal |
| --- | --- | --- | --- | --- |
| 1 | **sRPE load** is treated as existing, but no code calculates it. `DayLog.training` can hold minutes and RPE, but the form has not asked since D33, and a workout has no field for a session RPE | Spec §3 *Engines* and D30 ("existing"); roadmap M3e, M3h item 7, M3f item 2, `t-10`; the analysis export (question 36) | Yes, code and documents | Add the session RPE to the one storage step of M3e and a small `training-load-v1` (minutes × RPE, 7 and 28 days) there. M3f and M5 use it |
| 2 | **TDEE window.** Decided: 14 days, frozen for the week. Roadmap: 14–28. Spec §6.3: 14–21. Register: more than 28 days of daily weights for a 95 % interval under 300 kcal/day. A weekly step over 14 days also shares half its data with the week before | `energy-and-body-clock.md`; roadmap M6 item 3; `nutrition.md`, hall-chow-2011 | Yes, documents. The register's source is about changes in intake from weight alone, so it is a warning, not a limit for our method | Keep "weekly". Let the harness choose the window from 14, 21 and 28 days |
| 3 | **Store the estimate from before the update,** or not? Train Libre must, because it updates a stored state. Our app calculates everything from all logs each time, so nothing can be counted twice | Decision 11 against spec §5 and `src/adapters/energy-view.ts` | Yes, code | Do not store it. Replay the weeks from the logs. Store only what Kuba accepted |
| 4 | **Keep old recommendations?** Review 1: a snapshot is probably not needed. Review 5: store the whole recommendation | B1 and E15; `n-5`, decision 46 | Yes, documents | Both, but small: dated goal settings now; in M6 one record per *accepted* week |
| 5 | **Period pages for measurements.** Day, week and month pages are planned for the measurements page in M3g. Tape sites are measured every 2 to 4 weeks, so most pages would be empty. `h-12` also needs 90 and 365 days | Decision in review 5 and `h-5`, against M3g plan §1 and §4.1 | Yes, documents | Tape sites get one chart of the whole history. Period pages come with the first daily metric |
| 6 | **Rounding.** Decided: a load that cannot be built is rounded down. `e-26` says the *nearest* load. For assisted lifts, rounding the assistance down makes the set harder | Review 3, `e-26`, spec D27 | Yes, documents | Always round to the easier side: less load, or more assistance. Never below the empty bar; say so instead |
| 7 | **"How is this computed" in M3g or M5?** Review 5 decided M3g, its own idea table says M5 | Review 5, `g-6`, `t-8` | Yes, documents | See *Too complicated*, row 2 |

### Settled: only the old text has to change

These follow from decisions Kuba has already made. The text is corrected when the milestone is planned
(step 8), not now.

| # | Old text | Decision |
| --- | --- | --- |
| 8 | Spec D30, M3f item 3: a climb has an "ordinal index" | The place is worked out, never stored |
| 9 | AGENTS *Style* and M3g §2: times as local `HH:mm` plus a zone | Nights store clock times with their offset, because one hour happens twice in October. An exception for nights |
| 10 | Spec D29: how a myo-rep set counts "is open"; D27: three set types | One hard set. The volume count then needs a new version (now `strength-volume-v1`) |
| 11 | M3d Q26 and `feature-summary.md`: one gap makes the recipe value unknown | "At least" for sugars, saturated fat, salt, vitamins and minerals. Macros keep the rule |
| 12 | Spec D32: food data from labels, USDA, Open Food Facts and NutriDatabáze | `d-11` adds European databases. The spec needs a line when `d-11` is planned |
| 13 | Spec §6.1: v1 fills missing intake from logged days and widens the range. Roadmap M6 item 2: logged days only | The roadmap is newer. With a regression over real days (E7) no filling is needed, so `n-3` is only a private test |
| 14 | M3g §5: "he writes the date down"; §2: `form`, no `sessions`; "no existing record changes" | Dated goals, *skipped*, parts, offset and time of arrival. All go into v12 or v14 |
| 15 | Spec D34: Apple data kept only as daily totals, one record per source | Steps are merged per hour across sources before the total is stored. HRV, resting heart rate, weight and sleep keep single values (review) |
| 16 | Roadmap `d-12` "nothing eaten" among the food follow-ups; review 1 puts it in M6 | Build it with M6. Until then the TDEE treats 0 kcal as missing (spec §6.7) |
| 17 | M6 item 2: hold below 4 of 7 logged days, as a fixed number | `n-1` compares 3, 4 and 5 in the harness |

## For the evidence run (step 7)

Every kept idea with a rule, formula, constant or health claim. *Register* = the source is already in
`docs/evidence/`. *Lead* = named in our research files, not in a register. *Found today* = title and
abstract seen in a web search in this session, not read.

### A. A study must be read

| Order | Waits | Idea | Read first | Question |
| --- | --- | --- | --- | --- |
| 1 | **M3g** commit 14, only the wording | Watch sleep is `estimated`: bedtime, wake, time asleep (H2, `h-1`) | Two comparisons with sleep-laboratory measurement: PMC9412437 (2022) and PMC12038347 (2025). Lead, `apps/autosleep.md` §5 | How many minutes off, and in which direction? AutoSleep itself has no validation |
| 2 | **M3e** | One myo-rep match set counts as one hard set (S5) | bradshaw-2026. Lead, `notes/kuba-notes.md` | How did they count sets? If nothing supports "one", it stays a convention |
| 3 | **M3e**, then M3f | Training load = minutes × session RPE | Foster 2001, [PMID 11708692](https://pubmed.ncbi.nlm.nih.gov/11708692/), then the review of 36 validity studies, [doi:10.3389/fnins.2017.00612](https://doi.org/10.3389/fnins.2017.00612). Found today | Does it hold for lifting and climbing? Foster tested cycling and basketball. One search found nothing for climbing |
| 4 | **M3f**, only the hint | Rough range in another grade scale (C8) | Draper 2015, doi:10.1080/19346182.2015.1107081. Lead; the full text may be hard to get | Which grades match, and how exact is it? |
| 5 | **M3h** | How near two parts of a night must be to join (H10) | None named: search first. 90 minutes is only Train Libre's number | Is there a usual limit? Otherwise a convention |
| 6 | **M5** | Sleep regularity (H20) | phillips-2017 (register, abstract), then windred-2024 (lead) | How is the index calculated, and does it work with parts of a night? |
| 7 | **M6** | Window length and range of the TDEE (E1, E7–E10) | hall-chow-2011 (register, abstract): full text | How does precision change with the length of the window? |
| 8 | **M6** | Energy per kilogram: 7700, or less; the hint that it does not fit (B16, E13) | hall-2008 (register, abstract): full text. Then search for weight gain | One value for loss and gain? 6000 has no source |
| 9 | **M6** | Wider range after a goal change (E11) | hall-2011 (register): its web appendix models the first weeks (found today) | How large and how long is the water effect? |
| 10 | **M6** | Plateau rule (B17) | None named | Drop it if the search finds nothing |
| 11 | **1.1** | Double progression with RIR (S9–S11) | plotkin-2022, chaves-2024. Leads, `stronger-by-science.md` | Does "all sets at the top, then more load" have support, or only "both ways work"? |
| 12 | Later | Iodine in Czech milk, eggs and salt (N9) | None named: search first | Typical values and how far they vary |

### B. Only the label "convention"

No study to read. The run writes one register line each, evidence `unknown`.

| Waits | Rule |
| --- | --- |
| **M3g** | Limits for "enough data" (E19); alcohol from the energy the macros do not explain, ÷ 7 kcal/g (`g-4`; the factor is in the register) |
| Food follow-ups | Share of kcal that must have data (F3); a linked food is `assumed` (F8); below detection counts as 0 only when the limit is small (F10) |
| M3p | Hours of silence before an alert (H18) |
| M3h | Steps per hour from the higher source (H13), after the check on about ten days |
| M3f | Order of grades inside a scale (C1) |
| M6 | Noise, largest range and hold limit (E8, E10): chosen by the harness |

**Not from the reviews, but on the roadmap for the same milestones:** the heavier last warm-up set
(ribeiro-2020, viveiros-2024; M3e, `e-26`). The climbing and running passes stay their own work.

**Decided by Kuba:** the run covers rows 1 to 4 and part B now, without the M6 line, because the harness
chooses those numbers. The other rows are read when their milestone is planned.

### Result of the evidence run (2026-12-24)

Rows 1 to 4 and part B. The entries are in `docs/evidence/`; this is only the verdict per idea.

| Idea | Verdict | Level | Register |
| --- | --- | --- | --- |
| Watch sleep is `estimated` (H2) | **Supported.** Time asleep comes out about 20 to 40 min too long on average. Bedtime, wake and AutoSleep were not tested | moderate (direction); low (the rest) | `circadian.md` |
| One myo-rep match set = one hard set (S5) | **Convention.** bradshaw-2026 does not say how it counted; one series replaced three straight sets, so "one" is probably too low | unknown; low as a time saver | `strength.md` |
| Load = minutes × session RPE | **Supported** for endurance and ball sports, **weakly** for lifting and climbing. The one climbing study found is a conference abstract. Sums over sports and the 7 and 28 days are conventions | moderate; low; unknown | `strength.md`, `climbing.md` |
| Rough range in another grade scale (C8) | **Supported as a hint** (changed by the review below). draper-2015 states no error, and its Font 6A differs from the other tables | low | `climbing.md` |
| Part B, eight rules | **Conventions**, one line each. The M6 line was left out, as decided. Limits without a number (E19, F3, F10, H18) get it in their milestone plan | unknown | `circadian.md`, `nutrition.md`, `climbing.md` |

Not read, as decided: rows 5 to 12, and the heavier last warm-up set.

**Kuba's answers (2026-12-24, after the run):**

| Question | Decision | Goes into |
| --- | --- | --- |
| How a myo-rep match set counts | **One hard set, with a note** in the basis text that this may be too low | M3e |
| Rough range in another grade scale | On hold until the table has been read. *Lifted the same day, see the review below* | M3f |
| How the 7- and 28-day load is shown | **Per sport plus a sum;** the sum is labelled a convention | M3e, M3f, M5 |
| Drop list, with E2 and E12 | Later. *Answered the same day, see the review below* | – |

## Drop

**Accepted by Kuba (2026-12-24).** Nothing here is built unless he asks for it. *Changed 2026-12-25:* S19, F15 and
F18 came back, see *Second look at the dropped ideas* at the end.

| What | Why | Review |
| --- | --- | --- |
| Scores, streaks, adherence, benchmark colours, confidence as a progress bar, "beginner to expert" | Rule 6 | B20, H23, E34, E37, C10 |
| Default person, invented preview numbers, "in bed" shown as sleep, mixed stages, nutrients guessed from an ingredients list | Rule 3 | B24, E35, E36, H22, H24, F20 |
| Body-clock models that need light in lux; steps as light; sleep pressure model; "DLMO = CBTmin − 7 h" | We have no lux (D20); no source | E29, E30, E31, E32 |
| circadian's sample data | A person's health data, and unusable | E33 |
| Muscles from OpenExerciseDB, numbers from OpenNutrition | Filled in by language models | S17, F19 |
| sandbag and its tables; one number for all grades; Saxon and Czech sandstone scales | Errors, no source, not climbed | C9, C11, C12 |
| Load cut after failed sessions, load guessed for a swapped exercise, more sets each week by itself, strength or size by reps under 8 | Hidden rules without a source | S12, S19, S22, S23 |
| Programs as text or scripts, change rules per week, calendar plan | Too many parts for one user | S20, S21 |
| Free measurement categories, day marks for four areas, body fat and BMI, blood-alcohol curve, stored copies of calculated values | Lose data, or not wanted | B19, B21, B22, B23, B25 |
| Diary that follows edited foods, delete-or-keep question, default goals for all nutrients, BLS foods in the search, AUSNUT | Changes the past, or clutters | F12, F14, F15, F18, F22 |
| Average over countries, several sources inside one food | Cannot be traced | N7, N8 |
| 6-hour rule and the cut at 06:00 | Break normal nights and naps | H11, H12 |
| "Keep current" that applies new targets | The button would lie | E38 |

**Also dropped** (Kuba, 2026-12-24), although the reviews keep them: the stored estimate from before the update (E2),
and confirming a goal change after some days (E12). A goal with a start date already says when it
changed, and it is Kuba who changes it.

## Too complicated

| # | Plan | Problem | Simpler |
| --- | --- | --- | --- |
| 1 | *Kuba keeps the plan as it is (2026-12-24).* `d-11`: three databases, up to 350 links checked by hand | Review 2b measured no benefit over USDA for plain foods. Denmark and NEVO together already have all 34 of Kuba's usual foods; BLS adds errata to clean | Keep "Europe first", but start with Denmark and NEVO, and link only foods Kuba has really logged, most frequent first. USDA fills in until a food is linked. BLS only when something is missing |
| 2 | "How is this computed" shows the file from `docs/` | We have no Markdown renderer (checked: `package.json`), so it needs a dependency (rule 10) or our own. `nutrition.md` is 68 kB, written for agents. And the first page, tape measurements, has only an average to explain | Build the sheet with the first real estimate (TDEE, M5 or M6), with a short text next to each engine and a link to the file on GitHub. A test checks that the text names the current `algorithmVersion` |
| 3 | Period pages in M3g | Contradiction 5 | One chart of the whole history for tape sites |
| 4 | M3g as a whole | It had 16 commits and was already "about as big as M3d". Dated goals, parts of a night and three shared pieces came on top | Split it: first commits 3–11 with dated goals and the data state; then the inbox (12–15) after the spike. Rows 2 and 3 leave M3g |
| 5 | M6: two estimators, a stored earlier estimate, and three extra rules after a goal change | Many moving parts, all with constants that nobody sourced | Harness first, then the regression with a hold. Build the filter second and compare. Extra rules only if the harness shows a problem |

**Fine as planned:** the single storage step of M3e, the own reader for the Apple export, the grade
model, and the inbox with its rules.

## Decided by Kuba

2026-12-24, at the end of this session.

| Question | Decision | Goes into |
| --- | --- | --- |
| Training load | Built in **M3e**: session RPE in its one storage step, plus a small load function. M3f and M5 use it | M3e |
| Size of `d-11` | **As decided before:** Denmark, NEVO and BLS, the starter foods linked first. My smaller start was not chosen | `d-11` |
| Scope of M3g | **Split and simplified.** Part 1: commits 3–11 with dated goals and the data state. Part 2: the inbox, commits 12–15, after the spike. Period pages and the "how is this computed" sheet move to M5; tape sites get one chart of the whole history | M3g, M5 |
| TDEE in M6 | **Still weekly, but the harness picks the window** (14, 21 or 28 days). The estimate from before the update is not stored; the weeks are replayed from the logs. Only accepted weeks are stored | M6 |
| Load that cannot be built | **Rounded to the easier side:** less load, or more assistance | M3e |
| Evidence run | **M3g, M3e and M3f now** (rows 1 to 4), plus the convention labels | Step 7 |
| Roadmap and spec | Short notes in the roadmap now; the spec changes in step 8, with each milestone plan | Step 8 |

Nothing is open here any more: the drop list and E12 were answered after the review below.

## Review of steps 6 and 7

2026-12-24. Both steps were done in regular chats, without access to the papers' full pages. This session
compared them with the reviews, the code and the sources, and corrected the registers.

**Step 6 holds.** All 154 ideas of the seven reviews are in `feature-matrix.md` or in *Drop*; none is lost.
The claim that no code calculates a training load is right.

**Step 7 holds, with these corrections.** No level was wrong; only C8 changes, from open to `low`.

| Finding | Correction |
| --- | --- |
| draper-2015 was "on hold" as unreadable, but the open archive HAL has it | Read in full; entry written, level `low` |
| Watch sleep: the error is much larger on restless nights (about 105 min against 10 in miller-2022). The entry left this out | Added to `circadian.md` and to the suggested copy |
| The register said session RPE 0–10; the spec and the stored records say 1–10 | 1–10 stays |
| miller-2022, schyvens-2025, haddad-2017, mcguigan-2004 and tibana-2018 were read by extracts or from search results | Numbers checked in the full texts; all were right. PMIDs and read depths added |
| Kuba's answers on myo-reps and on the sum of the load were not in the roadmap | Added to `e-5` and `t-10` |
| E2 was both decided and open | Dropped, not open |

**Not checked:** the full texts of bradshaw-2026 and foster-2001 (only their abstracts, which agree with the entries),
forrer-2024, and the food values in `repos/food-databases.md`.
**Still to read before M3e:** the heavier last warm-up set (ribeiro-2020, viveiros-2024).

**Kuba's answers after the review:**

| Question | Decision | Goes into |
| --- | --- | --- |
| Rough range in another grade scale | **Hold lifted.** After the logbook, as a hint | M3f |
| Drop list | **Accepted whole** | – |
| Goal change counts only after some days (E12) | **No,** it counts at once, from its start date | M6 |
| Session RPE scale | **1–10 stays** | M3e |
| Next | Step 8 for M3g part 1: commits 3–11 with dated goals and the data state | M3g |

## Second look at the dropped ideas

2026-12-25. Kuba had accepted the list above in one click, and the 28 ideas dropped from his screenshots and
app list (`screens/ideas.md`) had never been put to him. He went through them in groups.

| Came back | Goes into |
| --- | --- |
| Rest time per set, partial reps, estimated routine duration, restoring a deleted workout, sticking-point tag, more muscle groups, warm-up mobility from the routine's muscles | M3e, `e-27` to `e-33` |
| Load for a swapped exercise (S19), as a weight or a range, calibrated on his own logs | 1.1, `a-7` |
| Choosing who sets the targets | M6, `n-12` |
| BLS foods in the food search (F18), with translated names | Food follow-ups, `d-15` |
| Reference values for vitamins and minerals (F15), from EFSA | After `d-11`, `d-16` |
| "Delete all data" | `x-2` |
| Recipe queue: only a note to look into it later | 1.2, `m-10` |

**Correction:** F18 was dropped because "German names bury the own foods". BLS also has English names
(`repos/food-data.md`), so that reason was wrong.

**Confirmed as dropped:** the other ideas he was shown, among them scores, streaks, good/bad colours,
OpenNutrition's numbers, calendar-based programs, body fat and BMI, own measurement types, supplement schedules
and the blood-alcohol curve.

**Not asked one by one:** technical points (night rules H11 and H12, sample data E33, stored copies B25, the
delete-or-keep question F12, several sources inside one food N8, the button E38, invented preview numbers E35,
confidence as a bar E34, the lux-only models' details E31 and E32); AUSNUT (F22) and sandbag's tables (C11);
sandstone grades (C12) and OpenExerciseDB's muscles (S17), which he had already decided; naps as episodes, now
covered by the parts of a night; and a file shared to the app, which iPhone web apps are not known to support.
