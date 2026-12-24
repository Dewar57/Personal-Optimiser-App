# Review 2b: free national food databases

Date: 2026-12-24. Plan: `docs/plans/2026-12-23-repo-search.md`, *Review
sessions*, session 2b. Question B5: which free source, or mix, is best for
vitamins and minerals in food eaten in Czechia, and should USDA be left out?
Research only: no app code, no register entry, no database in our repository.

It continues `food-data.md`, which covers BLS and USDA in more detail.

**How sure this is.** Every number is marked by where it comes from:

- **(counted)**: counted by me in the downloaded file. This is the default for
  the tables here.
- **(docs)**: only the website or the documentation says so.
- ***Not checked*** at the end lists what I could not verify.

The Danish file attached by Kuba is the official one (same checksum as the
publisher's). Kuba sent NEVO (Netherlands), Fineli (Finland), the Danish documentation
and the list of 34 usual foods later the same day. Everything was then counted again,
so numbers here replace those of earlier versions of this file.

**Decided by Kuba, 2026-12-24:** European values first. This differs from my proposal
below, so read *Decided by Kuba* before the ranking and the proposed order.

## Summary

1. **USDA does not need to be left out.** For plain foods it differs from the
   European databases as much as they differ from each other: typically by a
   factor of 1.21, against 1.17 to 1.24 between European countries. For Kuba's own
   foods the result is the same.
2. **Selenium is the exception.** USDA is 7 to 13 times higher for flour, pasta, oats
   and wholemeal bread, 3 times for beef, pork and ham, and 2.5 times over an example
   day. Never take selenium from USDA, not only for cereals.
3. **The ten enriched foods have a simple fix.** USDA also lists each of them
   *without* added vitamins, with the same calories and protein. No European
   database is needed for that.
4. **"European" databases contain USDA too.** 21 % of the vitamin and mineral
   values in the French table come from USDA, 9 % in the Danish one.
5. **Best European source: Denmark.** It has every nutrient we want, including
   selenium, iodine and biotin, and 30 of Kuba's 34 foods. **NEVO has the other four,
   with selenium;** BLS has them too, but without selenium.
6. **Iodine cannot be taken from any country's table for bread and milk.** It
   depends on the salt the baker uses and on what the cows are fed.
7. **Our plan was too complicated.** "European values first, USDA only for the
   rest" would mean linking about 350 foods by hand, for no benefit I could
   measure.
8. **14 of Kuba's 34 foods are not in our USDA list at all:** all dairy, bread, ham,
   tortillas and coffee. They need a link by hand in any case.
9. **Watch EFSA.** The EU's food safety agency has a new open European database,
   and Czechia took part. Its page did not work on the day of this review.

## The databases

### Version, download and licence

| Database | Version | Licence | May we bundle it? |
| --- | --- | --- | --- |
| [Denmark][dk], FCDB | 6.1, May 2026 | [CC BY 4.0][dk] for the data, not for its documentation | **Yes** |
| [Germany][bls], BLS | 4.0, December 2025; [errata][bls-err] of August 2026 | CC BY 4.0 (docs) | **Yes** |
| [Norway][no], Matvaretabellen | 2026, [open API][no-api] | [CC BY 4.0][no-api] (docs) | **Yes** |
| [Sweden][se], Livsmedelsdatabasen | June 2026, open API | [CC BY 4.0][se] (docs) | **Yes** |
| [Switzerland][ch] | 7.1, July 2026 | Own terms: free, also commercial and in diary apps, with the source named (docs) | **Yes** |
| [France][fr], CIQUAL | 2025, 19 November 2025 | [CC BY 4.0][fr] on Zenodo | **Yes** |
| [United Kingdom][uk], CoFID | 2021 | Page under the [Open Government Licence 3.0][ogl]; the PDF says Crown copyright | Yes, with the source named |
| [Australia][au], AFCD | Release 3, December 2025 | [CC BY 4.0][au-cc] for the website, third-party parts excluded | Yes, except third-party parts |
| [Canada][ca], CNF | 2026 | [Open Government Licence – Canada][ca] | Yes |
| [USA][us], USDA | SR Legacy, April 2018; Foundation, October 2026 | Public domain (CC0) | **Yes, already bundled** |
| [Czechia][cz], NutriDatabáze | 11.26 | The registered user may not pass the file on | **No** |
| [Netherlands][nl], NEVO | 2025/9.0 | CC BY 4.0, in the file that comes with the data | **Yes** |
| [Finland][fi], Fineli | Release 20, June 2019 (the website has 21.2, but not as open data yet) | CC BY 4.0, in the file that comes with the data | **Yes** |

**Others found on [EuroFIR's list][eurofir]:**

| Database | Finding |
| --- | --- |
| [New Zealand][nz] | Free, but the terms forbid changing the data and pass their conditions on to our users. Not suitable |
| [Slovakia][sk], [Spain][es], [Latvia][lv] | Online only, "all rights reserved". Slovakia would be the closest to Czech food, but would need written permission |
| Italy, Estonia, Poland, Portugal, Iceland, Belgium, Austria, Slovenia, Turkey | Licence not found, or the page did not open |
| [Japan][jp] | Files to download; not relevant for Czech food |

**[EFSA][efsa] (EU).** A new open European database, built from national ones. Czechia
is among the [partners][euopen]. EFSA links it as "Food composition data 2026", but
the page said "currently unavailable", also when Kuba opened it. I found no download and
no licence. Its
older file of 2013 is open, but has seven countries and 15 nutrients (docs).

### What is in them (counted)

"Our 25 nutrients" are: vitamins A, D, E, K1, B1, B2, B3, B5, B6, biotin, folate, B12
and C; potassium, calcium, magnesium, phosphorus, iron, zinc, copper, manganese,
selenium and iodine; EPA and DHA.

| Database | Foods | Foods with selenium | Foods with iodine | Not in the database at all |
| --- | --- | --- | --- | --- |
| Denmark | 1,390 | 87 % | 87 % | — |
| Germany | 7,140 | **0 %** | 88 % | Selenium |
| Norway | 2,121 | 98 % | 97 % | K1, B5, biotin, manganese |
| Sweden | 2,606 | 100 % | 98 % | K1, B5, biotin, copper, manganese |
| Switzerland | 1,216 plain | 72 % | 97 % | K1, biotin, copper, manganese |
| France | 3,484 | 60 % | 61 % | Biotin |
| Finland | 4,238 | 99 % | 96 % | B5, biotin |
| Netherlands | 2,328 | 89 % | 79 % | B5, biotin, manganese |
| UK | 2,886 | 76 % | 59 % | — |
| Australia | 1,588 | 100 % | 100 % | K1 |
| Canada | 5,993 | 88 % | **0 %** | Iodine; biotin 2 % |
| USDA SR Legacy | 7,793 | 88 % | **0 %** | Iodine, biotin |
| USDA Foundation | 498 | 39 % | 11 % | Few vitamins: D 18 %, A 16 % |

- A value "below detection" counts as known here. For French selenium that is almost
  half of the 60 %.
- **France has the most gaps** among the European ones: vitamins are known for 44
  to 73 % of its foods.
- **Finland, Norway and Sweden have almost no gaps,** partly because they estimate or
  calculate what is missing.
- **Australia's core nutrients have no gap at all,** which means that estimates look
  like measurements.

### Where a value comes from, and how old it is (counted)

| Database | Origin given | What most values are | Taken from USDA | Age |
| --- | --- | --- | --- | --- |
| Denmark | Per value, with the source and its year | 66 % own or other analyses, 11 % other countries, 2 % recipes. **8 % name no source** | 9 % | Year known for 68 %; of these 28 % are from before 1990 and half from 2010 or later |
| Germany | Per value: kind and source | 68 % calculated from recipes. For plain foods: 15 % own analyses, 20 % other databases, 19 % taken from a similar food | 1 % | Year rarely given (7 %) |
| Norway | Per value | 42 % recipes, 25 % other countries, 21 % analyses | 5 % | Year known for 45 %, mostly after 2010 |
| Sweden | Per value, very detailed | 34 % recipes, about 24 % laboratories; 12 % without origin | 3 % | Year known for 24 % |
| Switzerland | Per value | 46 % calculated from ingredients, 12 % estimated | 1 % | Year known for 25 % |
| France | Per value, **with a quality grade A to D** | 41 % own analyses; half the values have grade A, a quarter the lowest grade | **21 %** | Year known for 86 %, half from 2014 or later |
| Netherlands | Per value, with a source code | 26 % recipes, 15 % formulas, 12 % taken from a similar food, 9 % other tables, 6 % labels or producers; most of the rest are its own analyses, some from 2022 to 2025 | 3 % | Year known for 33 %; of these 41 % from 2010 or later, 16 % before 1990 |
| Finland | Per value, but only the kind, no source name | **81 % calculated from recipes,** 9 % from other tables, 3 % analyses | Cannot be counted | No year in the values |
| UK | Per food | Reports from the 1990s to 2013 | Not counted | Per food |
| Australia | Per food | 66 % of the foods analysed, 26 % recipes | 14 % of the foods mention it | Sampling years in a text |
| Canada | Per value | **69 % copied unchanged from USDA** | 69 % or more | — |
| USDA SR Legacy | Per value: kind only | 28 % measured directly | — | No year in the file |

"Taken from USDA" counts only values that say so. The real share is higher, because
databases also copy from each other.

**Correction to `food-data.md`:** it says that every Danish value has its own
source. That was read from four foods. In the whole file, 2,214 of the 28,880
values for our nutrients have none.

### "No value", trace and zero (counted)

| Database | No value | Trace or below detection |
| --- | --- | --- |
| Denmark | The row is absent | No mark. A zero means either none at all or an insignificant trace (docs) |
| Finland | Empty cell (8 in the whole file) | No mark |
| Germany | "-" | "TR", "<LOD", "<LOQ" |
| Norway | A source code that means "missing", without a number | No separate mark; some zeros say so in the source |
| Sweden | The nutrient is absent | A value type, for example "below limit of detection" |
| Switzerland | "n.d." | "tr.", "<0.5" |
| France | "-" | "traces", "< 0,5" |
| Netherlands | Empty cell | "TR" in a separate column, value 0 |
| UK | "N": present, but the amount is not known | "Tr" |
| Australia | Empty cell | No mark |
| USDA | The row is absent | No mark. Some zeros say "assumed zero" |

**A trap for our plan.** `food-data.md` proposes to count "below detection" as 0.
That is wrong when the limit is high. In France 28 % of the foods have a selenium
value of this kind, and 62 % of those limits are 20 µg or more. Chicken breast
("< 20") would get 0, although other European countries have 10 to 14 µg.

### Added vitamins, iodine, selenium and known errors

| Database | What to watch for |
| --- | --- |
| Denmark | Flour, rice and pasta are not enriched. Bread has much iodine (see *Iodine*). **Vitamin D counts one form (25-OH-D) 2.5 times** (docs), so meat and eggs look higher than in USDA, which adds only D2 and D3. Vitamin A is in RE, with beta-carotene divided by 6 |
| Finland | **Selenium cannot be used for Czechia:** Finland has added selenium to [fertiliser since 1984][fi-se] (abstract). Much milk has added vitamin D, and the name says so |
| Germany | Published errata; totals with missing parts (`food-data.md`) |
| Norway | Butter has 10 µg of vitamin D, others 0 to 1. Clearly added |
| Sweden | Yoghurt and many spreads are marked as fortified. Poppy seeds have a sixth of the usual magnesium, probably a mistake |
| Switzerland | Pasta has 51 µg of selenium, other European countries 1 to 22 |
| France | Selenium in potatoes (23 µg) and white cabbage (20 µg) does not fit: other countries have at most 1 µg |
| Netherlands | **Marks every added nutrient,** in 256 foods. Most bread is baked with iodised salt. Some values do not fit: vitamin C in raw spinach 1 mg (others 11 to 57), vitamin A in lean beef 143 µg (others at most 6) |
| UK | **White flour is enriched:** 96 mg of calcium, elsewhere 11 to 23. Milk products have much iodine. One food code is used twice |
| Australia | Rolled oats have 74 µg of iodine, others at most 7 |
| USDA | Selenium. Dry lentils in SR Legacy (food 172420, **in our starter set**) have half the usual magnesium and four times the usual folate. USDA's newer Foundation list has a normal magnesium value |

I searched for official error lists only on the pages above and found one, for BLS. The
Danish documentation has none; it gives an address for reporting errors.

### Languages

Names are in English everywhere, plus the national language in Denmark, Finland, Germany,
the Netherlands, Norway and Sweden (counted or docs), and French, German and Italian for
Switzerland (docs). **Only NutriDatabáze has Czech names.**

## The same foods compared

### Method

- **50 plain foods, not enriched.** 31 common ones, and 19 more from Kuba's list. The
  list has 34 foods: 14 were already among the 31, and stracciatella yoghurt was left
  out, because almost no database has it.
- 9 European databases: Denmark, Finland, France, Germany, the Netherlands, Norway,
  Sweden, Switzerland, UK. Australia and USDA Foundation were compared for the first
  31 foods only.
- USDA's rye bread, tortillas and kefir were left out, because they have added vitamins.
- For each food and nutrient I took the middle value (median) of the other
  databases and asked how far one database is from it. A factor of 1.2 means 20 %
  higher or lower.
- European values that name USDA as their source were removed first. Otherwise USDA
  would partly be compared with itself.
- "Below detection" was left out, not counted as 0 (see the trap above).
- Only amounts that matter: at least 5 % of the EU's reference value for labels per
  100 g, and at least four databases with a value.

### Result: is USDA further away than Europe is from itself?

| Database | Values compared | Typical factor | More than twice off |
| --- | --- | --- | --- |
| **USDA SR Legacy** | 453 | **1.21** | **10 %** |
| USDA Foundation (31 foods) | 149 | 1.09 | 5 % |
| Norway | 441 | 1.17 | 10 % |
| Denmark | 431 | 1.18 | 11 % |
| France | 273 | 1.19 | 12 % |
| Sweden | 389 | 1.19 | 10 % |
| UK | 460 | 1.19 | 13 % |
| Netherlands | 443 | 1.20 | 10 % |
| Switzerland | 390 | 1.20 | 7 % |
| Germany | 465 | 1.21 | 11 % |
| Finland | 438 | 1.24 | 12 % |
| Australia (31 foods) | 300 | 1.22 | 12 % |

**Only Kuba's foods** (33 of the 34): USDA 1.21, the European countries 1.17 to 1.25.

**No, it is not.** The result stays the same without selenium, with a stricter or
looser limit for "amounts that matter", and without removing the borrowed
values. When I drew the foods at random 600 times (without selenium), USDA's factor
was between 3 % smaller and 3 % larger than the European average.

**By nutrient:**

| Nutrients | USDA against Europe | Europe against itself |
| --- | --- | --- |
| Potassium, calcium, magnesium, phosphorus, iron, zinc | 1.07–1.14 | 1.09–1.14 |
| Copper, manganese | 1.25, 1.11 | 1.16, 1.28 |
| B1, B2, B3, B5, B6 | 1.13–1.31 | 1.22–1.34 |
| B12, vitamin C, folate | 1.34–1.47 | 1.31–1.40 |
| Vitamins A, K1 | 1.27–1.28 | 1.28–1.40 |
| Vitamin E (13 foods) | 1.43 | 1.32 |
| **Vitamin D** (6 foods only) | **2.76** | 1.53 |
| **Selenium** (20 foods) | **2.85** | 1.33 |
| Iodine | no data | 1.38 |

So minerals are quite certain, and several vitamins are uncertain in *every*
database. The page should not suggest more precision than that.

**USDA's vitamin D is low:** 0.59 of the European middle. That rests on six foods, and
part of it is only a different way of counting (see *Denmark* above). An earlier version
of this file said the same about vitamin E. With more foods that did not hold: 0.88, and
no difference over the example day. USDA's folate is somewhat low as well (0.83).

### One example day

21 of Kuba's foods, in amounts I made up for one day, about 2,400 kcal (raw weights). It only shows how the differences add up. A
database is left out of a row when more than one food has no value there.

| Nutrient | USDA | Europe: middle (lowest–highest) |
| --- | --- | --- |
| Magnesium, mg | 555 | 501 (446–551) |
| Iron, mg | 19.1 | 16.3 (15.2–19.8) |
| Zinc, mg | 18.9 | 16.5 (16.0–20.7) |
| Calcium, mg | 1,189 | 1,036 (747–1,199) |
| Vitamin C, mg | 93 | 99 (85–142) |
| Vitamin B12, µg | 5.1 | 6.0 (4.8–7.8) |
| Folate, µg | 403 | 403 (352–471) |
| Vitamin D, µg | 2.8 | 2.9 (2.2–5.9) |
| Vitamin E, mg | 9.9 | 9.6 (7.0–13.3) |
| **Selenium, µg** | **212** | 86 (62–109) |
| Iodine, µg | no data | 139 (118–197) |

- **Everything except selenium is inside or close to the European range.**
- This uses USDA's flour, rice and pasta *without* additions. With the enriched versions
  of our starter set, folate and iron would be far too high. That is the real problem
  with USDA, and it has the simple fix below.

### Selenium

| Food, µg per 100 g | USDA | Europe |
| --- | --- | --- |
| White flour | 34 | 1–10 |
| Rolled oats | 29 | 1–12 |
| Pasta, dry | 63 | 1–51 |
| Wholemeal toast bread | 26 | 2–7 |
| Beef | 29 | 6–16 |
| Minced beef | 17 | 6–15 |
| Pork | 36 | 7–21 |
| Ham | 32 | 8–14 |
| Eggs | 31 | 17–33 |

French values "below detection" are not in these ranges. The highest values for beef,
oats and eggs are Finnish.

**A Czech study fits Europe:** 135 samples of Czech pork had [8.7 µg per
100 g][se-pork] on average (abstract read). Denmark has 6.9, Norway 9, USDA 36.
The European databases differ from each other by a typical factor of 1.33 for selenium,
Denmark by 1.45. So selenium stays uncertain also with a European source.

### Iodine

| Food, µg per 100 g | Lowest | Highest |
| --- | --- | --- |
| Milk, about 1.5 % fat | 3 (Germany; 9.5 after its errata) | 30 (UK) |
| Semi-white bread, Switzerland | 1 with normal salt | **44 with iodised salt** |
| Bread, middle value of each country | 0 (France), 3 (Norway, Switzerland, Germany) | 25 (Denmark), **54 (Netherlands)** |

- **Czech milk has more iodine than its neighbours' tables say.** Samples from Czech
  farms had [231 µg per litre in 2018][i-milk], about 23 per 100 g, and twice that
  in 2010 (abstract and table read). Denmark has 10, Switzerland 9, the Netherlands 15, Finland 18.
- **Dutch bread shows the effect of the salt:** bakers there use salt with 50 to 65 mg of
  iodine per kg (docs). Wholemeal rye bread without this mark has 2 µg, other bread
  about 54. Whether this fits any Czech bread is not known.
- So a total for iodine could easily be wrong by a factor of two. The label "salt"
  or "iodised salt" on the bread matters more than the choice of database.

### Against NutriDatabáze

I read its website, not an export. No values are copied here.

- **It has more online than in its export,** but not enough. Of its 1,136 foods, 418
  have any of the 18 vitamins and minerals I looked at. Magnesium is there for 416,
  zinc for 212, iodine for 88, vitamin D for 51. **Selenium, folate and B12: none.**
- Its download page says that an export with more nutrients can be
  [ordered from a library][cz-dl]. Kuba could ask for it.
- All 31 foods are there. The closest to its values (179 compared) are **Denmark,
  Germany and USDA Foundation (1.19), then USDA SR Legacy (1.23)**. The others are at
  1.24 to 1.30. This test uses the first 31 foods, without Finland. It is a weak test: part of its values are calculated or come
  from the Slovak, Polish and Danish tables.

## Answer to B5

### Should USDA be left out for vitamins and minerals?

**No, with three exceptions:**

1. **Selenium:** never from USDA.
2. **Enriched and fortified foods:** use USDA's version without additions.
3. **Lentils:** take them from the Foundation list or from Europe.

Kuba's concern was right for what it named: American rules change flour, rice and
pasta. They do not change plain foods, and the numbers now confirm this.
USDA also has **no iodine and no biotin**, so it cannot be the only source if we want
those.

### Kuba's 34 foods (counted)

| List | Has | Lacks |
| --- | --- | --- |
| Our USDA starter foods | 20 | Coffee, milk, white and stracciatella yoghurt, kefir, tvaroh, žervé, mozzarella, eidam, cooking cream, ham, bread, wholemeal toast, tortillas |
| **Denmark** | 30 | Tortillas, sauerkraut, stracciatella yoghurt, half-fat and full-fat tvaroh (only low-fat). Raw chicken breast only with skin, but it has chicken meat without skin |
| **Netherlands (NEVO)** | 33 | Red lentils (dry) |
| **Germany (BLS)** | 34 | — (stracciatella only as "yoghurt with chocolate") |

- The 14 foods that USDA lacks come into our app from labels and NutriDatabáze. **They
  need a link by hand whatever we decide about USDA.**
- Denmark and NEVO together have all 34, all with selenium except where a single value is
  missing.

### Ranking, as a reference list for food eaten in Czechia

| # | Database | Why | Against it |
| --- | --- | --- | --- |
| 1 | **Denmark** | All 25 nutrients; source per value; close to Europe, to NutriDatabáze and to Czech pork; 30 of Kuba's 34 foods | Some old values; few Central European dishes; no carp |
| 2 | **USDA** | Already in the app under the same food number, nothing to link; as close as any European one | Selenium, iodine, biotin, enriched foods, vitamin D counted differently |
| 3 | **Netherlands (NEVO)** | 33 of Kuba's 34 foods; selenium and iodine; new analyses; marks every added nutrient | No B5, biotin, manganese; some odd values; its bread has much iodine; no carp or dumplings |
| 4 | **Germany (BLS)** | All of Kuba's foods; quark (85 names), dumplings (75), goulash (48), mixed rye breads, carp | No selenium; errata, better to wait for 4.1 |
| 5 | Norway | Hardly any gaps, easy to read, closest to the European middle | Many recipes; no B5, biotin, K1; added vitamin D |
| 6 | Switzerland | Quark, sausages, bread with and without iodised salt | Selenium in wheat products; 72 % have selenium |
| 7 | Sweden | Detailed origin, up to date | Fortified dairy; five nutrients missing; one request per food |
| 8 | France | Best quality marks (A to D) | Many gaps, much USDA inside, high detection limits |
| 9 | UK | Broad | Enriched flour, iodine in dairy, from 2021 |
| 10 | Finland | Hardly any gaps | From 2019; selenium from fertiliser; mostly recipes; furthest from the others |
| 11 | Australia | Good laboratory data | Far away |
| 12 | Canada | — | Mostly a copy of USDA |

NutriDatabáze is outside the ranking, because it cannot be bundled and lacks
three nutrients. It stays Kuba's own import.

### Which source wins for which nutrient

| Nutrient | Starter foods | Foods linked by hand |
| --- | --- | --- |
| Potassium, calcium, magnesium, phosphorus, iron, zinc, copper, manganese | USDA | Denmark, else the second list |
| B1, B2, B3, B5, B6, B12, folate, C | USDA, version without additions | Denmark, else the second list |
| A | USDA (RAE) | Denmark gives another unit (RE); recalculate from retinol and beta-carotene |
| D | Better Denmark, shown as uncertain | Denmark, else the second list |
| E, K1 | USDA, shown as uncertain | Denmark, else the second list |
| EPA, DHA | USDA | Denmark, else the second list |
| **Selenium** | **Denmark, else not known** | Denmark, else not known |
| **Iodine** | Not known for now | Not known for now (decision below) |
| Biotin | Not planned | Denmark, else the second list |

**Do not mix databases inside one food,** except for selenium. One food, one source
is easier to check and to explain.

## What this changes in `d-11`

This is my proposal. What Kuba decided is in the next section.

| Now | Problem | Proposal |
| --- | --- | --- |
| "European values first, USDA only for foods that no European database has" (proposal in `food-data.md`) | **Too complicated.** About 350 links by hand, no measurable gain | USDA first for the starter foods. No links needed |
| The ten enriched foods are left out, or linked to a European food | **Not necessary** | Use USDA's twin without additions, for the vitamins and minerals. All ten exist |
| "Never selenium from USDA for cereals" | Too narrow: meat is two to three times too high as well | Never selenium from USDA |
| "Below detection counts as 0" | Wrong when the limit is high | 0 only when the limit is small; otherwise not known. With USDA and Denmark the question does not come up, because they have no such marks |
| BLS as the second step | It has no selenium, and its errata are still open | Denmark as the reference list; BLS 4.1 for what Denmark lacks |
| Iodine in the second step | No table fits Czech bread and milk | Leave it out until a Czech source is read |

**The ten twins (counted).** Energy, protein, water and magnesium are identical; only
iron and the added vitamins differ. USDA food numbers:

| Starter food | Number without additions |
| --- | --- |
| Rice, raw / cooked | 169756 / 169757 |
| Parboiled rice, dry / cooked | 169758 / 169759 |
| White flour | 169761 |
| Semolina | 168933 |
| Egg noodles, dry / cooked | 169755 / 168926 |
| Pasta, dry / cooked | 168927 / 168928 |

**Proposed order:**

1. **Step 1:** the page with USDA values for the starter foods. About 18 kB compressed
   for 25 nutrients. Without selenium and iodine.
2. **Step 2:** links by hand for Kuba's own foods, labels and NutriDatabáze foods. One
   reference list, Denmark: about 65 kB compressed without sources. Selenium comes
   with this step.
3. **Step 3, only if foods are missing:** the plain foods of BLS 4.1, another 65 kB.
4. **Look at EFSA again** before step 2. If its database can be downloaded and has the
   Czech values, it may replace Denmark.

## Decided by Kuba, 2026-12-24

| Question | Decision |
| --- | --- |
| USDA for vitamins and minerals | **European values first.** USDA only for starter foods that no chosen European list has |
| Reference list for links | **Denmark first.** It lacks four of Kuba's foods, so for now **all three lists are used: Denmark, NEVO and BLS.** Kuba decides later which of them stay |
| Iodine | Left out until Czech studies are read (step 7) |
| Nutrients on the page | Ten on top: magnesium, potassium, calcium, iron, zinc, vitamins D, B12 and C, folate, EPA+DHA. The rest is folded behind "show all" |

**What follows from this** (my reading, for the `d-11` plan):

1. **The Danish list comes in step 1,** not step 2. The starter foods need links to it,
   up to about 350. A script can propose them, but each one is checked by hand.
2. **USDA is the fallback.** Where it is used, the three exceptions above stay: no
   selenium, enriched foods without additions, no lentils from food 172420.
3. **Selenium is there from the start,** from Denmark or NEVO, in the folded part.
4. **One food, one source** still holds. The page names the source of each food.
5. **Order of the three lists** (my proposal): Denmark, then NEVO, then BLS. NEVO comes
   before BLS because it has selenium. BLS is for dishes such as dumplings and goulash,
   and its published errata must be applied while version 4.1 is not out.
6. **To make the later choice easy,** the plan counts how many starter foods and how many
   of Kuba's own foods each list covers alone.
7. Calories and macros stay with USDA, so a linked food has its macros from one source
   and its vitamins and minerals from another.

## Ideas

*Study* means: needs a primary study or the label "convention" (step 7).

| # | Idea | Verdict | Reason | Milestone | Study |
| --- | --- | --- | --- | --- | --- |
| 1 | USDA's versions without additions for the ten enriched foods | **Adopt** | Exact match, nothing to link | `d-11`, step 1 | No |
| 2 | Selenium only from Denmark | **Adopt** | USDA is far too high; Denmark fits the Czech pork study | `d-11`, step 1 | No |
| 3 | Denmark as the first reference list for links | **Adapt** | All nutrients, source per value | `d-11`, step 1 | No |
| 4 | Say how uncertain a nutrient is: small for minerals, larger for vitamins | **Adapt** | The factors above could give the range | `d-11` | Convention |
| 5 | A check that lists values more than twice away from another database | **Adapt** | Found the lentils, the French potatoes and the Swedish poppy seeds | `d-11`, script | No |
| 6 | A quality grade per value, as in France | Wait | Clear, but Denmark has none | Later | No |
| 7 | One value per nutrient, averaged over countries | **Skip** | A mix that cannot be traced, as in OpenNutrition | — | — |
| 8 | Different sources for each nutrient within one food | **Skip** | Hard to explain, no gain, except selenium | — | — |
| 9 | Iodine from Czech studies for milk, eggs and salt | Wait | The only honest way; step 7 must read the studies | Later | Yes |
| 10 | EFSA's European database | Wait | Czechia is a partner; not available yet | Before step 2 | No |

## Not checked

- **The matches for Kuba's foods** are my choice from the names ("beans" as dry kidney
  beans, "bread" as rye-wheat bread, žervé as fresh cream cheese). Brands can differ.
- **EFSA's new database:** page unavailable, for Kuba as well; licence and countries not
  seen. Try again before step 1 of `d-11`.
- **Whether the matched foods are really the same.** Water content agrees for most of
  them. Norwegian legumes and nuts are wetter than the others, and Finnish bread is drier.
- **Vitamin A units.** Some countries use RE, others RAE. Its row is only a rough
  comparison.
- **How independent the databases are.** They copy from each other, often without
  naming it. This makes Europe look more alike than it is, so it speaks for USDA, not
  against it.
- **Why selenium and iodine differ.** Only the numbers were compared. The two Czech
  studies are leads, not register entries, and the pork study is from 2009.
- **Cooked foods and dishes** were not compared.
- **Whether Czech bakeries use iodised salt,** and how often.

<!-- Links -->

[dk]: https://doi.org/10.11583/DTU.32312844
[bls]: https://blsdb.de/download
[bls-err]: https://blsdb.de/assets/uploads/Erratum_BLS_4_0_DE.pdf
[no]: https://www.matvaretabellen.no/en/
[no-api]: https://www.matvaretabellen.no/en/api/
[se]: https://www.livsmedelsverket.se/om-oss/psidata/livsmedelsdatabasen
[ch]: https://naehrwertdaten.ch/en/downloads/
[fr]: https://doi.org/10.5281/zenodo.17550133
[uk]: https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid
[ogl]: https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
[au]: https://www.foodstandards.gov.au/science-data/food-nutrient-databases/afcd/data-files
[au-cc]: https://www.foodstandards.gov.au/legal-policies/copyright
[ca]: https://open.canada.ca/data/dataset/1b6139bd-ed7e-4043-bc28-ff00e10f3109
[us]: https://fdc.nal.usda.gov/download-datasets
[cz]: https://www.nutridatabaze.cz/en/about-database/
[cz-dl]: https://www.nutridatabaze.cz/en/download-data/
[nl]: https://www.rivm.nl/en/dutch-food-composition-database/use-of-nevo-online/copyright-and-disclaimer
[fi]: https://fineli.fi/fineli/en/index
[fi-se]: https://pubmed.ncbi.nlm.nih.gov/24908353/
[eurofir]: https://www.eurofir.org/food-information/food-composition-databases/
[nz]: https://www.foodcomposition.co.nz/terms/
[sk]: http://www.pbd-online.sk/en
[es]: https://www.bedca.net/bdpub/index_en.php
[lv]: https://partikasdb.lv/
[jp]: https://www.mext.go.jp/a_menu/syokuhinseibun/mext_00001.html
[efsa]: https://www.efsa.europa.eu/en/data-report/food-composition
[euopen]: https://www.eurofir.org/euopenfood/
[se-pork]: https://www.nel.edu/userfiles/articlesnew/NEL300709R03.pdf
[i-milk]: https://doi.org/10.2754/avb201988030265
