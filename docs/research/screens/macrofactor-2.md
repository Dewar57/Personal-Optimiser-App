# MacroFactor, part 2: habits, nutrients, food log, adding food

Digest part S4, written 2026-12-23 from `screenshots/MacroFactor/IMG_5245–5282` (38 pictures).
Next to it: part S3 (`macrofactor-1.md`: dashboard, expenditure, weight) and part S5 (`macrofactor-3.md`: food detail, the rest of recipes, strategy).

MacroFactor did not have Kuba's latest data: Apple Health was not allowed to share with it (Kuba, 2026-12-23). So the gaps and empty days say nothing about how he really logs; they only show how the app treats missing data. Filled states (a day with food, a plate with foods, scan and AI results) are therefore **not** shown. "Our app" below means the app repo at commit 677d400, after M3d.

## Screens and flows

### 1. Habit pages: Weigh-In and Food Logging (5245–5248)

- Two twin pages, opened from the Dashboard. Header: today's value (two dashes when there is none, not 0) and a streak in days.
- A month calendar, Monday first: each day is a ring, coloured when tracked and grey when not; today is bold with a dot. Weekday names stand *below* the grid, and the month controls (previous/next, month menu, year menu) below them, near the thumb.
- Weigh-in is green, food logging is blue. Food logging has a third state, **Fasting**, drawn as a dashed ring: a day with truly zero intake is told apart from a day not logged.
- Scrolling down: one small grid per year (a column per week, a row per weekday), newest year first. Gaps of months are visible at a glance.
- Future days look the same as untracked past days.
- Interface text is English while month names follow the phone's language (Czech), so the languages mix.

### 2. Macros page (5249–5252)

- Header: average protein, fat and carbs for the visible range, with the date range under them. Dashes when the range is empty.
- Stacked bar per day in kcal: carbs at the bottom, then fat, protein, and **Other** on top.
- Range buttons 1W, 1M, 3M, 6M, 1Y, All; a separate menu for the grouping (D = day); a round button that looks like it fits the vertical axis (its effect is not shown).
- After zooming or panning, no range button is selected and the header follows the visible dates (5251). With "All" a short logged stretch shrinks to hairlines (5250).
- The average is the same for two years and for the three months that hold all the data, so days without a log are left out of it, not counted as 0. Days logged only in part do count and pull it down.
- Below: days grouped by month, newest first, each with a one-line 100 % bar and the shares of protein, fat and carbs. The rest of the bar is Other; its share is not written.

### 3. Nutrition overview (5253–5263)

- Two-column grid of cards by section: Calories & Macros; Carb Breakdown (fibre, net carbs, starch, sugars, added sugars); Fat Breakdown; Protein Breakdown; Vitamins; Minerals; Other.
- Card: name, period, small bar, value, arrow to the detail page.
- Bar grammar: a grey tick marks the target, always at the same place (about 80 % of the bar), so all cards read alike; a tinted zone marks the accepted range. The tint is the section's colour (carbs green, fat yellow, protein orange, vitamins purple, minerals pink, other blue), not a good/bad signal.
  - **Floor and target:** the zone starts below the tick and runs to the end (fibre, omega-3 and -6, amino acids, vitamins, minerals, choline, water). How far below differs per nutrient. No upper limit is visible on these cards.
  - **Ceiling:** on an empty day the zone covers the whole bar (sugars, added sugars, saturated fat, alcohol, caffeine).
  - **No bar:** no target (net carbs, starch, mono- and polyunsaturated fat, cholesterol).
  - Trans fat has an empty bar without a zone. Saturated and trans fat show a black tick at 0; its meaning is not explained (perhaps the current value).
  - Sodium is drawn as a floor with a target, like the other minerals, not as a ceiling.
