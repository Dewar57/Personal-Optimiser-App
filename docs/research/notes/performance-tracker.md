# Performance Tracker: coverage check (part N2)

Made 2026-12-23. Source: `Performance Tracker.md` in the workout folder.
Compared with `docs/research/`, `docs/roadmap.md`, `docs/spec.md`,
`docs/plans/` and `src/` of the app repo (fresh clone of `main`, commit
677d400). Nothing was researched again and nothing in the repo was changed.

## Result

- **Entries:** nearly everything in the list was covered. One link was never
  read. No app, page, journal or study is missing.
- **Ideas:** about 50 small ideas from the research never reached the
  roadmap, the spec, a plan or the code, and are not recorded as dropped.
- **Defect:** 7 broken links in the research files.

| Block of the list | Count | Covered | Thin | Missing |
| --- | ---: | ---: | ---: | ---: |
| Apps | 38 | 36 | 2 | 0 |
| MacroFactor pages | 13 | 12 | 1 | 0 |
| Stronger by Science (SBS) pages | 13 | 9 | 4 | 0 |
| Other links | 5 | 1 | 3 | 1 |
| Journals | 137 | 137 | 0 | 0 |
| Study links (497 unique studies) | 541 | 541 | see below | 0 |

"Other links" are the two Reddit posts, the MASS site and the two image
searches. The GitHub link of the Hevy dashboard is counted with the apps.

## Gaps in the list itself

**Missing**

