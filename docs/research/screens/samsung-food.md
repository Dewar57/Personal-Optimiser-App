# Samsung Food (S14)

Samsung's recipe, meal planner and shopping list app (dark theme, English).
39 screenshots, read 2026-12-23 in two batches: IMG_5638–5651, then
IMG_5713–5743 (25 pictures, the numbers have gaps). Not captured: Explore,
Saved, Communities, Queue, Previous, "all nutrients", AI personalisation, and
what a planned meal looks like after its tick is tapped.

"Have" below means the app code on `main` as of 2026-12-23.

## Screens and flows

Floating tab bar: Home, Explore, Saved, Planner, Lists. A round "+" button
floats above it on several screens.

**Home:** tabs "For you" and "Communities", bell, avatar. Blocks: a planning
card (personalised plan, plan library, start from scratch, use a saved plan);
"search by ingredients" chips with a photo each, one selected, over recipe cards
with a meal tag, bookmark and time; own saved recipes, each with an
add-to-planner button; recommendations.

**"+" sheet:** add recipe from a link (websites, YouTube, Instagram), from a
photo (marked new, with the number of scans left), create a post, create a new
recipe. The link screen is one URL field and a Save button.

**Recipe page** (IMG_5713, 5714, 5724, 5725, 5734, 5735):

- Full photo with a picture counter, share of likes, number of comments, back
  and menu. Source site, title, number of saves, "Add to", "Share".
- Three tabs that stick while scrolling, each with its figure: ingredients
  (count), instructions (total time), health score (one number).
- Ingredients: source description, prep and cook time, "Edit", servings stepper
  with "Convert Units", rows (picture, bold quantity and unit, name, grey
  note), "Add to shopping list". Below: liked and disliked counts with tag
  words, and notes with "see all".
- Instructions: a cook-mode button, times, numbered steps. In this imported
  recipe steps 7–9 are the author's blog remarks.
- Health score: a score out of 10 with coloured bands; glycemic index and load
  with coloured words; nutrition per serving (energy, fat, carbohydrate,
  sugars, protein, sodium, fibre) with a share of a 2,000 kcal day, two
  decimals. The rice named only in the steps does not seem to be counted.
- Fixed bottom bar: Save and Plan; on a saved recipe Save becomes "Made it".

**Editing** (IMG_5716–5723): "Edit" offers manual editing or AI
personalisation. Editing somebody else's recipe asks first, then makes a copy.
The edit screen has a warning banner, title, recipe language, source, photos
with a cover, description, ingredients with drag handles, "+ Ingredient" and
"+ Header", numbered steps each with a photo slot and drag handle, "+ Step" and
"+ Header", servings, prep time, cook time, collection. Leaving with changes
asks: update or discard.

**Smart Cook Mode** (IMG_5726–5733): first "prepare to cook" (times, servings,
units, ingredients, equipment), then one step per screen in large type. A strip
at the bottom (flag, step numbers, cutlery) fills as you go and jumps between
steps. A box marked as AI-made lists the step's ingredients and equipment (with
appliance setting and time) and warns it can be wrong; a timer button is under
it on step 1. In step 10 (IMG_5732) the box lists the few tablespoons of water
meant for the sauce while the step calls for cups of water for rice: matched
wrongly. The last screen offers "Made it" (which leads to a rating, notes and
updating the food list) and a note with a photo.

**Planner:** pills Plan / For you / Queue / Previous; week switcher with arrows
and a menu. An unused planner shows the same four ways to start as Home; an
empty week shows a row per day with "+", with yesterday, today and tomorrow
named. A day with meals has a header with date and planned energy total; each
meal is a card with photo, title, meal name, menu and a tick.

- Day "+": add recipe, add food, add note.
- "Add recipe": saved recipe, search, from a link, create new.
- "Add food": search field; results are generic food names with a picture and
  "+", no amount or nutrients; "show more".
- Meal menu: change date, change meal type, add to shopping list, remove.
- Floating list-plus button: likely adds the week's ingredients to the list.

**Add to shopping list sheet:** target list at the top; ingredients grouped by
recipe; each row has photo, quantity and unit in bold, name, a preparation
line, and a box ticked by default; the button states how many items will be
added (from the old note, checked in IMG_5651: 147 for this one week). The one
recipe group in view is planned more than once and its amounts look doubled, so
repeats of a recipe may be summed; not certain.

