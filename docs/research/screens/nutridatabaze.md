# NutriDatabáze export (digest part S13)

`exports/NutriDatabaze-v11.26-data-export.csv`, Czech food composition database (ÚZEI),
version 11.26, checked with a script on 2026-12-23. No food rows or values are copied here:
the terms forbid passing the file on (app repo, `docs/research/apps/nutrition-and-recipes.md`,
"NutriDatabáze terms").

## File

- Semicolon-separated, **Windows-1250** (not UTF-8), decimal point, `-` for "not given".
- One header row, 23 columns, 1,136 foods, every row the same width.
- Food codes: four characters, unique. A few names repeat (3 Czech, 7 English).

## Fields

- Identity: food code, Czech name, English name, Latin name (634 of 1,136).
- Factors: edible portion (below 1 for 261 foods), protein factor, fatty-acid factor.
- Per 100 g of edible part: energy (kJ, kcal); fat, saturated, mono-, polyunsaturated,
  trans; carbohydrate total and available; sugars; fibre; protein; ash; sodium; salt; water.
- **Not there:** alcohol, caffeine, vitamins, minerals other than sodium, food group,
  portion sizes, barcodes.

## Coverage and traps

| Check | Result |
| --- | --- |
| Energy, protein, fat, total carbohydrate, water | always filled |
| Available carbohydrate missing | 37 (3 of them have zero fibre) |
| Fibre missing | 35 |
| Sugars missing | 178 |
| Saturated fat missing / trans fat missing | 115 / 274 |
| Sodium missing / salt missing | 11 / 24 (14 rows have sodium but no salt) |
| Sugars above available carbohydrate by more than 1 g | 14 |
| Salt disagrees with sodium × 2.5 | 4 |
| Energy far from the macros | 13: 12 alcoholic drinks, 1 cut of meat |

Names are written general-first ("meat, beef, cut"): 245 start with the word for meat.
About 37 are model recipes. Our word-prefix search handles the inverted order.

## What the app already does

`adapters/food/nutriDatabaze.ts` reads code, both names, edible portion, kcal, protein, fat,
available carbohydrate (total only when available is missing and fibre is 0), fibre, sugars,
saturated fat and salt. It handles the encoding, reports every skipped or changed row, drops
sugars that contradict carbohydrate, stores `estimated` with the version, and shows the
required citation. The amount picker says to enter only the eaten part. Its column list
matches this file. The importer was not run here (no Node on this PC); the counts above
come from a separate script, which found nothing above the schema's limits in the columns
it checked.

## Ideas

| Idea | Verdict | Reason |
| --- | --- | --- |
| Give the 12 imported alcoholic drinks grams of alcohol | adapt | The file has no alcohol column, so a logged beer or wine counts as "alcohol unknown" once M3g sums alcohol. The gap between stated energy and the macros, divided by 7 kcal per g, gives strengths that are usual for each kind (the one spirit that states its strength matches within 0.2 % vol). It is a derived value: mark it as such, `estimated` at most, and apply it only to drinks, not to any food with a gap. |
| Fill missing salt from sodium (× 2.5) | adapt, low | The EU labelling definition of salt; affects 14 foods; must be reported as a changed value |
| Show a note that the 4 salt/sodium conflicts exist | skip | Salt has no target in the app |
| Import unsaturated and trans fat, ash, water, Latin name, factors | skip | Nothing in the app uses them |
| Use it for micronutrients | skip | Only sodium is there; another source is needed if ever wanted |
| Ship it with the app or use its rows in tests | never | Licence; tests use made-up rows |

The alcohol idea matters for M3g: its generic drinks (plan §4.2) carry grams, the imported
NutriDatabáze drinks will not, and both will turn up in a search for beer or wine.

## Files

- `NutriDatabaze-v11.26-data-export.csv`: whole file, by script.
