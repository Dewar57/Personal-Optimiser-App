# Review 12: recipes, week plan and shopping list (CookTrace, Mealie, Tandoor, recipe-scrapers)

Date: 2026-12-25. Plan: `docs/plans/2026-12-23-repo-search.md`, *Missed repository
reviews*, part 6, question G3. For 1.2 (`m-1` to `m-12`, `b-56` to `b-58`), `d-10` and open decision 8.
Research only: no app code, no new dependency, no evidence level changed (D26). The import strategy is agreed in
[`recipe-import.md`](../recipe-import.md) and is not repeated here.

| Project | Commit read | Licence | What we may take |
| --- | --- | --- | --- |
| [CookTrace](https://github.com/TraceApps/cooktrace) | `ae9c3b8`, 2026-10-22 | [AGPL-3.0][c-lic] | Ideas only |
| [Mealie](https://github.com/mealie-recipes/mealie) | `c01785b`, 2026-12-25 | [AGPL-3.0][m-lic] | Ideas only |
| [Tandoor](https://github.com/TandoorRecipes/recipes) | `2b5fd97`, 2026-12-24 | [AGPL-3.0 with the Commons Clause][t-lic]: may not be sold | Ideas only |
| [recipe-scrapers](https://github.com/hhursev/recipe-scrapers) | `b710f28`, 2026-12-07 | [MIT][s-lic]. Its saved web pages belong to their sites | Allowed with the notice. Ideas only are proposed |

**How sure this is.** Read in the code at those commits, unless it says *(docs)*. None of their code was run.
Counts over recipe-scrapers' test files come from my own small script. Their numbers are their own choices: leads,
not evidence. Our app was checked in the code of this branch. The gaps are under *Not checked*.

## First: can today's recipe record carry 1.2?

**Not as it is, but nothing has to be rebuilt.** Our recipe is a food with ingredients in g or ml and an optional
cooked weight ([`food.ts`](../../../src/storage/schema/food.ts)). That core is right, and better than in the three
apps: none of them has a cooked weight. What 1.2 needs is added to it.

| 1.2 plans | Today | Needed |
| --- | --- | --- |
| Portions or pieces (`d-10`, `b-56`) | Not there. A serving "1 portion = 350 g" only works after weighing | New optional field on the recipe |
| Steps, times, source link (`m-1`) | Not there. A note of up to 500 characters is | New optional fields on the recipe |
| "Salt to taste" | Not possible: an ingredient needs an amount above 0 | A line without an amount |
| A line that matches no food, shown as "not counted" (`recipe-import.md`) | Not possible: an ingredient needs a food | A line without a food |
| How an amount was known | Not there. The editor takes only g or ml, so "2 lžíce" is worked out in the head and then looks weighed | New optional fields on the ingredient |
| Week plan, shopping list, list of things at home, log of cooks (`m-3`, `m-5` to `m-7`) | Nothing | Own new tables. Foods and food entries do not change |

A planned meal must not be a food entry with a mark. An entry counts as eaten in the day's totals and in the TDEE.

### What is lost for good if it is not stored from the first recipe

| Fact | Can it be recovered? | How much it matters |
| --- | --- | --- |
| **How each amount was known** ("2 lžíce", a guess, or weighed) | No. 30 g on the scale and "2 lžíce" look the same afterwards | Most. Rule 3 asks for it, and food entries already have it |
| **For how many portions the amounts are** | Only from memory or the source | High: portions, plan and shopping list all build on it |
| **The source link** | Only by searching again. Steps, times and groups can be fetched later as long as the link is kept | High |
| **The line as written**, on import or paste | No | High for imports: Mealie and Tandoor keep it for corrections. Does not exist before import does |
| **The cooked weight of each single cook** | No. A new weighing replaces the old one | Small: past entries keep their own values |
| **Which ingredients an eaten portion had** | No, after the recipe is edited | Small. Kuba decided "wait" on this (F13, F16) |

**Not lost:** steps, times, groups, tags, pictures. They can be added at any time. Ingredient ids for steps can also
be given later, because no step points to them before.

**Until fields exist, the note is enough:** write "for 4, link" into the recipe's note. It needs no change in the app.

### Does anything belong in the shared storage step of `d-5` and `d-6`?

**Yes, three small things** (and, since Kuba's answers, the icon of `d-25`). The step changes foods and entries anyway, and each separate step costs an update of
every device before it sees all records again.

1. **Number of portions or pieces**, with its word ("portions", "pieces"). `d-10` needs it anyway.
2. **Source link**, one text field in the editor.
3. **`d-6` for recipe ingredients too:** serving name, the size of one, and weighed, serving or guess. The same
   fields as on a food entry, and the editor gets the serving chips the amount screen already has.

Old recipes stay "not known" on all three; nothing is filled in. **Steps, times, groups, ids, lines without a food,
the plan and the list wait** for the recipe part of 1.2. A field without a screen that uses it is a guess, and
Mealie's history below shows how such guesses had to be changed.

### Own milestone or part of 1.2? (open decision 8)

**Split 1.2 in two (decided by Kuba). Part 1 is recipes with import, part 2 is the week plan and the shopping list.**

- Import needs only the food library, the parser and the recipe editor. It needs no plan and no list.
- The plan and the list need good recipes: portions, matched foods, lines that say what they lack. In all three
  apps the list is only as good as the matching. Mealie's FAQ says that scaling and merging work properly only
  after the ingredients were parsed *(docs)*.
- Part 1 depends on nothing between M3p and 1.2 except the shared storage step. So it can move forward any time.

Order inside part 1: fields and steps → paste → the links of the spike → link import → cook mode.

## What I read and what I did not

| Project | Read in code | Read as docs | Not read |
| --- | --- | --- | --- |
| CookTrace, 525 files | Tables; nutrition; amounts and scaling; finding times; timers; cook diary; shopping list; link import and its protection; the field rules of its sync. Parts of the recipe view and editor | Changelog by keyword, roadmap | Login, users, e-mail, webhooks, AI chat, wizard, settings, backup, Android shell, cookbooks, comments, translations, styles. **Planned but not read:** offline edits, the fallback reader for pages without recipe data, the body of the recipe routes, most of the page markup |
| Mealie, 1,821 files | Tables for recipe, ingredient, step, plan, plan rules, shopping list; merging and removing on the list; ingredient matching; cleaning of imported data; unit conversion; the history of its table changes | Features, FAQ | Groups, users, login, e-mail, AI, PDF, imports from other apps, search language, webhooks, admin, most tests. **Only searched, not read:** cook mode, the page fetcher, how plan rules are applied |
| Tandoor, 1,835 files | Tables; ingredient reader; unit conversion; food values; list; "what can I cook"; link import; automatic plan; timer; offline list | Shopping, automations, templates | Permissions, spaces, storage providers, connectors, imports from other apps, AI, themes, admin, most tests. **Only parts:** step view, import page, automation code. **Planned but not read:** pantry page (only its tables) |
| recipe-scrapers, 3,047 files | Reader for schema.org data; yields, times, ingredient groups; the Czech and Slovak sites with their saved pages | Copyright, test data | The other site readers (about 600), setup scripts, templates, plugins |

## Summary

1. **Our core is right and stays:** a recipe is a food per 100 g of the cooked dish, computed from weighed
   ingredients, and an entry keeps its own copy. **A cooked weight was not found in any of the three.** Tandoor and
   CookTrace compute from raw ingredients and divide by portions; Mealie only stores typed text.
2. **None of them plans by energy.** Mealie and Tandoor pick random recipes, CookTrace only plans by hand. So for
   D24's generator there is nothing to learn here, and it should come last.
3. **Where they are strong:** the way from a recipe to a list and back. Mealie and Tandoor remember which recipe a
   list row came from, so a changed or removed meal corrects the list.
4. **Import is harder than our note says.** One Slovak page of four has recipe data that a strict reader rejects.
   Czech and Slovak lines often have the amount at the end or a decimal comma.
5. **Missing values:** Tandoor and CookTrace say what is missing better than most apps reviewed so far, but both
   have a hole where a gap counts as 0.

### The three ideas that would help most

| # | Idea | Why it helps |
| --- | --- | --- |
| 1 | **Each ingredient keeps what was meant:** "2 × lžíce (15 g)", weighed or a guess, and on import the original line | The one thing that cannot be repaired later. It makes recipes as honest as food entries, and corrections easy |
| 2 | **The list knows where each amount came from:** "flour 450 g: 300 g pancakes on Tuesday, 150 g pizza" | Change the portions, move or drop a meal, and the list is right again. CookTrace adds everything twice when you tap twice |
| 3 | **A planned meal has its own portions, and can be "some time this week"** | One number feeds the plan's energy, the list and the later entry. It also answers `m-10`, the queue of recipes, without a second screen |

### Decided by Kuba, 2026-12-25

| Decision | Goes into |
| --- | --- |
| 1.2 is split: part 1 recipes, import and cook mode; part 2 week plan and shopping list. Part 1 may move forward any time after the storage step (idea 4). Closes open decision 8 | 1.2 |
| Portions or pieces, the source link, and the serving and "weighed or guessed" of each ingredient go into the storage step of `d-5` and `d-6` (ideas 1 to 3) | `d-10`, `d-23`, `d-24` |
| Plan by hand first, with energy and protein against the target. The generator of D24 only if it is missed in use (idea 25) | 1.2 part 2; D24 is updated in the 1.2 plan |
| The list follows the plan; "some time this week"; units side by side; "not today" (ideas 20, 21, 22, 24) | `m-6`, `m-10` |
| Remember corrections; ask when a range or yield is unclear; a log of cooks; several timers (ideas 9, 11, 17, 18) | `m-8`, `m-3`, `m-2` |
| No pack sizes in the first version of the list (idea 26) | 1.2 part 2 |
| **New, from Kuba:** an own set of simple icons for foods, as in MacroFactor (idea 40). It had been dropped in `screens/macrofactor-2.md` as "cost without much use" | `d-25` |
| Confirmed as skipped: portions in the freezer, amounts and expiry dates at home, substitutes per food, pictures, stars, cake tins, random recipes, calendar feed (ideas 27 to 34) | — |

**Not asked:** idea 35 is against rule 3, and `recipe-import.md` already says that Kuba confirms matches. Idea 36 is a list of
mistakes, and `b-59` covers the need. Idea 37 was decided in Q50 and idea 39 before. Idea 38 is not offered: a site's
refusal is respected.

### Where our current plan looks wrong or too complicated

| Where | Problem | Proposed change |
| --- | --- | --- |
| D24, a generator that builds seven days | The biggest part of 1.2 with the least support: a solver with locks, shuffling and three goals. No project here has one, and it needs many recipes before it can choose | First a plan by hand that shows energy and protein against the target. The generator only if that is missed in use |
| `recipe-import.md`: "the JSON-LD is plain JSON" | Not always. `kuchynalidla.sk` has line breaks where JSON forbids them | Clean the text and try again before giving up. Still no dependency |
| `recipe-import.md`: "200 g flour" as the usual form | `albert.cz` writes "Tortilla pšeničná 2 ks", `varecha.pravda.sk` "mlieko, 500 ml", `receptyprevas.sk` "Mlieko: 1 dl" | The reader looks at the start and at the end of a line |
| A yield is a number of servings | `albert.cz` gives just "8"; it may be portions or pieces | Ask "8 portions or 8 pieces?" once, on the review screen |
| Pack-size rounding on the list (1.2) | Needs a pack size for every food. None of the three rounds to packs | Leave it out of the first version. A barcode food that has its package as a serving can show "about 2 packs" |
| `m-7`, things at home | All three also track amounts and dates, which means booking every use | Stay with yes or no, as `m-7` says |

## CookTrace

A small self-hosted app (Svelte, Node, SQLite), by the author of NutriTrace. The closest to ours in spirit.

### What it does well, and why it works

- **Steps point to ingredients by id.** Each ingredient has an id that never changes, so renaming or reordering breaks
  nothing; links to deleted ingredients are removed on save ([editor][c-edit]). Ticking a step also ticks its ingredients
  ([view][c-view]).
- **Nutrition says what it left out:** "computed from N of M", each skipped line with its reason, and a way to repair it
  on the spot ([code][c-nut], [view][c-view]).
- **Amounts stay as typed.** "½" or "to taste" is text; only what is a number is scaled ([code][c-qty]).
- **Timers from the text.** "Bake 30 min" becomes a button ([code][c-times]). A timer is stored as its *end time*, so a
  reload or a sleeping phone does not break it, and several run at once ([code][c-timers]).
- **Planned and cooked are the same record**, turned over with one tap ([code][c-diary]).
- **The list keeps one row per recipe and merges only on screen**, with a mark per recipe. One recipe can be taken off
  again ([page][c-shop], [server][c-shopr]). If one part has no amount, the sum has none either.
- **Careful link import:** private network addresses are refused, after each redirect too, with a time limit and a size
  limit ([import][c-scrape], [guard][c-guard]).
- **Fields that belong together win or lose together** when two devices changed a recipe: ingredients with steps,
  portions with nutrition ([code][c-sync]). We compare whole records, so we do not need it.

### What it does badly, or against our rules

- **An unknown nutrient adds nothing and is not marked** when the food itself is counted (rule 3).
- **Nutrition is a stored number per portion** and goes stale when a food changes.
- **The list from the week plan ignores the planned portions.** It does not read them. "1/2" also loses its amount
  there, and tapping twice adds everything twice ([server][c-shopr]).
- **Volume to weight by a table of some 250 English names**, matched by parts of words: "oil" also matches "boiled".
- **The line reader knows only English** and no decimal comma: "1,5 kg" fails.
- **Broken recipe data on a page is skipped** instead of repaired.
- **No history of a recipe, and no recipe inside a recipe.** Its roadmap wants both, and names the missing stable id as
  the obstacle *(docs)*. Ours has had such ids from the start.

### Data model

| Part | What is stored |
| --- | --- |
| Recipe ([tables][c-db]) | Name, portions (whole number, 2 by default), yield as text, four times in minutes (preparation, cooking, resting, total), ingredients, steps, tags, tools, nutrition per portion, source link, video, rating, favourite, how often and when last cooked |
| Ingredient | Group, id, amount as text, unit, name, note, link to a home item |
| Step | Title, text, ingredient ids, picture |
| Plan and diary | One row per cook: planned or cooked, date, portions, meal, rating, note, pictures |
| Home item | There or not, amount, unit, expiry date, serving, nutrition, grams per cup, generic food above a brand |
| Shopping row | Name, amount, unit, aisle, ticked, home item, recipe, order |

**Constants (leads only, D26):** teaspoon 4.929 ml, tablespoon 14.787 ml, cup 236.588 ml, ounce 28.3495 g; salt from
sodium by × 2.5; timer at most 24 h, a range takes the lower time; import 8 s, 5 MB, 5 redirects.

## Mealie

A large self-hosted recipe manager (Python, Vue), many users per household.

### What it does well, and why it works

- **The original line is kept** and shown under each parsed row on the review screen ([review][m-review]).
- **A planned meal has its own scale**, which goes into the list and into the opened recipe ([plan][m-plan]).
- **A meal can be planned for the week, without a day** ([schema][m-week]). A plan entry can also be only a note, such as
  "eating out".
- **The list merges the same food** across units, and each row keeps how much came from which recipe. Removing the recipe
  takes away only its share; ticked rows are never touched ([code][m-list]).
- **Review before adding**, with the foods at home already unticked. Sections per shop list, in the user's order.
- **It never turns volume into weight without a density**, and says why in the code ([conversion][m-conv]).
- **Very thorough reading of recipe data**: steps as text, list or sections; portions told apart from pieces by the word
  used, Czech words included ([cleaner][m-clean]).

### What it does badly, or against our rules

- **Nutrition is typed text.** It does not scale and is not computed *(docs, and the [table][m-rec])*.
- **Fuzzy matching decides by itself:** foods from 85 %, units from 70 %, list rows from 80 % similarity
  ([thresholds][m-parse]). What matches nothing can become a new food.
- **The simple reader takes "1,500" as 1.5.** The better one knows only English.
- **It imitates a browser to get past sites that refuse robots** ([folder][m-http]). We respect a refusal.
- **The planner is a random recipe** within rules such as "Friday: fish" *(docs)*. No energy.

### Data model

| Part | What is stored |
| --- | --- |
| Recipe ([table][m-rec]) | Portions and yield as numbers, yield text, times as text and in seconds, source link, nutrition as text, tools, notes, timeline, last made |
| Ingredient ([table][m-ing]) | Position, section title, amount, unit, food, note, **original text**, own id, recipe used as an ingredient, substitutes |
| Food and unit | Plural, other names, section, "at home"; a unit has its size in a standard unit |
| Step ([table][m-step]) | Section, heading, text, seconds, links to ingredients and notes |
| Plan ([table][m-plan]) | Date and end date, position, meal, title or text, recipe, **scale**; rules by weekday and meal |
| Shopping list ([table][m-shop]) | Row: food, unit, amount, note, section, ticked, order, and **per recipe** the amount, scale and note |

**Its history shows what comes too late** ([folder with all changes][m-hist]):

| Added | When | How old records were handled |
| --- | --- | --- |
| Original line | 2022-03 | Lost for older recipes |
| Scale of a recipe on a list row | 2022-11 | Taken as 1 |
| Yield as number and text | 2024-10 | Read from the old text; 0 where that failed |
| Recipe as an ingredient | 2025-09 | — |
| Times in seconds | 2026-09 | Read from text in all its languages; the rest stays text |
| Scale of a planned meal | 2026-10 | Taken as 1 |

So: portions as a number, the original line, and the source of a list row belong into the *first* version.

## Tandoor

The most complete of the three (Django, Vue). Built for families and groups.

### What it does well, and why it works

- **It tells three gaps apart** for each nutrient: the food has no value, the unit is missing, or no conversion is
  known ([code][t-prop]).
- **Conversions per food:** "1 onion = 80 g" once, then used everywhere, over several steps if needed ([code][t-conv]).
- **A list row knows its ingredient and its planned meal.** Changing the portions rescales the rows, deleting the plan
  removes them ([code][t-shop]).
- **One line per food, several units side by side:** "onion 2 pcs + 150 g", instead of a forced sum ([view][t-line]).
- **Made for the shop:** order of sections per shop, "not today" for a row, undo, and ticks that wait for the network
  ([store][t-store]).
- **A reader that knows an amount at the end of a line**, keeps the range and a second measure in the note, and an
  ingredient may say "no amount" ([reader][t-parse], [tables][t-mod]).
- **It learns corrections:** another name for a food, a word that is never a unit, a unit always replaced *(docs,
  [automations][t-auto])*.

### What it does badly, or against our rules

- **A line with an amount but no unit counts as 0**, and the total does not say so ([code][t-prop]).
- **"7,66 g" from a page becomes 7** ([import][t-url]).
- **A total time from a page is stored as working time.** A range of portions takes the first number.
- **Amounts in step text need a template** that names the ingredient's position. Reordering breaks it *(docs,
  [templates][t-tmpl])*.
- **The timer counts down in memory.** It stops when the phone sleeps and is lost on reload ([timer][t-timer]).
- **The automatic plan is a random pick** for up to 14 days, without energy ([code][t-api]).
- **Unknown foods and units are created by themselves** on import.
- **Automatic links from steps to ingredients** look for the exact name in the step ([page][t-imp]). In Czech, "mouka"
  is "mouku" in the step.

### Data model

All in one file ([tables][t-mod]).

| Part | What is stored |
| --- | --- |
| Recipe | Portions (whole number) and their word, diameter of a tin, working and waiting time, source link, keywords |
| Step | Heading, text, time, order, **its own ingredients**, another recipe |
| Ingredient | Food, unit, amount, note, "is a heading", "no amount", order, original text |
| Food | Plural, section, never on the list, at home for whom, substitutes, values per amount and unit, unit for shopping |
| Conversion | Amount and unit to amount and unit, for all foods or one |
| Plan | Recipe, portions (with decimals), title, note, from and to date, meal |
| Shopping row | Food, unit, amount, ingredient, ticked and when, not before, through a link the planned meal with its portions |
| At home | Place (freezer or not), amount, expiry date, code, a log of bookings |
| Cook log | Portions, rating, comment, date |

Ingredients that live *inside* a step give "ingredients of this step" for free. But then a food used twice stands twice
in the recipe, and a recipe without steps still needs one. For us, a list with ids fits better.

## recipe-scrapers

A Python library that reads recipes from web pages. CookTrace and Mealie use it; Tandoor too.

- **We cannot run it.** The Pi's server runs JavaScript hooks. The library would need a second, Python service.
- **We hardly need it.** It has readers for two Czech sites (`albert.cz`, `fresh.iprima.cz`) and four Slovak ones. Most
  site readers only pass on the page's own recipe data.
- **It asks its users** to respect a site's terms and `robots.txt` and to name the source *(docs, [copyright][s-copy])*.
- **Its test data is the best sample we can get.** The saved pages are not ours to copy; the counts are:

| Question | Answer from its expected results (1,156 recipes, 14,095 lines) |
| --- | --- |
| Is the yield in portions? | 894 yes, 190 in pieces or weight, 72 none |
| More than one group of ingredients? | 460 (40 %) |
| Is the total longer than preparation plus cooking? | 97 of 753 (13 %), so a resting time is hidden |
| Does the page state nutrition? | 668 (58 %) |
| Lines without any number, such as "salt" | 11 % |
| Lines with a range, such as "2–3" | 2 % |

The sample is mostly English and chosen by its contributors. It says what forms exist, not how often Kuba will meet them.

**Czech and Slovak pages, looked at one by one** (saved copies, not today's pages):

| Site | What a reader must cope with |
| --- | --- |
| `albert.cz` | Amount at the end ("Tortilla pšeničná 2 ks"); some lines without one; yield "8" without a word; nutrition present but empty; only a total time |
| `fresh.iprima.cz` | Amount first; two measures in one line ("500 g (2 kostky) tvaroh"); "1 sáček", "1 špetka"; "z 1 citronu citronová kůra"; no yield in the recipe data |
| `varecha.pravda.sk` | "mlieko, 500 ml"; PL and KL for spoons; "štipka" |
| `dobruchut.aktuality.sk` | Amount first; all steps as one piece of HTML |
| `kuchynalidla.sk` | Recipe data that is not valid JSON; "1,5 kg"; "½"; groups and headings inside the text |
| `receptyprevas.sk` | Name first: "Mlieko: 1 dl"; "0.5 ks"; three lines without an amount; "Lekvár: 16 ML", probably small spoons (malá lyžička) and not millilitres; yield "4" without a word |

**What it does badly:** a yield without a known English word becomes "servings", so "8 ks" turns into 8 servings; a range
takes the higher number ([code][s-utils]). Groups are found by comparing the lines with the headings in the page
([code][s-group]), because the recipe standard has no field for them.

## How this compares with our app today

| Question | Ours | The three apps |
| --- | --- | --- |
| Nutrition of a recipe | Computed from foods, per 100 g cooked; recomputed when a food changes | CookTrace: computed on demand, then stored. Tandoor: computed. Mealie: typed text |
| Cooked weight | Yes | Not found in any |
| A nutrient one ingredient lacks | Not known for the recipe; `d-5` makes it "at least" | Tandoor marks most gaps; CookTrace marks skipped lines only |
| Portions | No; `d-10` | All |
| Steps, times, source link | No | All |
| Amount with its origin | g or ml only | Unit as typed; none says weighed or guessed |
| Reordering, groups, note per ingredient | No | All |
| Recipe inside a recipe | No (Q50) | Mealie, Tandoor; CookTrace plans it |
| Entry when the recipe changes | Keeps its values and revision number | No food log |
| Two devices edit one recipe offline | Both versions kept, Kuba chooses | CookTrace merges by groups of fields; the others need the server |
| Plan, list, things at home | No | All |

## Ideas

**Needs a study first: none.** The volumes of spoons and the weights of pieces are conventions and get that label.

| R | Idea | Verdict | Reason | Milestone | Seen in |
| --- | --- | --- | --- | --- | --- |
| 1 | Number of portions or pieces, with its word, in the step of `d-5`/`d-6` | **Adapt** | Lost otherwise; `d-10` needs it | `d-10` | all |
| 2 | Source link on a recipe, in the same step | **Adapt** | With it, steps and times can be fetched later | `d-23` | all |
| 3 | Serving, its size, and weighed or guessed, on each recipe ingredient, in the same step | **Own** | A spoon must not look weighed (rule 3) | `d-24` | — |
| 4 | Recipes and import first, plan and list second | **Own** | Import needs no plan; the plan needs good recipes | 1.2 | — |
| 5 | Keep the original line of an imported ingredient, for good | **Adopt** | Corrections stay possible | `m-8` | [Mealie][m-ing], [Tandoor][t-mod] |
| 6 | An ingredient without an amount, or without a food, stays in the recipe as "not counted" | **Adapt** | "Salt to taste"; today impossible | `m-8` | [Tandoor][t-mod] |
| 7 | "8 of 9 counted", each gap with its reason, repaired in place | **Adapt** | Food has no value, or no weight per piece: different repairs | `m-8` | [CookTrace][c-nut], [Tandoor][t-prop] |
| 8 | Reader for lines: amount at the start or the end, decimal comma, ½, "500 g (2 kostky)", PL and KL, and "ML" that may mean a small spoon | **Adapt** | All seen on Czech and Slovak pages | `m-8` | [Tandoor][t-parse] |
| 9 | A range or a yield without a word is asked, not guessed | **Own** | The projects take the lower, the first or the higher number. Only 2 % of lines | `m-8` | — |
| 10 | Repair broken recipe data before giving up; also read the older microdata form | **Adapt** | One of the pages looked at needs it | `m-13` | [recipe-scrapers][s-schema] |
| 11 | Remember corrections: this text is this food, this word is no unit | **Adapt** | The second import from a site gets easier. Can be changed and deleted | `m-8` | [Tandoor][t-auto] |
| 12 | Say so when a link is already in the library | **Adopt** | Needs only the stored link | `m-13` | [CookTrace][c-scrape] |
| 13 | The Pi's route refuses private and Tailscale addresses, also after a redirect; HTML only; size and time limit; no disguise as a browser | **Adapt** | Otherwise a link could reach Kuba's own network. A refusal by a site is respected | `m-13` | [CookTrace][c-guard] |
| 14 | Steps with headings that can point to ingredients by id; the amounts next to a step follow the portions | **Adapt** | Survives renaming; no template in the text | `m-1`, `m-2` | [CookTrace][c-edit] |
| 15 | Groups of ingredients ("dough", "topping") | **Adopt** | 40 % of the sample has them | `m-1` | all |
| 16 | Total time and active time; a page that states only a total stays a total | **Adapt** | Tandoor stores it as working time | `m-1`, `b-56` | [Tandoor][t-url] |
| 17 | Timers stored as an end time, several at once, started from the step | **Adopt** | Survives a sleeping phone. A sound on a locked iPhone needs M3p | `m-2` | [CookTrace][c-timers] |
| 18 | A log of cooks: date, portions, cooked weight, a note; "last cooked" is worked out | **Adapt** | The recipe keeps the last weight, the log keeps all | `m-3` | [CookTrace][c-diary], [Tandoor][t-mod] |
| 19 | A planned meal has its own portions, and one tap makes it an entry | **Adapt** | One number for energy, list and entry | `m-4`, `m-5` | [Mealie][m-plan] |
| 20 | Planned "some time this week", without a day | **Adopt** | Replaces a separate queue | `m-10` | [Mealie][m-week] |
| 21 | Each list row remembers its planned meal and portions; a change corrects the list; ticked rows stay | **Adapt** | Tapping twice cannot double it | `m-6` | [Mealie][m-list], [Tandoor][t-shop] |
| 22 | Merge only what can be converted; the rest side by side: "2 pcs + 150 g" | **Adopt** | No invented weights (rule 3) | `m-6` | [Tandoor][t-line] |
| 23 | Review before adding, foods at home already unticked | **Adopt** | `m-6` has the review; the ticks are new | `m-6`, `m-7` | Mealie *(docs)* |
| 24 | "Not today" for a list row | **Adapt** | A row that is sold out does not disappear | `m-6` | [Tandoor][t-store] |
| 25 | Plan by hand first, with energy and protein; the generator only if missed | **Own** | Largest part, no example found | 1.2, D24 | — |
| 26 | No pack-size rounding in the first version | **Own** | Needs a pack size for every food | 1.2 | — |
| 27 | Portions left in the freezer, from the log of cooks minus what was logged | **Skip** | Only right if every portion is logged, also those others eat. **My judgement** | — | [Tandoor][t-mod] tracks the freezer |
| 28 | Amounts and expiry dates of everything at home | **Skip** | Every use must be booked. **My judgement** | — | all |
| 29 | Substitutes stored per food | **Skip** | `b-58` swaps by energy, and a variant is a copy (`m-9`). **My judgement** | — | [Mealie][m-ing], [Tandoor][t-mod] |
| 30 | Pictures of dishes and steps | **Skip** | They make every backup and sync much larger. **My judgement** | — | all |
| 31 | Stars for a recipe | **Skip** | One user; favourites exist, and the note of a cook says why. **My judgement** | — | all three apps |
| 32 | Scale by the diameter of a tin | **Skip** | Correct geometry (area), but only for cakes. **My judgement** | — | [Tandoor][t-mod] |
| 33 | A random recipe within rules ("Friday: fish") | **Skip** | Ignores energy and protein. **My judgement** | — | Mealie, Tandoor |
| 34 | The plan as a calendar feed for the iPhone | **Skip** | The feed must be reachable from the calendar, so only with Tailscale on. **My judgement**, not tested | — | Mealie |
| 35 | Matches accepted by themselves, foods created by themselves | **Skip** | Rule 3; Kuba confirms each match (`m-8`) | — | Mealie, Tandoor |
| 36 | A table of weights per cup by name | **Skip** | Matches wrong names; US cups. `b-59` gives a measured weight per food | — | CookTrace |
| 37 | Recipe inside a recipe | **Wait** | Kuba decided "foods only for now" (Q50). All three want it. With stable ids it stays possible | — | Mealie, Tandoor |
| 38 | Imitate a browser against sites that refuse robots | **Skip** | We respect a refusal; pasting still works | — | Mealie |
| 39 | Import by an outside AI; the page's nutrition as our value; versions of a recipe per entry; sharing, comments, households | **Skip** | Settled before (D2, `recipe-import.md`, F13), or needs more than one user | — | several |
| 40 | An own set of simple icons for foods | **Own** (Kuba) | Rows are found faster by eye. Needs a set with a free licence, or drawing. MacroFactor's icons may not be used | `d-25` | MacroFactor |

## Not checked

- **How any of it feels in use.** Nothing was run and no screen was seen.
- **Users' complaints** in the issues of the four projects. This session may read only our own repositories on GitHub.
- **Today's Czech recipe pages.** Only saved copies were seen. The spike in `recipe-import.md` with Kuba's own links
  still decides how much reading is needed.
- **The PocketBase route:** whether a hook can see every redirect and the final address (idea 13). To test with the
  pinned version before link import is built.
- **Icon sets for foods** with a free licence. Not searched; the first step of `d-25`.
- **Timers on a locked iPhone**, and whether the screen stays on in cook mode in a Home Screen app.
- **The parts marked "planned but not read"** above.

<!-- Links: fixed commits -->

[c-lic]: https://github.com/TraceApps/cooktrace/blob/ae9c3b8a3fb21d5754f098f45a86f4be4b268e44/LICENSE
[c-db]: https://github.com/TraceApps/cooktrace/blob/ae9c3b8a3fb21d5754f098f45a86f4be4b268e44/server/db.js
[c-edit]: https://github.com/TraceApps/cooktrace/blob/ae9c3b8a3fb21d5754f098f45a86f4be4b268e44/src/routes/RecipeEditor.svelte
[c-view]: https://github.com/TraceApps/cooktrace/blob/ae9c3b8a3fb21d5754f098f45a86f4be4b268e44/src/routes/RecipeView.svelte
[c-nut]: https://github.com/TraceApps/cooktrace/blob/ae9c3b8a3fb21d5754f098f45a86f4be4b268e44/src/lib/recipe-nutrition.js
[c-qty]: https://github.com/TraceApps/cooktrace/blob/ae9c3b8a3fb21d5754f098f45a86f4be4b268e44/src/lib/qty.js
[c-times]: https://github.com/TraceApps/cooktrace/blob/ae9c3b8a3fb21d5754f098f45a86f4be4b268e44/src/lib/parseTimes.js
[c-timers]: https://github.com/TraceApps/cooktrace/blob/ae9c3b8a3fb21d5754f098f45a86f4be4b268e44/src/stores/cookTimers.js
[c-diary]: https://github.com/TraceApps/cooktrace/blob/ae9c3b8a3fb21d5754f098f45a86f4be4b268e44/server/routes/cook-diary.js
[c-shop]: https://github.com/TraceApps/cooktrace/blob/ae9c3b8a3fb21d5754f098f45a86f4be4b268e44/src/routes/Shopping.svelte
[c-shopr]: https://github.com/TraceApps/cooktrace/blob/ae9c3b8a3fb21d5754f098f45a86f4be4b268e44/server/routes/shopping.js
[c-scrape]: https://github.com/TraceApps/cooktrace/blob/ae9c3b8a3fb21d5754f098f45a86f4be4b268e44/server/lib/recipe-scraper.js
[c-guard]: https://github.com/TraceApps/cooktrace/blob/ae9c3b8a3fb21d5754f098f45a86f4be4b268e44/server/lib/ssrf-guard.js
[c-sync]: https://github.com/TraceApps/cooktrace/blob/ae9c3b8a3fb21d5754f098f45a86f4be4b268e44/server/lib/sync-fields.js
[m-lic]: https://github.com/mealie-recipes/mealie/blob/c01785b3ea39ad88b15f7e2c3987770de34a6964/LICENSE
[m-review]: https://github.com/mealie-recipes/mealie/blob/c01785b3ea39ad88b15f7e2c3987770de34a6964/frontend/app/components/Domain/Recipe/RecipePage/RecipePageParts/RecipeParseDialog/ParseDialogReview.vue
[m-plan]: https://github.com/mealie-recipes/mealie/blob/c01785b3ea39ad88b15f7e2c3987770de34a6964/mealie/db/models/household/mealplan.py
[m-week]: https://github.com/mealie-recipes/mealie/blob/c01785b3ea39ad88b15f7e2c3987770de34a6964/mealie/schema/meal_plan/new_meal.py
[m-list]: https://github.com/mealie-recipes/mealie/blob/c01785b3ea39ad88b15f7e2c3987770de34a6964/mealie/services/household_services/shopping_lists.py
[m-conv]: https://github.com/mealie-recipes/mealie/blob/c01785b3ea39ad88b15f7e2c3987770de34a6964/frontend/app/composables/recipes/use-unit-conversion.ts
[m-clean]: https://github.com/mealie-recipes/mealie/blob/c01785b3ea39ad88b15f7e2c3987770de34a6964/mealie/services/scraper/cleaner.py
[m-rec]: https://github.com/mealie-recipes/mealie/blob/c01785b3ea39ad88b15f7e2c3987770de34a6964/mealie/db/models/recipe/recipe.py
[m-ing]: https://github.com/mealie-recipes/mealie/blob/c01785b3ea39ad88b15f7e2c3987770de34a6964/mealie/db/models/recipe/ingredient.py
[m-step]: https://github.com/mealie-recipes/mealie/blob/c01785b3ea39ad88b15f7e2c3987770de34a6964/mealie/db/models/recipe/instruction.py
[m-shop]: https://github.com/mealie-recipes/mealie/blob/c01785b3ea39ad88b15f7e2c3987770de34a6964/mealie/db/models/household/shopping_list.py
[m-parse]: https://github.com/mealie-recipes/mealie/blob/c01785b3ea39ad88b15f7e2c3987770de34a6964/mealie/services/parser_services/_base.py
[m-http]: https://github.com/mealie-recipes/mealie/tree/c01785b3ea39ad88b15f7e2c3987770de34a6964/mealie/pkgs/safehttp
[m-hist]: https://github.com/mealie-recipes/mealie/tree/c01785b3ea39ad88b15f7e2c3987770de34a6964/mealie/alembic/versions
[t-lic]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/LICENSE.md
[t-mod]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/models.py
[t-prop]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/helper/property_helper.py
[t-conv]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/helper/unit_conversion_helper.py
[t-shop]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/helper/shopping_helper.py
[t-line]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/vue3/src/components/display/ShoppingLineItem.vue
[t-store]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/vue3/src/stores/ShoppingStore.ts
[t-parse]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/helper/ingredient_parser.py
[t-auto]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/docs/features/automation.md
[t-url]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/helper/recipe_url_import.py
[t-tmpl]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/docs/features/templating.md
[t-timer]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/vue3/src/components/display/Timer.vue
[t-api]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/cookbook/views/api.py
[t-imp]: https://github.com/TandoorRecipes/recipes/blob/2b5fd97ec41b9c28e516fa8283a4133e488fdca9/vue3/src/pages/RecipeImportPage.vue
[s-lic]: https://github.com/hhursev/recipe-scrapers/blob/b710f283c374cb60768b6e680145c300f54f724b/LICENSE
[s-copy]: https://github.com/hhursev/recipe-scrapers/blob/b710f283c374cb60768b6e680145c300f54f724b/docs/copyright-and-usage.md
[s-utils]: https://github.com/hhursev/recipe-scrapers/blob/b710f283c374cb60768b6e680145c300f54f724b/recipe_scrapers/_utils.py
[s-group]: https://github.com/hhursev/recipe-scrapers/blob/b710f283c374cb60768b6e680145c300f54f724b/recipe_scrapers/_grouping_utils.py
[s-schema]: https://github.com/hhursev/recipe-scrapers/blob/b710f283c374cb60768b6e680145c300f54f724b/recipe_scrapers/_schemaorg.py
