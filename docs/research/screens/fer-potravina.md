# FÉR Potravina (digest part S13)

19 screenshots, iPhone, all opened one by one at full size. Czech app that rates packaged
food by its composition: category browser, E-number list, barcode scan, allergen switches.
The Skenovat (scan) and Více (more) tabs were not captured, so the scan flow is unseen.

## Screens and flows

Bottom bar of five tabs: Potraviny, Éčka, Skenovat, Alergeny, Více. A banner ad sits above
the bar on every screen and hides list rows.

- **Potraviny (foods).** A flat alphabetical list of about 50 categories, search button.
  A category opens with sub-category tabs (first tab: all) and product rows: photo, name,
  badges, and a green score box with a percentage and points. The rows seen look ordered by
  score. The same beer appears twice, so duplicates are not merged.
- **Food detail.** One long page: photo carousel with the score, name, category link, badges,
  country of origin and of manufacture, short description, ingredients, allergens, score
  breakdown (short, expandable), nutrition per 100 g, maker, importer, date of last update,
  EAN. A "report a change" button is at the top and next to the ingredients.
- **Éčka (additives).** "All" and "dangerous" lists, then about 25 groups by function
  (colours, preservatives, emulsifiers and so on). A row has code, name, warning icons and a
  harm level with a thermometer. A help button opens the legend.
- **Alergeny.** The 14 EU allergen groups, each with an icon, name, what it covers and a
  switch. The food detail asks the user to set their allergies and says the allergen data
  is only a guide that can go out of date.

## How the score works (from the one product opened)

Points are added per criterion and the sum is the number on the box: origin logo, stated
country, no additives (by far the largest), composition requirements (marked as not rated
for this product, yet it still adds points), health claim, nutrition claim, added nitrites,
yeast extract, unspecified flavouring, palm fat, starch or gelatine. No criterion reads the
nutrient values; a nutrition claim on the pack is the nearest thing. Non-alcoholic beers
reach 100 %. So it rates how short and local the label is, not how good the food is for a goal.

## Additive harm scale

Levels 0–6. The low end is about origin (natural, natural but made synthetically,
synthetic with no known effects); the high end is about suspected harm (unsuitable for
children and allergic people, suspected, probable, possibly carcinogenic). Separate icons:
safe, may harm, animal origin, not for children, may worsen allergy or asthma, banned in
food, may contain gluten. No source is shown for any level.

## Features: adopt, adapt, skip

Compared with `main` of the app repo on 2026-12-23. Already there (D31, D32): barcode scan,
Open Food Facts lookup, ingredients, allergens and traces shown as facts with the retrieval
date and a "check the label" line, missing values kept as unknown, no scores. FÉR data is
not used or scraped (roadmap, M3d).

| Feature | Verdict | Reason |
| --- | --- | --- |
| Score in % and points, FÉR badge | skip | D32: no scores; does not measure nutrition |
| Additive list with harm levels and "dangerous" filter | skip | Mixes origin with risk, unsourced; fails the evidence policy (D26) |
| Flags for palm fat, nitrites, yeast extract, flavouring | skip | Same; the ingredient text already shows them |
| Allergen switches that warn on a product | skip for now | Useful only with an allergy; our app already names the 14 groups |
| Allergen icons | skip | Text is clearer and needs no legend |
| Contains vs. may contain | keep ours | FÉR showed a milk icon although no milk is in the ingredients, without saying whether it is only a trace notice |
| Category browsing | skip | Search and recents need fewer taps |
| Report a change | skip | Our citation already links to the Open Food Facts product page |
| Product photos, country, maker, importer | skip | Not needed to log food |
| "Not stated" for a missing nutrient | have it | Same as our `null` |

Net from the fresh read: nothing new to build. The app confirms the facts-only choice.
The old note adds two small ideas, below.

## Added from the old note

Compared with `docs/research/screens/food-apps.md` on branch `claude/screens-digest`; each
point checked in the screenshots and the app source.

| Idea (from the old note) | Verdict | Check |
| --- | --- | --- |
| Show when a food's values were last checked, with its barcode, because old label data is a real error source | adopt, small (food polish) | `IMG_5694.PNG` shows both. Our editor shows the retrieval date for Open Food Facts foods and has a barcode field; a food typed from a label shows no date |
| Optional ingredients text (label order, with %) on own foods | adapt, later | `IMG_5691.PNG`. Ours keeps ingredients only from Open Food Facts |
| Allergen pick that flags scanned products, only if needed, always with "check the label" | same as "skip for now" above | `IMG_5630.PNG`, `IMG_5631.PNG` |

The old note's other points (keep "not stated" apart from 0, skip both scores, do not copy
their product data) are already covered above.

## Data fields of a product

Photos; score (%, points); name; category; badges; country of origin; country of
manufacture; description; ingredients with percentages; allergens; score criteria; per 100 g:
energy (kcal and kJ), protein, carbohydrate, sugars, fat, saturated, unsaturated, fibre,
sodium, salt; maker; importer; date of last update; EAN.

## UI patterns

- Warning icons in a row under a name read fast, but need a legend screen.
- A number plus a filling thermometer shows a level without relying on colour alone.
- Score breakdown: short list first, "show more" for the rest, each line with its points.
- Ingredients one per line are easier to scan than a paragraph.
- To avoid: an ad over the content.

## Five best screens

1. `IMG_5692.PNG`: score broken into criteria.
2. `IMG_5694.PNG`: clean per-100 g table with unknowns, update date and EAN.
3. `IMG_5691.PNG`: ingredients, allergens and the data caveat together.
4. `IMG_5631.PNG`: the 14 allergen groups with switches.
5. `IMG_5698.PNG`: the harm-level legend (why we do not copy it).

## All pictures

- `IMG_5624.PNG`: foods, category list, start (A–K).
- `IMG_5625.PNG`: category list (K–P).
- `IMG_5626.PNG`: category list (P–T).
- `IMG_5627.PNG`: category list, end.
- `IMG_5628.PNG`: additives: all, dangerous, function groups.
- `IMG_5629.PNG`: additives: rest of the function groups.
- `IMG_5630.PNG`: allergen switches, first part.
- `IMG_5631.PNG`: allergen switches, rest.
- `IMG_5632.PNG`: alcohol category with sub-tabs and scored rows.
- `IMG_5690.PNG`: food detail top: photo, score, badges, origin, description.
- `IMG_5691.PNG`: detail: ingredients, allergens, caveat, start of the score.
- `IMG_5692.PNG`: detail: score criteria, short list.
- `IMG_5693.PNG`: detail: score criteria, expanded.
- `IMG_5694.PNG`: detail: nutrition table, maker, update date, EAN.
- `IMG_5695.PNG`: all additives, first rows with icons and levels.
- `IMG_5696.PNG`: all additives, further rows.
- `IMG_5697.PNG`: dangerous additives.
- `IMG_5698.PNG`: harm scale legend, levels and first icons.
- `IMG_5699.PNG`: harm scale legend, remaining icons.