- The r/Hevy post on line 49 (about not using Hevy's social side), listed as
  the link for LifeApp. The research took LifeApp from an App Store page
  instead, and the post is not among the five posts later pasted into
  `apps/hevy-community.md`. What it says is unknown. **Decided by the owner,
  2026-12-23:** leave it as never read. This is not an open question for S19.

**Thin**

- **Rep Up** (line 27): two candidate apps, identity uncertain.
- **Perform** (line 25): the exact product was never found; the section
  describes the category.
- **MacroFactor articles index** (line 37): 17 of about 115 articles
  summarised or cited as read, the rest listed by title.
- **SBS master lists** (lines 66–69): about 1,000 entries across the lists,
  mapped by topic, not one by one.
- **MASS Research Review** (line 212): one line in `literature/journals.md`
  (paid, secondary source); the site itself was not looked at.
- **Two Google image searches** (lines 762–763, MacroFactor and Hevy UI):
  never opened. The purpose is met another way: the owner's own screenshots
  of both apps (parts S1–S6).

**Thin by design, worth knowing**

- **Studies:** 141 kept, 356 excluded with a reason. At triage time 21 were
  checked against an abstract; all other rows are classified from the title.
- **UI and functionality** (asked for on line 761): for 28 of the 38 apps
  there are no screens from the owner, so the UI notes rest on store
  listings, official sites and web search. `samsungfood.com` (line 7) is not
  among the sources, though that app has screens (part S14).
- **Scope moved after the triage:** running became its own milestone (M3r)
  after the studies were cut. Its literature pass should look again at the
  excluded cardio and sprint rows.

## Broken links in the research files

Seven `cell.com` links are cut off at the first closing bracket of the
address, so they do not open. The full addresses are in the source list.

- `literature/study-triage.md`: study numbers 75 and 464.
- `literature/excluded-studies.md`: study numbers 308, 343, 422, 492 and 539.

## Ideas with no place yet

For part S19: treat each line as an idea that still needs a place in the
roadmap or in the list of dropped ideas. No verdict is given here.

Checked: the six "Ideas ranked" lists and the 235 rows of the idea tables
that are not marked as a conflict (55 more rows are, with the reason in the
row). The search was by keyword and judgment, so an idea worded very
differently could have been missed.

Files: SL `apps/strength-loggers.md`, BW `apps/bodyweight-and-climbing.md`,
NR `apps/nutrition-and-recipes.md`, RS `apps/recovery-sleep-health.md`,
MF `macrofactor.md`, SBS `stronger-by-science.md`.

**Logger (16)**

1. A pinned cue per exercise, shown while logging (SBS). Notes per session
   entry and per routine item already exist.
2. Rest preset per set, not only per routine item (SL, Hevy).
3. Progress photos by workout or date (SL, Strong).
4. Average logged RIR per exercise per block, beside the target (SL, Boostcamp).
5. Exercise library filters and sorting (SL, JeFit and Hevy Dashboard).
6. Equipment tags on exercises and an equipment profile (BW).
7. Prefill after a long break from an exercise (BW, Freeletics).
8. Weekly sets per muscle shown inside the routine editor (MF).
9. Estimated duration of a routine (MF).
10. A message when the load step is what blocks progression (MF).
11. Partial reps (MF).
12. Auto-advance when a timed item ends (BW, Thenx).
13. Warm-up mobility suggestion from the routine's muscles (SL, SmartGym).
14. Finer muscle groups than today's (SL, JeFit).
15. Czech exercise names (SL, Gym Rat).
16. Partial credit for a half-finished session (SL, LifeApp).

**Strength analysis (7)**

17. Push/pull and upper/lower balance view, descriptive (SL, Caliber).
18. Volume chart shaded by how much data sits behind each range (SBS).
19. RIR calibration check with an occasional set to failure (SBS).
20. Self-chosen training age, used to scale the stall window (SBS).
21. Sticking-point tag on hard or missed sets (SBS).
22. Template where the last set to failure adjusts the load (SBS).
23. "For time" benchmark (BW, Freeletics). M3f benchmark tests may cover it.

**Food (9)**

24. Staging plate and multi-add (MF).
25. Explode a recipe; save a meal as a recipe (MF).
26. Log by calories: enter kcal, the app solves the serving (MF).
27. Placeholder entry now, fill in later (NR, MyFitnessPal).
28. Label scanner by text recognition (MF).
29. Import of a MyFitnessPal export (NR).
30. "Can make now" filter from a pantry flag (NR, SuperCook).
31. Planner: mark a planned meal as eaten; price limit (NR, Eat This Much).
32. Cooking-appliance tag on recipes (NR, My Tefal).

**Energy and goals (5)**

33. Coached, collaborative and manual target modes (MF).
34. Goal rates: presets by training status, a kg-per-week cap, body-fat
    thresholds (MF). Open decision 16 covers only part of this.
35. A lower starting estimate when the goal is a cut (MF).
36. Protein on fat-free mass; a carbohydrate note for hard days (SBS).
37. A "why did the scale move" card and an energy-balance chart (MF).
    `feature-matrix.md` puts it in M5, but the roadmap's M5 does not list it.

**Sleep and recovery (8)**

38. Latest bedtime for a 7 h night before the usual wake time (RS).
39. Morning snapshot computed once, with its time and sample count (RS).
40. Sleeping and waking heart rate derived from raw samples, with context
    labels (RS). M3h keeps no raw samples, which decides this in effect, but
    it is not recorded as dropped.
41. Heart-rate-reserve zones for Zone 2 (RS).
42. "Why this differs from Apple Health" note per metric (RS).
43. Naps as their own episodes (RS).
44. Marks for overnight against daytime HRV samples (RS).
45. Running cadence as a descriptive number (BW).

**Data and app (6)**

46. Import of Hevy's measurements CSV (SL).
47. Accept a file shared to the app (SL).
48. Customisable dashboard, or hiding modules (MF, SL).
49. "Delete all data" next to export (RS).
50. One-question-per-screen onboarding for profile inputs (RS).
51. Smaller copy items: an "experimental" label on a side-by-side estimator
    (MF) and effect sizes written as plain percentages (SBS).

**Partly placed, not counted:** a one-button "next step" in the logger (M3e
has the next set in the rest bar), a short-sleep training note (M5 morning
card), a "how this estimate works" page (M5 "why" panel and glossary).

## All entries, one line each

### Apps

"Screens" names the digest part that read the owner's screenshots.

| Line | App | Status | Where | Screens |
| ---: | --- | --- | --- | --- |
| 3 | AutoSleep | covered | RS, `apps/autosleep.md` | S7–S9 |
| 3 | AutoWake | covered | RS | – |
| 4 | Athlytic | covered | RS | – |
| 5 | Bevel | covered | RS | – |
| 6 | Boostcamp | covered | SL | – |
| 7 | Samsung Food | covered | NR, `recipe-import.md` | S14 |
| 8 | SuperCook | covered | NR | S15 |
| 9 | Tasty | covered | NR | S15 |
| 10 | My Tefal | covered | NR, `recipe-import.md` | – |
| 11 | Balance | covered | RS | – |
| 12 | Calisteniapp | covered | BW | – |
| 13 | BodyState | covered | RS | – |
| 14 | Eat This Much | covered | NR | – |
| 15 | FÉR potravina | covered | NR | S13 |
| 16 | Fitify | covered | BW | – |
| 17 | Freeletics | covered | BW | – |
| 18 | Hevy | covered | SL, `apps/hevy-community.md` | S1–S2 |
| 19 | HeartWatch | covered | RS | S10 |
| 20 | Liftoff | covered | SL | – |
| 21 | MyFitnessPal | covered | NR | – |
| 22 | Kalorické Tabulky | covered | NR | S12 |
| 23 | Motra | covered | SL | – |
| 24 | Livity | covered | RS | – |
| 25 | Perform | thin | BW | – |
| 26 | Redpoint | covered | BW | S16 |
| 27 | Rep Up | thin | SL | – |
| 28 | SmartGym | covered | SL | – |
| 29 | Strong | covered | SL | – |
| 30 | Thenx | covered | BW | – |
| 31 | TopLogger | covered | BW | – |
| 32 | Boulderama | covered | BW | – |
| 33 | MacroFactor | covered | MF | S3–S6 |
| 48 | Gym Rat | covered | SL | – |
| 49 | LifeApp | covered (from the App Store, not the listed post) | SL | – |
| 50 | Caliber | covered | SL | – |
| 51 | JeFit | covered | SL | – |
| 52 | Don't Die | covered | RS | – |
| 54 | Hevy Dashboard (open source) | covered | SL | – |

### MacroFactor pages (all in `macrofactor.md`)

| Line | Page | Status |
| ---: | --- | --- |
| 34 | home | covered |
| 35 | `/macrofactor/` | covered |
| 36 | `/workouts/` | covered |
| 37 | `/articles/` | thin |
| 38 | `/exercise-calorie-calculator/` | covered |
| 39 | `/case-study/` | covered |
| 40 | `/product-press/` | covered |
| 41 | `/app-insights/` | covered |
| 42 | public roadmap | covered |
| 43 | `/bmr-calculator/` | covered |
| 44 | `/bulk-or-cut/` | covered |
| 45 | `/bulking-calculator/` | covered |
| 46 | `/cutting-calculator/` | covered |

### SBS pages (all in `stronger-by-science.md`)

| Line | Page | Status |
| ---: | --- | --- |
| 59 | `/articles/` | covered (§2.1) |
| 60 | `/diet/` | covered (§2.3) |
| 61 | `/complete-strength-training-guide/` | covered (§2.2) |
| 62 | `/how-to-squat/` | covered (§2.4) |
| 63 | `/how-to-bench/` | covered (§2.5) |
| 64 | `/how-to-deadlift/` | covered (§2.6) |
| 65 | `/master-list/` | covered (§2.8) |
| 66 | master list: strength | thin (§2.9) |
| 67 | master list: muscle growth | thin (§2.10) |
| 68 | master list: nutrition | thin (§2.11) |
| 69 | master list: miscellaneous | thin (§2.12) |
| 70 | master list: in-house | covered (§2.13) |
| 71 | `/studies-archive/` | covered (§2.14) |

### Other links and blocks

| Lines | Entry | Status |
| --- | --- | --- |
| 49 | r/Hevy post listed for LifeApp | missing |
| 56 | r/Hevy post on the Hevy dashboard | covered (pasted, `apps/hevy-community.md`) |
| 74–210 | 137 journal names | covered, all in `literature/journals.md` |
| 212 | MASS Research Review | thin |
| 214 | note about dead study links | nothing to cover |
| 216–492 | 277 study links | covered, each has a row or a duplicate entry |
| 496–759 | 264 November 2026 study links | covered, same |
| 761 | the request: every app, MacroFactor and SBS, journals, studies, files, roadmap | done, with the gaps above |
| 762–763 | two image searches | thin |