- 57 cards in all, in one long scroll with no search, filter or hiding visible:
  - Calories & Macros (5): macros, calories, protein, fat, carbs
  - Carb Breakdown (5): listed above
  - Fat Breakdown (9): mono- and polyunsaturated, omega-3, its ALA, DHA and EPA, omega-6, saturated, trans
  - Protein Breakdown (11): cysteine, histidine, isoleucine, leucine, lysine, methionine, phenylalanine, threonine, tryptophan, tyrosine, valine
  - Vitamins (12): B1, B2, B3, B5, B6, B12, folate, A, C, D, E, K
  - Minerals (10): calcium, copper, iron, magnesium, manganese, phosphorus, potassium, selenium, sodium, zinc
  - Other (5): alcohol, caffeine, cholesterol, choline, water
- Long names are cut off ("Monounsaturat…"). The target's number is not on the card, only its tick.
- An empty day shows 0 here, but dashes on the detail pages: "nothing logged" and "zero" are mixed up.

### 4. Scale Weight (5264)

- Same chart page as the others: average and difference for the visible range, range buttons, grouping menu, plus a "+" in the header to add a weigh-in right there.
- Raw weights only, joined by straight lines, also across gaps of weeks and months, so a sparse stretch looks like a smooth trend. (The trend page belongs to part S3.)
- Below: entries grouped by month, each with the icon of its source and an edit button.

### 5. Food Log, day view (5265–5267)

- Header: day title, then three round buttons: calendar, sliders (display settings), three dots (menu).
- Week strip Monday to Sunday: a pill per day, the chosen day filled, today with a dot. Swiping moves by weeks; a black arrow pill at the edge then jumps back to today (5266).
- Under it four totals with thin bars: energy, protein, fat, carbs, each as "eaten / target". Two dots mean a second page can be swiped to (not shown).
- On scrolling, the week strip folds away and the totals stay (5267).
- Body: a **timeline of clock hours**, not meals. Every hour has its own "+", so the time is set by where one taps. An empty day is a long column of empty hours.
- At the very bottom: day **Notes** with a "+".
- The search field with a barcode button stands above the tab bar all the time: logging starts with one tap from the day view.

### 6. Add food (5268–5279)

- A sheet over the log. The top row stays the same on every tab: close, the time of the entry, energy against the day's target, and the **plate** (icons of the foods picked so far, an arrow to open it).
- Tabs in one row that scrolls sideways: Scan, Search, AI, Quick Add, Library, Describe. Not all fit on the screen; the last ones are cut off at the edge.
- Foods collect on the plate and are logged together with one **Log Foods** button.

**Search** (5268)
- Before typing: "Latest", the foods logged last. Each row has a food icon (recipes: three small ones), name with brand, kcal and macros **for the last amount used**, that amount, and a "+" that puts it on the plate at that amount without opening it.
- The search field is at the bottom, by the thumb, next to Log Foods.
- Names from a shared database mix languages, spelling and capitals; servings mix cups, ounces and grams.

**Scan** (5269–5271)
- Switch between **Barcode** and **Label**. Barcode: a frame, a keyboard button to type the number, a torch. Label: a shutter button to photograph a nutrition table, an upload button for a stored photo, a torch. The result of a label scan is not shown.
- *Tried by Kuba, 2026-12-25:* the label photo is uploaded and the values of a Czech label (*výživové hodnoty*) are read from it. The barcode view has a torch but no zoom. Deleting a food also removes its entries from the log.

**AI** (5272–5273)
- Switch between **Snap** (one photo, or an upload) and **Describe** (up to 3 photos and up to 500 characters of text, then Analyze). The result is not shown.

**Quick Add** (5274–5275)
- Energy (with a unit menu), protein, fat, carbs, alcohol, and a name below. No fibre. The energy field is focused at once with the number pad open.
- A line under the energy field gives the **energy summed from the macros**, as a check against the typed number.
- Two buttons: Quick Add (puts it on the plate) and Log Foods (logs).

