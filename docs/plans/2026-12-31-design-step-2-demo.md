# Design step 2 demo: Food day, Add food, Amount

Design step 2 (spec D25, D32 and D37; plan `2026-12-30-design-step-2.md`, commits 1 to 10, PRs #152 to #161). Finished 2026-12-31.
Next: three reviews (docs only), then phase 2 of the roadmap.

## What step 2 brought

Logging a known food takes two taps, and Food shows the day and the week at a glance.

- **Add food.** `+` logs a food with its last amount and the list stays open, with *Undo*. The last such meal is one row with *Add*. The meal stands in the title. A barcode number typed into the search finds its food.
- **Food day.** Every meal has its sums and its own `+`. Five bars show energy and macros against their targets, with *Eaten / Left*. A thin line keeps the totals in view while scrolling. The day status is the last card.
- **Week strip.** The kcal of each day, made up of protein, carbs, fat and fibre. Striped is what no nutrient explains.
- **Amount.** Servings are counted on the numpad, also 0,5. *Log and next*, the day after this entry, and the star.
- **Scan.** Values as sold only, and one portion beside the package.
- **Spoons.** A new serving offers *lžička*, *lžíce*, *hrnek* and *odměrka*. You weigh a level one once per food; there is no table of weights.
- **`ⓘ` on both Food cards.** The cards are shorter; what the lines and words mean stands behind the sign.
- **Tried and dropped:** "450−120", and buttons for ¼ · ½ · ¾ · 1.

Nothing stored changed its form: no new database version and no new backup version.

## How to try it

With the made-up year in Safari, or with your own data.

| What | Where |
| --- | --- |
| A known food again | *Food → `+` on a meal → `+`* on the food |
| Yesterday's meal again | *Food → `+` on the meal → Add* on the first row |
| Half a serving | *Food → `+` on a meal →* the food *→* its serving, type 0,5, *Log* |
| Several foods in a row | *Log and next* instead of *Log* |
| A spoon | *Food → Food library →* a food *→ Add serving → lžička*, type the grams, *Save*. From then on it is a button on *Amount* |
| What is left today | *Left* on the first card of *Food* |
| What a line or word means | `ⓘ` on the first card of *Food*, or on the card *Food* of Today |
| A day that was not fully logged | *Incomplete* on the last card of *Food* |

## Tap budget

Counted by tests, starting on Food. T1, T4 and T5 also as touches in the built app (`e2e/food.spec.ts`).

| Task | Before | Now |
| --- | ---: | ---: |
| T1 Recent food, last amount | 3 | 2 |
| T2 Search, other amount | 5 | 5 |
| T3 Scan a known product | 3 | 3 |
| T4 Quick add, kcal and protein | 4 | 5 |
| T5 Yesterday's meal again | 3 | 2 |
| Three known foods in one meal | 9 | 4 |

T4 is one longer on purpose: quick add has one place instead of two.

## To check on the iPhone

None is urgent; do each when it comes up. The full text and the answers are in the plan, §9. P26 to P29 are ok.

| # | In short | Answer |
| --- | --- | --- |
| P24 | `+` on two foods, then *Undo*: only the second goes, and the list does not move | open |
| P25 | The title "Add to …" opens the phone's own picker; no keypad before you tap the search | open |
| P30 | Scan a new packaged product with a portion on its label, rename "1 porce", *Save*, log it | open |

The last commit (spoons and `ⓘ`) needs no check of its own.

Not covered by the tests: Safari, a real iPhone keypad and camera, and sync over Tailscale between your devices.
