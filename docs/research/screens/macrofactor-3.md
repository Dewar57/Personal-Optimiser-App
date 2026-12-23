# MacroFactor, part 3: food detail, recipes, strategy

Digest part S5, written 2026-12-23 from `screenshots/MacroFactor/IMG_5283–5311` (29 pictures).
Next to it: parts S3 (`macrofactor-1.md`), S4 (`macrofactor-2.md`) and S6 (`macrofactor-4.md`: settings, export, weekly check-in).

MacroFactor did not have Kuba's latest data: Apple Health was not allowed to share with it (Kuba, 2026-12-23). Gaps say nothing about how he logs. "Our app" below means the app repo at commit 677d400.

## Screens and flows

### 1. Food detail (5283–5290), a coffee latte from the database
- A sheet over the add screen; the plate bar stays above it with a down arrow. Back and the food's name.
- Energy large; protein, fat and carbs in grams, each with its share of the food's energy above.
- Two buttons: **To Custom** (presumably copies it into own foods) and **Favorite**.
- **Impact on Targets:** four rings, this amount as a share of the whole day's target. The day was empty, so whether food already logged counts is not visible.
- **Own keypad:** a field with the number preselected and "serving · grams" beside it; unit chips (g, ml, tbsp, cup, tsp); a swap-arrows button (effect not shown); digits, "/", a space key (for 1 1/2), decimal point, **Done** (closes the keypad) and **Add**.
- With the keypad closed a thin bar stays: amount and unit, Done, Add.
- Below, every nutrient for this amount: value / day target, percent, a bar with a tick and a tinted zone. Sections: carbs, fat, protein (amino acids), vitamins, minerals, other.
- No target: net carbs, starch, sugars, added sugars, mono- and polyunsaturated fat, alcohol, caffeine, cholesterol.
- Saturated and trans fat show a **target of 0 g**, with the black tick at 0.
- **Unknown values are shown as 0:** every amino acid is 0 although there is protein; water in a latte is 0; omega-3 is 0.
- **Sugars are higher than carbs** (by 0.5 g) and nothing says so.
- A small amount reads "0 mg" next to a percent above 0 (copper).
- Not in the pictures: vitamins A to K, selenium and sodium of this food.

### 2. New recipe from scratch (5291–5294)
- Step 2 with one ingredient: name and serving quantity "required", total weight after preparation optional, ingredients with the sum of their weights. An ingredient row has icon, name, kcal and macros, grams, and a box with amount and serving.
- Nutrition with a **Serving / Recipe** switch, four cards (energy, protein, fat, carbs) and **Show all nutrients**.
- Step 3, "Preparation (optional)": summary card with **Edit Icon**, preparation time, cooking time, link, description (1500 characters), numbered steps with "+".
- Ends with **Create & Add** (save and log) or **Create**.

### 3. Recipe import from a link (5295–5300)
- One field and **Import**. The link of a recipe page was pasted; within about a minute step 2 was filled with name, servings (4) and seven ingredients.
- While it works, each ingredient has a placeholder row "Searching for ..." and the button spins.
- Each ingredient is matched to a database food with a gram amount. One row has a sparkle mark, apparently an AI estimate instead of a database food; no legend is visible.
- Water and salt are ingredients and count in the weight sum, next to dry pasta. So the sum is not the cooked weight, and total weight is left empty.
- Whether the matched amounts agree with the web page is not checked.

### 4. Recipe import with AI (5301)
- Up to 3 photos (camera or upload) and up to 3000 characters; **Analyze** stays grey until there is input. No result shown.

### 5. Strategy tab (5302–5304)
- A three-dot menu and a very large round **Check in** button ("it's time"); the check-in itself is part S6.
- **Program card:** "Coached Program", start date, seven day columns (energy, then protein, fat, carbs as blocks sized by their energy, grams written inside). Buttons New Program, Edit Program.
- **Goal card:** kind of goal (gain), start date, goal weight, weekly rate in kg and in %. Buttons New Goal, Edit Goal, Reopen Previous.
- **Goal History:** one card per goal: date range, start and end weight, direction, a mark (hourglass = running, check = closed). The check means closed, not reached: a goal gets it even when the weight moved against its direction.
- The food search field and tab bar stay at the bottom.

### 6. Edit coached program (5305–5309)
A progress bar in sixths; one question per screen, **Next** at the bottom. Five of six steps are captured.
1. Preferred diet: balanced, low-fat, low-carb, keto.
2. Calorie floor: standard (never below 1200 kcal) or low (800 kcal, "proceed with caution").
3. Training during the program: none or relaxed, lifting, cardio, both.
4. Calories over the week: even, or shifted to chosen days.
5. Protein: low, moderate, high, extra high, described only as places in an "optimal range"; no numbers.

