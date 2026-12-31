# Done

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

History, moved here from *Where we are* on 2026-12-26. The first paragraphs of the plans say more.

Done: M0–M3c (energy engine at legacy parity, storage and imports, daily log
and Energy UI, strength engine, workout logger with routines, supersets,
rest timer and Hevy CSV import). Live on GitHub Pages.

Done (2026-12-20): M3s, self-hosted sync (PRs #14 and #15; demo note
`docs/plans/2026-12-20-m3s-demo.md`):

- `npm run test:server` (11 tests) and `npm run e2e` (3 tests, including
  the sync test) passed against PocketBase 0.43.3 on the desktop.
- The migration is applied on the Pi; nightly backups, the hourly copy to
  the notebook and the nightly restic copy to Backblaze B2 run; the restore
  drill passed (`server/README.md` parts 6–8).
- Sync runs with real data on the iPhone, iPad and notebook.
- The PocketBase zip SHA-256 values are pinned in
  `server/test/pocketbase.ts`, and CI runs the server tests
  (`.github/workflows/server.yml`).
- Still open: desktop Chrome is untested; iOS syncs only while the app is
  open and Tailscale is connected.

Done (2026-12-21): the review fixes, `docs/plans/2026-12-20-review-fixes.md`
(all 24 commits of its §10, PRs #16 to #42):

- Docs and CI: README privacy wording; actions on the Node 24 majors, pinned
  to SHAs; Playwright and the server tests run in CI (commits 2–5).
- Every `Estimate` carries `evidence` separate from `confidence`, and every
  range a `rangeKind`; e1RM evidence depends on validated or extended
  exercise (commits 6–8).
- The code was audited against the evidence registers, and reviews now check
  that too (AGENTS.md); the fourteen findings (plan §9 F1–F14) are fixed
  (commits 9–24). The TDEE evidence is now `low`; goal presets are labelled in
  kcal/day; the kcal target is an `Estimate`; legacy constants are labelled as
  conventions.
- Current versions: `legacy-ewma-v0`, `e1rm-v7`, `nutrition-targets-v7`,
  `strength-volume-v1`, `stall-v1`.
- Left out on purpose: the items in the plan's §7, which say when to revisit
  each, and the unread or unverified sources in its §9 (evidence track).

Done (2026-12-22): M3d, the food log (`docs/plans/2026-12-18-m3d.md`, all
commits of its §10, PRs #45 to #73; demo note
`docs/plans/2026-12-22-m3d-demo.md`):

- Food tab with search, recents, quick add, copying, a food and recipe library,
  352 USDA foods, the NutriDatabáze import, and barcodes with an Open Food
  Facts lookup.
- Logged totals feed the TDEE (`food-intake-v1`).
- The tap budget (3 to 5 taps per task) is tested, and two of its tasks also in
  the production build, offline.
- Checked on Kuba's iPhone on 2026-12-25, with a real camera and packages; the
  problems found are fixed, and the fixes work there (F1 to F8 in the demo note).
- NutriDatabáze and Hevy imports checked by Kuba on 2026-12-26. All 1,136 foods of
  the NutriDatabáze file came in; 14 sugar values and one edible portion were left
  out, because the file contradicts itself there.

Done (2026-12-27): design step 1, the new shell (`docs/plans/2026-12-26-design-step-1.md`, all 10 commits, PRs #102 to #116; demo
note `docs/plans/2026-12-27-design-step-1-demo.md`):

- Four tabs (Today, Food, Train, Body), one shared day with a week strip, Settings and Data as one list, Today in cards instead of the Log form.
- Every delete happens at once, with *Undo* for 8 seconds. Each value of a day is saved by itself.
- Five backgrounds, colour sets and own colours, a red theme with set hours; *Edit cards* on Today and Body; evidence as a mark of three steps.
- The name *Baseline* and the pyramid as icon.
- P1 to P16 checked by Kuba on the devices, the new icon on each device included.

In the same days (2026-12-26): goals have a start date, so past days keep the goal they had, and goals too fast for the weight are left out
(decision 16); in a cut the protein target says "aim for the upper part of the range" (`nutrition-targets-v7`); the 1RM estimate on the leg
press has evidence `low` above 5 reps (`e1rm-v7`, decision 53).

Done (2026-12-28): the new TDEE engine (`docs/plans/2026-12-28-tdee-fix.md`, commits 1 to 5; 4b, the check on Kuba's own data, waits for real food entries). On a cut the TDEE no
longer reads too low; it looks at 42 days, and without enough data, or with data older than 14 days, there are no targets, only what is missing. The same day evidence levels,
sources and sentences moved into one place in the code (`x-15`).

Done (2026-12-30): M3g part 1, the log refit (`docs/plans/2026-12-22-m3g.md` §10, commits 2 to 11a and 16; demo note `docs/plans/2026-12-30-m3g-part-1-demo.md`):

- The training day comes from Train, with the reason and a mark on Today; the goal has a start date; the Trenda import is gone.
- *Body → Tape*: a form for 13 places with two readings, and the history with one chart per place. The "enough data?" limits stand in one place, and Body names the earliest day of a TDEE.
- Generic drinks, coffee and yerba mate; alcohol and caffeine of the day on Food; alcohol in quick add. A past day under 500 kcal counts for the TDEE only once it is marked complete (`food-intake-v3`).
- A supplement library, and *Take daily*, *Skip* and a card on Today; one caffeine line on Food for foods and supplements.
- Dexie v12 to v14, backup version 5. The tap budget is tested in the built app: weight 2, all daily supplements 1, a planned session 1.
- Still open: the iPhone checks P18 to P22 in the demo note.

Done (2026-12-30): a scanned package in ml gets its name from Kuba, *plechovka*, *lahev*, *krabice* or *balení* (`d-33`, PR #149; iPhone check P23).

Done (2026-12-30): the demo year (`x-19`, PR #150): `tools/make-demo-year.ts` makes a made-up year as a marked backup. The app refuses it where sync is set up, and does not set up sync while it is there. With it, no
page of Today, Food, Train or Body took more than 0.8 s to open in the built app on a computer, or 1.9 s with the processor slowed down four times. Two findings are lines of their own: `x-23`, `x-24`.

Done (2026-12-31): design step 2, the Food day, *Add food* and *Amount*, and with it most food follow-ups (plan `docs/plans/2026-12-30-design-step-2.md`, 10 commits, PRs #152 to #161; demo note `docs/plans/2026-12-31-design-step-2-demo.md`).

- `+` logs a known food with its last amount and the last such meal is one row, each two taps and with *Undo*. A barcode number typed into the search finds its food.
- Every meal has its sums and its own `+`; bars in the colours of the macros with *Eaten / Left*; the week strip on Food shows kcal and macros (`macro-energy-v1`).
- *Amount* counts servings on the numpad, has *Log and next*, the star and the day after this entry.
- A scanned product brings its values as sold and one portion; a new serving offers spoons and cups to weigh; long texts stand behind an `ⓘ`.
- No storage change. Still open: the iPhone checks P24, P25 and P30.

## How the order came about

Next (order set by Kuba, 2026-12-23): the search of similar open-source
projects (done), then an evidence run on the ideas that matter (done
2026-12-24 for M3g, M3e and M3f; result in `docs/research/repo-merge.md`),
then the kept ideas go into the milestone plans (step 8 of
`docs/plans/2026-12-23-repo-search.md`; done for M3g part 1 on 2026-12-24), then
building.

The first milestone built after that is M3g, the log refit (D33, below), by
its plan `docs/plans/2026-12-22-m3g.md`, in two parts. The iPhone
checks of M3d and their fixes are done (2026-12-25). **Now:** part 1,
design step 1 next, after two small text steps. Done by 2026-12-26: its register rows (commit 2), the Trenda import removal (3), the training day from Train (4), the
sync fixes `y-1` to `y-3` (5a) and the storage for goals, measurements and supplements (6), and the dated goals (6a). After it a short
design step (decision 52), the faster food
logging (`d-2`, then the small steps `d-17` to `d-20`), then part 2 (the inbox), then M3p. The Shortcuts spike
(plan §6) can run at any time before part 2.

Feedback from daily use (2026-12-21, `docs/plans/2026-12-21-owner-feedback.md`,
spec D33): the Log tab keeps only what Kuba measures himself; training,
sleep, caffeine and intake move to their own sources; body measurements, a
supplement log and the Trenda import removal go into a new milestone M3g
after M3d. Then M3h imports the sleep and Apple Health history before
M4 (D34; analysis in `docs/research/apps/autosleep.md`), and running gets
its own milestone M3r after climbing.

Gap review (2026-12-21, spec D35): notifications through Web Push get their
own milestone M3p right after M3g; the other gap items are added to the
milestones below; a local model is spiked after M3d.
