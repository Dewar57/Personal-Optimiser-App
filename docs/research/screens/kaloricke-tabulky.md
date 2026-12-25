# Kalorické Tabulky (S12)

Source: 33 screenshots, IMG_5166–5198, all opened one by one at full size on 2026-12-23.
iPhone, Czech, free version (Premium items are locked). Compared with our app at commit
`677d400` (food log M3d done, M3g next). Milestone names are from `docs/roadmap.md`.

"Seen" means visible in a picture. Where a button was not opened, the note says so.
Numbers from Kuba's own diary are left out; where arithmetic was checked, only the ratio is given.

## In short

- The best parts are about **speed and orientation**: one "+" sheet for every kind of log,
  a "+" on each meal, amounts in household units, totals that stay visible while scrolling,
  and a tap on a nutrient that lists the foods behind it.
- The weakest part is **energy**. The target is an equation times an activity level, it moves
  with every single weigh-in, unlogged days count as zero, and activity can be counted twice.
  Our engine already avoids these; keep it that way.
- Our app lacks six small things worth taking (table *Features*, rows marked **adopt**).

## Screens and flows

### Navigation
Four tabs (Overview, Progress, Foods, More) and a separate round "+" beside the bar.
*More* was not photographed, so settings, export and reminders are unknown.

### Overview, one day (5166, 5168–5173, 5190)
From top to bottom:

1. Date button (opens a month calendar) and a week strip, Monday to Sunday. Each day has a
   small ring with the share of the target eaten. On another day a "back to today" button appears.
2. Large energy ring: eaten, target, percent. Eaten on the left, activity on the right, a
   "days in a row" pill below.
3. Quick bar with five icons: add, barcode, voice, photo, activity. Some carry a red dot.
4. Nutrient card, collapsible: protein, carbohydrate, fat, fibre as rings with grams, percent and
   target. Salt and sugars show "?" and a lock (Premium).
5. Meal plan: six meals. Each has a "+" and a "…" menu; a meal with food also shows its
   kcal and can be collapsed. A row has the food, the portion as unit and grams ("piece (150 g)"),
   kcal, an info button and a select circle. The day and the meal have select circles too.
   What can be done with a selection was not photographed. An "Analysis" link was not opened.
6. Drinks: litres against a target, and a row of glasses to tap. A coffee logged as food was
   counted into the litres by itself.
7. Weight card with the goal.
8. Burned calories (see *How it counts energy*), then a free note for the day.

When the page scrolls, the header turns into a strip of percent chips (kcal, protein,
carbohydrate, fat, fibre), so progress stays visible while editing meals.

### Adding food (5167, 5183, 5185–5187)
- **"+" sheet (5183):** six meals, weight, drink, activity, plus shortcuts (analysis, restaurants,
  body data, my meal, connect a device, suggest a food, photo story, note). The largest button sits
  lowest, nearest the thumb: "log food" into the meal that fits the clock, with that meal named on it.
- **Meal "…" menu (5185, on an empty meal):** log, voice, barcode, AI from a picture, note.
- **Add sheet (5186):** the search field is focused and the keyboard is open. Tiles narrow the
  search: all, foods, meals, restaurants, inspiration (not opened). Below: *Most frequent* or
  *Recent*, under the name of the meal. Each row has a "+". Photo and barcode sit in the search row.
- **Drinks sheet (5187):** the same idea, limited to drinks, with waters and coffees.
- **Barcode (5167):** camera, square frame, torch, close. No field for typing the number is visible.

The amount screen after "+" was not photographed.

### Foods tab (5177–5182, 5196–5198)
- **My meals:** own dishes with search, sort, add and category chips. Energy is shown per 100 g only,
  not per portion. An empty category explains itself and offers a button to create a meal.
- **Recipes:** recipes with photo, kcal, star rating, a stacked macro bar and grams in fixed colours.
- **Restaurants ("Foodcourt"):** search finds a branch of a chain, then its dishes. Values are per
  100 g even for things sold by the piece.