### 7. Edit goal (5310–5311)
- An intro screen with two steps: edit the goal, then set a new program.
- Two live cards on top: **initial daily budget** (kcal) and **projected end date** (one exact day).
- Target weight on a draggable ruler. Rate on a slider with a green zone and a label for it ("Standard (Recommended)"); below it editable fields in kg and % of body weight, per week and per month (month = 4 weeks).
- The weekly rate is rounded to one decimal here and to two on the goal card, so the same goal reads differently.

## Features for our app

| Feature | Verdict | Why, and where |
| --- | --- | --- |
| Share of the day's target on the food detail | **Adapt** | Our amount screen shows energy, macros and quality only. Better than rings: "after this entry: protein X of Y g", energy the same, neutral colour. It counts what is already logged, which is the question when choosing an amount. |
| Each macro's share of the food's energy | **Skip** | Our targets are in grams. |
| Sugars, saturated fat and salt for the chosen amount | **Adopt** | Goes with Kuba's wish for day totals of the three (part S4). Our food editor and recipe editor show them; the amount screen does not. "Not known" when missing. |
| Full nutrient list per food | **Adapt, later** | Same order as agreed in part S4: the three above, then more from USDA with coverage shown. |
| Unknown shown as 0 | **Avoid** | We keep null as "not known" (rule 3). |
| Check of contradictory values | Have it | Our schema rejects sugars above carbs and saturates above fat, with 1 g rounding slack; this latte would pass within the slack. |
| Target of 0 g for saturated and trans fat | **Skip** | A 0 target says nothing useful. A ceiling needs a source first. |
| Favourite from the food itself | **Adopt** | We have favourites, but the star is only in the library, not on the amount screen. |
| Copy a database food to own | **Adapt, low priority** | Ours can edit any library food, and old entries keep their values. A "duplicate" would let Kuba make a variant without changing the original. |
| Own keypad with unit chips | **Skip** | The system decimal keypad with the number preselected does it (have it). Fractions are covered by serving chips with − and +. |
| Household units (cup, tbsp, tsp) | Have it, as servings | Saved per food with their weight. |
| Recipe as a three-step wizard | **Skip** | Our one page with live numbers is enough. |
| Recipe "makes N portions", numbers per portion and whole dish | **Adopt**, next to weighing (Kuba) | Ours is per 100 g with servings defined in grams. A portion count needs no cooked weight to log "one of four", which matters when a dish takes up water (pasta) and was not weighed. Raised in part S4 too. |
| Create and log in one go | **Adopt** | Our Save returns to the library; logging the new recipe means finding it again. |
| Link on a recipe | **Adopt with the import** | The source of an imported recipe. We have only a note. |
| Preparation steps, prep and cooking time | **Adapt, later (1.2)** | Useful with cook mode and step timers (roadmap). |
| Recipe icon | **Skip** | Decoration. |
| Import from a link | **Planned** | Paste first, then links through the Pi. Take: progress per ingredient, grams on every row, servings carried over, cooked weight left to the user. Add what MacroFactor lacks here: each match shown next to the original line, uncertain matches marked in words, nothing saved before review. |
| Import from photo or text with AI | **Skip** photo; **adapt** text | An outside service is ruled out (D2). Pasted text belongs to the parser and the local-model spike. |
| Check-in button when one is due | **Adapt** | Fits M6 (weekly or daily target updates is still open). A quiet prompt, not a full screen. Decide after part S6. |
| Week view of targets (seven columns) | **Skip** | Our targets are per day. Showing the training-day and rest-day values side by side would be enough, as our fat (and so carbs) differs between them. |
| Goal with start date, start weight, target weight and rate | **Adopt** | We only store a kcal offset. The roadmap leaves the placement of goals open (M6 item 7 has the date range). |
| Goal history | **Adopt** (Kuba) | Keep past goals; mark "closed" and "reached" differently. Goal changes are also timeline notes (M3h). |
| Reopen previous goal | **Skip** | Rare; a new goal does it. |
| Live preview while setting the goal | **Adopt** | Show today's kcal target and the kg/week figure as the choice changes. Our settings show only the kg/week note. |
| Projected end date | **Adapt** | As a date range labelled `assumed` (M6 item 7), never one exact day. |
| Rate slider with a recommended zone, kg and % BW | **Adapt** | % of body weight per week is our open decision 16. Zone from the nutrition register (evidence `low`), with that level shown. MacroFactor writes no limits or source on the screen. |
| Diet style presets | **Skip** | Our fat is a g/kg setting and carbs are the remainder; presets add little. |
| Calorie floor | Have it | Ours is one floor, default 1500, settable 800–3000, labelled an app convention, with a note when it applies. |
| Asking what training will be done | **Skip** | Train tells us, day by day (M3g). |
| Shifting calories to chosen days | **Skip** for now | Our kcal is the same every day; a change needs evidence first (M6). |
| Protein as Low to Extra high | **Skip** | Ours is an explicit g/kg range with its basis and evidence, which is better. |
| One question per screen with a progress bar | **Skip** | One settings form is quicker for a single user. |

