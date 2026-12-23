# SuperCook (S15)

15 screenshots, IMG_5652–5666, all read at full size on 2026-12-23. Czech interface, on
iPhone. The pantry was empty, so only the pantry and the empty recipe screen are shown.
**Not captured:** recipe results, a recipe page, favourites, the shopping list, the pantry
with items in it, settings. Nothing below says how those work.

App facts were checked against `main` of the app repo (commit 677d400).

## Screens and flows

- **Pantry** (5652–5665), the first tab:
  - Header: title, count of ingredients owned, a search field whose hint offers adding,
    removing and pasting ingredients, an A–Z sort and an overflow menu.
  - A card for dictating several ingredients at once. On scroll the header shrinks to
    search and sort, and the card becomes a floating microphone button.
  - A dismissible tip: only salt, pepper and water are taken as always at home.
  - One card per category: icon, name, "owned / total", about ten common ingredients as
    chips, then "+N more".
  - Two fixed buttons: My pantry (with a count badge) and See recipes.
  - A "suggest an ingredient" button at the very end.
- **Menu** (5666), the recipe tab: "search anything" field, a sideways row of filter chips
  (key ingredients, meal type, missing one ingredient), an empty state and one button that
  leads back to adding ingredients.
- **Tabs:** Pantry, Menu, Favourites, Shopping list. A profile icon sits top left.
- **Flow as far as seen:** tap chips or dictate or paste → see recipes → filter.

### Categories and their sizes

| Category | Items | Category | Items |
| --- | --- | --- | --- |
| Pantry basics | 40 | Herbs and spices | 100 |
| Vegetables | 92 | Sugar and sweeteners | 60 |
| Frozen and appetisers | 5 | Baking goods | 100 |
| Mushrooms | 14 | Ready-made doughs | 8 |
| Fruit | 55 | Grains and legumes | 57 |
| Dried fruit | 21 | Bread and pasta | 65 |
| Nuts and seeds | 27 | Oils and fats | 28 |
| Dairy and eggs | 79 | Sauces and condiments | 68 |
| Plant alternatives | 35 | Preserved food | 36 |
| Deli meats | 49 | Stocks and bouillon | 11 |
| Meat | 56 | Alcohol and spirits | 61 |
| Game and lamb | 24 | Soft drinks | 42 |
| Poultry | 37 | | |
| Fish | 64 | | |
| Seafood | 19 | | |

"Pantry basics" repeats items that are also in their own category (eggs, butter, milk,
garlic, onion, rice), so the counts overlap.

## Features

The planned home for most of this is 1.2, "Meals and planner": grocery list with pantry
flags, planner over own foods, recipe import by paste, cook mode.

| Feature | Verdict | Reason |
| --- | --- | --- |
| Pantry: mark what is at home | adapt | 1.2 already plans pantry flags on the grocery list. A short own list is enough; a catalogue of over a thousand items is not needed for one person. |
| Recipes ranked by what is at home | adapt | Useful over the owner's **own** recipes ("what can I cook now"). SuperCook's value rests on a large collection from other sites, which we do not have or copy. |
| "Missing one ingredient" filter | adapt | Cheap to compute from recipe ingredients and pantry flags, and it feeds the grocery list directly. |
| Filter recipes by key ingredient and meal type | adapt | Ingredient filter works from data we have; meal type would be a new recipe field or come from the meals a recipe was logged in. |
| Staples assumed present (salt, pepper, water) | adapt | Keep them out of "missing" and off the grocery list, editable by the owner. It must not mean zero nutrients: recipe values still count salt unless the owner says so (`research/recipe-import.md`). |
| Paste a list of ingredients | adopt | Same idea as the agreed paste import (roadmap, recipe import). |
| Dictating several ingredients | skip | The iPhone keyboard can already dictate into a text field; with paste or multi-line input it needs no speech code of ours. |
| Common items as one-tap chips | adapt | Good for first set-up of the pantry and staples. Order by the owner's own use, not a fixed list. |
| Category cards with "owned / total" | adapt | Grouping yes, totals no (they mean little for own foods). Needs a food category, which our `Food` schema does not have; grocery aisle grouping needs it too. |
| "Suggest an ingredient" | skip | The owner adds their own food; the recipe editor already keeps the draft while he does. |
| Dismissible one-line tip | skip | Our screens state conventions where they apply. |
| Favourites | have | Foods and recipes already have a favourite flag, listed on the add screen. |
| Shopping list tab | planned | 1.2 grocery list; SuperCook's was not captured. |
| Profile, account | skip | Third-party accounts are not planned. |

## Data fields

- Ingredient: name, category, owned (yes/no). No amounts anywhere: the pantry is yes/no.
- Category: name, icon, total count, count owned, list of common items.
- Assumed staples: a fixed short set.
- Recipe filters: key ingredient, meal type, number of missing ingredients.

## UI patterns

- Chips that toggle ownership directly in the list, no detail screen.
- "+N more" keeps long categories short.
- Fixed pair of buttons that always shows the pantry count and the next step.
- A large entry action (voice) that collapses into a floating button on scroll.
- Empty state: picture, one sentence, one button to the fix.

### What not to repeat

- Machine-like Czech in places (a genitive in a chip, a broken sentence on the empty
  state).
- Many category icons are missing, leaving blank space.
- Pale grey chips on white look disabled.
- The floating microphone covers chips and headings.

## Compared with the old note

`screens/food-apps.md` on branch `claude/screens-digest`: its two SuperCook ideas (staples
instead of hundreds of chips; a "one ingredient missing" filter) are both above. Nothing to
add. It says "adopt" for the filter where this note says "adapt": same idea, over own
recipes only.

## Five best screens

1. `IMG_5652` — pantry top: voice, staples tip, first category, the two fixed buttons.
2. `IMG_5666` — recipe tab: filter chips and the empty state.
3. `IMG_5653` — collapsed header and category cards with "+N more".
4. `IMG_5655` — dairy card: many common items as chips.
5. `IMG_5665` — end of the pantry with "suggest an ingredient".

## All screenshots

- 5652 — pantry top: voice card, tip, pantry basics, vegetables heading.
- 5653 — vegetables, frozen, mushrooms.
- 5654 — mushrooms, fruit, dried fruit.
- 5655 — nuts and seeds, dairy and eggs, plant alternatives heading.
- 5656 — plant alternatives, deli meats, meat heading.
- 5657 — meat, game and lamb, poultry heading.
- 5658 — poultry, fish, seafood heading.
- 5659 — seafood, herbs and spices, sugar.
- 5660 — baking goods, ready doughs, grains heading.
- 5661 — grains and legumes, bread and pasta, oils heading.
- 5662 — oils and fats, sauces, preserved food heading.
- 5663 — preserved food, stocks, alcohol heading.
- 5664 — stocks, alcohol, soft drinks heading.
- 5665 — alcohol, soft drinks, "suggest an ingredient".
- 5666 — recipe tab, empty: search and filter chips.