**Lists:** pills "Shopping list" (drop-down, so several lists) and "Food List"
(what is at home). The empty view offers staple foods with photo and "+".
Add-item screen: input, recent items as chips with "+", "view more",
favourites below. Non-food and self-typed items are accepted.

**Ingredient search:** search field, Done, and "search with camera".

## Features: recipes and cooking

| Feature | Verdict | Reason |
| --- | --- | --- |
| Nutrition per serving | adopt | We have all these values except GI, but show recipes per 100 g. Round them. |
| Share of a reference day | adapt | Against Kuba's own energy and protein targets, in neutral colours, not a 2,000 kcal day. |
| Health score | skip | One composite number (rule 6). |
| Glycemic index and load | skip | Our food sources give neither, and the method for a whole dish is not shown. |
| Servings stepper that rescales ingredients | adopt | Cooking for more or fewer people; we have no portion count yet. |
| Convert units | adapt | Convert to g and ml on import; no switch needed. |
| Cook mode: one step per screen, step strip, timer | adopt | Roadmap 1.2 already names wake lock and step timers. |
| Ingredients shown with each step | adapt | Set by hand or left out; the automatic match was wrong once here. |
| Equipment list | skip | Little use for own recipes. |
| Appliance setting and time on a step | adopt | This is the optional cooker step proposed for Cook4Me (`docs/research/recipe-import.md`). |
| "Made it" at the end | adapt | Our idea: ask for the cooked weight (our `cookedYieldG`) and offer to log a portion. |
| Note after cooking, with photo | adapt | Text only; we have one note per recipe. |
| Ingredient and step headers | adapt | Optional parts such as sauce; only when steps exist. |
| Drag to reorder | adopt | Needed once there are steps. |
| Source name and link | adopt | So an imported recipe says where it came from. |
| Collections | adapt | Tags, later. |
| Photo per step, photo gallery | skip | Storage and sync cost for little use. |
| Edit makes a copy of another's recipe | skip | All recipes are Kuba's own; past entries already keep their values. |
| Ask before losing edits | already have | The recipe draft is kept, with "Discard changes". |
| AI personalisation | skip | Needs an outside service (D2). |
| Likes, tag words, others' notes | skip | No social features. |

## Features: planner, lists and adding

| Feature | Verdict | Reason |
| --- | --- | --- |
| Week plan: days, meals, arrows between weeks | adopt | Planner of roadmap 1.2; our meals are already Breakfast, Lunch, Dinner, Snacks. |
| Yesterday, today, tomorrow as day names | adopt | Faster to find the day. |
| Energy total in the day header | adapt | Show it with quality, and protein beside it; the header seen has energy only. From the old note: show the gap to the target too (our idea, not on the screen; in neutral colours, roadmap M5). |
| Add a recipe, a single food or a note to a day | adopt | Real days mix recipes and single foods; the note covers "eating out". From the old note: such a day has unknown energy, never 0 (rule 3). |
| Pick saved, search or new while planning | adopt | No need to leave the planner. |
| Food results as bare names | skip | Our search already shows energy and quality; keep that in the planner. |
| Move to another date or meal, remove | adopt | Basic editing of a plan. From the old note: add "lock" to this menu (D24; not in the app seen). |
| Tick on a planned meal | adapt | Likely "made it" (same icon), not confirmed. Our idea: one tap turns a planned meal into a food entry, portion `estimated` until weighed. |
| Use a saved plan / start empty | adopt | Copy an earlier week; we already copy meals and days in the log. |
| Personalised plan | adapt | Our version is the deterministic planner with lock, shuffle and objective (roadmap 1.2). |
| Plan library | skip | No content of our own. |
| Queue | adapt, unsure | Name suggests recipes waiting for a day; not captured. |
| Add to plan straight from a recipe | adopt | Saves a trip through the planner. |
| Meal tag and total time on recipe cards | adapt | Both help the planner filter; we store neither. |
| Review sheet before adding to the list | adopt | The person drops what they already have. |
| Ingredients grouped by recipe in the list | adapt | Merge the same food across recipes (we have food ids and grams), keep the recipes as a detail; untick pantry items; leave out "to taste". |
| Item count on the button | adopt | Shows the size of the action before it happens. |
| Several shopping lists | skip | One list is enough for one person. |
| Food at home list | adapt | The pantry flags of roadmap 1.2; suggest own most used foods, not fixed staples. |
| Recent and favourite list items | adopt | We have both for foods. |
| Free-text list items | adopt | A shopping list also holds non-foods. |
| Recipe from a link | adapt | Already proposed: paste first, then links through the Pi. The import seen brings blog remarks in as steps, so lines must be easy to delete. Video and social links: skip. |
| Recipe from a photo, search with camera | skip | Needs an outside image service (D2). |
| Search by ingredients | adapt | As a filter over own recipes; a separate screen is not needed. |
| Communities, posts, recommendations | skip | No social features or third-party content. |