**Library** (5276–5278)
- Switch between Recipes, Foods and favourites (a heart). Recipes and Foods can be sorted (here by date created) and have a "+" for a new one; favourites have a button that looks like manual reordering.
- Rows look like those in Search, but with the food's **default serving**, not the last amount: the same yogurt shows a different amount in Latest and in Library.
- The bottom field is now a filter of the list shown, not a search of the database.
- The empty favourites list says how to add one (open the food's detail, tap the heart).

**Describe** (5279)
- An older text-only version of AI > Describe: up to 500 characters, then Find Foods. The app itself labels it "Deprecated", yet it is still a tab and a shortcut.

### 7. Shortcuts sheet (5280)

- Opened by the black "+" in the middle of the tab bar, over any screen.
- Four big round buttons: Weight, Search, Barcode, Quick Add. Under them a list: Recipes, New Recipe, Edit Day, Describe. A sliders button in the corner suggests the set can be changed.

### 8. New recipe, first two of three steps (5281–5282)

- A progress bar in thirds. Step 1: build from scratch, import from a link (web or social media), or import with AI (photo, text or both).
- Step 2: name (required), number of servings (required, 1 by default), total weight **after preparation** (optional, "for all servings combined"), ingredients with a "+". The sum of the ingredients' weights is shown next to them, so the loss in cooking is visible.
- Step 1 also promises preparation steps; they are not on step 2, so probably on step 3 (part S5).

## Features for our app

| Feature | Verdict | Why, and where |
| --- | --- | --- |
| Plate: pick several foods, log them once | **Adopt** (Kuba prefers it, 2026-12-23) | The biggest gain here. Our add screen logs one food at a time and returns to the day, so a meal of five foods is five rounds. Keep it optional so the tap budget for a single food (M3d) does not grow. |
| "+" on a row logs the last amount without opening the food | **Adopt** | We already remember the last amount, but only show it in the amount picker, one step later. Show that amount and its kcal on the Recent rows and add a "+". Leave the "+" out when there is no last amount. The entry should keep last time's portion kind (weighed, serving, guess), as the picker does. |
| kcal and macros on the row for the amount shown | **Adopt** | Goes with the row above; one can judge a food without opening it. |
| Search field on the day view | **Adopt** | Saves the step through "Add". |
| Search and main button at the bottom, by the thumb | **Adapt** | Good for one hand. Must be tried on the iPhone: a fixed bottom field and the keyboard can fight in a web app. |
| Energy from macros shown under the typed energy in Quick Add | **Adopt** | Small and useful against typos. The function exists (`atwaterKcal`), the food editor uses it, quick add does not. When a macro is empty, say "at least". |
| Alcohol in Quick Add | **Adopt** | Fits M3g item 5 (alcohol in grams from drinks). Our quick add has no alcohol field; the entry schema already has one. |
| Name in Quick Add | Have it | Ours also has fibre. |
| Scan a nutrition label by camera | **Adapt, later** | Fills the gap when a barcode is not in Open Food Facts. Only on the device or Kuba's own machine (D2), so it belongs to the local-model spike. Values must be confirmed by hand before they count as `measured`. |
| AI photo of a meal | **Skip** | Needs an outside service (D2); already ruled out in the roadmap. |
| Describe a meal in text | **Adapt** | Same idea as the planned local-model spike (text to entries). A limit of 500 characters and a result that is reviewed first are sensible bounds. |
| Fasting day as its own state | **Adapt** | In our app a day without entries is "nothing logged" and gives the TDEE no intake, which is right. A real zero-intake day can only be entered as a 0 kcal quick add. A "nothing eaten" mark would be clearer. Kuba: rarely needed, but nice to have as an option (2026-12-23), so small and out of the way. |
| Month calendar of logged days | **Adapt** | Already planned for M5 (logging calendar, one mark per kind). Take the rings and the third state; grey out future days, which MacroFactor does not. |
| Year grid | **Adapt** | Good for seeing data coverage before trusting a trend, also after the M3h history import. |
| Streak counter | **Skip** | Decided: facts, no streaks. |
| Macros chart: stacked kcal bars per day | **Adapt** | We have the intake chart but no macro history. Leave incomplete days out of the average, or mark them: MacroFactor lets half-logged days lower it. State how many days the average rests on. |
| Day list with a 100 % share bar | **Skip** for now | Shares of energy hide the amounts; our targets are in grams. |
| Nutrient cards with a tick and a range | **Adapt** | The tick plus zone (floor, ceiling or range) suits our targets, which have ranges. Use it for the five totals of the day. Neutral colours, as decided. |
| Day totals for sugars, saturated fat and salt | **Adopt** (Kuba wants all three, 2026-12-23) | Stored per food already, but not copied into the log entry, so entry and totals both need them (storage change, rule 9). |
| The other nutrient cards (vitamins, minerals, amino acids, fat types) | **Adapt**, Kuba asked for them | Possible, but only as good as the food data: see *Other nutrients* below. |
| Hour timeline of the day | **Skip** as the main view | Meals are decided (D32) and each entry has a time already. An hourly view fits the M5 timeline, where food stands next to sleep and training. |
| Week strip with a jump back to today | **Adapt** | Faster than ‹ › for the last days. Our date switcher has no "today" button. |
| Totals stay in view while scrolling | **Adopt** | One short line with energy and protein is enough on a phone. |
| Notes for the day | **Adapt** | Covered by timeline notes in M3h; offer "add note" from the food day too. |
| Shortcuts "+" everywhere | **Adapt** | Planned for M5 (weight, food, workout, caffeine). Take the shape: four big ones, the rest as a list. |
| Recipe import from a link | Planned | Paste first, then links through the Pi (roadmap). |
| Recipe: cooked weight next to the ingredients' sum | Have it | Raw total and cooked weight. |
| Recipe: number of servings | **Adapt** | We define servings by weight. "Makes 4" and then 1 serving = a quarter of the dish is quicker when the dish is not weighed. |

## Data fields seen

- **Food entry:** time (offered as a full hour here), food, amount, serving, energy, protein, fat, carbs.
- **Quick add:** energy with its unit, protein, fat, carbs, alcohol, name.
- **Food row:** name, brand, icon, default serving (label and grams), last amount used, favourite, date created.
- **Recipe:** name, number of servings, total weight after preparation, ingredients, preparation steps, source (own, link, AI).
- **Day:** food state (tracked, fasting, untracked), weigh-in yes or no, notes, targets for energy and three macros.
- **Weigh-in:** weight, date, source.
- **Nutrient:** name, unit, group, optional target, optional floor or ceiling.

## UI patterns

- **One frame for all ways of adding:** time, day total and plate stay put while the tabs change below.
- **A round "+" always means "add with the shown amount"**; tapping the row itself presumably opens the detail (part S5).
- **Same chart page everywhere:** summary on top, chart, range buttons, grouping menu, legend card, then the raw days by month.
- **Target always at the same place on the bar**, so many nutrients can be compared by eye.
- **Black, white and grey for the interface**, colour only for data: protein orange, fat yellow, carbs green, energy and food blue, weight green (the same green as carbs).
- **Folding header:** the week strip goes, the totals stay.

**Weak spots to avoid:** 0 for "nothing logged"; a tab row wider than the screen with a deprecated tab in it; cut-off names; a mix of languages; raw weights joined across months of gaps; hours in which nobody eats taking up the whole day view.

## Five best screens

1. `IMG_5268.PNG`: Search with last amounts, "+" and plate: the fastest way to log again
2. `IMG_5274.PNG`: Quick Add with the energy check from macros
3. `IMG_5265.PNG`: day view with week strip, totals and search in one screen
4. `IMG_5254.PNG`: floor, ceiling and no-target bars side by side
5. `IMG_5280.PNG`: Shortcuts sheet

## Kuba's answers (2026-12-23)

1. Prefers to select several foods and then log them together.
2. Days without food are not usual, but an option to mark one would be nice.
3. Wants day totals for sugars, saturated fat and salt.
4. Asked whether the other nutrient cards can be logged too: see below.

## Other nutrients: what our food sources can give

| Source | Beyond the values we already store |
| --- | --- |
| USDA FoodData Central (our 352 starter foods) | Our bundled file has none, but the USDA data it is built from covers vitamins, minerals, fat types and, for many foods, amino acids. How complete it is for our 352 foods is not checked. |
| NutriDatabáze (column headings of the export) | Mono- and polyunsaturated fat, trans fat, sodium, water. **No vitamins, no other minerals, no amino acids.** |
| Open Food Facts | Whatever the label states; we read none beyond our ten. Rarely more than the label's seven values (not checked). |
| Own foods from the label, quick add | The label's values only. |

- **So a day's total would be a lower bound** on most days. Our "≥" and "not known for 3 of 8 entries" (rule 3) already say that honestly; MacroFactor's plain numbers do not show it.
- **Order, agreed by Kuba 2026-12-23:** sugars, saturated fat and salt first. Then a second step with more nutrients from USDA (starting list: fat types, calcium, iron, magnesium, potassium, zinc, vitamin D, B12, folate), shown on a separate page with the share of the day's kcal that has data. No target or "too low" message while coverage is poor. Amino acids last, if at all.
- **Needs:** a wider nutrient list on food and entry (rule 9: version bump and migration test), a rebuilt starter file, and evidence for any target. Entries logged before then stay "not known".
- **Open:** the milestone, and the final list for the second step, once it is checked how complete the USDA data is for our foods.

## From the old note

Compared with `docs/research/screens/macrofactor.md` on branch `claude/screens-digest`, only the parts about pictures 5245–5282.

Added from the old note, checked in the pictures:

- **One chart layout for every metric: adopt as one component** (weight, intake, TDEE, sleep). Confirmed: Macros (5249) and Scale Weight (5264) share the same page.
- **Source icon and edit button on every entry: adopt**, as it makes our `source` and `quality` visible. Confirmed in 5264.
- **Food icons: skip**, cost without much use. Icons are in 5268, 5276 and 5277; many foods only get the general cutlery icon anyway. **Back 2026-12-25 (Kuba): `d-25`.**

From the old note, not confirmed here:

- It says the round button beside the summary zooms the value axis to the data. The icon fits, but no picture in this part shows it pressed.

Where the two differ:

- The old note counts about 45 nutrients; there are 57 cards, 56 without the combined Macros card.
- It skips AI text logging. Here "Describe" is *adapt*, only as input for the local-model spike (D35) that the old note also names.

## Pictures

- 5245 Weigh-In habit: month calendar with rings, streak
- 5246 Weigh-In habit: legend and year grids
- 5247 Food Logging habit: month calendar, with a Fasting state
- 5248 Food Logging habit: legend and year grids
- 5249 Macros, 1W, empty week
- 5250 Macros, All, two years
- 5251 Macros, zoomed to three months
- 5252 Macros, list of days with share bars
- 5253 Nutrition overview: calories and macros cards
- 5254 Nutrition overview: carb breakdown cards
- 5255 Nutrition overview: fat breakdown
- 5256 Nutrition overview: end of fat, start of protein breakdown
- 5257 Nutrition overview: protein breakdown (amino acids)
- 5258 Nutrition overview: end of amino acids, start of vitamins
- 5259 Nutrition overview: B vitamins
- 5260 Nutrition overview: vitamins A to K, start of minerals
- 5261 Nutrition overview: minerals
- 5262 Nutrition overview: end of minerals, start of Other
- 5263 Nutrition overview: Other (alcohol, caffeine, cholesterol, choline, water)
- 5264 Scale Weight, one year, raw line
- 5265 Food Log, today, empty hour timeline
- 5266 Food Log, week strip swiped to another week, arrow back to today
- 5267 Food Log, scrolled: folded header, day notes
- 5268 Add food, Search tab: latest foods
- 5269 Add food, Scan tab, Barcode: camera starting (black)
- 5270 Add food, Scan tab, Barcode: camera on, with a frame
- 5271 Add food, Scan tab, Label: shutter and upload
- 5272 Add food, AI tab, Snap
- 5273 Add food, AI tab, Describe
- 5274 Add food, Quick Add
- 5275 Add food, Quick Add scrolled: alcohol and name
- 5276 Add food, Library: recipes
- 5277 Add food, Library: foods
- 5278 Add food, Library: favourites, empty
- 5279 Add food, Describe (marked as deprecated)
- 5280 Shortcuts sheet from the "+" in the tab bar
- 5281 Create recipe, step 1: from scratch, link or AI
- 5282 Create recipe, step 2: name, servings, weight, ingredients
