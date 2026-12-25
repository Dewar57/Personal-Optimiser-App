# Review 2: FoodYou and BLS 4.0

Date: 2026-12-23. Plan: `docs/plans/2026-12-23-repo-search.md`, *Review
sessions*, session 2. Questions B1–B3. OpenNutrition is included because B2
asks about it. Research only: no app code, no register entry, and no BLS data
in our repository.

| Project | Version read | Licence | What we may take |
| --- | --- | --- | --- |
| [FoodYou 3](https://github.com/maksimowiczm/FoodYou) | `00637df`, 2026-06-27 (3.4.9) | [GPL-3.0][y3-lic] | Ideas only |
| FoodYou 4, a rewrite | `eda7f1e`, 2026-11-01 (4.0.0-alpha.2) | GPL-3.0 | Ideas only |
| [BLS 4.0][bls-dl], Germany | Data of December 2025, handbook of January 2026, errata of August 2026 | **[CC BY 4.0][cc]**, stated on the download page and in the handbook §9.3 | The data, with the source named |
| [OpenNutrition][on-dl] | 2025.1, March 2025 | ODbL (share-alike), credit on every screen | No values; its references led to the two below (B2) |
| [Danish database][dk] (FCDB, before: Frida) | 6.1, May 2026; single foods only | **[CC BY 4.0][dk-data]** | The data, with the source named |
| [AUSNUT 2023][aus], Australia | The nutrient file, attached by Kuba | [CC BY 4.0][aus-cc] for the website; third-party parts excluded | A cross-check at most |

**Corrected 2026-12-24** after Kuba checked OpenNutrition's website: its everyday
foods do name their references. B2 was rewritten, and *Two more databases* is new.

FoodYou stopped open development in March 2026 and only publishes the code of
releases ([decision 4][y3-d4]). Version 3 gets fixes only
([decision 5][y3-d5]). So both versions were read.

**How sure this is.**

- **Read in the code:** everything about FoodYou, unless marked *(docs)*. No
  code was run.
- **Counted in the data:** the numbers about BLS, USDA and OpenNutrition. The
  files were downloaded to a temporary folder and counted there.
- **AUSNUT** was counted in the file. **The Danish database** was read on its
  website, four foods only; the full file could not be downloaded here.
- *Not checked* at the end lists the gaps.

## Summary

1. **BLS 4.0 can be used, also in our public app.** The licence is confirmed:
   CC BY 4.0. We must name the Max Rubner-Institut, link the licence and say
   what we changed.
2. **BLS must not be imported as it is.** Its own errata list wrong values, and
   I found totals that were added up although parts are missing. Version 4.1
   will fix the errata; no date is given.
3. **USDA is almost complete for our starter foods, but ten of them are
   American enriched products.** White rice, flour, semolina and pasta there have
   vitamins and iron added. Our calories and macros are fine. Vitamins from
   these ten would be wrong for Czech food.
4. **Our recipe rule is too strict for vitamins.** One ingredient with an
   unknown value makes the whole recipe unknown. FoodYou keeps the known part
   and marks it as incomplete. For `d-5` and `d-11` that is better.
5. **OpenNutrition: use its references, not its numbers.** 64 % of its everyday
   foods name the databases behind them, and those can be looked up directly.
   But the numbers shown are a model's mix of these sources, and gaps are filled.
6. **Nobody here links a branded product to a generic food** (B3). If we build
   it, it is our own design. The closest models are BLS and Open Food Facts.
7. **The Danish database may suit `d-11` as well as BLS, or better.** CC BY 4.0, a
   reference for every single value, and it has iodine and selenium.
8. **Selenium must not come from USDA for cereals.** American flour has eight times
   the selenium of Danish flour.

### The three ideas that would help most

| # | Idea | Why it helps |
| --- | --- | --- |
| 1 | **"At least" totals**, with the known part kept in recipes too, and the share of the day's kcal that has data | Without it, `d-5` and `d-11` would mostly say "not known", because one food with a gap is enough to lose a whole recipe |
| 2 | **Compute vitamins and minerals when the page is opened**, and store none of them in the entries | Smaller than the current plan, works for past days at once, and a corrected database corrects the page |
| 3 | **Link a food to a generic one** for vitamins and minerals only, chosen by hand and clearly marked | Czech labels and NutriDatabáze exports have no vitamins. This is the only honest way to cover them |

### Where our current plan is wrong or too complicated

| Where | Problem | Proposed change |
| --- | --- | --- |
| `d-11`, "more nutrients from USDA" | Wrong for the ten enriched foods, and USDA's SR Legacy has no iodine at all | Take USDA for the other starter foods; link the ten to a European food, or leave them unknown |
| `d-11`, "first check how complete the USDA data is" | Done here: 93 to 100 % for most (B1) | Remove the open check |
| `d-5`, "older entries stay not known" | Too pessimistic. An entry keeps its food, amount and the food's revision. If the food was not edited since, the missing values can be calculated exactly | Fill those entries in the data step; the rest stays unknown |
| Recipe rule Q26 (`recipeNutrients`) | One gap turns the whole value to `null`, "however small the ingredient" | Keep the known part next to it. Macros can stay as they are |
| `repo-search.md`, BLS as best source for `d-11` | Not as a direct import, and the Danish database was never compared | See *How to use BLS* and *Two more databases* |
| This review, first version: "selenium stays USDA only" | Wrong for flour, pasta and bread | Take it from a European database, or leave it unknown |

### Decided by Kuba, 2026-12-23

The food follow-ups are planned with these in step 8 of the search plan.

| Decision | Goes into |
| --- | --- |
| Vitamins and minerals start with USDA, without the ten enriched foods. BLS follows as a second step, ideally version 4.1 | `d-11` |
| A food may be linked to a similar BLS food, for vitamins and minerals only, picked by hand; `assumed` for branded products | `d-11`, second step |
| Old entries get sugars, saturated fat and salt when the food was not edited since; the others stay unknown | `d-5` |
| Recipes show the known part as "at least" for sugars, saturated fat, salt and vitamins and minerals. Protein, fat, carbohydrate and fibre keep rule Q26 | `d-5`, `d-11` |

**Changed by Kuba, 2026-12-24** (session 2b is done; its results and corrections are in
`food-databases.md`):

- **Before `d-11`, compare the national and other free food databases,** because
  the Czech one lacks detail. This is session 2b of the search plan. It replaces
  the order "USDA, then BLS" above; BLS is one candidate among several, and links
  may point to whichever database wins.
- **Open: should USDA be left out for vitamins and minerals?** Kuba asked this,
  because American food rules differ from European ones. What is known so far:
  - Only the ten enriched foods have added folic acid. For the other 339
    starter foods from SR Legacy, USDA lists no added folic acid, vitamin E or B12
    (checked by value, not by name). The three from Foundation were not checked.
  - Rules on enrichment change flour, rice and pasta. They do not change what a
    carrot or an egg contains; soil, feed and variety do, as selenium shows.
  - So the proposal is: European values first, USDA only for plain foods that no
    European database has, and never for selenium in cereals. Session 2b
    measures how far USDA is from Europe for plain foods, then Kuba decides.
- Our calories and macros from USDA are a separate matter and stay as they are.

## FoodYou

A food diary for Android with foods from Open Food Facts, USDA and the Swiss
food composition database, own products and recipes. Version 4 adds profiles and
a meal plan.

### What it does well, and why it works

- **A value knows if it is complete.** A nutrient is either *complete* or
  *incomplete*, and an incomplete one can still hold the part that is known.
  Adding anything to an incomplete value gives an incomplete value
  ([type][y3-nv]). It works because the rule sits in one place, so no screen can
  forget it.
- **The same rule covers foods, recipes, meals and days.** A recipe with a gap
  shows the known part with a star, not "unknown" ([recipe][y3-recipe],
  [version 4][y4-comp]).
- **One internal unit.** All nutrients are grams inside the app. Milligrams and
  micrograms exist only in the database and on the screen
  ([storage][y3-units]).
- **The diary has its own copy of the food** ([diary product][y3-diary]).
- **Deleting a food asks what to do with the diary:** delete the entries, or
  keep them without the link ([version 4][y4-sync]).
- **Version 4 reads the Swiss file with a small checked tool.** The original file
  stays unchanged in the repository, and the build stops on a broken row
  ([tool][y4-swiss]). Our USDA script works in a similar way.

### What it does badly, or against our rules

- **Unknown became zero in version 3** (rule 3). In the Swiss file "n.d." means
  that there is no value. In 13 nutrients I compared, 446 of 447 such cells are
  0 in version 3's file ([data][y3-swiss]). Selenium is the worst: 332 foods
  with a false zero. Version 4 reads them as unknown ([reader][y4-swiss]). The
  "complete" mark cannot help if the data is wrong before it.
- **"Less than" became "equal".** "<0.5" is read as 0.5, in both versions.
  Traces become 0. Neither is marked.
- **The list of incomplete foods is not useful.** A food is listed when *any* of
  43 values is missing ([check][y3-facts], [screen][y3-goals]). The USDA import
  never fills omega-3, iodine or chromium ([mapper][y3-usda]), so every USDA food
  is always listed, also when you look at magnesium. **Our `d-7` must list the
  gaps for the one nutrient you tapped.**
- **Vitamin D from USDA gets lost.** The app asks for nutrient number 324. In
  USDA's own table that is vitamin D in IU; micrograms are number 328. IU is not
  a known unit in the converter, so the value ends up unknown, in both versions
  ([ids][y3-ids], [version 4][y4-ids]). It is not wrong, but the user never
  learns why.
- **Ingredients without a weight disappear.** In version 3 they are left out of
  the recipe, and the result still counts as complete ([recipe][y3-recipe]). In
  version 4 a millilitre counts as a gram ([quantity][y4-qty]). Ours stops and
  names the food in both cases.
- **Calculated energy is not marked.** If USDA has no kcal, version 3 calculates
  them with 4/4/9 and shows them like any other value ([mapper][y3-usda]).
- **Version 4 changes the past.** When a product is edited, or Open Food Facts
  sends new values, all old diary entries follow ([own][y4-sync],
  [Open Food Facts][y4-offsync]). Our entries stay as logged, and "update past
  entries" is a choice.
- **It throws away where a value comes from.** The Swiss file says for each value
  how it was found. Both versions drop that ([reader][y4-csv]).
- **Goals without sources.** Fixed default goals for all nutrients, and red when
  you pass one ([goals][y3-goal]). Rules 6 and 7 speak against it.
- **No alcohol** in the nutrient model of either version.

### Data model

| What | How it is stored | File |
| --- | --- | --- |
| Food | 43 nutrients, each may be empty; per 100 g or 100 ml; name, brand, barcode, one serving, one package, source | [`ProductEntity.kt`][y3-prod] |
| Units | mg and µg columns with the unit in the name (`vitaminDMicro`); grams in the app | [`NutritionFacts.kt`][y3-units] |
| Recipe | Whole number of servings, ingredients, no cooked weight | [`Recipe.kt`][y3-recipe] |
| Diary | Own copy of the food | [`DiaryProductEntity.kt`][y3-diary] |
| Diary in 4 | A copy that also contains all ingredients of a recipe, each with its own link | [`FoodSnapshot.kt`][y4-snap] |

Ours differs in three ways: several named servings per food, a cooked weight, and
a quality and source on every food and entry. We should keep all three.

### Formulas and constants (leads only)

| What | Value | File | For us |
| --- | --- | --- | --- |
| Energy from macros | 4, 4, 9 kcal per g | [`NutrientsHelper.kt`][y3-helper] | Ours also counts fibre and alcohol, and only checks for typos |
| kcal to kJ | 4.184 | same | Same as ours |
| Default goals | For example magnesium 420 mg, vitamin C 45 mg, salt 5 g | [`DailyGoal.kt`][y3-goal] | Skip: no source given, and we planned no targets |

## BLS 4.0

The German national food composition database, by the Max Rubner-Institut (MRI).

- **Download:** [blsdb.de/download][bls-dl], one zip of 14 MB with an Excel file,
  a list of components and the handbook. DOI 10.25826/Data20251217-134202-0.
- **Checksum of the zip read:** sha256 `12b7a6ba62807ec9…`
- **Credit to show:** "Max Rubner-Institut (2025): Bundeslebensmittelschlüssel
  (BLS), Version 4.0", with the DOI, the licence and a note on changes.
- The site's legal notice from 2009 reserves all rights for the *web pages and
  documents*. The CC BY sentence is about the *data*. So we use the data and
  copy no text.

### What it does well, and why it works

- **Every value has its origin.** Three columns per nutrient: value, origin,
  reference. There are 13 kinds of origin ([handbook][bls-doc], §4). That is our
  rule 3, done by a national institute.
- **"No value", "trace" and "zero" are different things** (§4.3 and §4.4). The
  handbook says plainly that a missing value must not be read as zero. A zero also
  says why: "logical zero" means the nutrient cannot be in this food.
- **Borrowed values are marked.** "Taken over from a similar food" is its own
  origin. This is the best model for B3.
- **It publishes its mistakes** ([errata][bls-err]), with the codes affected.
- **Foods close to ours:** quark, kefir, sauerkraut, buckwheat, poppy seed,
  goulash, and about 20 kinds of dumpling, some of them called Bohemian.

### What is in it (counted)

7,140 foods × 138 nutrients = 985,320 cells.

| Origin | Share of all cells | What it means for us |
| --- | --- | --- |
| Calculated from a recipe | 59 % | Most BLS foods are dishes or prepared foods, not lab samples |
| Calculated with a formula | 14 % | Energy, sums, equivalents |
| No value | 11 % | |
| Pattern from a similar food (amino acids, fats) | 2.8 % | A guess with a method |
| Other databases, including USDA | 2.6 % | |
| **Lab analysis by MRI** | **2.4 %** | |
| Rescaled, taken over, logical zero, literature, averaged, trace, label | 7 % together | |

So "BLS is lab data" is not true for most cells. For the 1,631 foods whose
protein is not calculated from a recipe, about 20 % of the mineral values are own
lab analyses. Quality `estimated` is right, as for USDA.

### What is wrong with it

**Known mistakes** ([errata][bls-err], August 2026). The download still contains
the old values; I checked the milk, almond, anchovy, zinc and energy cases.

| Mistake | Size |
| --- | --- |
| Energy counts some sugars twice | 411 foods, on average 1.2 % too high, at most 23 % |
| Vitamin A in skimmed milk | More than 100 times too high, also in 6 recipes |
| Iodine in low-fat milk | Less than a third of the corrected value in fresh milk, also in 19 recipes |
| Calcium in almonds | A third of the corrected value, also in 132 recipes |
| Phenylalanine 0 although the food has protein | 118 foods |
| Zinc cell left empty | 59 foods |
| Fat in raw anchovy | Two to six times too high, also in 16 others |

The energy mistake is easy to undo: calculate the energy again with the
handbook's own formula. With the extra sugar term added, that formula matches the
file within 2 kcal for all but two foods, so this really is the cause.

**Not in the errata, found while counting: gaps in a part count as 0 in the
total.** For vitamins A and D the handbook (§5.1) says that a total is only
calculated when its parts are complete. The file does not follow this. For salt,
sugars and omega-3 it promises nothing, and does the same:

- 26 foods have salt 0 while sodium has *no value*, for example raw nettles.
- Totals exist although one of their parts has no value: omega-3 in 2,103 foods,
  vitamin A in 1,978, sugars in 787, vitamin D in 749. For 10 foods the sugar
  total is 0 and no part is known at all.
- In all of the vitamin D and omega-3 cases, and in most of the others, the total
  is exactly the sum of the known parts, and is marked "calculated by formula".

In many of these the missing part may really be close to zero. But the file does
not say so, and a total of 0 made only of gaps is a false zero.

**What it does not have:** caffeine, selenium, trans fats, added sugars,
densities (drinks are per 100 g), servings, and Czech names (only German and
English).

### Formulas (handbook §5)

| What | Formula | For us |
| --- | --- | --- |
| Energy, kcal | protein × 4 + fat × 9 + (carbohydrate − polyols) × 4 + fibre × 2 + alcohol × 7 + organic acids × 3 + polyols × 2.4 | The EU label factors. Ours leaves out acids and polyols, which is fine for a typo check |
| Vitamin A (RAE) | retinol + beta-carotene / 12 + other carotenoids / 24 | Compare only RAE with RAE |
| Folate equivalent | folate + 1.7 × folic acid | Same idea as USDA's DFE |
| Niacin equivalent | niacin + tryptophan / 60 | USDA lists plain niacin: do not mix |
| Salt | sodium × 2.5 | |

**Unit traps.** BLS gives vitamin B6, copper and manganese in µg, USDA in mg.
BLS vitamin K is K1 + K2, USDA's is K1 only. Fibre is measured with a newer
method in part of BLS, so it can be higher there.

### How to use BLS

1. **As a reference list, not as foods in the library.** 7,140 German names in
   the food search would bury Kuba's own foods.
2. **Prepared once by a script in `tools/`,** as for USDA: about 30 nutrients,
   0.6 MB compressed, loaded only when needed. Without the calculated dishes it
   is 0.12 MB.
3. **Three cleaning rules:** apply the errata; calculate the energy again; treat
   a total with a gap in its parts as "at least" (idea 1), and as "not known" if
   no part is known.
4. **Keep the origin** of each value in a short code, so a page can say
   "calculated from a recipe".
5. **Prefer to wait for 4.1.** It should repair the errata at the source. The
   incomplete totals need rule 3 above in any case.

## Two more databases: Denmark and Australia

Found through OpenNutrition's references (Kuba, 2026-12-24). No data from them is
in our repository.

### Danish database (FCDB 6.1, May 2026)

By the National Food Institute of DTU. The old name is Frida. Read on the
[website][dk]: peanut butter, polished rice, wheat flour, boiled pasta.

- **Every value has its own reference.** In the four foods, all 105 to 171 values
  have one, and it can be opened: a lab report, a book, "calculated from a
  recipe", or the similar food it was taken from.
- **A nutrient without a value is simply not listed.** Biotin is missing for
  peanut butter, for example. That fits rule 3.
- **It has iodine, biotin and selenium.** USDA lacks the first two, BLS the third.
- **Its flour, rice and pasta show no enrichment** (table below).
- English names, and some portion weights.

**Weak points:** some values are old. For peanut butter most minerals come from a
British book of 1978, and iodine from an article of 1982. For wheat flour most of
the values I looked at come from DTU's own report of 2019. The website says that
data is partly borrowed from other countries. So the age of a value should be shown or checked.

**The file:** Excel, 12 MB, with a table that has one row per value and its
source ([data page][dk-data]). The documents next to it are not CC BY, so we use
the data and copy no text.

### AUSNUT 2023 (Food Standards Australia New Zealand)

Made for the Australian nutrition survey. Counted in the file: 3,741 foods × 58
nutrients.

| How most values of a food were found | Share of the foods |
| --- | --- |
| Calculated from a recipe | 53 % |
| Analysed | 28 % |
| From the label | 10 % |
| Borrowed, imputed or estimated | 8 % |

- **Good:** it has iodine and selenium, and plain flour, rice and pasta are there
  without added vitamins.
- **Weak for us:** the origin is given per food, not per value. **No cell is
  empty,** so a guess cannot be told from a measurement in this file. 470 foods
  contain added folic acid, mostly breads, breakfast cereals and dishes made
  with bread.
- Its sister [AFCD][afcd] (1,588 foods) says its data is mainly lab analysis. If we
  ever want Australian data, that is the better one.

### The same foods in three countries

Per 100 g, dry or raw. USDA is the enriched version from our starter set.

| Food | Nutrient | USDA | Denmark | Australia |
| --- | --- | --- | --- | --- |
| White flour | Folate (equivalent, for USDA and Australia) | 291 µg | 31 µg | 11 µg |
| | Iron | 4.6 mg | 1.2 mg | 1.2 mg |
| | **Selenium** | **34 µg** | **4 µg** | **12 µg** |
| White rice | Folate (as above) | 387 µg | 31 µg | 20 µg |
| | Iron | 4.3 mg | 1.2 mg | 0.2 mg |
| | Selenium | 15 µg | 6 µg | 14 µg |

Folate and iron confirm the enrichment problem. **Selenium is not added to flour,**
so this is a different problem: it depends on the country, and leaving out the
enriched foods does not solve it. Iodine differs too: 1.4 µg in Danish and 7.5 µg
in Australian flour.

### What this changes

BLS and the Danish database should be compared on Kuba's usual foods. Kuba widened
this on 2026-12-24 to other national databases (*Decided by Kuba* above).

| | BLS 4.0 | Denmark 6.1 |
| --- | --- | --- |
| Foods | 7,140, many of them dishes | Not counted |
| Origin | A kind per value, plus a reference | A reference per value |
| Known problems | Errata, incomplete totals | Old values |
| Selenium | No | Yes |
| Names | German, English | Danish, English |
| Close to Czech food | Yes: quark, dumplings, goulash | Less |

## Answers

### B1 Micronutrients: units, "not known", incomplete totals

| | FoodYou | BLS 4.0 | Ours today |
| --- | --- | --- | --- |
| Unit | Grams inside, mg and µg stored | Unit in the column name | Unit in the field name (`caffeineMg`) |
| Not known | Empty | "-" | `null` or absent |
| Trace, below detection | 0, or the limit itself | "TR", "<LOD", "<LOQ" | No such state |
| Zero | 0 | 0, with the reason | 0 is a stated zero |
| Origin | Per food | **Per value** | Per food |
| Recipe with a gap | **Known part, marked** | Total anyway (see above) | Whole value `null` |
| Day with a gap | Known part with a star | — | "≥ 45 g", and "not known for 2 of 9 entries" |
| How big the gap is | Not shown | — | Number of entries, not kcal |

Read in our code: `src/engines/nutrition/foodMath.ts` (`recipeNutrients`,
`dayTotals`, `scaleNutrients`), `src/storage/schema/food.ts`,
`src/components/food/FoodTotals.tsx`.

**Where ours is better:** "≥" says in which direction the total is wrong; a star
does not. We also name the number of entries.

**Where ours is not enough:**

- **Entries have no sugars, saturated fat or salt.** `scaleNutrients` does not
  copy them, although foods have them. That is `d-5`.
- **Recipes lose the known part** (Q26).
- **An entry can only say "known" or "not known".** A recipe that knows 80 % of
  its salt has no way to say so in the entry.

**How complete is USDA?** Counted in SR Legacy, for the 349 of our 352 starter
foods that come from it:

| Nutrient | Our starter foods | Note |
| --- | --- | --- |
| Potassium, sodium, calcium, magnesium, phosphorus, iron, zinc, copper, B1, B2, B3 | 100 % | |
| Vitamins A, B6, B12, C, folate, selenium | 99 % | |
| Vitamins D, E, K, B5, omega-3 EPA and DHA | 93 to 95 % | |
| Trans fats | 65 % | |
| **Iodine, biotin** | **0 %** | BLS has 87 % and 93 % of its foods |

USDA is not all lab data either: a third of the values of our starter foods are
marked "analytical", and 12 % are zeros that USDA assumed.

**The ten enriched foods.** In the USDA names: white rice raw and cooked,
parboiled rice raw and cooked, white flour, semolina, egg noodles dry and cooked,
pasta dry and cooked (`src/data/fdc-starter.json`, `nameEn` contains
"enriched"). Their folate is 20 to 34 times that of the matching German foods, for
the rice and the pasta I compared. Rice and pasta are eaten often, so this would
distort every day.

**Proposal for `d-5`** (sugars, saturated fat, salt), with a storage change:

- Entries get the three values, and next to each one whether it is only a part.
- The data step fills old entries when `foodRevision` equals the food's current
  revision and the calculated kcal equal the stored ones. The second check
  protects against two devices that made different changes. All others stay
  unknown.
- 329 to 351 of the 352 starter foods have these values.

**Proposal for `d-11`** (vitamins and minerals):

- **Store nothing in the entries.** The page takes the logged foods and amounts,
  looks up the reference values and adds them. Recipes are resolved into their
  ingredients.
- It says "calculated with today's library and BLS 4.0". Logged entries are not
  touched, so rule Q49 holds.
- Price of this: if a recipe is changed later, the page changes for past days
  too. For a page without targets that is acceptable.
- **Losses in cooking are not counted.** Our recipes only model the change in
  weight. Vitamin C, folate and B1 in cooked dishes would come out too high, and
  the page must say so. BLS counts losses in its own dishes.
- **Show the share of kcal that has data,** for each nutrient. Below some share
  the total means little; the limit would be a convention.
- **Traces and "below detection"** count as 0 and as covered. This also needs a
  line under the conventions in the register.

### B2 OpenNutrition

| Question | Answer |
| --- | --- |
| Licence | ODbL, share-alike. Credit on every screen that shows a value; one place in the app is not enough ([download][on-dl]) |
| Size | 326,759 foods: 313,442 packaged (all with a barcode), 5,299 everyday, 4,182 from restaurants, 3,836 prepared. 63 MB zipped |
| Lab data or a model? | **A language model wrote the final values,** using USDA, the Danish, Australian and Canadian databases and web pages as input, and filled the gaps "by reasoning" ([about][on-about]) |
| Origin | **Per food, not per value.** 3,389 of the 5,299 everyday foods (64 %) name their references, with the food's number in each database. Packaged, prepared and restaurant foods name none in the download |
| Micronutrients | 5,279 of the 5,299 everyday foods have all 90 nutrients filled. Real databases do not look like that. The first food, chicken breast, has iodine, biotin and chromium at exactly 0 |
| Packaged foods | 14 values in the middle; about 4 % have magnesium |
| What it adds for us | Its references, as a table of matching foods between USDA, Canada, Denmark and Australia. Its numbers add nothing we can trust more than the originals. No barcode starts with the Czech 859 |

**Correction.** The first version of this review said that 99 % of the foods name
no source. That is true for the whole file, but misleading: the 99 % are almost
all packaged foods. The everyday foods, the part that matters, mostly have
references. Kuba found this with [peanut butter][on-pb].

**Can we use its numbers, then?** I compared them with the references they name.

*Peanut butter, per 100 g.* The numbers match none of the sources exactly:

| | OpenNutrition | USDA | Denmark | Australia |
| --- | --- | --- | --- | --- |
| Magnesium, mg | 176.5 | 168 | 180 | 190 |
| Selenium, µg | 7.2 | 4.1 | 6.9 | 13.8 |
| Iodine, µg | 5.3 | not given | 0.5 | 10 |

The fourth reference, the Canadian database, was not looked up. A mix can be
reasonable, but the page does not say that it is one, or how it was made. For
iodine the sources differ by a factor of 20, and the page shows one number.

*The 269 everyday foods with USDA SR Legacy as their only reference.* Here every
number should equal USDA's:

- In 161 foods (60 %) all compared values (up to 16) are within 5 % of
  USDA.
- In 89 foods (33 %) four or more values are further off. "Turkey luncheon meat"
  has 22 g protein, its reference has 13.5 g.
- Where USDA has no value, a number appears anyway: magnesium in 22 foods,
  selenium in 24.

*Iodine.* 413 foods name only USDA SR Legacy, which has no iodine. 323 of
them show 0, and 90 show a number.

This fits what its About page says: a model reconciles the sources, fills gaps by
reasoning and writes the final value.

**Verdict: use the references, not the numbers.** They are a good way to find the
right food in the original databases, and the values then come from there. If we
copy its matching table into our app, the ODbL applies to that part; looking
things up by hand is free of this.

**Compared with USDA and NutriDatabáze,** BLS adds iodine, biotin, European
versions of rice, flour and pasta, prepared Central European dishes, and the
origin per value. It does not replace NutriDatabáze, which has Czech names and
Czech products, but no vitamins in its export (23 columns, M3d plan §5).

### B3 Branded product linked to a generic food

**FoodYou: not found,** in either version. A branded food shows what its label
has, and the rest is unknown.

Three neighbours do something similar:

| Who | How | Marked? |
| --- | --- | --- |
| BLS 4.0 | Takes single values from a similar food | **Yes, per value** |
| Open Food Facts | Sorts products into categories with a code of the French database CIQUAL. It also estimates nutrients from the ingredients list, in a separate block `nutriments_estimated`. Seen in one [API answer][off-api] | Yes, kept apart from the label |
| OpenNutrition | A model mixes the references and fills the gaps | Per food, not per value |

Our adapter does not ask for Open Food Facts' estimated block, and should not:
it is a guess from a guessed recipe.

**For us, if Kuba wants it:**

- A food gets one optional link, "vitamins and minerals from: …", with the
  database, its version and the code. Kuba picks it; the app may suggest, never
  decide.
- **Nothing is copied into the food.** Its own values stay as they are, and
  missing ones stay `null`. That keeps rule 3.
- The label's own values always win.
- **Quality:** at most `assumed` for a branded product, because it is a different
  food. `estimated` for a plain food such as raw carrots. The question said
  `estimated` at best; I would be stricter for products. A convention for the
  register.
- Sanity check when linking: show kcal, protein, fat and carbohydrate of both
  next to each other. If they differ a lot, the link is wrong.
- The page says how much of a total comes from links: "magnesium ≥ 310 mg, 85 %
  of kcal covered, 40 % of it through similar foods".
- The ten enriched starter foods get such a link by default.

## Ideas

*Study* means: needs a primary study or the label "convention" before use
(step 7). Pure data and interface ideas do not.

| # | Idea | Verdict | Reason | Milestone | Study | Source |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Keep the known part of an incomplete value, in recipes too | **Adapt** | We show "≥", which is clearer than a star | Food follow-ups, `d-5` | No | [type][y3-nv] |
| 2 | Vitamins calculated on opening, not stored in entries | Our own, from this review | Less storage and sync; past days work at once | `d-11` | No | — |
| 3 | Share of kcal with data, per nutrient | Already planned | Confirmed: a star alone does not say how big the gap is | `d-11` | Convention for a limit | [screen][y3-goals] |
| 4 | Fill sugars, saturated fat and salt in old entries when the food is unchanged | Our own, from this review | Exact, not guessed | `d-5` | No | — |
| 5 | List the gaps for one nutrient only | **Adapt** | FoodYou's list is always full | `d-7` | No | [check][y3-facts] |
| 6 | USDA vitamins for the starter foods | **Adapt** | 93 to 100 % complete; without the ten enriched foods | `d-11`, first step | No | [USDA][usda] |
| 7 | A European reference list: BLS, the Danish database, or both | **Adapt** | Both licences are fine. BLS needs cleaning; the Danish one has some old values | `d-11`, second step | No | [BLS][bls-dl], [Denmark][dk-data] |
| 8 | Link to a generic food | **Adapt** from BLS's "taken over" | Only way to cover Czech labels | `d-11`, second step | Convention for the quality | [handbook][bls-doc] |
| 9 | Origin per value | **Adapt** | In the reference list only, as a short code. Our foods keep one source | `d-11`, second step | No | [handbook][bls-doc] |
| 10 | Trace and "below detection" as own states | **Adapt** | Kept in the reference list, counted as 0 | `d-11` | Convention | [handbook][bls-doc] |
| 11 | Check nutrient numbers together with their unit | **Adopt** as a habit | Would have caught FoodYou's vitamin D | `d-11`, script test | No | [ids][y3-ids] |
| 12 | "Delete entries or keep them" when a food is deleted | **Skip** | We archive foods in use | — | — | [version 4][y4-sync] |
| 13 | Entry keeps all ingredients of a recipe | Wait | Would make past vitamin pages exact, but entries grow a lot. Only if idea 2 disappoints | Later | No | [`FoodSnapshot.kt`][y4-snap] |
| 14 | Diary follows edited foods by itself | **Skip** | Changes the past silently | — | — | [version 4][y4-offsync] |
| 15 | Default goals for all nutrients | **Skip**; EFSA values back 2026-12-25 (Kuba, `d-16`) | No source; `d-11` has no targets. EFSA values would need step 7 | — | Yes | [goals][y3-goal] |
| 16 | Order and hide nutrients | Wait | Nice with 15 or more rows, not before | Later | No | [settings][y3-order] |
| 17 | Swiss database | Reserve | Has selenium and densities, but only 1,216 foods | — | No | [data][y4-swissdir] |
| 18 | BLS foods in the food search | **Skip**; back 2026-12-25 (Kuba, `d-15`) | German names bury the own foods. Wrong: BLS also has English names | — | — | — |
| 19 | OpenNutrition's numbers | **Skip** | A mix that cannot be traced, with filled gaps (B2) | — | — | [about][on-about] |
| 21 | OpenNutrition's references, to find the same food in the original databases | **Adapt** | Saves searching when foods are linked | `d-11`, second step | No | [example][on-pb] |
| 22 | AUSNUT | **Skip** | Recipes and filled cells; a cross-check at most | — | — | [AUSNUT][aus] |
| 20 | Nutrients estimated from an ingredients list | **Skip** | A guess that looks like data | — | — | [API answer][off-api] |

**Order I propose** (changed 2026-12-24): `d-5` with ideas 1 and 4 → `d-7` →
comparison of the databases (session 2b) → `d-11` with the chosen ones and links
(6, 7, 8).

**Nutrients for the first `d-11` page** (part of decision 44): magnesium,
potassium, calcium, iron, zinc, vitamin D, B12, folate, C, EPA + DHA. USDA has
about 95 % or more of each for our starter foods. Iodine and selenium wait for the
second step. Selenium for cereals must not come from USDA (see *The same foods in
three countries*).

## Not checked

- **User complaints in the issues.** GitHub's issue pages refuse this session
  (403).
- **How FoodYou feels in use.** Nothing was run. The vitamin D problem follows
  from the code and USDA's nutrient table; I did not call USDA's API.
- **Which foods Kuba really eats.** So I cannot say how much of a typical day
  would have vitamin data. That number decides whether `d-11` is worth it, and
  the first step would show it.
- **The BLS page at OpenAgrar** behind the DOI could not be opened. The licence
  comes from the BLS site and the handbook.
- **Whether BLS dishes are cooked like Czech ones.**
- **Whether Czech flour, rice or pasta is ever enriched.** I assume it is not
  usual; the package tells.
- **The three starter foods from USDA's Foundation list** are not in the counts.
- **The full Danish file.** Its server uses a port that this session cannot reach.
  So the number of foods, the gaps and the share of old values are not counted.
- **OpenNutrition against Canada and Denmark** in bulk. Its Australian references
  were compared with the 2023 file, but it may have used an older one, so the
  counts above use USDA only.
- **Why selenium differs so much** between countries. Only the numbers were
  compared, no study was read.
- **Whether MRI adds up incomplete parts on purpose.** Worth an email to MRI before we rely on
  the vitamin A and D totals.

<!-- Links: fixed commits -->

[y3-lic]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/LICENSE
[y3-d4]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/docs/development/decision-log/0004-close-source-development.md
[y3-d5]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/docs/development/decision-log/0005-deprecate-version-3.md
[y3-nv]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/common/domain/food/NutrientValue.kt
[y3-facts]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/common/domain/food/NutritionFacts.kt#L381
[y3-helper]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/common/domain/food/NutrientsHelper.kt
[y3-units]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/common/infrastructure/room/NutritionFacts.kt
[y3-recipe]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/food/domain/entity/Recipe.kt
[y3-prod]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/food/infrastructure/room/ProductEntity.kt
[y3-diary]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/fooddiary/infrastructure/room/DiaryProductEntity.kt
[y3-goal]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/goals/domain/entity/DailyGoal.kt
[y3-goals]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/app/ui/goals/master/GoalsViewModel.kt
[y3-order]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/app/ui/personalization/PersonalizeNutritionFactsScreen.kt
[y3-usda]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/food/infrastructure/usda/USDAMapper.kt
[y3-ids]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/food/infrastructure/usda/USDANutrientId.kt
[y3-swiss]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/app/src/commonMain/composeResources/files/swiss-food-composition-database/data.csv
[y4-comp]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/core/src/commonMain/kotlin/com/maksimowiczm/foodyou/common/domain/food/MeasuredFoodSnapshot.kt
[y4-snap]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/core/src/commonMain/kotlin/com/maksimowiczm/foodyou/common/domain/food/FoodSnapshot.kt
[y4-qty]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/core/src/commonMain/kotlin/com/maksimowiczm/foodyou/common/domain/food/Quantity.kt#L52
[y4-sync]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/core/src/commonMain/kotlin/com/maksimowiczm/foodyou/fooddiary/application/FoodDiaryProductSynchronizer.kt
[y4-offsync]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/core/src/commonMain/kotlin/com/maksimowiczm/foodyou/fooddiary/application/OpenFoodFactsFoodDiarySynchronizer.kt
[y4-ids]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/core/src/commonMain/kotlin/com/maksimowiczm/foodyou/fooddatacentral/infrastructure/network/model/Nutrient.kt
[y4-swiss]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/swiss-food-composition/compiler/src/main/kotlin/com/maksimowiczm/foodyou/swissfoodcomposition/compiler/EntityBuilder.kt
[y4-csv]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/swiss-food-composition/compiler/src/main/kotlin/com/maksimowiczm/foodyou/swissfoodcomposition/compiler/CsvReader.kt
[y4-swissdir]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/swiss-food-composition/README.md
[bls-dl]: https://blsdb.de/download
[bls-doc]: https://blsdb.de/assets/uploads/BLS_4_0_Dokumentation_DE.pdf
[bls-err]: https://blsdb.de/assets/uploads/Erratum_BLS_4_0_DE.pdf
[cc]: https://creativecommons.org/licenses/by/4.0/
[usda]: https://fdc.nal.usda.gov/download-datasets
[on-dl]: https://www.opennutrition.app/download
[on-about]: https://www.opennutrition.app/about
[on-pb]: https://www.opennutrition.app/search/peanut-butter-uhMGuoSb2jmW
[dk]: https://fcdb.fooddata.dk/search
[dk-data]: https://doi.org/10.11583/DTU.32312844
[aus]: https://www.foodstandards.gov.au/science-data/food-nutrient-databases/ausnut
[aus-cc]: https://www.foodstandards.gov.au/copyright
[afcd]: https://www.foodstandards.gov.au/science-data/food-nutrient-databases/afcd/data-files
[off-api]: https://world.openfoodfacts.org/api/v2/product/3017620422003?fields=nutriments_estimated,categories_properties
