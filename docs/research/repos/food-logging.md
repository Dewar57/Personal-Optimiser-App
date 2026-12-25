# Review 8: food logging (wger, NutriTrace, macrotrackr, waistline, Energize)

Date: 2026-12-25. Plan: `docs/plans/2026-12-23-repo-search.md`, *Missed repository
reviews*, part 2. For `d-1`, `d-2`, the other food follow-ups and the 1.2 planner.
Research only: no app code, no new dependency, no evidence level changed (D26).

| Project | Commit read | Licence | What we may take |
| --- | --- | --- | --- |
| [wger](https://github.com/wger-project/wger), server | `d4ce46b`, 2026-12-22 | [AGPL-3.0][w-lic] | Ideas only |
| [wger phone app](https://github.com/wger-project/flutter) | `0c0ff53`, 2026-12-07 | [AGPL-3.0][wa-lic] | Ideas only |
| [NutriTrace](https://github.com/TraceApps/nutritrace) | `29aabe3`, 2026-10-11 | [AGPL-3.0][n-lic] | Ideas only |
| [macrotrackr](https://github.com/arogan178/macrotrackr) | `4845395`, 2026-12-17 | [AGPL-3.0][m-lic] | Ideas only |
| [waistline](https://github.com/davidhealey/waistline) | `6a7258b`, 2026-10-21 | [GPL-3.0][wl-lic] | Ideas only |
| [Energize](https://codeberg.org/epinez/Energize) 0.15.0 | `12f4a86`, 2026-10-22 | AGPL-3.0-only (F-Droid's record) | Ideas only |

**How sure this is.** Everything below is read in the code at those commits unless it says *(docs)*. None of
their code was run. Constants are the projects' own choices: leads, not evidence. Our app was checked in the code
of this branch. One thing was tested live, the answers of Open Food Facts, and is marked so.

**Energize was read from F-Droid, not from Codeberg.** Codeberg blocked this session's address, and that was not
worked around. The source archive F-Droid publishes for version 0.15.0 was used instead
([archive][e-src]); its checksum matched F-Droid's index. F-Droid removes the folders `ios`, `test` and `web`, so
no test was seen. The Codeberg links below are built from the commit F-Droid names; they could not be opened here.

## What I read and what I did not

| Project | Main parts | Read in code | Not read |
| --- | --- | --- | --- |
| wger server, 1 324 files | `core`, `exercises`, `gym`, `manager`, `measurements`, `nutrition`, `weight`, `gallery`, `trophies` | In `nutrition`: models, constants, helpers, calculations, Open Food Facts and USDA import, search filters, the rule for what goes to the phone | Its web pages, forms, plan generators, image and dump code, most tests. Outside `nutrition`: nothing (measurements: review 1). Sync: part 4 |
| wger phone app, 1 905 files | `account`, `auth`, `exercises`, `gallery`, `health`, `measurements`, `nutrition`, `routines`, `trophies` | In `nutrition`: the add form, "log a meal", plan and food models, saving, food search | Charts, plan forms, filters, images, tests, the other features |
| NutriTrace, 565 files | `server`, `src/routes`, `src/lib`, `src/stores`, `src/components`, `android`, `docs` | Food list and picking, parts of the diary, units, sums, goals, search, everything for Open Food Facts, food import, quick calories, diary tables and merging | AI, wellness, login, integrations, phone app shell, meal and food editors, statistics, most tests. Its energy estimate is in `repo-search.md`. Changelog and roadmap: *docs*, by keyword |
| macrotrackr, 1 084 files | `backend/src/modules` (macros, saved meals, goals, habits, billing, …), `frontend/src/features` | Tables, saved meals, unfinished days, add form, copy and move, frequent foods, units, targets, Open Food Facts client, first part of the offline store | Edit form, history screens, goals, reports, billing, login, the scanner, tests |
| waistline, 1 484 files | `www/activities` (diary, foodlist, meals, recipes, goals, statistics, settings), `www/assets` | Diary, food list, the list shared by foods, meals and recipes, half of the database code, one part of the food editor | Goals, statistics, the rest of the editors, settings, its Open Food Facts and USDA code. README and FAQ: *docs* |
| Energize | `lib/pages` (tracking, own foods, settings), `providers`, `services`, `models` | Tracking page, add sheet, amount screen, logged-food model, its storage and actions, finished days, Open Food Facts reader, the vitamin reference table | Targets calculator, backup, settings, own-food editor, most of the Swiss and USDA readers |

## Must anything change before `d-2` and `d-1` are built?

**Order: no. Storage: no. But `d-2` should do a little more, and then `d-1` may not be needed.**

| Question | Answer |
| --- | --- |
| Is `d-2` before `d-1` right? | **Yes.** Energize has the "+" and no basket. waistline has the basket and one question per food. The "+" is the faster one for usual foods, and the basket would reuse its rows |
| Do they need a storage change? | **No.** "+" is the amount screen saved untouched (Q38): the same functions, the same entry. A basket lives in memory until it is saved, and `copy()` in [`foodEntryRepo.ts`](../../../src/storage/repos/foodEntryRepo.ts) already shows the pattern for "all entries or none". A small "save several" function is missing, not a table |
| Must the serving's name (`d-6`) come first, so that "+" can say "2 × rohlík"? | **No.** The app already works the name out from the amount and the food's servings (`amountFieldsOf` in [`amountModel.ts`](../../../src/components/food/amountModel.ts)). It guesses wrong only when two servings fit, and finds nothing after the serving was changed |
| Then what about `d-6`? | **Build it in one storage step with `d-5`.** Both add fields to the food entry. A device with an older app skips records with a field it does not know, until it is updated. One step means one update on every device, not two. Old entries can be filled in the same data step when the food is unchanged and exactly one serving fits |

**What `d-2` should do more.** Today, after *Save*, the app goes back to the day view. The next food starts with
*Add* again. Taps counted in our code, for four foods in one meal:

| Way | Usual amounts | All four amounts changed (typing not counted) |
| --- | --- | --- |
| Today | 12 | 16 |
| `d-2`: "+" and *Save and next*, both staying on the list | 5 | 13 |
| `d-1`: basket with one review screen | 7 | 11 |

The basket ends on the day view; after "+" that is one more tap. So after such a `d-2` the basket saves no taps on usual foods and two on a freshly weighed meal. What it still
gives: the sum of the whole meal before saving, and one time and meal for all. My proposal: build `d-2` this way,
use it for some weeks, then decide on `d-1`.

## Summary

1. **Nothing here changes our storage plan**, except that `d-5` and `d-6` belong in one step.
2. **Our entry model is the right one.** An entry keeps a copy of its values. wger and waistline only point to
   the food. In wger, removing a food removes its past entries. waistline's FAQ tells people to clone a food instead
   of correcting it.
3. **The best idea is small:** a "+" that shows its amount, stays on the list and can be undone.
4. **Our barcode lookup loses values on some products.** When a product has values "as sold" and "as prepared",
   Open Food Facts often gives our request only the prepared ones. Our app then shows empty fields. That is safe, but
   the values we want exist there. Tested live, see NutriTrace below.
5. **All five fill gaps with 0** in their sums. Four of them treat 1 ml as 1 g somewhere. Ours does neither.

### The three ideas that would help most

| # | Idea | Why it helps |
| --- | --- | --- |
| 1 | **"+" that shows "2 × rohlík · 250 kcal", stays on the list, with *Undo*; *Save and next* on the amount screen** (`d-2`) | Four usual foods in 5 taps instead of 12. May make the basket unnecessary |
| 2 | **The last amount from the same meal first** (`d-2`) | Oats for breakfast and oats as a snack have different amounts. Today the newest one wins, whatever the meal, and "+" would log it without a look |
| 3 | **The last such meal as one row on the add screen:** "Breakfast yesterday · 4 foods · 520 kcal · Add" | We can already copy a meal, but only from another screen. This puts the most common case where Kuba is already looking |

### Decided by Kuba, 2026-12-25

| Decision | Goes into |
| --- | --- |
| `d-2` gets all four extras (ideas 1 to 4) | `d-2` |
| The basket waits: decided after some weeks with `d-2` (ideas 5, 6) | `d-1` |
| `d-5` and `d-6` in one storage step, with half servings; this changes Q37 (ideas 7, 8) | `d-5`, `d-6` |
| The last such meal as one row; "450-120"; "as sold" values; one serving as a chip (ideas 9 to 12) | `d-17` to `d-20` |
| Check a food again; barcode number in the search; nutrients of one meal; *Undo* for several entries (ideas 13 to 16) | `d-9`, `d-3`, `d-7`, `d-13` |
| BLS only when searched, with ß, æ, ø and ł folded (ideas 18, 19) | `d-15` |
| Saved meals, a share of a meal, planned next to eaten (ideas 20 to 22) | 1.2, `m-11`, `m-12` |
| **Brought back:** forgiving one wrong letter in the search (idea 23) | `d-21`, with `d-15` |
| **Brought back:** time since the last food, worked out from the food log, not a timer to start and stop (idea 29) | `d-22` |
| Exercise as negative kcal: not in the food log. The M6 plan looks at whether targets should differ on very hard days (idea 28) | M6, `n-13` |
| **Order:** `d-2`, then the small steps without storage (`d-17` to `d-20` and the barcode part of `d-3`), then M3g part 2 and M3p, then the storage step | Roadmap |
| Confirmed as skipped: cursor setting, finished meals, labels per serving, splitting missed kcal, grouping by time (ideas 24 to 27, 31) | — |

**Not asked:** ideas 30, 32, 34 and the Nutri-Score in 35 were settled before. Idea 33 is a list of mistakes against
rule 3, and ordering by popularity (35) means nothing with one user.

### Where our current plan looks wrong or too complicated

| Where | Problem | Proposed change |
| --- | --- | --- |
| `d-1` right after `d-2` | With a "+" and *Save and next* that stay on the list, the basket hardly saves taps (table above) | Decide on `d-1` after some weeks with `d-2` |
| `d-5` and `d-6` as two lines | Two storage steps for the same record | One step for both |
| `d-6`, "piece (150 g)" as a text | A text cannot be scaled or counted. NutriTrace once multiplied a slice by its gram number and showed 8 700 kcal instead of 159, because the serving's weight arrived as text *(docs)* | Store the serving's name and the size of one serving. The count is worked out from the amount |
| Whole servings only (Q37) | Half a roll has to be typed as 21.5 g, and typed grams count as `weighed`. So a guess gets a better quality than "½ × rohlík" would | Half steps, saved as `serving` |
| `d-2`, "+" on recent rows | Without a last amount there is nothing to repeat. Energize then logs 100 g | No "+" on such a row: the tap opens the amount screen |

## wger (server and phone app)

A Django server with a Flutter app. Food logging hangs on a nutrition plan.

### What it does well, and why it works

- **Logging a planned meal by share.** The meal is logged with one slider from 5 to 150 % in steps of 5 and one
  time ([`log_meal_screen.dart`][wa-meal]). It works because a real plate is usually the plan times a factor.
- **Planned next to eaten.** Each meal heading shows logged and planned kcal ([`meal.dart`][wa-mealrow]).
- **One row per usual amount.** "Recently used" holds each pair of food and amount once
  ([`nutritional_plan.dart`][wa-plan]), so 40 g and 80 g of oats are two rows.
- **The amount sheet has everything on one page:** search, amount, servings as chips, live energy, date, time, meal
  ([`ingredient.dart`][wa-form]).
- **A number typed in the search is treated as a barcode** when it has 8, 12, 13 or 14 digits
  ([`filtersets.py`][w-filter]).
- **A check of energy against the macros on import**, with wide limits and the reason for them in a comment
  ([`dataclasses.py`][w-data]).
- **"2 biscuits (30 g)" is read as a serving of 30 g** ([`off.py`][w-off]).

### What it does badly, or against our rules

- **The diary points to the live food.** No copy of the values. Deleting a food deletes its entries, and deleting a
  plan deletes its diary ([`log.py`][w-log]).
- **No plan, no diary.** Recents also come only from the current plan.
- **The phone rounds a suggested amount to a whole number** (`amount.round()`, [`ingredient.dart`][wa-form]), so 1.5
  slices come back as 2.
- **The 7-day average always divides by 7**, so days without a log pull it down ([`nutritional_plan.dart`][wa-plan]).
  Against rule 3.
- **Missing sugars, saturated fat, fibre and salt are left out of the sum without a mark**
  ([`helpers.py`][w-help]).
- **A planned meal is saved food by food**, so half of it can be missing after an error.

### Data model

| What | How it is stored | File |
| --- | --- | --- |
| Diary entry | plan (required), meal, time, comment, food, serving, amount 1–1 000 | [`log.py`][w-log] |
| Plan | start and end date, goals for energy, protein, carbohydrate, fibre and fat, a mark "only logging" | [`plan.py`][w-plan] |
| Planned meal | name, time, items with food, serving and amount | [`meal_item.py`][w-item] |
| Serving | name and whole grams, per food | [`ingredient_weight_unit.py`][w-unit] |

### Formulas and constants (leads only, D26)

| What | Value | File |
| --- | --- | --- |
| Energy per gram | protein 4, carbohydrate 4, fat 9, fibre 2; 1 kcal = 4.184 kJ | [`consts.py`][w-const] |
| Energy check on import | not checked up to 13 kcal; allowed ±30 % and ±5 kcal | [`consts.py`][w-const] |
| Highest sum of protein, carbohydrate and fat | 105 g per 100 g | [`dataclasses.py`][w-data] |
| "Close to the goal" | 3, 7 and 10 % | [`plan.py`][w-plan] |

## NutriTrace

A Svelte app with its own server, and the richest food part of the five.

### What it does well, and why it works

- **A basket, with one sheet for all amounts.** Tick foods, "Add n", then set the amounts together
  ([`Foods.svelte`][n-foods]).
- **Yesterday's meals as cards on the add screen**, with their kcal. One tap copies the whole meal into the one being
  logged ([`Foods.svelte`][n-foods]). It works because meals repeat more than single foods do.
- **A logged recipe can be split** into its foods, and then one of them changed ([`diary.js`][n-diary]).
- **"As sold" instead of "as prepared"** for Open Food Facts ([`off-nutrition-sets.js`][n-sets]), see below.
- **Refreshing a stored food from Open Food Facts** changes only values that are listed there, and is reviewed before
  saving ([`off-refresh.js`][n-refresh]).
- **Deleted foods inside a saved meal are named**, and nothing is claimed while the food list has not loaded
  ([`stale-ingredients.js`][n-stale]).
- **Search folds letters such as ß, æ, ø and ł** as well as accents, and forgives one wrong letter in words of four or
  more ([`search-text.js`][n-search]).

**The Open Food Facts problem, tested live on 2026-12-25.** Six products were read twice: with the interface version
our app uses (v3) and with v3.5.

| Product | v3, as our app asks | v3.5, the values "as sold" |
| --- | --- | --- |
| Kidney beans, 5705830010780 | only "prepared": 101 kcal | 63 kcal |
| Instant hot chocolate, 20937461 | only "prepared": 58 kcal | 389 kcal |
| Baby milk powder, 7613036217378 | only "prepared": 499 kcal | 495 kcal |
| Milk drink, 7613038417486 | only "prepared": 67 kcal | 67 kcal |
| Baby milk, 4056631003435 | only "prepared": 66 kcal | no value listed |
| Instant noodles, 7613037804263 | only "prepared": 104 kcal | 104 kcal |

A seventh product with both kinds, Nesquik cocoa 7613034035097, came back right: its prepared values are listed only
per serving. So not every product with both is affected.

The prepared values come under other field names, which [`openFoodFacts.ts`](../../../src/adapters/food/openFoodFacts.ts)
does not ask for. So **our app never takes the wrong values**. It says that there is no usable energy value, and Kuba
types the label. How many Czech products are affected is not known: Open Food Facts refused the search that would have
counted them.

### What it does badly, or against our rules

- **The basket starts from the food's standard portion, not the last amount**, shows no total, saves one by one and is
  lost when the tab changes ([`Foods.svelte`][n-foods]).
- **Missing values count as 0** in the sums ([`nutrition.js`][n-nutri]). Rule 3.
- **A whole day is one stored record.** Two devices overwrote each other, so entries later got their own ids and
  deletion marks ([`diary-merge.js`][n-merge]; the reports are in the changelog, *docs*). We have one record per entry.
- **"Most used" is a counter on the food** that only goes up, also when an entry is deleted.
- **An invented person** (170 cm, 70 kg, 30 years) when the profile is empty ([`nutrition.js`][n-nutri]).
- **Meal text goes to an outside AI service**, goals are coloured good or bad, and there are wellness scores.

### Data model

| What | How it is stored | File |
| --- | --- | --- |
| Diary day | one record per user and day: items as text, day finished, meals finished | [`db.js`][n-db] |
| Item in it | copy of name, brand and values; portion, unit, quantity; other fields read from the live food | [`diary-helpers.js`][n-help] |
| Food | values for one portion of any size, serving names, `usage_count`, `last_used_at` | [`db.js`][n-db] |

### Formulas and constants (leads only, D26)

| What | Value | File |
| --- | --- | --- |
| Highest plausible energy | 900 kcal per 100 g | [`off-nutrition.js`][n-off] |
| Order of search results | results within 10 % of the best score count as equal; then photo, completeness, Nutri-Score | [`off-rank.js`][n-rank] |
| Volume | 1 ml = 1 g, US cups | [`units.js`][n-units] |

## macrotrackr

A paid web service with open code. It counts protein, carbohydrate and fat only.

### What it does well, and why it works

- **"Frequent" is worked out from the log.** Entries are counted by food, ties go to the newest, and each food is shown
  as it was last logged ([`frequentFoods.ts`][m-freq]). Nothing extra is stored, so nothing can go stale.
- **Logging opens over any screen** and closes back to it ([`LogSheet.tsx`][m-sheet]).
- **"Missed something?"** offers two ways out: add a rough kcal number, or leave the day out of the estimates
  ([`PartialDayControls.tsx`][m-partial]). The second is our "incomplete" mark.
- **Copy and move share one small form** with date and meal ([`CopyMoveEntryModal.tsx`][m-copy]).

### What it does badly, or against our rules

- **The rough kcal number is split into protein, carbohydrate and fat by the target shares**
  ([`PartialDayControls.tsx`][m-partial]). Invented macros. Rule 3.
- **A piece counts as 100 g, and so does an unknown unit** ([`AddEntryForm.tsx`][m-add]).
- **An unreadable package size becomes "100 g"**, and a missing nutrient becomes 0
  ([`openfoodfacts-api-client.ts`][m-off]).
- **A food is its name.** Two foods with the same name are one.
- **Copying works for one entry only.** Older history and more than a few saved meals cost money.

### Data model

| What | How it is stored | File |
| --- | --- | --- |
| Entry | protein, carbohydrate, fat, one of four fixed meals, name, date, time, ingredients as text; energy is calculated | [`0001_initial_tables.ts`][m-tab] |
| Saved meal | name, three macros, meal, ingredients as text | [`0001_initial_tables.ts`][m-tab] |
| Unfinished day | only the date | [`0025_partial_days.ts`][m-pd] |

### Formulas and constants (leads only, D26)

| What | Value | File |
| --- | --- | --- |
| Target met | within ±10 % | [`targetStatus.ts`][m-target] |
| Amount without a unit | quantity × 100 g | [`AddEntryForm.tsx`][m-add] |

## waistline

An old, simple phone app without a server. It is the only one built around the basket.

### What it does well, and why it works

- **Ticking is the normal way to log.** Every row has a box. The ticks hold across foods, meals and recipes
  ([`foods-meals-recipes.js`][wl-fmr]).
- **A scanned food that is already known is ticked**, and the scanner can go on ([`foodlist.js`][wl-food]). So a
  whole table of packages is one round.
- **Everything ticked is saved in one step** ([`diary.js`][wl-diary]).
- **A meal and a recipe are two things.** A meal opens into its foods when it is logged. A recipe stays one entry.
- **Tap a meal's kcal and see that meal's nutrients** ([`group.js`][wl-group]). A long press offers move all, delete
  all, set one time for all.
- **Imported foods stay hidden until asked for**, so a large import does not bury the own foods
  ([`foodlist.js`][wl-food]).

### What it does badly, or against our rules

- **The diary points to the live food.** Correcting a food changes the past. The FAQ *(docs)* says to clone the food
  and archive the old one.
- **One question per ticked food** for the amount, so ten foods are ten windows. The last amount is not remembered.
- **Missing values count as 0**, and each food is rounded before the sum.
- **Quick calories are a hidden food of 1 kcal** times a number. Negative numbers stand for exercise and raise the goal.

### Data model

| What | How it is stored | File |
| --- | --- | --- |
| Diary day | one record per day with a list of items | [`db-handler.js`][wl-db] |
| Item | id, food or recipe, portion, quantity, time, meal. No values | [`diary.js`][wl-diary] |
| Food, meal, recipe | own tables; `dateTime` is moved on every use and every edit, so "recent" also means "edited" | [`db-handler.js`][wl-db] |

No physiological formula was found in the files read.

## Energize

A German phone app. No accounts, no meals, one list per day.

### What it does well, and why it works

- **Every row has a "+" that shows its amount:** "+ 2 slices" or "+ 300 g" ([`food_list_item.dart`][e-row],
  [`food_input.dart`][e-input]). The number on the button is what makes one tap safe. This is our `d-2`.
- **Search and recents are one list.** Foods of the last weeks and own foods show first and are filtered while typing.
- **Entries keep a full copy**, with the serving's name, the count and all servings of that day
  ([`food_tracked.dart`][e-model]). Old entries still say "2 slices" and can be edited.
- **The amount field takes "450-120"**, a jar before and after ([`track_food_modal.dart`][e-amount]).
- **Several entries at once:** copy, move, new time, delete. Each in one step, each with *Undo*
  ([`tracking_page.dart`][e-page], [`tracked_food_database_service.dart`][e-store]).

### What it does badly, or against our rules

- **"+" closes the list** and has no *Undo*, so four foods are four rounds. A food never logged before gets 100 g
  ([`food_input.dart`][e-input]).
- **A count below 1 is shown as a near fraction**, so 0.2 and 0.23 look the same. Above 1 it is rounded: 1.5 shows
  as "2" ([`food_list_item.dart`][e-row]).
- **Missing values count as 0** in the sums and on the rows.
- **Alcohol looks ten times too high.** The percentage is multiplied by 7.89 and used as grams per 100
  ([`open_food_facts_mapper.dart`][e-off]); ethanol has 0.789 g/ml. Read, not run. Ours uses 0.789.
- **The vitamin table skips some ages.** Its groups leave out the last year of each range, so a person of 50 gets no
  values ([`micronutrients_recommendations.dart`][e-dge]).

### Data model

| What | How it is stored | File |
| --- | --- | --- |
| Logged food | id, the food's id, full copy with about 45 nutrients, amount, chosen serving, all servings, time eaten, time added | [`food_tracked.dart`][e-model] |
| Finished day | only the date; a day counts as unfinished until marked | [`complete_days_database_service.dart`][e-days] |
| Meal | not stored; entries close in time are grouped on screen | [`tracked_food_list_item_grouper.dart`][e-group] |

### Formulas and constants (leads only, D26)

| What | Value | File |
| --- | --- | --- |
| Amount on "+" | last amount; else 1 serving; else 100 g | [`food_input.dart`][e-input] |
| Alcohol | % vol × 7.89, see above | [`open_food_facts_mapper.dart`][e-off] |

## How this compares with our app today

Checked in the code of this branch.

| Question | Ours | The five |
| --- | --- | --- |
| Log a usual food | 3 taps, the last amount is filled in; back to the day view after each | Energize 1 tap on the row; the others open a form |
| Several foods | one by one | Basket: waistline, NutriTrace. None: wger, macrotrackr, Energize |
| Undo | none. *Delete* on an entry acts at once | Energize, for actions on several entries |
| Last amount | from any meal, newest first (`lastEntryOf`) | Energize: last. wger: every pair of food and amount. NutriTrace, waistline: standard portion |
| Copy a meal or day | yes, in one step, asks when the meal has entries ([`CopyEntries.tsx`](../../../src/components/food/CopyEntries.tsx)) | NutriTrace on the add screen; Energize for any selection; macrotrackr one entry |
| Recents and search order | worked out from the log: this meal first, then 60 days of use ([`add-lists.ts`](../../../src/adapters/food/add-lists.ts), [`search.ts`](../../../src/adapters/food/search.ts)) | macrotrackr the same way; NutriTrace and waistline store counters or dates |
| Accents, any word order | yes | NutriTrace also folds ß, æ, ø, ł |
| Entry when the food changes | unchanged, with an offer to update past entries | wger and waistline change the past |
| Serving on the entry | grams only; the name is worked out again | Energize keeps name and count |
| Half a serving | must be typed in grams | wger, Energize: any count |
| Missing nutrients | "not known", and the sum says how many entries lack it | all five: 0 or skipped without a mark |
| ml and g | converted only with a known density | 1 ml = 1 g in NutriTrace, macrotrackr and Energize, and as a fallback in wger |
| Open Food Facts: servings | the whole package only | one serving too: wger, NutriTrace, Energize |
| Open Food Facts: prepared values | empty fields | right in NutriTrace; not checked in the others |

## Ideas

**Needs a study first: none.** No idea here makes a claim about the body; `n-13` gets its own look in the M6 plan.

| L | Idea | Verdict | Reason | Milestone | Seen in |
| --- | --- | --- | --- | --- | --- |
| 1 | "+" shows amount, serving and kcal, stays on the list, says what was logged, with *Undo* | **Adopt** | One tap per usual food; a wrong tap costs one tap | `d-2` | [Energize][e-row] |
| 2 | *Save and next* on the amount screen goes back to the list | **Own** | Today each food starts from the day view again | `d-2` | — |
| 3 | Last amount from this meal first, then from any | **Adapt** | wger shows one row per amount; one row with the right amount is shorter | `d-2` | [wger][wa-plan] |
| 4 | No "+" on a food never logged | **Own** | 100 g would be a made-up amount (rule 3) | `d-2` | not as in [Energize][e-input] |
| 5 | Decide on the basket after some weeks with `d-2` | **Own** | Tap count above | `d-1` | — |
| 6 | If a basket: one review screen, total, last amounts, one save; a scanned food joins it | **Adapt** | NutriTrace's sheet with waistline's single save and scanning | `d-1` | [NutriTrace][n-foods], [waistline][wl-food] |
| 7 | Serving name and size of one serving on the entry, in one storage step with `d-5` | **Adapt** | Old entries keep "2 × rohlík"; one update for all devices | `d-5`, `d-6` | [Energize][e-model] |
| 8 | Half servings | **Adapt** | Half a roll as grams counts as `weighed`, which it is not. Changes Q37 | `d-6` | [wger][wa-form], [Energize][e-row] |
| 9 | The last such meal as one row on the add screen | **Adapt** | Copying exists, but on another screen | `d-17` | [NutriTrace][n-foods] |
| 10 | "450-120" in the amount field | **Adopt** | Weigh the jar, take some, weigh again. No mental arithmetic | `d-18` | [Energize][e-amount] |
| 11 | "As sold" values from Open Food Facts, and a line that says when only prepared ones exist | **Adapt** | Tested: our lookup comes back empty for many such products | `d-19` | [NutriTrace][n-sets] |
| 12 | One serving from Open Food Facts as a chip, next to the package | **Adapt** | "30 g" on the package is often what is eaten; stays `assumed` like the rest | `d-20` | [wger][w-off] |
| 13 | "Check again" for a stored food: compare with Open Food Facts, accept per value | **Adapt** | Recipes of products change; `d-9` only shows the date | `d-9` | [NutriTrace][n-refresh] |
| 14 | A barcode number typed or pasted in the search finds the food | **Adapt** | Small; today only on the scan screen | `d-3` | [wger][w-filter] |
| 15 | Tap a meal's kcal and see that meal's nutrients | **Adapt** | The same screen as `d-7`, with one meal as the filter | `d-4`, `d-7` | [waistline][wl-group] |
| 16 | Copy, move, new time or delete for several entries, each with *Undo* | **Adapt** | `d-13` has the actions; *Undo* and "new time" are new | `d-13` | [Energize][e-page] |
| 17 | Frequent foods worked out from the log, no stored counter | **Adopt** | We already count this way for the search order | `d-3` | [macrotrackr][m-freq] |
| 18 | BLS foods show up only when searched, below own foods, not in the library list | **Adapt** | Thousands of rows would bury the own foods | `d-15` | [waistline][wl-food] |
| 19 | Fold ß, æ, ø and ł in the search | **Adopt** | Accents are done; these letters come with German names | `d-15` | [NutriTrace][n-search] |
| 20 | A copied or planned meal by share: "80 % of it" | **Adapt** | A plate is usually the plan times a factor | 1.2, `m-12` | [wger][wa-meal] |
| 21 | A saved meal is its own thing: it opens into its foods; a recipe stays one entry | **Adapt** | "My breakfast" has no cooked weight, so it is no recipe | 1.2, `m-11` | [waistline][wl-fmr], [wger][w-item] |
| 22 | Planned and eaten kcal in the meal heading | **Adapt** | Shows what is left of the plan | 1.2, `m-12` | [wger][wa-mealrow] |
| 23 | Forgive one wrong letter in the search | **Adapt** (Kuba) | I had proposed to skip it, because the own library is small. Only when nothing else is found, so exact hits stay on top | `d-21` | [NutriTrace][n-search] |
| 24 | Setting: cursor in the amount or in the serving count | **Skip** | The last way is already filled in. **My judgement** | — | [NutriTrace][n-field] |
| 25 | Tick each meal as finished | **Skip** | The day already has one mark, and more ticks are more work. **My judgement** | — | [NutriTrace][n-db] |
| 26 | Type a label per serving and let the app convert to 100 g | **Skip** | EU labels must show values per 100 g or ml. **My judgement**: it would help only with imported products and some powders | — | [waistline][wl-edit] |
| 27 | Add missed kcal and split them into macros by the targets | **Skip** | Invents macros (rule 3). Quick add takes the kcal and leaves the macros "not known" | — | [macrotrackr][m-partial] |
| 28 | Exercise as negative kcal in the food log | **Skip**, with a note for M6 (Kuba) | The TDEE already contains the usual exercise, so it would count twice | `n-13` | [waistline][wl-diary] |
| 29 | Fasting timer | **Adapt** (Kuba) | I had proposed to skip it, because no engine uses it. As the time since the last food it needs no storage. No goal, streak or health claim (rules 6 and 7) | `d-22` | [NutriTrace][n-readme] |
| 30 | Photo of the product on each row | **Skip** | Dropped before in `screens/fer-potravina.md`; not asked again | — | [Energize][e-row] |
| 31 | Meals grouped by gaps in time instead of names | **Skip** | We have meals with times | — | [Energize][e-group] |
| 32 | Entries that follow the live food; deleting a food deletes entries | **Skip** | Changes the past. Already dropped (F12) | — | [wger][w-log] |
| 33 | Stored use counters, one record per day, 1 ml = 1 g, gaps as 0, 100 g by default, a default person | **Skip** | Rule 3, or the bugs these projects report themselves | — | several |
| 34 | Meal text to an outside AI service | **Skip** | D2. The local variant is `d-14` | — | [NutriTrace][n-readme] |
| 35 | Order by popularity, photo or Nutri-Score | **Skip** | One user; no scores (Q10) | — | [NutriTrace][n-rank], [wger][w-filter] |

## Not checked

- **Energize on Codeberg:** issues, wiki and history. The site blocked this session.
- **Users' complaints** in the issues of the other four. This session may read only our own repositories on GitHub.
  Issue numbers in NutriTrace come from its changelog.
- **How any of them feels in use.** Nothing was run, no screen was seen. Taps of the other apps were not counted.
- **How many Czech products** have only prepared values in Open Food Facts.
- **Our own tap counts** are read from the code, not timed on the iPhone.
- **NutriTrace's meal and recipe editor, waistline's editors, wger's web pages:** seen in the file list, not read.
  They matter most for 1.2; part 6 covers recipes.
- **Sync** in wger and the offline queue in macrotrackr: only the start was read; part 4 covers sync.

<!-- Links: fixed commits -->

[e-src]: https://f-droid.org/repo/com.flasskamp.energize_373_src.tar.gz
[w-lic]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/LICENSE.txt
[w-log]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/nutrition/models/log.py
[w-plan]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/nutrition/models/plan.py
[w-item]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/nutrition/models/meal_item.py
[w-unit]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/nutrition/models/ingredient_weight_unit.py
[w-const]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/nutrition/consts.py
[w-data]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/nutrition/dataclasses.py
[w-help]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/nutrition/helpers.py
[w-off]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/nutrition/extract_info/off.py
[w-filter]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/nutrition/api/filtersets.py
[wa-lic]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/LICENSE
[wa-meal]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/features/nutrition/screens/log_meal_screen.dart
[wa-mealrow]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/features/nutrition/widgets/meal.dart
[wa-plan]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/features/nutrition/models/nutritional_plan.dart
[wa-form]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/features/nutrition/widgets/forms/ingredient.dart
[n-lic]: https://github.com/TraceApps/nutritrace/blob/29aabe39f57803432c81660f7cb5df5b0907054b/LICENSE
[n-foods]: https://github.com/TraceApps/nutritrace/blob/29aabe39f57803432c81660f7cb5df5b0907054b/src/routes/Foods.svelte
[n-diary]: https://github.com/TraceApps/nutritrace/blob/29aabe39f57803432c81660f7cb5df5b0907054b/src/stores/diary.js
[n-sets]: https://github.com/TraceApps/nutritrace/blob/29aabe39f57803432c81660f7cb5df5b0907054b/src/lib/off-nutrition-sets.js
[n-refresh]: https://github.com/TraceApps/nutritrace/blob/29aabe39f57803432c81660f7cb5df5b0907054b/src/lib/off-refresh.js
[n-stale]: https://github.com/TraceApps/nutritrace/blob/29aabe39f57803432c81660f7cb5df5b0907054b/src/lib/stale-ingredients.js
[n-search]: https://github.com/TraceApps/nutritrace/blob/29aabe39f57803432c81660f7cb5df5b0907054b/src/lib/search-text.js
[n-nutri]: https://github.com/TraceApps/nutritrace/blob/29aabe39f57803432c81660f7cb5df5b0907054b/src/lib/nutrition.js
[n-merge]: https://github.com/TraceApps/nutritrace/blob/29aabe39f57803432c81660f7cb5df5b0907054b/server/lib/diary-merge.js
[n-help]: https://github.com/TraceApps/nutritrace/blob/29aabe39f57803432c81660f7cb5df5b0907054b/server/lib/diary-helpers.js
[n-db]: https://github.com/TraceApps/nutritrace/blob/29aabe39f57803432c81660f7cb5df5b0907054b/server/db.js
[n-off]: https://github.com/TraceApps/nutritrace/blob/29aabe39f57803432c81660f7cb5df5b0907054b/src/lib/off-nutrition.js
[n-rank]: https://github.com/TraceApps/nutritrace/blob/29aabe39f57803432c81660f7cb5df5b0907054b/src/lib/off-rank.js
[n-units]: https://github.com/TraceApps/nutritrace/blob/29aabe39f57803432c81660f7cb5df5b0907054b/src/lib/units.js
[n-field]: https://github.com/TraceApps/nutritrace/blob/29aabe39f57803432c81660f7cb5df5b0907054b/src/lib/default-field.js
[n-readme]: https://github.com/TraceApps/nutritrace/blob/29aabe39f57803432c81660f7cb5df5b0907054b/README.md
[m-lic]: https://github.com/arogan178/macrotrackr/blob/4845395100605f978d15c626fb3fc2cba42a29c3/LICENSE
[m-freq]: https://github.com/arogan178/macrotrackr/blob/4845395100605f978d15c626fb3fc2cba42a29c3/frontend/src/features/macroTracking/utils/frequentFoods.ts
[m-sheet]: https://github.com/arogan178/macrotrackr/blob/4845395100605f978d15c626fb3fc2cba42a29c3/frontend/src/features/macroTracking/components/LogSheet.tsx
[m-partial]: https://github.com/arogan178/macrotrackr/blob/4845395100605f978d15c626fb3fc2cba42a29c3/frontend/src/features/macroTracking/components/PartialDayControls.tsx
[m-copy]: https://github.com/arogan178/macrotrackr/blob/4845395100605f978d15c626fb3fc2cba42a29c3/frontend/src/features/macroTracking/components/CopyMoveEntryModal.tsx
[m-add]: https://github.com/arogan178/macrotrackr/blob/4845395100605f978d15c626fb3fc2cba42a29c3/frontend/src/features/macroTracking/components/AddEntryForm.tsx
[m-off]: https://github.com/arogan178/macrotrackr/blob/4845395100605f978d15c626fb3fc2cba42a29c3/backend/src/services/openfoodfacts-api-client.ts
[m-tab]: https://github.com/arogan178/macrotrackr/blob/4845395100605f978d15c626fb3fc2cba42a29c3/backend/src/db/migrations/0001_initial_tables.ts
[m-pd]: https://github.com/arogan178/macrotrackr/blob/4845395100605f978d15c626fb3fc2cba42a29c3/backend/src/db/migrations/0025_partial_days.ts
[m-target]: https://github.com/arogan178/macrotrackr/blob/4845395100605f978d15c626fb3fc2cba42a29c3/frontend/src/features/macroTracking/utils/targetStatus.ts
[wl-lic]: https://github.com/davidhealey/waistline/blob/6a7258b428f5ec77dcc0bc255cbf0d8ffdc5b69f/www/LICENSE.txt
[wl-fmr]: https://github.com/davidhealey/waistline/blob/6a7258b428f5ec77dcc0bc255cbf0d8ffdc5b69f/www/activities/foods-meals-recipes/js/foods-meals-recipes.js
[wl-edit]: https://github.com/davidhealey/waistline/blob/6a7258b428f5ec77dcc0bc255cbf0d8ffdc5b69f/www/activities/foods-meals-recipes/js/food-editor.js
[wl-food]: https://github.com/davidhealey/waistline/blob/6a7258b428f5ec77dcc0bc255cbf0d8ffdc5b69f/www/activities/foodlist/js/foodlist.js
[wl-diary]: https://github.com/davidhealey/waistline/blob/6a7258b428f5ec77dcc0bc255cbf0d8ffdc5b69f/www/activities/diary/js/diary.js
[wl-group]: https://github.com/davidhealey/waistline/blob/6a7258b428f5ec77dcc0bc255cbf0d8ffdc5b69f/www/activities/diary/js/group.js
[wl-db]: https://github.com/davidhealey/waistline/blob/6a7258b428f5ec77dcc0bc255cbf0d8ffdc5b69f/www/assets/js/db-handler.js
[e-row]: https://codeberg.org/epinez/Energize/src/commit/12f4a8691bb4b32d1b8a69835902698ea5648ad7/lib/widgets/food_list_item.dart
[e-input]: https://codeberg.org/epinez/Energize/src/commit/12f4a8691bb4b32d1b8a69835902698ea5648ad7/lib/pages/tab_tracking/widgets/food_input.dart
[e-model]: https://codeberg.org/epinez/Energize/src/commit/12f4a8691bb4b32d1b8a69835902698ea5648ad7/lib/models/food/food_tracked.dart
[e-amount]: https://codeberg.org/epinez/Energize/src/commit/12f4a8691bb4b32d1b8a69835902698ea5648ad7/lib/pages/tab_tracking/track_food_modal.dart
[e-page]: https://codeberg.org/epinez/Energize/src/commit/12f4a8691bb4b32d1b8a69835902698ea5648ad7/lib/pages/tab_tracking/tracking_page.dart
[e-store]: https://codeberg.org/epinez/Energize/src/commit/12f4a8691bb4b32d1b8a69835902698ea5648ad7/lib/services/sqlite/tracked_food_database_service.dart
[e-days]: https://codeberg.org/epinez/Energize/src/commit/12f4a8691bb4b32d1b8a69835902698ea5648ad7/lib/services/sqlite/complete_days_database_service.dart
[e-group]: https://codeberg.org/epinez/Energize/src/commit/12f4a8691bb4b32d1b8a69835902698ea5648ad7/lib/pages/tab_tracking/widgets/tracked_food_list_item_grouper.dart
[e-off]: https://codeberg.org/epinez/Energize/src/commit/12f4a8691bb4b32d1b8a69835902698ea5648ad7/lib/services/food_database_bindings/open_food_facts/open_food_facts_mapper.dart
[e-dge]: https://codeberg.org/epinez/Energize/src/commit/12f4a8691bb4b32d1b8a69835902698ea5648ad7/lib/services/micronutrients_recommendations/micronutrients_recommendations.dart
