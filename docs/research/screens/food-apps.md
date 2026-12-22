# Food apps — screen notes

Read 2026-12-22 from Kuba's own screenshots (97, not in the repo). Adds to
[apps/nutrition-and-recipes.md](../apps/nutrition-and-recipes.md) and [feature-matrix.md](../feature-matrix.md).
Described in own words; no copied text, pictures, recipes or product data (D25).

| App | Screens | Files | What it is good for |
|---|---|---|---|
| Kalorické Tabulky (KT) | 33 | IMG_5166–5198 | Czech food diary, the closest thing to our Food tab |
| FÉR Potravina | 19 | IMG_5624–5632, 5690–5699 | Product label detail |
| JímeZdravě | 5 | IMG_5633–5637 | Czech recipes with macros |
| Samsung Food | 14 | IMG_5638–5651 | Week planner and shopping list |
| SuperCook | 15 | IMG_5652–5666 | Pantry → recipes |
| Tasty | 11 | IMG_5667–5677 | Cooking mode |

## Kalorické Tabulky

**Screens:** day (ring, week strip, quick row, six fixed meals), add sheet, food search, amount, drinks,
weight, activity, BMR sheet, nutrient detail, progress (day to year), my-meal editor, photo story,
measurements, badges.

| Idea | Seen in | Verdict | Where |
|---|---|---|---|
| Tap a nutrient → the day's foods sorted by how much they gave | IMG_5184 | **adopt**: answers "where did my protein come from", needs no new data | after M3h; small |
| Foods most often eaten **at this meal**, next to recent ones | IMG_5186 | **adopt**: we have Recent and Favourites, not ranked by meal | Food polish |
| Daily totals stay visible in a thin row while the meals scroll | day screens | **adopt** | Food polish |
| Info sheet that shows the formula, the inputs and which one is used | IMG_5189 | **adopt**: fits rules 3 and 7; use for TDEE and e1RM too | M6 |
| Meals fold; tick several entries to move, copy or delete | day screens | adapt: multi-select only | later |
| Own custom body measurement | measurements | adapt | with measurements |
| Warning that a logged workout and Apple Health may both count | IMG_5172 | note only: a good reason why workout kcal do **not** raise our food target | M6 copy |

**Avoid:**
- Unlogged days count as 0 kcal in the weekly average (IMG_5175, 5193), so the average is far too low. We use
  complete days only and say how many.
- The target moves every day with activity, and over-target is red. Ours stays steady and has no "bad" colour.
- A straight line between two weigh-ins far apart looks like measured data. Leave the gap.
- Paid nutrients shown as "?" look like missing data. "Not stated" must mean only that.

## FÉR Potravina

**Screens:** categories, additive list with a harm scale, allergen settings, product page (points score, origin,
ingredients, allergens, nutrition per 100 g, maker, date of last update, EAN), report a change.

| Idea | Verdict | Where |
|---|---|---|
| Missing nutrient says "not stated", never 0 | **already a rule** (rule 3); good wording | — |
| Food shows its EAN and the date the data were last checked | **adopt**: old label data is a real error source | Food polish |
| Pick allergens once (EU list of 14), scan then flags them | adapt: only if Kuba needs it; always "check the label" | later |
| Ingredients in label order with % | adapt: optional text field on own foods | later |

**Skip:** the points score and the 0–6 additive scale. It is one composite number (rule 6), the screens show no sources,
and natural origin is not the same as safe. The product data is theirs: do not copy it.

## Recipes, planner and shopping (JímeZdravě, Samsung Food, SuperCook, Tasty)

| Idea | Seen in | Verdict | Where |
|---|---|---|---|
| Recipe head: total time, active time, difficulty, portions | IMG_5633 | adapt: times and portions, no difficulty or stars | 1.2 / recipes |
| Macros per portion above the ingredients | IMG_5634 | **adopt** | recipes |
| Week plan as a list of days, kcal beside each date, + per day | IMG_5647–5648 | **adopt**; add protein, and show the gap to the target | 1.2 |
| Planned meal menu: move day, change meal, to shopping list, remove | IMG_5649 | **adopt**, plus "lock" (D24) | 1.2 |
| Tick on a planned meal when eaten | IMG_5647 | **adopt**: the tick should log it to the diary | 1.2 |
| Add a recipe, a single food or a free note to a day | IMG_5650 | **adopt**; a note day (eating out) has unknown kcal, not 0 | 1.2 |
| Week → shopping list with every item ticked; untick what is at home | IMG_5651 | **adopt**, but **merge the same item** first | 1.2 |
| Shopping list grouped by shop section | IMG_5677 | **adopt** (already in D24) | 1.2 |
| Pantry as category cards with tap chips; a few basics always assumed | IMG_5652 | adapt: a short list of staples, not hundreds of chips | 1.2 |
| Filter "one ingredient missing" | IMG_5666 | **adopt** for own recipes | 1.2 |
| Portion stepper rescales the ingredients | IMG_5671 | **adopt**; the list must use the same number (see below) | recipes |
| Cooking mode: one step per screen, large text, progress, ingredients one tap away | IMG_5674–5676 | **adopt**; reuse the wake lock from the Logger; fits Cook4Me manual steps | recipes / 1.2 |
| Save a recipe from a link | IMG_5641–5642 | already agreed (roadmap open question 8: paste first) | recipes |

**Avoid:**
- Tasty's shopping list ignores the portions you chose (IMG_5677 says so). Ours must scale.
- Samsung Food offers 147 items for one week (IMG_5651), grouped by recipe, so the same thing appears many times.
- Cups and spoons. We keep grams and pieces.
- Ready-made plans, communities, stars, badges, AI photo logging. Own foods only (D24).

## Best screens

1. `IMG_5184` (KT) — what gave me this nutrient.
2. `IMG_5648` (Samsung Food) — week plan with kcal per day.
3. `IMG_5651` (Samsung Food) — week to shopping list.
4. `IMG_5674` (Tasty) — one step per screen.
5. `IMG_5189` (KT) — formula shown openly.