- **Foods:** *Most frequent*, *Recent*, *Favourites*. A leaf or a pot icon follows some names;
  no legend is visible.
- **New meal (5196, 5198):** photo, name, ingredients (search or barcode), number and name of
  portions, numbered steps that can be reordered or deleted, categories. **No field for the cooked
  weight** is visible. *Save* stays pinned at the bottom, grey while the form is empty.
- **Categories (5197):** 34 fixed tags in four groups: course, diet, food, other. No own tags visible.

- **Food detail and deleting** (*tried by Kuba, 2026-12-25*): an "i" on each food opens its values,
  a Log button and a pencil; the pencil opens the editor, with a bin at the top right that asks
  before it deletes. Entries logged with a deleted food keep only kcal and nutrients, and tapping
  one says that the food does not exist.

### Progress (5174–5176, 5191–5195)
- **Statistics:** weight, energy, drinks. Each card has the average, the target, the dates, a chart
  and its own range switch: day, week, month, 6 months, year, or a custom range. A further screen
  holds body fat, muscle, girths and own measures (not opened).
- **Table for each chart (5193–5195):** one row per day with the value and that day's target.
  Rows have an arrow, so they probably open the day.
- **Photo story:** two slots per month, side and front, with a grey silhouette as a guide; hide
  empty months; jump to a month; a hint that the section can be locked in the privacy settings.
- **Badges:** a third tab, not opened.

## How it counts energy

Checked against the numbers in the pictures:

| What the app does | Checked | What it means for us |
| --- | --- | --- |
| Basal metabolism by Mifflin–St Jeor when body fat is 19–25 % or not entered, otherwise Katch–McArdle (5189) | Formula text in the app; between two days the value changes by 10 kcal per kg, as Mifflin–St Jeor gives | The app gives no source for the 19–25 % limits. Our register already names Mifflin–St Jeor with a ±10 % band as a *starting* estimate |
| The chosen activity level adds a flat 55 % of basal metabolism | Yes, on both days | A convention, not a measurement |
| Target is the sum plus 10 % for the goal that was set | Yes, on both days | Nothing on these screens ties it to a rate of weight change |
| **One weigh-in moves the target the same day** | Yes: the target steps on both days with a new weight and is flat between them | Water weight moves the calorie target. Ours uses a trend |
| The macro targets do not add up to the energy target | Yes: 10 to 11 % short even with fibre at 2 kcal/g | Set by hand or on another basis; the screen does not say. Ours derives carbohydrate as the remainder, so they agree |
| **Unlogged days count as 0 kcal** in the weekly average (5175, 5193) | Yes: one logged day divided by seven | The worst error here. Our weekly summary averages only days with an intake, leaves out days marked incomplete, and shows how many days there were |
| Average weight is the plain mean of raw weigh-ins (5195) | Yes | Ours has a trend |
| Drinks chart draws empty days as zero, and the smoothed line dips below zero | Seen (5176) | Never draw missing as zero; no smoothing that overshoots |

**Activity.** Three sources stand side by side: the flat allowance, a gym session typed by hand, and
Apple Health for the whole day. With "count activities" off, only the flat one is used, and the page
says so. A card still warns that a connected device and a flat allowance can count twice, and offers a
one-tap fix (5172). An info sheet explains the switch (5188). The gym session was credited
with more than twice the energy that Apple Health shows for that whole day: a good example of why such
numbers must not feed the TDEE.

## Features: adopt, adapt or skip