## Kuba's answers (2026-12-23)

1. **Goals:** wants goals with a history: target weight, start date and rate, past goals kept, end date as a range. So the goal rows above are wanted; where they go in the roadmap is still open.
2. **Recipes:** wants both ways, chosen per recipe: log a number of portions, or weigh the dish and the plate as now. So the portion count is **adopt**.

## Data fields seen

- **Food detail:** energy, protein, fat, carbs, their energy shares, favourite, amount, unit, serving weight, every nutrient with day target.
- **Recipe:** name, serving quantity, total cooked weight (optional), ingredients (food, amount, unit), icon, preparation time, cooking time, link, description, steps.
- **Imported ingredient:** food, grams, mark for an estimated one.
- **Goal:** kind, start date, start and end weight, target weight, rate (kg and %, week and month), projected end date, initial daily budget, state.
- **Program:** type, start date, diet style, calorie floor, training type, spread over the week, protein level, energy and macros per weekday.

## UI patterns

- **Keypad and confirm button together:** the amount can be typed and added without leaving the keyboard.
- **Placeholder rows that say what is being looked for**, instead of one spinner.
- **Effect shown while choosing:** budget and end date move with the goal slider.
- **A recommended zone drawn on the slider**, with a word for where the choice sits.
- **One question per screen**, large cards with a one-line explanation.
- **A save button and a "save and use" button** stacked.

**Weak spots to avoid:** 0 for unknown; a target of 0 g; a check mark for a goal that was not reached; one exact end date months away; protein levels without numbers; a mark (sparkle) with no explanation.

## Five best screens

1. `IMG_5299.PNG`: imported recipe, every ingredient with food, macros and grams
2. `IMG_5311.PNG`: goal editing with live budget, end date and rate zone
3. `IMG_5297.PNG`: import in progress, a row per ingredient being searched
4. `IMG_5283.PNG`: food detail with impact on targets and keypad
5. `IMG_5304.PNG`: goal history

## From the old note

Compared with `docs/research/screens/macrofactor.md` on branch `claude/screens-digest`, only the parts about pictures 5283–5311.

Added from the old note, checked:

- **Past goal settings are not kept** in our app (M3g plan §5): a goal-mode change before M3h has to be noted by hand. That makes the goal history above more than a nicety. Confirmed in the plan.

From the old note, not confirmed here:

- It says the kcal figure updates live while typing. Likely, but still pictures do not show it.

Where the two differ:

- It adopts unit chips above the amount keyboard. Here the own keypad is *skip*: our unit follows the food, and serving chips cover the rest.
- It adopts the share of the day's targets for energy and protein. Here: the day after this entry (logged plus this amount), for the same two.

It agrees on the mark for a guessed ingredient match, the goal history, and keeping the single calorie floor.

## Pictures

- 5283 Food detail: macros, impact on targets, keypad open
- 5284 Food detail: keypad closed, carb breakdown
- 5285 Food detail: carbs to fat, sugars above carbs
- 5286 Food detail: fat breakdown, omega fats
- 5287 Food detail: saturated and trans fat, amino acids
- 5288 Food detail: B vitamins and folate
- 5289 Food detail: minerals
- 5290 Food detail: zinc, other (energy, alcohol, caffeine, cholesterol, choline, water)
- 5291 Create recipe step 2: fields and one ingredient
- 5292 Create recipe step 2: nutrition cards
- 5293 Create recipe step 3: preparation, Create & Add
- 5294 Create recipe step 3: scrolled, steps
- 5295 Import from link: empty field
- 5296 Import from link: link pasted
- 5297 Import: searching for ingredients
- 5298 Import: first ingredients filled, one with a sparkle
- 5299 Import: all ingredients
- 5300 Import: nutrition per serving
- 5301 Import with AI: photos and description
- 5302 Strategy: Check in button
- 5303 Strategy: program and goal cards
- 5304 Strategy: goal history
- 5305 Edit program: preferred diet
- 5306 Edit program: calorie floor
- 5307 Edit program: training
- 5308 Edit program: spread over the week
- 5309 Edit program: protein level
- 5310 Edit goal: intro with two steps
- 5311 Edit goal: target weight and rate
