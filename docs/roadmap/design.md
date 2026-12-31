# Design — the new look (D37, settled 2026-12-26)

Part of the [roadmap](../roadmap.md). Paths such as `plans/…` are relative to `docs/`.

The design, with pictures: `plans/2026-12-25-ui-design.md`. It is built in seven steps, most of them together with the milestone that brings
the data. Each step leaves a complete app, and a card appears only when its data exists. The main idea is fixed; a detail may change
while it is built, and the change is then written into the design file.

| Step | What | When | Size | Done |
| --- | --- | --- | --- | --- |
| 1 | The shell: tab bar, header, shared day and week strip, cards, icons, themes, Edit cards, sheets, Undo, the new app icon. Log becomes a simple Today. Settings and Data become one list | After M3g commit 6a. Plan: `plans/2026-12-26-design-step-1.md`, 10 commits | M | 27.12.2026, PRs #102 to #116. Demo note: `plans/2026-12-27-design-step-1-demo.md`; P1 to P16 checked |
| 2 | Food day, *Add food*, *Amount*, with `d-2`, `d-4`, `d-17` to `d-20`, `d-27`, parts of `d-3` and `d-8`, spoons of `b-59`, kcal and macros in the week strip (decision 58) | Food follow-ups. Plan: `plans/2026-12-30-design-step-2.md`, 10 commits | M | Planned 30.12.2026, PR #151. Commit 1 of 10 (*Add food* with `+` and Undo): 30.12.2026, PR #152. Commit 2 (the last such meal, Undo of a copy): 30.12.2026, PR #153. Commit 3 (the Food day with sums and `+` on every meal, day status as last line): 30.12.2026, PR #154. Commit 4 (bars, macro colours, *Eaten / Left*, thin line): 30.12.2026, PR #155. Commit 5 (the week strip on Food with kcal and macros): 30.12.2026, PR #156. Commit 6 (*Amount* with parts of a serving typed on the numpad, *Log and next*; *New recipe* on *Add food*; `d-18` dropped): 30.12.2026, PR #157. Commit 7 (*Amount*: the day after this, and the star): 31.12.2026, PR #158. Commit 8 (a barcode number in the search): 31.12.2026, PR #159. Commit 9 (Open Food Facts: values as sold, one portion): 31.12.2026, PR #160 |
| 3 | Body, one page behind every number (`h-5`), "how is this computed" (`t-8`), the weight chart over a long time (`x-23`) | Before M3h | M | |
| 4 | Workout table and keypad, training load, the *All* card list, history by month (`x-24`) | M3e part 1 | L | |
| 5 | Climbing and other sports, the sport filter | M3f part 1 | M | |
| 6 | Sleep | M3h or the inbox, whichever is first; body clock and caffeine with M4 | M | |
| 7 | *What to do*, the day on one clock, weekly review, two columns on the iPad and notebook | M5 | L | |

**Audit of 2026-12-27** (`plans/2026-12-27-ui-audit.md`): what the running app and this design could do better, with pictures. Proposals only, questions 54 to 64
in the [decisions](decisions.md).

## For the plan of step 1

Answered point by point in `plans/2026-12-26-design-step-1.md` §2.

- `x-22` **Step 3 brings a drawing per tape place** (Kuba, 2026-12-30): where the tape goes, as a line drawing in the style of the icons, in the measuring form beside the text of `src/evidence/tapePlaces.ts`, which it must
  match. It helps to find the same place again and so makes the error smaller; it does not remove it, so the two readings stay.
- **Until step 3, Body shows the present Energy screen.** The measurement pages of M3g commits 7 and 8 are added there. There is no Sleep tab
  yet; it comes with the first night.
- **Room for the screens of M3g** that come right after: a Train card on Today with the training day and its mark (5), measurements in Body (7, 8), the
  lines for alcohol and caffeine in Food (10), supplements on Today and their library behind *Foods* (11, 11a).
- **The pyramid has three steps until the first night is in the app,** then sleep joins as the base (Kuba, 2026-12-26), because a base that
  stays pale for months would look like something is missing.
- **Old addresses** (`#/log`, `#/energy`, `#/data`) lead to the new places. The M3g plan §1 still names the old ones.
- **Themes from the first commit on:** every screen uses only named colours, also the ones not rebuilt yet.
- **The tap budgets** of M3d and the Playwright tests move with the screens.
- **The icon last,** with a JSON backup and everything synced first: it shows only after the app is removed and added again on the iPhone.
- **To try on the iPhone:** the red theme with the real filter, the bar with the clock, and that no white flash shows at the start.
- **English only** (Kuba, 2026-12-26): no language table.

## Still to draw

Drawn when the milestone is planned, with the parts of this design (`plans/2026-12-25-ui-design.md` §10 lists every feature with a place):

- **M3e part 1:** special sets (holds, partial reps, clusters) and the program editor.
- **M6:** the weekly check-in (`n-4`). It has no design step, so the M6 plan draws it.
- **1.1:** strength planning, experiments and insights.
- **Recipes (1.2 part 1, phase 2):** recipe, import review, cook mode. A first sketch of the review: `plans/2026-12-27-enough.md`, picture 4.
- **1.2 part 2:** week plan and shopping list.
