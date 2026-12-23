# JímeZdravě (S14)

Czech recipe app with a paid tier and printed cookbooks. 5 screenshots
(IMG_5633–5637), read 2026-12-23. All show one recipe page and the "Chci vařit"
(I want to cook) tab. The home tab (Objevuj), Premium and Moje were not captured.

"Have" below means the app code on `main` as of 2026-12-23.

## Screens and flows

Tab bar: Objevuj (discover), Chci vařit, Premium, Moje (mine).

**Recipe page** (one long scroll; the title is cut in the back bar):

1. Full-width photo, title, star rating with number of ratings.
2. A row of four icon + value pairs: two times (clock and flame, no words, so
   their meaning is not shown; from the old note: total and active time, not
   confirmed by the picture), difficulty (oven mitt), number of portions.
3. Three equal buttons: add to favourites, note, share.
4. Nutrition for one portion or piece: kcal, protein, fat, carbohydrate, in that
   order, as plain lines.
5. Ingredients for the whole recipe, one row each, with a chevron (destination
   not captured). Amounts are in kitchen units (g, tablespoon, teaspoon, clove,
   count with size). Brackets carry a preparation hint, a substitute, or the
   state the weight refers to (dry pasta, canned tomatoes).
6. Method as numbered steps, one short paragraph each, with times and heat
   level in the text. No timers and no cook mode in view.

**Chci vařit tab:**

- Card: find recipes by what is at home (Premium).
- Carousel by time of day: breakfast and snacks, healthy sweets, a third cut off.
- Carousel of the publisher's cookbooks (Premium badge on each).
- Carousel by ingredient, alphabetical from Acai.
- Each carousel has "show all".

## Features

| Feature | Verdict | Reason |
| --- | --- | --- |
| kcal and macros per portion on the recipe | adapt | We show recipes per 100 g; a serving is a typed label and gram amount. When a recipe has a serving, show its values next to the per-100 g ones. |
| Number of portions | adapt | A "makes N portions" field could create the serving from cooked weight ÷ N, instead of Kuba computing grams. |
| Bracket note per ingredient (preparation, substitute) | adapt | Our ingredient is food + amount only. An optional short note costs little and keeps the hint with its line. Storage change (rule 9). |
| State of an ingredient weight (dry, canned) | adopt | We already ask for raw ingredients and a cooked weight; the food name must say dry or cooked so the right food is picked. |
| Kitchen units (spoon, clove, piece) | adapt | We take g and ml only. Needed for paste import; `docs/research/recipe-import.md` already plans the conversion with a lower quality. |
| Numbered method steps | adapt | We have no steps field. Add with cook mode (roadmap 1.2) or recipe import. |
| Favourite, own note | already have | `favourite` and `note` on foods and recipes. |
| "Cook from what is at home" | adapt | Fits the 1.2 planner's pantry flags; no separate screen. |
| Recipes by time of day | adapt | We have meals. A meal tag on a recipe would let the planner filter; logging already has recents and favourites. |
| Recipes by ingredient | adapt | Recipe search could also match ingredient names. |
| Cooking times | adapt | For choosing what to cook: one total time, with the planner (1.2). |
| Difficulty | skip | Says little about one's own recipes. |
| Star rating, share | skip | No community (roadmap, *Not planned*); sharing is an open question for later. |
| Cookbooks, Premium locks | skip | Single-user app. |

## Data fields seen

Recipe: title, photo, rating average and count, two durations, difficulty,
portion count; per portion kcal, protein, fat, carbohydrate; ingredients (amount,
unit, name, bracket note); ordered steps; favourite; user note. No fibre, sugar
or salt is shown in view, and nothing says how the values were computed.

## UI patterns

- Icon + value row for recipe facts: compact, but unlabelled icons are unclear
  (the two times). If we do it, label them.
- Large page title that collapses into the bar on scroll.
- Numbers in bold, unit in regular weight.
- Numbered circles beside steps.
- Lock badge placed on the thing that is locked.
- Pitfall: section headings are cut mid-phrase beside "show all" (two visible).

## Best screens

1. IMG_5634: portion nutrition and ingredient rows with bracket notes.
2. IMG_5635: numbered method.
3. IMG_5633: recipe header with facts row and actions.
4. IMG_5636: fridge card and time-of-day entry points.
5. IMG_5637: the other browse axes (cookbooks, ingredients).

## All pictures

- IMG_5633: recipe header: photo, title, rating, times, difficulty, portions, favourite / note / share.
- IMG_5634: nutrition per portion and the ingredient list.
- IMG_5635: method, steps 1–7.
- IMG_5636: Chci vařit: fridge search (Premium), by time of day, cookbooks.
- IMG_5637: same tab scrolled: cookbooks (Premium), by ingredient.
