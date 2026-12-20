# Plan: fixes from the external review (2026-12-20)

Status: **approved 2026-12-20** (Kuba's answers in §8). Base: `main`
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

Filled in by commit 9.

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
| 9 | Evidence audit: code against registers; findings into §9 (§6) | high | |
| 10 | AGENTS.md: reviews check evidence against registers (§6, Q3) | Sonnet medium | ✅ 2026-12-20, PR #TBD |

## 11. Risks

- Commit 7 touches every engine output and several screens. If the
  session runs long, split it: types and engines first, UI second.
- Commit 6 makes most lifts show `low`. That is correct per the register,
  but the e1RM chart will look emptier (hollow points). If that turns out
  to be unhelpful, the answer is a better label, not a higher level.
- The audit (commit 9) may find more than fits one session. Record all
  findings first; fixes are separate commits anyway.