## Data fields seen

- Recipe: title, photos and cover, language, source, description, servings,
  prep time, cook time, collection, saved flag, meal tag.
- Ingredient: quantity, unit, name, note, picture, order, section header.
- Step: text, photo, order, section header; in cook mode also ingredients,
  equipment, appliance setting and time.
- Per serving: energy, fat, carbohydrate, sugars, protein, sodium, fibre, share
  of a reference day, glycemic index and load, score.
- After cooking: cooked flag, rating, note.
- Plan item: date, meal type, recipe / food / note, tick. Day: planned energy.
- Shopping list: list name, item, quantity, unit, ticked, recipe of origin.
  Lists of recent and favourite items; a list of food at home.

## UI patterns

- Tabs that carry their own figure (count, time, score) and stick on scroll.
- Fixed bottom bar with the two main actions of a recipe.
- Cook mode: very large step text, numbered strip that shows progress.
- Bottom sheets with icon + label rows; a second sheet for the sub-choice.
- Dialogs whose buttons say what they do ("Update recipe", "Discard changes").
- Pills to switch views inside a tab; "< week >" switcher.
- Empty states that say what is empty and offer the next steps.
- Ingredient row: bold quantity and unit, then name, then grey note.
- Pitfalls: floating buttons cover ticks and menus; headings and help text end
  up behind a button or the keyboard on both search screens; imported titles
  keep extra words and get cut; US units (we need metric); two decimals suggest
  a precision the data do not have; a red score judges the food.

## Best screens

1. IMG_5647: the week plan.
2. IMG_5651: review sheet before adding to the shopping list.
3. IMG_5729: one cook-mode step with its ingredient and timer.
4. IMG_5714: servings stepper and ingredient rows.
5. IMG_5735: nutrition per serving (and the score we would not copy).

## All pictures

- IMG_5638: Home: planning card, ingredient chips, tab bar.
- IMG_5639: Home: recipes for the chosen ingredient, start of saved recipes.
- IMG_5640: Home: saved recipes and recommendations.
- IMG_5641: "+" sheet: link, photo, post, new recipe.
- IMG_5642: save a recipe from a link.
- IMG_5643: Planner, nothing planned yet.
- IMG_5644: Lists, Food List, empty, with staples.
- IMG_5645: ingredient search with camera button.
- IMG_5646: add item with recents and favourites.
- IMG_5647: Planner, filled week, Monday.
- IMG_5648: Planner, Tuesday and Wednesday.
- IMG_5649: menu of a planned meal.
- IMG_5650: "+" on a day.
- IMG_5651: add ingredients to the shopping list.
- IMG_5713: recipe page header with tabs, Save and Plan.
- IMG_5714: ingredients tab: times, edit, servings, units.
- IMG_5716: edit manually or with AI.
- IMG_5717: confirm that editing makes a copy.
- IMG_5718: edit: title, source, photos, description.
- IMG_5719: edit: ingredients with drag handles.
- IMG_5720: edit: add ingredient or header, steps.
- IMG_5722: edit: last step, servings, times, collection.
- IMG_5723: save or discard changes.
- IMG_5724: end of ingredients, add to list, rating, notes.
- IMG_5725: instructions tab with cook-mode button.
- IMG_5726: cook mode: prepare, ingredients.
- IMG_5727: cook mode: prepare, equipment.
- IMG_5729: cook mode: step 1 with timer.
- IMG_5731: cook mode: step 5 with ingredients and equipment.
- IMG_5732: cook mode: step 10 with the wrong water amount.
- IMG_5733: cook mode: finish, "Made it", notes.
- IMG_5734: instructions tab, steps 7–10.
- IMG_5735: health score and nutrition per serving.
- IMG_5737: Planner, empty current week.
- IMG_5738: "+" on a day of the empty week.
- IMG_5739: ways to add a recipe to a day.
- IMG_5740: current week with one planned dinner.
- IMG_5742: add food to the plan, empty search.
- IMG_5743: food search results.