| Feature | Verdict | Reason and place in our app |
| --- | --- | --- |
| Tap a nutrient → foods sorted by grams (5184) | **adopt** | Answers "where did my protein come from". Our entries already hold a snapshot of the nutrients; entries with an unknown value must be listed as "not known". Food tab, small |
| kcal per meal in the meal heading (5170) | **adopt** | Our meal headings have only a name. Add protein too: fits "protein per meal" in M5 as a plain fact |
| "+" on every meal, also an empty one (5170) | **adopt** | We hide empty meals, and choosing a meal takes one more tap on the add screen. The address `#/food/add/<meal>` already exists |
| "Back to today" on a past day (5168) | **adopt** | Our date switcher has only previous, date and next. Small, shared by Log and Food |
| Entry shown in household units, "piece (150 g)" (5170) | **adopt** | We show only grams after saving. The entry does not store which serving was used, so this needs a new optional field and a storage plan (rule 9) |
| *Most frequent* next to *Recent* (5186) | **adopt** | We list recents and favourites; frequency is used only to rank search results. The count already exists (60 days). Count per meal, which we already do for recents |
| One "+" sheet for all logs, best guess nearest the thumb (5183) | **adapt** | Matches the M5 "Quick actions +": weight, food, workout, caffeine. Keep it short, not eighteen buttons |
| Totals strip while scrolling (5170) | **adapt** | Useful on a long day, in neutral colours and with the "≥" of incomplete totals |
| Week strip with a mark per day (5166) | **adapt** | Mark *logged / incomplete / nothing*, not percent of target. Goes with the M5 logging calendar |
| Drinks counted from logged foods (5171) | **adapt** | For hydration (1.1, item 7): sum the ml of drinks in the food log, no second list of glasses. Water inside food stays not known |
| Double-count warning with a fix (5172) | **adapt** | M3h, item 7: when a watch workout and a logged session overlap, say which one counts. Also a reason to state in M6 why workout kcal do not raise the target (from the old note) |
| Info sheet: formula, inputs, link to edit them (5188, 5189) | **adapt** | Good model for the "Why" panel in M5, for TDEE and e1RM too (the last from the old note); add evidence level and range, which this app lacks |
| Starting target from an equation (5189) | **adapt** | We show no target until there is a TDEE. The register allows Mifflin–St Jeor with ±10 %, labelled "from equation" (M5 badge, M6) |
| Daily target shown for each past day (5193) | **adapt** | We recompute a past day from data up to then *and current settings*, so a changed goal changes old days. Decide in M6 |
| Recipe steps, reorder, portions by count (5198) | **adapt** | With recipe import and cook mode (1.2). Keep our cooked weight, which is better than counting portions |
| Categories for own dishes (5197) | **adapt** | A few own tags once there are many recipes; not 34 fixed ones (1.2) |
| Empty state that explains and offers the action (5182) | **adapt** | Short text and one button, no drawing |
| Select several entries (5170) | **adapt** | Later: move, copy or delete at once. We have copy of a meal or a day already |
| Note for a day or a meal (5173, 5185) | **adapt** | A day note fits the timeline notes of M3h |
| Girths (5174) | already planned | M3g |
| Own measures with a free name (5174) | **adapt** | From the old note; the entry point is seen, the screen is not. M3g has a fixed list of sites; add only if Kuba misses one |
| Photo story (5191, 5192) | skip | Kuba decided on 2026-12-23: no progress photos in our app |
| Voice and AI photo logging (5185) | skip | Needs an outside service (D2). Typed or dictated text is for the planned local-model spike |
| Fast food chains, "Foodcourt" (5178) | **adapt** | Kuba decided on 2026-12-23. Their database is not used (roadmap, M3d food data). Instead: the dishes Kuba orders as own foods, with the chain as brand, values from the table the chain publishes (where there is one), and a serving per piece. Search by brand and servings already work. New would be only a view that groups foods by chain. No branches |
| Recipe catalogue, ratings, inspiration (5180) | skip | Own recipes only (D24) |
| Streak and badges (5166, 5174) | skip | Reward logging, not health; roadmap says no streaks |
| Amber, green, red for under, in, over (5175) | skip | We use neutral colours on both sides of a target |
| Glasses to tap (5171) | skip | Doubles the drink log |
| Workout energy typed by hand (5172) | skip | Would inflate the target; never `measured` |
| Red dots on icons (5166) | skip | Ask for attention without a reason the user can see |

## Data fields seen

- **Food:** name, photo, energy per 100 g or 100 ml, type icon; protein, carbohydrate, fat, fibre;
  salt and sugars behind Premium. Source and quality of the values are not shown on any picture.
