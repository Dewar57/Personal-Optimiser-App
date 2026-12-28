# Evidence in one place (`x-15`)

Status: **built 2026-12-28, PR #120.** From the [UI audit](2026-12-27-ui-audit.md) §6, decision 64. One PR, three commits.

**What it is:** `src/evidence/rules.ts` has one entry per rule: level, sources, date checked, one sentence. Engines, adapters and screens read it.
`src/evidence/rules.test.ts` compares every entry with `docs/evidence/`.

**What it is not** (Kuba, 28.12.2026): nothing new on the screen. Sources and dates can be shown later, with the page behind every number (design
step 3). No "evidence changed on …", no hiding by level, no `x-16`. No target, number, range, confidence, level or text changes, so there is no new `algorithmVersion`.

## 1. An entry

| Field | Meaning |
| --- | --- |
| `level` | `high`, `moderate`, `low` or `unknown`. The register's "convention" is `unknown` (`evidence/README.md`) |
| `sources` | Short names of the register. Empty for a convention |
| `checkedOn` | The last day on which the register says that one of these sources was checked. `null` where there is no source: nothing to check |
| `sentence` | What the app says about it, word for word as before, without its last full stop |

The dates come from the head of `nutrition.md` and `strength.md` and from the sections of the sources. None had to be taken from git or guessed.

## 2. What moved

| Where it was | Entries |
| --- | --- |
| `engines/energy/legacy-ewma-v0/estimateEnergy.ts` (level), `components/energy/ratedTargets.ts` (sentence) | `tdee` |
| `engines/energy/goal.ts` | `goalWeightChange` |
| `components/settings/GoalForm.tsx` | `goalRates`, `protein` |
| `engines/nutrition/targets-v7.ts` | `protein`, `proteinInCut`, `fatMinimum`, `fatDayType`, `carbs`, `fibre`, `fibreReference`, `water`, `waterReference` |
| `components/energy/ratedTargets.ts` | `fibre` (sentence) |
| `adapters/today-view.ts` (level), `components/energy/TrendText.tsx` (sentence) | `trendSmoothing` |
| `adapters/energy-view.ts` | `calorieFloor` |
| `engines/strength/e1rm.ts` | `e1rmValidated`, `e1rmExtended`, `e1rmDeadlift`, `e1rmManyReps`, `e1rmLegPressManyReps` |
| `engines/strength/progress.ts` | `progressFlag` |
| `components/train/VolumeTable.tsx` | `volumeCounting`, `volumeReference`, `hardSet`, `dropSets` |
| `components/train/Library.tsx` | `volumeCounting` |
| `components/settings/StrengthSettingsForm.tsx` | `rest` |

## 3. What stays, and why

| Where | Why |
| --- | --- |
| The rule of the 1RM estimate in `e1rm.ts`: which lift, 10 and 5 reps | It depends on the input, so it is logic. It takes its levels from the entries; a test keeps the numbers in the sentences equal to the constants |
| `lowest()` in `weekly.ts`, the hollow dots in `E1rmChart.tsx`, the order and the steps in `EvidenceMark.tsx` | They compare or draw levels and set none |
| The meaning of the four levels in `EvidenceMark.tsx` | It explains the scale (`evidence/README.md`), not a rule |
| Every `confidence` | It is about Kuba's own numbers, not about a rule |
| Second wordings of a convention: the help texts in `settingsForm.ts` and at *Hard set*, "app floor (convention)" in `TargetsCard.tsx`, "the smoothing is a convention" in the basis of the trend, "Epley (convention)" in the basis of the 1RM | One entry has one sentence, and no text may change now. They name no level and no study. Design step 3 can join them |
| "That is a population finding, not a personal target" on Volume | It says how the app uses the reference (AGENTS rule 7), not what a study found |
| "An approximation" at 7700 kcal/kg, and the limits 1 % and 0.5 % per week in `goal.ts` | Constants of a formula: a change is a new `algorithmVersion` (AGENTS rule 4) |
| Rules without a level in the code: training day, food log, supplement log, RPE and RIR | They give a `Reading` or a count, never a level. An entry follows when a screen shows one |
| Study names in comments beside a constant | They explain the constant to the reader of the code |

## 4. The test

- **Level:** equal to the level of the rule's line in `feature-summary.md` and in the summary table of the area register. A line with several levels is read by the words
  in brackets, so a reworded bracket also fails the test.
- **Sources:** exactly those of the register line. A source that is left out stands in the test with its reason.
- **Date:** computed from the register for every source; the latest one counts.
- Tried with three changes to the registers (level, source, date): the test failed each time.

It does not compare the sentence with the register: that needs a reader. A new entry without its place in the registers does not compile.

## 5. Where code and register did not match

Both asked on 28.12.2026, before the change:

1. **The kg per week of a goal** said `low` in the code and in the spec's changelog, but no register line rated it; "Weight forecasts" is `moderate`, for another rule (make
   no linear forecast). **Answer: the level stays; add a line to the register.** Done, *Weekly change of a goal* in `feature-summary.md` and `nutrition.md`.
2. **The fat target** says `low` every day. The register gives `low` to the 0.8 g/kg minimum only; the values per kind of day are conventions, `unknown`.
   **Answer: change it later,** as a PR of its own: `x-18` in `roadmap/later.md`. Nothing changes here.

## 6. Checked

- Typecheck, unit tests, lint, Playwright.
- The built app at 390 x 844 before and after, with made-up data: Today, Food, Body and the goal page (keep, cut and gain), Volume, five exercise pages, the form for a new
  exercise and the training settings, with every evidence mark opened. **77 texts and 76 pictures, all identical, pixel by pixel.**
- Not checked: a real iPhone.
