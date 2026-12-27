# Food follow-ups

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

**From the design (2026-12-25):** `d-2`, `d-4`, `d-17`, `d-18` and, since 2026-12-26, `d-20`, `d-27` and the spoons of `b-59` come together with the new Food day, *Add food* and *Amount*
screens (design step 2), right after M3g part 1. The order of the rest is open decision 44.

Small steps after M3d, from the screens digest (2026-12-23). Proposed unless a line says
otherwise. Lines marked *L* were decided by Kuba on 2026-12-25, from the review of five food
apps (`research/repos/food-logging.md`); *R* the same day, from the review of recipes
(`research/repos/recipes.md`).

**Order** (Kuba, 2026-12-25): `d-2` → `d-17` to `d-20` and the barcode part of `d-3`, none with a
storage change → M3g part 2 and M3p → one storage step with `d-5` and `d-6`, and with the
fields of `d-10`, `d-23`, `d-24` and `d-25` → the rest, open.

- `d-1` Pick several foods, then log them together (Kuba prefers it, 2026-12-23); optional, so one food stays as quick as now. *L:* waits. Decided after some weeks with `d-2`, which saves about the same taps. If built: one review screen with a total, last amounts, one save for all, and a scanned food joins it
- `d-2` Recent rows show the last amount with its kcal and macros, and a "+" logs it without opening the food. *L:* the list stays open and offers *Undo*; *Save and next* on the amount screen goes back to the list; the last amount from the same meal comes first; no "+" on a food never logged
- `d-3` Search field on the day view; *most frequent* next to *recent*, counted per meal; try search at the bottom on the iPhone. *L:* a barcode number typed or pasted into the search finds the food
- `d-4` Day view: kcal and protein in each meal heading, a "+" on every meal, "back to today", a thin totals line while scrolling
- `d-5` Day totals for sugars, saturated fat and salt (wanted by Kuba, 2026-12-23); storage change. Older entries are filled when their food was not edited since, the others stay "not known"; recipes with a gap show "at least" (decided 2026-12-23, `research/repos/food-data.md`)
- `d-6` Entries show the serving used, "piece (150 g)"; new optional field. *L:* in one storage step with `d-5`. The entry keeps the serving's name and the size of one; the count comes from the amount. Half servings moved to `d-27` (2026-12-26). Old entries are filled when the food is unchanged and exactly one serving fits. The filling happens after a sync, not in the migration (`y-6`, Kuba, 2026-12-25)
- `d-7` Tap a nutrient to see the day's foods sorted by how much they gave, unknown ones listed too. *L:* also for one meal, from the kcal in its heading (`d-4`)
- `d-8` Amount screen: the day after this entry for energy and protein, the three values of d-5, favourite. Quick add shows the energy summed from the macros
- `d-9` A food shows its barcode and the date its values were last checked. *L:* "check again" compares it with Open Food Facts, and Kuba accepts each changed value
- `d-10` Recipes that make N portions, next to weighing (wanted by Kuba, 2026-12-23), with values per portion; create and log in one go. *R:* the number and its word ("portions", "pieces") go into the storage step of `d-5` and `d-6`
- `d-11` Vitamins and minerals on their own page with the share of kcal that has data, no targets (agreed 2026-12-23 as a second step). Decided 2026-12-24 (`research/repos/food-databases.md`): European values first, from the Danish, Dutch (NEVO) and German (BLS) databases, in that order; which of the three stay is decided later; USDA only for starter foods without a European match, never for selenium, enriched foods in the version without additions. Ten nutrients on top, the rest behind "show all"; no iodine for now. Foods can be linked by hand to a similar one (decided 2026-12-23, `research/repos/food-data.md`)
- `d-12` "Nothing eaten" as an optional mark, small and out of the way (Kuba, 2026-12-23)
- `d-13` Later: move, copy or delete several entries, or change their time, each with *Undo* (*L*); duplicate a food; split a logged recipe into its foods and save a meal as a recipe; enter kcal and get the amount; ingredients text on own foods; own dishes grouped by restaurant; salt from sodium for 14 imported foods
- `d-14` For the local-model spike (D35): text of up to 500 characters, result reviewed first; a photographed label only on Kuba's own machine, confirmed by hand
- `d-15` (Kuba, 2026-12-25) Foods of the German BLS in the food search, with translated names. BLS brings English names of its own; Czech ones would be ours. Own foods stay first; the errata are handled before the import; CC BY 4.0 asks us to name the source and our changes. Needs its own plan and a line in spec D32. *L:* BLS foods show only when searched, below the own foods, not in the library list; the search folds ß, æ, ø and ł
- `d-16` (Kuba, 2026-12-25) EFSA reference values next to the vitamins and minerals, as a step after `d-11`, whose first version has none. The values go into the evidence register first
- `d-17` *L* The last such meal as one row on the add screen: "Breakfast yesterday · 4 foods · 520 kcal · Add". Uses the copy that exists
- `d-18` *L* The amount field takes "450-120", a jar weighed before and after
- `d-19` *L* The barcode lookup reads the values "as sold". Today most products that also have values "as prepared" come back empty (six of seven tested 2026-12-25). If only prepared values exist, the app says so
- `d-20` *L* One serving from Open Food Facts as a chip, next to the whole package. **Rule (Kuba, 2026-12-26):** after a scan the app offers "1 balení" and "1 porce = 30 g", and Kuba can rename the portion ("rohlík", "plátek") before saving. A serving of 100 g or ml is left out, because it is often only a placeholder, and so is one equal to the package. The food's category does not decide anything. The last portion used comes first the next time, as today. *Tested 2026-12-26 on the 100 most scanned products sold in Czechia:* 98 have a serving, 61 after the two rules; the names come in many languages ("vasetto", "Bol"), so only the grams are used
- `d-21` *L* The search forgives one wrong letter, only when nothing else is found; with `d-15`
- `d-22` *L* Time since the last food, worked out from the entries that have a time. No timer, goal, streak or health claim
- `d-23` *R* The source link of a recipe as its own field, in the storage step of `d-5` and `d-6`. Until then the link and "for 4" fit in the recipe's note
- `d-24` *R* `d-6` for recipe ingredients too: serving name, size of one, and weighed, serving or guess, in the same storage step. The recipe editor gets the serving chips. Old ingredients stay "not known"
- `d-25` *R* An own set of simple icons for foods, as in MacroFactor (whose icons may not be used). First step: look for a set with a free licence, or draw one. The icon's name is one optional field, in the same storage step
- `d-26` (wanted by Kuba, 2026-12-25) Read a nutrition label from a photo, as MacroFactor does. *Proposed:* first a field for text that the iPhone read from the label (Live Text, which lists Czech), sorted into the nutrient fields by our own code and checked by hand before saving; no new dependency, and the photo never reaches the app. If that is too clumsy, text recognition inside the app (a new dependency, rule 10) or the model of `d-14`. *First test, 2026-12-25 (Pilos Camembert, Czech and Slovak, dim light, iPhone 14 Pro):* all nine numbers came out right and in the order of the label. What the reader has to take: the number on the line after its name, empty lines, names in two languages, a name split over two lines, lost diacritics ("Bilkoviny"), wrong letters ("z tono cukry")
- `d-27` (Kuba, 2026-12-26) **A quarter, a half and three quarters of a portion.** After a tap on "1 balení = 120 g": ¼ · ½ · ¾ · 1, and − / + for more. Saved as `serving`, so `estimated` at most. Changes M3d Q37 (whole servings only). No storage change: the entry keeps its grams, and the count is worked out from them. Whole counts are tried first, so an own serving "1/2 balení" still shows as one. Built with the new *Amount* screen, before `d-6`
- `d-28` *Proposed 2026-12-26:* the NutriDatabáze preview names the food and column of a value it could not read. Today it only counts them
- `d-29` *Proposed 2026-12-27* (`plans/2026-12-27-enough.md` §3): **"Is my food enough?"** Per nutrient the average of 28 days from complete days, as a band next to the EFSA reference: *food covers it*, *not certain*, *probably too little*, *not enough data*, *food cannot answer* (vitamin D). A fact, no advice to take a supplement (D16). Brings `d-16` into the first version of `d-11` **[decision 65]**
- `d-30` *Proposed 2026-12-27:* foods that close a gap: the foods of the own library with the most of one nutrient per usual portion
- `d-31` *Proposed 2026-12-27:* the same food from several sources is one row in the search; the others are behind *Other sources*. Values are never mixed **[decision 68]**
- `d-32` *Proposed 2026-12-27:* a food group per food (fish, fruit, vegetables, legumes, whole grain), so that servings a week can be counted (`x-16`). Storage change, so with `d-5` and `d-6`
- `b-59` (Kuba, 2026-12-25, from his books) Household measures next to grams, `estimated`; "raw", "dry" or "cooked" in a food's name. **Spoons and cups (Kuba, 2026-12-26):** the food editor offers "lžička", "lžíce", "hrnek" and "odměrka" with empty grams. Kuba weighs one level spoon once, and it stays with that food as a normal serving, so an entry is `estimated`. No general table, because a spoon of flour, cocoa and protein powder weigh differently. No storage change; built with the new *Amount* screen
