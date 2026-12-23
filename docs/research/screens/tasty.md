# Tasty (S15)

11 screenshots, IMG_5667–5677, all read at full size on 2026-12-23. English interface, dark
theme, on iPhone, free tier. **Not captured:** search, dietary preferences, the Community
and Profile tabs, the list of meal plans, remixes, the opened nutrition info, the video.

App facts were checked against `main` of the app repo (commit 677d400).

## Screens and flows

- **Discover** (5667): search field, link to dietary preferences, a large featured recipe
  card (technique tag, total time, bookmark), then themed rows of recipes.
  Tabs: Discover, Community, Meal Plans, Profile.
- **A meal plan** (5668, 5677): a week picked by editors, with two sub-tabs.
  - *Plan:* short intro, one block per weekday with an editor's note and the recipe row,
    and a fixed button that starts a plan from these recipes.
  - *Groceries:* a subscription banner (choosing what goes on the list is paid), a note
    that amounts use each recipe's default servings, then the list grouped by shop section.
- **A recipe** (5669–5673), one long page:
  - Header: close, share, add to meal plan, bookmark.
  - Total time, share of thumbs up, number of tips, a description that expands.
  - "I made this", video, photos from other users, a "remixes" card (other ways to make
    it).
  - Ingredients with a servings stepper (6 by default).
  - Nutrition behind a "view info" link.
  - A shopping block that says this recipe cannot be bought through the app, with its
    button greyed out.
  - Tips from users, one marked as the top tip, a button to leave one, related recipes.
  - Preparation: total, prep and cook time, a step-by-step button, numbered step cards.
  - A floating "start cooking" button stays on screen throughout.
- **Step mode** (5674–5676): full screen, one step in large type, "n of N" with a progress
  bar, a handle to close, and an Ingredients button that slides in the ingredient list with
  the same servings stepper.

Flow: discover or plan → recipe → start cooking → step through, checking ingredients on the
way. Plan → groceries → shop.

## Features

| Feature | Verdict | Reason |
| --- | --- | --- |
| Full-screen step mode, one step at a time, "n of N" | adopt | This is the "cook mode" of 1.2. Readable from a distance with wet hands. The app already has a wake-lock hook (used by the logger). |
| Ingredients drawer from any step | adopt | Avoids leaving the step to check an amount. |
| Numbered steps stored as a list | adopt | Needed for step mode. Our `Recipe` has ingredients and weights only; steps would be a new field, with the optional cooker step from `research/recipe-import.md`. Imported instructions stay a private copy. |
| Timers from a step | adopt (already planned) | 1.2 lists step timers. None is visible on the two captured steps, although one of them names a waiting time. |
| Servings stepper that rescales amounts | adapt | Our recipes hold grams and named servings in grams, not a number of portions; add a portion count, then scaling is plain arithmetic. Show metric, not cups and pounds. |
| Total, prep and cook time | adapt | Optional fields, useful for filtering. Here 30 = 10 + 5 does not add up and the page does not explain the rest, so define total as typed, not computed. |
| "I made this" | adapt | Make it "log a portion": from the recipe straight into the food log with the amount. |
| Add to meal plan and bookmark in the recipe header | adapt | Bookmark exists as favourite; add-to-plan comes with the planner. |
| Week plan by day, "start a plan with these recipes" | adapt | Keep the mechanism (a saved week that can be applied again, then edited). Editors' content is not for us; our planner uses own foods. |
| Grocery list from the plan, grouped by shop section | adopt (already planned) | 1.2 grocery list with aisle grouping. |
| List amounts at default servings | skip | Scale the list by the portions actually planned. Tasty leaves that to the reader. |
| Own tips on a recipe | adapt | The useful part of tips is "what I changed next time". The recipe's note field can hold it. |
| Remixes (variants) | adapt, low priority | Copy a recipe and edit the copy covers it; no community needed. |
| Video | skip | Others' content and large files, against an offline app. |
| Ratings, user photos, tips from others, Community tab | skip | Social features are not planned. |
| Nutrition hidden behind a link | skip | In our app the nutrients, their coverage and quality are the point; show them up front. |
| Buying ingredients through the app | skip | Third-party service. |
| Disabled button with an apology | skip | Hide what is not available. |
| Featured card and themed rows | skip | A discovery feed needs an editorial content library. |
| Dietary preferences filter | skip | One user with their own recipes. |
| Paid tier gating list editing | skip | No paid tiers in our app. |

## Data fields

- Recipe: title, description, technique tag (for example "one-pot"), total, prep and cook
  minutes, default servings, ingredient lines (text, amount, unit), ordered steps, video,
  nutrition, rating share, tips, photos, related recipes.
- Meal plan: title, intro, days, per day a note and recipes.
- Grocery item: name, amount with unit, shop section.

Sections seen: bakery and bread (cornstarch is filed here), baking (a can of evaporated
milk is here), dairy and eggs. Section assignment is evidently rough.

## UI patterns

- One primary action floating over the whole recipe page.
- The title collapses into the header once scrolled, keeping share, plan and save.
- Ingredient rows: name left, amount bold at the right, thin dividers.
- Stepper with minus, number, plus next to the heading it changes.
- Two sub-tabs, plan and groceries, for the same set of recipes.
- Step mode: nothing but the text, a counter, a progress bar and one side action.

## Compared with the old note

`screens/food-apps.md` on branch `claude/screens-digest`. Its Tasty ideas (rescaling
ingredients with the list using the same number, step mode reusing the wake lock, grouping
by shop section) are all above. Added from it, checked against the screenshots:

- From the old note: step mode also suits manual Cook4Me steps (the agreed cooker step in
  `research/recipe-import.md`).
- From the old note: no cups or spoons in our recipes (seen in `IMG_5671`); amounts stay in
  grams or millilitres, with pieces as named servings.

## Five best screens

1. `IMG_5674` — step mode.
2. `IMG_5675` — ingredients drawer with the servings stepper.
3. `IMG_5677` — grocery list by section.
4. `IMG_5673` — times, step-by-step button, numbered steps.
5. `IMG_5668` — week plan by day with the start button.

## All screenshots

- 5667 — Discover: search, dietary preferences, featured card, themed row.
- 5668 — meal plan, Plan tab: intro, Sunday, start button.
- 5669 — recipe top: time, rating, tips, "I made this", video, others' photos, remixes.
- 5670 — the same with the description expanded.
- 5671 — remixes, servings stepper, ingredient list.
- 5672 — end of ingredients, nutrition link, shopping unavailable, top tip, related.
- 5673 — preparation: three times, step-by-step button, steps 1–5.
- 5674 — step mode, step 1 of 5.
- 5675 — ingredients drawer over step mode.
- 5676 — step mode, step 3 of 5.
- 5677 — meal plan, Groceries tab: banner and list by section.
