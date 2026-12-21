# Plan: fixes from the external review (2026-12-20)

Status: **approved 2026-12-20** (Kuba's answers in §8); **done
2026-12-21**, all 24 commits of §10 merged (PRs #16 to #42). Base: `main`
after M3s (PRs #14 and #15 merged).

Source: a ChatGPT review of the repository, pasted into a Claude session
on 2026-12-20. Each claim was checked against the code before it was put
here. Only checked findings are listed. Where the review got something
wrong or reopened one of Kuba's decisions, §7 says why it is not done.

Order (agreed by Kuba 2026-12-20): small doc and CI fixes, then the e1RM
fix, then the evidence/confidence split and range kinds, then the
evidence audit. Commits 2–5 come before M3d. Commits 6–9 come before M4,
because M4 and M5 add many more places that show confidence and evidence.

## 1. Docs out of date (commit 2)

- `README.md:19` says "Health data lives only in the browser
  (IndexedDB)". Since D28 that is no longer true. New wording: IndexedDB
  is the primary store on every device. With sync on, data also goes to
  Kuba's own PocketBase server over Tailscale. That traffic is not
  end-to-end encrypted, and the server's off-Pi backups are encrypted with
  restic (M3s plan §7). Never commit exports or backups.
- `.github/workflows/pages.yml` has the same claim in its header comment
  ("health data stays in each device's IndexedDB"). The site still holds
  code only; say that, and drop the "only in IndexedDB" part.
- `docs/roadmap.md`, *Where we are*: it still says M3s is "In review" in
  PR #14. PRs #14 and #15 are merged, and the demo note records that
  `npm run test:server` (11 tests) and `npm run e2e` (3 tests) passed on
  the desktop. What is left before real data: pin the PocketBase zip
  SHA-256 in `server/test/pocketbase.ts`, apply the migration on the Pi,
  and run the restore drill (demo note, *Not checked yet*). Also add this
  plan as the next step before M3d.
- `docs/roadmap.md`, M6 section: add the data-sufficiency idea for
  `ewma-v1`. Show what the estimate rests on: days recorded, days with
  complete intake, imputed days, weight coverage. Confidence comes from
  those numbers, not from a record count alone. `legacy-ewma-v0` and its
  28-record rule stay as they are (rule 5).
- `docs/roadmap.md`, M5 section: add the recommendation fields to weigh
  when M5 is planned: why it matters today, evidence level, personal
  confidence, the data it rests on, effort for the user, expiry, and how
  conflicting goals are handled (for example a deficit against recovery
  from a hard week). These are ideas for the M5 plan, not decisions.

## 2. CI (commits 3–5)

- **Commit 3: update the actions.** `actions/checkout@v4` and
  `actions/setup-node@v4` run on Node 20, which GitHub has deprecated.
  Move both workflows (`ci.yml`, `pages.yml`) to the current majors that
  run on Node 24, pinned to full commit SHAs with the version in a
  comment. Check the current releases at build time; do not guess the
  versions.
- **Commit 4: run Playwright in CI.** Add an `e2e` job: install
  Chromium with `npx playwright install --with-deps chromium`, then run
  `npm run e2e -- --trace off`. The sync test already skips itself when
  PocketBase is not available (`e2e/sync.spec.ts:16`), so the workout
  tests run now and the sync test joins once commit 5 lands.
- **Commit 5: run the server tests in CI.** Blocked until the
  PocketBase zip SHA-256 values are pinned in `server/test/pocketbase.ts`
  (left open in M3s). Then add a `server` job that runs
  `npm run test:server`. The run takes about 2 minutes because of the
  rate-limiter test, so it runs on pull requests and `main`, not on every
  branch push.

## 3. e1RM confidence by exercise (commit 6, `e1rm-v2`)

**Bug.** The register says e1RM is `moderate` for bench press and leg
press and `low` for other lifts (`docs/evidence/strength.md:18` and the
reynolds-2006 entry). `estimateE1rm(set, loadType)`
(`src/engines/strength/e1rm.ts:46`) is never told which exercise the set
was. So a curl at 5 reps and 2 RIR gets `moderate`, exactly like a bench
press. The basis text says "validated on bench and leg press only", but
the confidence ignores it. `docs/evidence/feature-summary.md` has the
same gap: its e1RM row says only "moderate".

**Fix.**

- The engine gets one more input,
  `validation: 'validated' | 'extended'`. It does not take an exercise
  name. `estimateE1rm`, `bestE1rm` and their callers in `history.ts` and
  `records.ts` pass it through.
- Which exercises count as validated is a config constant in the engine,
  keyed by seed id and passed as an argument (rule 1):
  `E1RM_VALIDATED_EXERCISE_IDS`, default `seed-barbell-bench-press` and
  `seed-leg-press` (Q1, strict). Every other exercise is `extended`, including
  ones Kuba creates himself. Hevy imports mapped to a seed id get that
  seed's class.
- Validated: same rules as `e1rm-v1`. Extended: confidence is at most
  `low`, and the basis says why ("equations validated on bench and leg
  press; this lift is an extension").
- Values and ranges do not change; only confidence and the basis text
  do. Estimates are computed when shown, not stored, so nothing in Dexie
  changes.
- New version string `e1rm-v2`, a changelog entry in `docs/spec.md` §12
  (rule 4), and an updated e1RM row in `feature-summary.md`.
- Effect in the UI: points on the e1RM chart for extended lifts are drawn
  hollow (`E1rmChart.tsx` does this for low confidence). Ranking inside
  one exercise does not change, since all its sets share one class.
- Tests: the same set on a validated and on an extended exercise; a
  user-made exercise; the existing v1 cases still hold for validated
  lifts.

Commit 7 later moves this rule from `confidence` into the new `evidence`
field. Write it so that move is a small change.

## 4. Evidence and confidence as two fields (commit 7)

**Problem.** D26 and `docs/evidence/README.md` separate the *evidence
level* of a rule from the *confidence* of a personal estimate, and say
the UI shows both where they differ. The code has one field.
`src/types/quality.ts:34` says: "For rule-based targets, `confidence` is
the evidence level of the rule." The Energy targets table already has a
column headed *Evidence*, and it shows `e.confidence`
(`TargetsCard.tsx:24`). The spec's planned `alignment()` reuses
`Confidence` for evidence too (spec §5).

**Fix.**

- `src/types/quality.ts`: add `EvidenceLevel = 'high' | 'moderate' |
  'low' | 'unknown'`, the four levels of AGENTS rule 7. No new
  `very-low` level (the review suggested one; it would need a policy
  change). `Estimate<T>` gets a required `evidence: EvidenceLevel`.
  `confidence` then means only the personal estimate. Making `evidence`
  required makes every engine state it; outputs that rest on a convention
  use `unknown` and say "convention" in the basis.
- Levels come from `docs/evidence/feature-summary.md`: TDEE `moderate`;
  e1RM `moderate` validated, `low` extended (moving the commit 6 rule
  here; confidence then reflects reps to failure and RIR only); protein
  `moderate`, fibre `moderate`, water `low`, fat floor `low`, and so on.
- Confidence of rule-based targets (Q2): the confidence of the input
  each target actually uses.
  - From calories (kcal target, carbs, fibre): the TDEE estimate's
    confidence.
  - From body weight (protein, fat floor, water): the trend weight's
    confidence, `moderate` when there is a weigh-in in the last 7 days,
    otherwise `low`. The 7-day rule is a convention and the basis says
    so ("based on a weigh-in 2 days ago"). The day to count from is
    passed in as an argument (rule 1).
  - Not the TDEE confidence for everything: a protein target is
    1.6–2.0 × trend weight, and half a kilo of weight error barely moves
    it, so calling it `low` until 28 records would mislead.
- Because the meaning of `confidence` on targets changes, the targets
  move to `nutrition-targets-v2`, with the same values. Add changelog
  entries for it and a note that `legacy-ewma-v0` gained `evidence`
  without a value change.
- UI: the targets table shows `evidence` in its Evidence column. The TDEE
  headline and e1RM detail show both ("confidence low · evidence
  moderate"). Copy stays relative and qualified (rule 6).
- AGENTS rule 2 and spec §4: add `evidence` to the list of what an
  estimate carries. Spec §5: `alignment()` returns `EvidenceLevel`.
- No storage change: estimates are not persisted or synced.

Built note (commit 7, 2026-12-20): moving the validation rule out of
`confidence` changes the confidence shown for extended lifts, so e1RM moves
to `e1rm-v3` (rule 4) with the same values. Carbs keep `low` evidence: the
register has no carbohydrate row, so commit 9 should check it. When the kcal
target cuts protein or fat, those targets take the lower of the weight and
TDEE confidence, since they then use both inputs.

## 5. What a range means (commit 8)

A range today can mean very different things. The e1RM range shows how
much the answer moves with different equations and RIR guesses. The
protein range is a recommended target band. Neither is a statistical
prediction interval.

- Add `RangeKind = 'sensitivity' | 'target' | 'prediction'` and make
  `rangeKind` required whenever `range` is set (enforce it in the type).
- e1RM: `sensitivity`. Nutrition target bands: `target`.
- `prediction` is reserved. It is used only when a statistical method
  supports it (M6 at the earliest) and must say which method in the
  basis.
- UI: one short phrase per kind next to the range (for example "range
  from equation and RIR assumptions").
- Display only; no version bump unless a value changes.

## 6. Evidence audit (commits 9–10)

There is already an evidence track for reading sources (roadmap,
*Evidence track*). What nothing checks is whether the **code** matches
the registers. The e1RM bug is that kind of drift. Two steps:

- **Commit 9: one-off audit (no app code).** For every engine output
  and every rule constant, compare its evidence level, confidence rule
  and constants with `feature-summary.md` and the area register. Also
  list sources the code relies on that are not yet read or verified
  (`lesuer-1997` not read; `epley-1985` not verifiable; the unread items
  in `circadian.md` and `nutrition.md`). Read the `lesuer-1997` abstract
  in this commit, so Q1 can be reopened for back squat if it supports
  it (a level change then gets its own commit). Write the findings into §9 of
  this plan. Each fix gets its own new row in the commit table; nothing
  is fixed in the audit commit itself. Read only the register files the
  audit names (AGENTS: never the whole `docs/research/` folder).
- **Commit 10: a standing review rule (Q3, approved).** One line in AGENTS.md
  under *Working with multiple AI tools*: reviews also check every
  evidence level, confidence rule and constant in the diff against its
  register entry, and list mismatches as findings.

## 7. Considered and not done

| Review suggestion | Why not now |
| --- | --- |
| Food days default to *open* and need a tap to become complete | Kuba's M3d answer (Q3) keeps "complete unless marked". Past days stay editable through the date switcher, and the TDEE is recomputed from all day logs every time the Energy screen is built (`src/adapters/energy-view.ts`; nothing stored). A dinner added the next day corrects the estimate. The current day is handled by Q4. |
| Label values as a quality separate from `measured` | The M3d plan already says "declared values; EU tolerances apply", and `source: 'label'` records the origin. Not worth a fourth quality level. |
| Field-level merge in sync | M3s chose record-level last-write-wins on purpose (plan Q2), and the losing side is kept, not dropped. Revisit if conflicts show up in daily use. |
| Encrypted backups, server hardening | Already in M3s: backups encrypted with restic, Tailscale only, sign-up off, rules tested. The README wording was the real gap (commit 2). |
| Change history, `recordedAt` vs `importedAt` | Matters once imports from other sources arrive (Apple Health, 1.1). Plan it there. |
| Polar day and night in `solarTimes` | Not relevant at Kuba's latitude. When M4 is planned: make sunrise and sunset nullable in the type anyway, and test daylight-saving days. |
| Property-based tests | Would need a new dependency (fast-check, rule 10). Ask when an engine would clearly benefit. |
| Licence | Only needed if the code is meant for reuse by others. |
| Repository layout the review described (`src/repositories/`, `src/db/`, `src/screens/`) | Those folders do not exist; the layout in AGENTS.md is correct. Nothing to change. |

## 8. Questions and Kuba's answers (2026-12-20)

- **Q1 Validated lifts for e1RM.** reynolds-2006 tested bench and leg
  press. Proposal: only `seed-barbell-bench-press` and `seed-leg-press`
  count as validated. Incline and dumbbell bench press are `extended`.
  Back squat and deadlift stay `extended` until `lesuer-1997` is read
  (commit 9). Kuba's own exercises cannot be marked validated (no
  self-grading). **Answer: yes (strict).**
- **Q2 Confidence of targets.** Options: (a) every target takes the TDEE
  confidence; (b) each target takes the confidence of the input it uses
  (calories → TDEE; body weight → weigh-in in the last 7 days);
  (c) targets show evidence only. **Answer: (b)**, as written in §4.
- **Q3 Review rule.** Add the line from commit 10 to AGENTS.md.
  **Answer: yes.**
- **Q4 Today's food log.** A day counted as complete as soon as it had
  food entries, so the TDEE shown at lunch counted a half-logged today as
  a low intake. Proposal: the current local day does not count until it
  is over or marked complete. **Answer: yes.** Written into the M3d plan
  (§4 rule 5, §11 Q11, tests in §9) on 2026-12-20, as part of
  `food-intake-v1`; nothing to build here.

## 9. Audit findings

Commit 9, 2026-12-20. First pass on `main` at `6df9bd7` (after PR #24). It was
checked again on `e74c281` (after PR #25, commit 8, and PR #27, commit 10):
two findings were added (F2, F11), one was corrected (F12), and line
references were updated. Line numbers are as of `e74c281`. Scope: every engine
output and rule constant in `src/engines/`, plus the places where the UI,
settings and stored defaults show or override them, against
`docs/evidence/feature-summary.md` and the strength and nutrition registers.
Every algorithm version in the code has a changelog entry in `docs/spec.md`.
`circadian.md` and `injury-recovery.md` have no code to compare yet: the
circadian and caffeine engines are M4, and the injury module is not in 1.0.
The caffeine log only stores doses (its presets in
`src/components/log/formModel.ts:44` are labelled as typical values). Each
finding has a row in §10 (commits 11–24). None is fixed here, and no evidence
level was changed.

**F1. Goal presets are a linear weight forecast, shown as a bare number.**
`src/engines/energy/goal.ts:15-21` turns a kcal offset into kg/week at
7700 kcal/kg. `src/components/settings/SettingsScreen.tsx:15-18` shows only
the value ("Lose ≈ 0.50 kg/week"), without the Estimate's evidence,
confidence or basis. The register says "No linear forecast from a deficit;
7700 kcal/kg stays `assumed`, used only for short-term trend → TDEE"
(`nutrition.md:19`, hall-2011; `feature-summary.md:31`), and rule 7 allows
7700 kcal/kg only as an approximation. The presets are also fixed kcal
offsets (`goal.ts:11`: −275 to −1100, +275), while the register gives goal
rates as % of body weight per week (cut 0.5–1 %, default near 0.7; bulk
0.25–0.5 %; `nutrition.md:22`, `feature-summary.md:33`). At 80 kg, −1100
kcal/day is about 1.25 %/week, above the cut range. **Fix:** label presets in
kcal/day only, or show the kg figure with its basis and `low` evidence
("rough short-term figure; water, glycogen and adaptation change it"). Later,
consider presets as % of body weight per week, from the register (Kuba to
decide). This is a display change, plus a changelog note under `legacy-ewma-v0`.

**F2. The TDEE's `moderate` evidence has no source behind it.**
`src/engines/energy/legacy-ewma-v0/estimateEnergy.ts:21` sets
`LEGACY_TDEE_EVIDENCE = 'moderate'` from `feature-summary.md:31` ("Adaptive
estimate from the weight trend … moderate"). The register row it maps to,
`nutrition.md:19`, is about *weight forecasts*. Its source, hall-2011, is a
model of energy balance showing that static per-kg rules misjudge long-term
change; it does not validate a TDEE derived from a 7-record trend-weight change.
No other row in `nutrition.md` covers the method (rows 20–21 are metabolic
adaptation and the Mifflin–St Jeor start). The README says a level is never
raised above what the best source supports. The level is shown on the TDEE
headline (`src/components/energy/TdeeHeadline.tsx:30`) and is inherited by the
weekly average and balance (`src/engines/energy/weekly.ts:73`). **Fix:** in
its own commit, either find and read a primary source that validates
trend-based TDEE estimation and add a register row, or lower the TDEE
evidence to `low` (method resting on a model and app data) with a register
row saying why. Kuba to decide. A level change means a changelog entry under
`legacy-ewma-v0` (metadata only; parity untouched).

**F3. e1RM past 10 reps to failure keeps `moderate` evidence on validated
lifts.** `src/engines/strength/e1rm.ts:95-97` lowers only `confidence` when
reps to failure exceed `E1RM_MODERATE_MAX_RTF` (10), and `e1rm.ts:122` sets
`evidence` from the lift alone. So a bench press set at 12 reps to failure
shows "evidence moderate". `strength.md:18` gives the level as "moderate
(≤ 10 reps); low (beyond, or other exercises)". It and `feature-summary.md:17`
both say estimates come "only from sets with ≤ 10 reps", yet the code
estimates up to `E1RM_MAX_RTF` = 15 (`e1rm.ts:16`). Reynolds-2006 says no
more than 10 reps should be used in linear equations (`strength.md:197-198`),
which is a limit of the method, so it belongs under evidence.
`feature-summary.md:17` instead puts the 10-rep rule under confidence. The M3b
plan made 11–15 a confidence rule (`docs/plans/2026-12-13-m3b.md:104-109`)
before the evidence field existed, and commit 7 kept it there. **Fix:**
`e1rm-v4`: evidence `low` when reps to failure exceed 10, whatever the lift;
confidence keeps its own rules; values and ranges unchanged. Bring
`strength.md:18` and `feature-summary.md:17` to the same split (evidence:
lift class and ≤ 10 reps; confidence: RIR known and ≤ 4), and state that
11–15 reps are estimated with `low` evidence. Changelog entry (rule 4).

**F4. The daily kcal target is a bare number.** `calculateTargets`
(`src/engines/energy/legacy-ewma-v0/calculateTargets.ts:24-39`) returns
`targetKcal` as a plain number with no evidence, confidence, quality or
version. `src/components/energy/TargetsCard.tsx:50-55` shows it next to the
TDEE's confidence only. Rule 2 says anything estimated is an `Estimate`, and
§4 already treats the kcal target as a calorie-derived output with the TDEE's
confidence. **Fix:** wrap the legacy result in an adapter-level or engine
`Estimate` (value unchanged, parity test untouched): evidence and confidence
from the TDEE (see F2), quality `estimated`, and a basis naming the goal
offset and, when applied, the floor as a convention (see F9). Metadata only;
changelog note.

**F5. lesuer-1997 does not support back squat as validated, and it reports
that the deadlift is underestimated.** I read the abstract in this commit
(`strength.md`, lesuer-1997 entry). The study had 67 untrained students. All 7
equations correlated well (r > 0.95) but were biased on bench press (all but
2) and squat (all but 1), and all of them underestimated the deadlift. The
abstract does not say which equations held up. So Q1 stands: back squat stays
`extended`. `e1rm.ts:41` tells an extended lift only that it is "an
extension". **Fix:** in its own commit, set the lesuer-1997 level in
`strength.md` (proposed: `low`: one study, untrained population, abstract
only). If Kuba wants it, also add one sentence to the extended basis for
deadlifts ("equations tend to underestimate deadlift 1RM"). That is a
basis-text change, so it ships with the next e1RM version (F3) and a
changelog entry.

**F6. Fat values above 0.8 g/kg are labelled a "minimum".** The basis calls
every fat value "fat floor … a nutritional minimum"
(`src/engines/nutrition/targets-v2.ts:192`). The UI says "rest-day fat
minimum" (`TargetsCard.tsx:64`), and Settings labels all four multipliers
"Fat minimum …" with the help text "Nutritional minimum, not a hormone target"
(`src/components/settings/settingsForm.ts:20-23`). The multipliers are
0.8 g/kg on cut training days, 1.0 on cut rest days and bulk training days,
and 1.2 on bulk rest days (`legacy-ewma-v0/config.ts:11-14`,
`calculateMacros.ts:25-31`). AGENTS rule 7 allows the 0.8 g/kg constant as a
nutritional constraint. `nutrition.md:23` and `feature-summary.md:34` rate the
fat floor `low` and give no source for 1.0 or 1.2. **Fix:** the basis and the
Settings labels say "0.8 g/kg minimum (nutritional constraint); X g/kg on
this day type is a Trenda default (convention)", and the register's fat row
lists the day-type values as conventions. No value change; copy plus a
changelog note.

**F7. The protein basis lacks the agreed wording, and the value shown is the
low-evidence break point.** `targets-v2.ts:183` says "1.6–2.0 g/kg of trend
weight (spec D13)", and `targets-v2.ts:6` makes `value` the lower end, "the
minimum to aim for". `nutrition.md:13` rates the 1.6 g/kg break point itself
`low` (95 % CI 1.03–2.20, not significant). The owner decision of 2026-12-16
(`feature-summary.md:26` and *Owner decisions*) says 1.6 is "where the
average benefit levelled off, imprecisely". That wording appears nowhere in
`src/`. **Fix:** basis copy per the owner decision ("1.6 g/kg is where the
average benefit levelled off, imprecisely; the range allows for individual
variation"). Copy only; the evidence of the range stays `moderate`.

**F8. Carbs carry `low` evidence with no register row.**
`targets-v2.ts:62-71` keeps carbs `low` because the register has no
carbohydrate row (the open item in §4's built note). Carbs are the arithmetic
remainder of the kcal target (D13), and `nutrition.md` (efsa-2010-fibre) says
the EFSA carbohydrate range is not used. By `docs/evidence/README.md`, a
convention is `unknown` and says "convention" in the basis. **Fix:**
`nutrition-targets-v3`: carbs evidence `unknown`, basis "remainder of the
kcal target (convention)"; add a carbs row to `nutrition.md` and
`feature-summary.md`. Changelog entry (rule 4). If Kuba prefers `low`, add
the row with a reason instead and keep v2.

**F9. The legacy constants are nowhere labelled as conventions.**
`legacy-ewma-v0/config.ts:6-25` holds `calFloor` 1500, `baselineCals` 2500,
`alpha` 0.1, the 1.5 % outlier threshold with alpha 0.02, and the 7-record
lookback. `estimateEnergy.ts:14` sets TDEE confidence to `moderate` from 28
records, a figure taken from synthetic golden scenarios. None of these has a
register row, and the README says conventions are labelled as conventions.
The UI calls the floor "the 1500 kcal minimum" (`TargetsCard.tsx:59`), and
Settings calls it "Calorie target minimum" (`settingsForm.ts:19`); both read as
a safety threshold. `nutrition.md:3` still names `nutrition-targets-v1`.
**Fix:** a docs commit adding a *Conventions* block to `nutrition.md` (and one
line in `feature-summary.md`). It lists these constants as Trenda or app
conventions, names the 28-record rule as an internal check on synthetic data,
and updates the header to v2. The UI and Settings copy say "app floor
(convention)" instead of "minimum". No value change.

**F10. Some e1RM and effort constants cite a source that does not give
them, or none at all.** `e1rm.ts:13-14` cites halperin-2022 for "RIR ≤ 4 is
trusted", but the entry gives no 4-RIR threshold, only better accuracy near
failure and at ≤ 12 reps. The value uses Epley (`e1rm.ts:57-59`, `82`).
epley-1985 could not be verified and brzycki-1993 has not been read
(`strength.md`, epley/brzycki entry), and the basis does not say that
choosing Epley for the point value is a convention. Two volume conventions
have no register row: the 4-RIR hard-set threshold (`volume.ts:11`,
`effort.ts:22`; labelled a convention in the code and in
`src/components/train/VolumeTable.tsx:32`), and the counting of drop sets
like working sets (`volume.ts:88`; recorded in the `strength-volume-v1`
changelog entry only). **Fix:** the comments and the strength register mark
these as conventions ("informed by halperin-2022" for the RIR limit), and the
e1RM basis says "Epley (convention) for the value". The basis change ships
with the next e1RM version (F3), not on its own.

**F11. Some tables show confidence without evidence.** The e1RM history
table (`src/components/train/ExerciseDetail.tsx:94`), the weekly table
(`src/components/energy/WeeklyTable.tsx:22`) and the intake table
(`src/components/energy/IntakeChart.tsx:113`) have a confidence column only.
For extended lifts, evidence (`low`) and confidence (often `moderate`)
differ, and rule 2 and D26 say the UI shows the evidence where it differs.
The same screen does show it once (`ExerciseDetail.tsx:56-57`,
`TdeeHeadline.tsx:30`), so this is a gap, not a hidden level. **Fix:** an
evidence column, or a caption under each table naming the evidence level that
applies to every row. Display only.

**F12. The e1RM RIR range: the register lacks the reasoning the M3b plan
gives.** `e1rm.ts:17-18` sets `E1RM_RIR_ERROR_REPS = 1` "from halperin-2022:
mean error ≈ 1 rep". The register entry gives that 0.95 reps as an
underprediction and a between-person SD of 1.45 reps, and then says
"Supports: an RIR uncertainty of about ±1 rep" (`strength.md:112-116`) without
saying why ±1 rather than the SD. The M3b plan does say why: the point value
is not shifted for the bias because it varies widely between people and
studies (`docs/plans/2026-12-13-m3b.md:97-103`). The code matches the plan;
the register is incomplete. (Corrected on the second pass: the first pass
called the reading doubtful and proposed a value change.) **Fix:** copy the
M3b reasoning into the halperin-2022 entry. Docs only; no version.

**F13. The stall flag has no register row.** `progress.ts:15` (4-week
window, 3 sessions) and `progress.ts:71` (`evidence: 'low'`) match the spirit
of `feature-summary.md:18`, but that row is about double progression and
deloads in 1.1, and `strength.md` has no entry for `stall-v1`. **Fix:** add a
*Progress flag* row to `strength.md` and `feature-summary.md`: a heuristic,
`low`, with the window and session count as conventions. Docs only.

**F14. The fibre and water targets omit the EFSA references the summary
lists.** `feature-summary.md:35-36` gives each rule with its reference: fibre
25 g/day; water 2.5 L/day for men and 2.0 L/day for women, as total water
including food, `moderate`. The basis at `targets-v2.ts:207` and `214` shows
only 14 g/1000 kcal and 35–45 ml/kg. **Fix:** add the reference to each
basis; the water one says it counts the water in food, so it does not compare
one-to-one with drinks. Copy only.

Checked and found consistent: protein 1.6–2.0 g/kg, fibre 14 g/1000 kcal and
water 35–45 ml/kg (`targets-v2.ts:41-43`) match the registers. Fractional
volume counting (direct 1, indirect 0.5) and the ≥ 10 sets/week reference
(`VolumeTable.tsx:32-34`: pelland-2026 `moderate`, currier-2026 `high`)
match `strength.md:11-12`. The 2-min default rest (`src/storage/schema/settings.ts:73`)
matches `feature-summary.md`. The e1RM validated list (bench and leg press
only) matches Q1. The goal kg/week is `assumed` with `low` evidence. The
7-day weigh-in rule only sees measured weights: the form and CSV import set
`measured` (`formModel.ts:187`, `trenda-csv/parse.ts:117`).

### Sources the code relies on that are unread or unverified

| Source | Status | Used by |
| --- | --- | --- |
| epley-1985 | Citation could not be verified online | e1RM point value (`e1rm.ts:57-59`, `82`) and range |
| brzycki-1993 | Citation verified, not read | e1RM range (`e1rm.ts:61-63`) |
| lesuer-1997 | Abstract read in this commit (F5); no level set yet; the abstract does not name the equations it tested | Grounds for keeping squat and deadlift `extended` |
| reynolds-2006 | Abstract only; the register does not say whether Epley and Brzycki were among the equations tested | `moderate` evidence for bench and leg press |
| (none) | No source validates trend-based TDEE estimation (F2) | TDEE `moderate` evidence |
| hall-chow-2013 (`nutrition.md`, *Verified but not read*) | A letter with no abstract | Nothing in the code directly; 7700 kcal/kg rests on hall-2011 |
| Trenda coach modal (fibre 14 g/1000 kcal, water 35–45 ml/kg; `targets-v2.ts:4`) | App source, not a study; fibre is supported by reynolds-2019 and efsa-2010-fibre, water stays a convention | Fibre and water targets |
| watson-2015 (`circadian.md`) | The one-page consensus statement itself not read (the methodology paper was read) | Nothing yet; M4 sleep reference line |
| grzegorzewski-2021 (`circadian.md`) | The figures with the pooled half-life values not read | Nothing yet; the M4 caffeine 5 h default stays `unknown` |
| nuckols-2025 (`strength.md`, secondary) | Title and summary only | Nothing in the code |

## 10. Commits (one concern each)

Effort is a suggestion for the session that builds the commit (see
`docs/working-with-claude.md`). Mark a commit done in the last column when
it is merged.

| # | Commit | Effort | Done |
| --- | --- | --- | --- |
| 1 | Add this plan | — | ✅ 2026-12-20, PR #16 |
| 2 | Docs: README privacy wording, deploy comment, roadmap *Where we are*, M5 and M6 notes (§1) | Sonnet medium | ✅ 2026-12-20, PR #21 |
| 3 | CI: move actions to the Node 24 majors, pinned to SHAs (§2) | medium | ✅ 2026-12-20, PR #21 |
| 4 | CI: run Playwright (`npm run e2e`) in an `e2e` job (§2) | medium | ✅ 2026-12-20, PR #21 |
| 5 | CI: run `npm run test:server` once the PocketBase SHA-256 values are pinned (§2) | medium | ✅ 2026-12-20, PR #23 |
| 6 | `e1rm-v2`: confidence by validated or extended exercise (§3) | medium | ✅ 2026-12-20, PR #22 |
| 7 | Separate `evidence` from `confidence` in `Estimate`; `nutrition-targets-v2` (§4) | high | ✅ 2026-12-20, PR #24 (also `e1rm-v3`, see §4 note) |
| 8 | Add `rangeKind` to ranges (§5) | medium | ✅ 2026-12-20, PR #25 |
| 9 | Evidence audit: code against registers; findings into §9 (§6) | high | ✅ 2026-12-20, PR #26 |
| 10 | AGENTS.md: reviews check evidence against registers (§6, Q3) | Sonnet medium | ✅ 2026-12-20, PR #27 |
| 11 | Goal presets: no bare kg/week forecast; kcal/day labels or kg with basis and evidence (§9 F1) | medium | ✅ 2026-12-20, PR #30 (kcal/day labels; kg/week as a note with basis and evidence) |
| 12 | TDEE evidence: find a validating source or lower to `low`, with a register row (§9 F2) | medium | ✅ 2026-12-20, PR #28 (lowered to `low`) |
| 13 | `e1rm-v4`: evidence `low` beyond 10 reps to failure; align feature-summary and strength rows (§9 F3) | medium | ✅ 2026-12-20, PR #31 (evidence only; confidence keeps the 10-rep rule, Kuba's decision) |
| 14 | Daily kcal target as an `Estimate` with TDEE evidence and confidence (§9 F4) | medium | ✅ 2026-12-21, PR #32 (adapter wrapper; evidence `unknown` when the floor applies, Kuba's decision) |
| 15 | strength.md: set the lesuer-1997 level; optional deadlift note in the e1RM basis (§9 F5) | Sonnet medium | ✅ 2026-12-21, PR #33 (level `low`; `e1rm-v5` deadlift note, conventional deadlift only; Kuba's decision) |
| 16 | Fat basis, Settings labels and register: 0.8 g/kg minimum vs day-type conventions (§9 F6); ships as `nutrition-targets-v3`, with a Settings note for values below 0.8 g/kg (Kuba, 2026-12-21) | Sonnet medium | ✅ 2026-12-21, PR #34 |
| 17 | Protein basis copy per the 2026-12-16 owner decision (§9 F7); ships as `nutrition-targets-v4` (basis text only, like v3) | Sonnet medium | ✅ 2026-12-21, PR #35 |
| 18 | `nutrition-targets-v5` (v3 is commit 16, v4 is commit 17): carbs evidence `unknown` (convention) and a register row (§9 F8) | medium | ✅ 2026-12-21, PR #36 |
| 19 | nutrition.md: conventions block for legacy constants; floor copy; header to v5 (§9 F9) | Sonnet medium | ✅ 2026-12-21, PR #37 (no version bump; spec changelog note; Kuba's decision) |
| 20 | Label e1RM and volume conventions (RIR ≤ 4, Epley point value, hard-set threshold, drop sets) (§9 F10) | Sonnet medium | ✅ 2026-12-21, PR #38 (`e1rm-v6`, basis text only; Kuba's decision) |
| 21 | Evidence next to confidence in the e1RM, weekly and intake tables (§9 F11); also show the e1RM basis under "Best e1RM" (Kuba, 2026-12-21) | Sonnet medium | ✅ 2026-12-21, PR #39 (evidence column in all three tables; basis under Best e1RM; display only) |
| 22 | halperin-2022 entry: copy the M3b reasoning for the ±1 rep range (§9 F12) | Sonnet medium | ✅ 2026-12-21, PR #40 (docs only) |
| 23 | Register rows for the stall flag `stall-v1` (§9 F13) | Sonnet medium | ✅ 2026-12-21, PR #41 (docs only) |
| 24 | Fibre and water basis: add the EFSA references (§9 F14) | Sonnet medium | ✅ 2026-12-21, PR #42 (`nutrition-targets-v6`, basis text only) |

## 11. Risks

- Commit 7 touches every engine output and several screens. If the
  session runs long, split it: types and engines first, UI second.
- Commit 6 makes most lifts show `low`. That is correct per the register,
  but the e1RM chart will look emptier (hollow points). If that turns out
  to be unhelpful, the answer is a better label, not a higher level.
- The audit (commit 9) may find more than fits one session. Record all
  findings first; fixes are separate commits anyway.