- **Entry:** day, meal, food, amount as unit plus g or ml, energy. **No time of day** is visible, only the meal.
- **Own meal:** photo, name, ingredients, portions (number and name), steps, categories.
- **Day:** energy eaten, energy target, drinks and drink target, note.
- **Activity:** name, energy, minutes; a day total from Apple Health; flat allowance by level.
- **Body:** weight, goal weight, body fat, muscle, girths, own measures; photos side and front by month.

If a diary ever comes through a data request (roadmap question 9): expect meals but perhaps no
times, and treat days without food as **missing, not zero**. Their six meals would have to be mapped
to our four; that mapping is for Kuba to decide then.

## UI patterns

- Portion in the accent colour, energy in plain text, on the same line: easy to scan.
- Bottom sheets over a dimmed page keep the place in the day.
- Large touch targets; "+" always means log or add, "i" always means detail.
- The same card layout for all statistics: average, target, dates, chart, range.
- To avoid: a very long day page; energy per 100 g where a portion is meant; icons without a legend;
  axis labels crossed by grid lines; white text on amber; three kinds of "+" visible at once.
- To avoid, from the old note: locked nutrients shown as "?" look like missing data, and a line between
  two distant weigh-ins looks like measured data. Both checked (5169, 5174). Ours says "not known" only
  when it is not known, and draws raw weigh-ins as points with a separate trend.

## Five best screens

1. `IMG_5184.PNG`: foods behind a nutrient.
2. `IMG_5170.PNG`: meals with household units and the percent strip.
3. `IMG_5183.PNG`: one sheet for every log, best guess at the bottom.
4. `IMG_5172.PNG`: warning about double counting, with a fix.
5. `IMG_5189.PNG`: the formula and its inputs, in the open.

## Compared with the old note

Old note: `docs/research/screens/food-apps.md` on branch `claude/screens-digest`. Nothing in it is lost;
what only it had is marked "from the old note" above. Three of its statements do not match the pictures:

- *The target moves every day with activity.* Not here: activity counting is off, and the target moves
  only when a new weight is entered.
- *Foods are ranked by how often they are eaten at this meal* (5186). Not shown: the list under the
  breakfast heading starts with the same foods in the same order as the general list (5179).
  Ranking by meal is still a good idea for us, but it is our idea.
- *Screens for the amount, measurements and badges; tick entries to move, copy or delete.* None of these
  was photographed; only the ways in are visible.

## Questions for Kuba

1. *Answered 2026-12-23:* no progress photos in our app.
2. Still open (for M6): should past days keep the target they had then, even after you change the goal?

## All pictures

| File | What it shows |
| --- | --- |
| 5166 | Overview, today, nothing logged |
| 5167 | Barcode reader |
| 5168 | Overview, a past day, "back to today" |
| 5169 | Nutrient card with Premium locks, start of the meals |
| 5170 | Meals with four foods, percent strip in the header |
| 5171 | Empty meals, drinks with glasses, weight card |
| 5172 | Burned calories with the double-count warning |
| 5173 | The same without the warning; basal metabolism; note for the day |
| 5174 | Progress, statistics: weight chart |
| 5175 | Energy chart, week |
| 5176 | Drinks chart, week |
| 5177 | Foods tab, my meals |
| 5178 | Restaurant search, a branch and its dishes |
| 5179 | Foods, most frequent |
| 5180 | Recipes |
| 5181 | My meals (same screen as 5177) |
| 5182 | My meals, empty category |
| 5183 | "+" sheet |
| 5184 | Protein: contributing foods |
| 5185 | Meal menu |
| 5186 | Add sheet for breakfast |
| 5187 | Add sheet for drinks |
| 5188 | Info: counting activities |
| 5189 | Info: basal metabolism formulas |
| 5190 | Month calendar for picking a day, no marks on days |
| 5191 | Photo story, introduction |
| 5192 | Photo story, monthly slots |
| 5193 | Energy table |
| 5194 | Drinks table |
| 5195 | Weight table |
| 5196 | New meal form |
| 5197 | Categories for a meal |
| 5198 | New meal form with a preparation step |
