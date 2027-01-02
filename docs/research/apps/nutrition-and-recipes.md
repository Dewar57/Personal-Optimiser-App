# Nutrition tracking and recipe apps (part A3)

Scope: eight apps from Kuba's *Performance Tracker* list that log food or
plan and cook meals: MyFitnessPal, Kalorické Tabulky, FÉR potravina, Eat This
Much, Samsung Food, Supercook, Tasty and My Tefal. The goal is input for the
M3d food log (spec D25, open questions in §8: food database source, barcode
scanning on iOS Safari, offline use) and the 1.2 meal planner and grocery list
(D24). Each app is described in our own words for features and UX only; no
text, data, code or branding is copied (D25). Food databases owned by these
apps are **not** an option as a data source for us, even where entries were
typed in by users: see "Can we use the Kalorické Tabulky database?" below
for the facts from their terms and the legal background. The sections on data
licensing cover what we may use instead.

Date: 2026-12-17; verification pass 2026-12-18 (Kalorické Tabulky terms,
Open Food Facts coverage and API, MyFitnessPal help centre).
Sources: web search (app store listings, help centres, reviews and press as
returned by search) + www.kaloricketabulky.cz (terms, privacy policy, Premium
page, robots.txt, sitemap index) + world.openfoodfacts.org (terms of use,
API v2/v3 read calls) + support.myfitnesspal.com (help-centre JSON API) +
raw.githubusercontent.com (Open Food Facts API docs, zxing-wasm README and
package.json). Store ratings come from search snippets of differing dates;
treat them as indicative. Nothing here is legal advice.

**Newer, 2027-01-02:** Train Libre's food part, YAZIO, Lifesum, Noom and Cal AI in [`../apps-2027-01.md`](../apps-2027-01.md).

## Key takeaways for our app

1. **Data source is the trust problem, not the UI.** MyFitnessPal's and
   Kalorické Tabulky's biggest complaints are wrong crowd-sourced entries.
   MyFitnessPal's own help says its check mark means "reviewed or added by
   MyFitnessPal", and in the same article admits check-marked entries can
   still be wrong (verified on support.myfitnesspal.com, 2026-12-18). Our
   answer fits rule 3 directly: every food carries a visible source (`label`,
   `fdc`, `off`, `own`, `estimate`) and a quality, and the day total inherits
   the weakest relevant quality.
2. **A hybrid, local-first food library is feasible without any proprietary
   data**: own foods typed from the label (best quality for packaged Czech
   products), a bundled generic subset from USDA FoodData Central (CC0, needs
   Czech names), and optional online Open Food Facts lookup by barcode, cached
   locally with attribution (ODbL). Open Food Facts has **22,358 products
   tagged for Czechia, about 76 % with nutrition facts marked complete**, but
   thin per-brand coverage and visible entry errors (section below). The
   Czech national composition database (NutriDatabáze, ÚZEI) is the best
   generic source for Czech foods. Its terms (read 2026-12-19, section
   below) allow a registered user to use the export file but not to pass it
   on, so it can be imported on Kuba's own devices but not bundled in the
   public app or the repo.
3. **Kalorické Tabulky: no API, a one-day diary export (`.xls`, seen
   2026-12-25), and a protected database.**
   Their terms give users only a personal, non-commercial licence to use the
   service, and anything a user uploads is licensed to Dine4Fit (free,
   worldwide, sublicensable, auto-renewing). On top of the contract, the EU
   database right protects the maker's investment in collecting, checking and
   presenting entries, whoever typed them. So "user-submitted" does not make
   it free to copy. Kuba's **own diary** is reachable through the GDPR
   data-portability right, which their privacy policy lists.
4. **Barcode scanning on iPhone needs a WebAssembly decoder.** iOS Safari still
   ships `BarcodeDetector` only behind a disabled flag. `zxing-wasm` (MIT,
   reads EAN-13/EAN-8, reader wasm ≈ 1.04 MiB) works, but it is a new runtime
   dependency (rule 10) and its wasm must be self-hosted for offline use
   (default loads from a CDN).
5. **Speed comes from repetition, not search.** The fastest flows found are
   "repeat what I ate in this meal last time" (MyFitnessPal swipe), copy meal,
   recents/frequents per meal. MyFitnessPal puts macro quick-add, barcode
   scanning (since 1 October 2022) and data export behind a paywall (verified
   in its help centre), which users resent; for us these are free core
   features.
6. **Search must be diacritic-insensitive and Czech-aware** ("rohlik" finds
   "rohlík", "tvaroh" finds "Tvaroh polotučný"); Czech users type without
   háčky on phones.
7. **Eat This Much's planner model maps well onto D24**: per-meal recurring
   foods ("often" / "always" / "only these"), lock a meal and regenerate the
   rest, shuffle one meal, and a choice of objective (least waste, most
   variety, tightest macros). Its main complaint, buying whole units for
   fractional needs, is a design requirement for our grocery list.
8. **Grocery list aggregation must keep scaled amounts and pack sizes**:
   Samsung Food users report that scaled servings were not carried to the
   list; Eat This Much users report over-buying. Aggregate in base units,
   round to pack sizes, show what is left over.
9. **Recipe import from a URL does not work in a backend-less PWA** (CORS
   blocks fetching other sites). A paste-ingredient-lines parser plus manual
   matching to the library is the honest substitute.
10. **Health and additive scores conflict with rule 6.** Samsung Food's recipe
    "health score" and FÉR potravina's additive danger ratings are scores
    without a stated evidence basis. If we show product information, show
    facts (ingredient list, additives present, nutrients per 100 g) without a
    verdict.

---

### MyFitnessPal

- **What it is**: iOS, Android and web calorie counter (MyFitnessPal, Inc.).
  Free tier with ads; Premium and Premium+ subscriptions (prices in search
  results conflict; roughly 80–100 USD/year). One of the oldest and largest
  food trackers.
- **Use case & user**: mainstream weight loss and macro tracking; people who
  want a big searchable database and integrations more than accuracy.
- **Core features**:
  - Very large, largely crowd-sourced food database (its help centre says
    19 million foods). A check mark means the entry was reviewed or added by
    MyFitnessPal and is considered accurate and complete; the same article
    says unmarked entries are not necessarily wrong and marked ones can still
    contain errors (verified on support.myfitnesspal.com, 2026-12-18).
  - Diary by meal (breakfast, lunch, dinner, snacks) with daily calorie and
    macro totals versus goal.
  - Barcode scan, Meal Scan (photo) and Voice Log: all Premium. The barcode
    article dates the paywall to 1 October 2022 (verified, 2026-12-18).
  - Quick Add calories is free; adding macros to a Quick Add entry is Premium
    (verified, 2026-12-18).
  - Other Premium-only items in the 2026 plan table: food timestamps,
    multi-day logging, different goals per weekday, calorie goals per meal,
    macros per meal, "Food Analysis" (which foods were "best and worst" for
    you) and **data export**.
  - Data export (Premium and Premium+ only): requested in the app or on the
    website, e-mailed as a zip of three CSV files: meal-level nutrition
    (calories, macros, micronutrients, timestamps, food notes), progress
    (weight and body measurements) and exercise. Free users only get a
    printable web report or diary sharing with another MyFitnessPal account.
    A privacy request (access / portability) is open to every user through
    their privacy request centre (verified, 2026-12-18).
  - Recipe builder and a web Recipe Importer that takes a recipe URL, matches
    ingredients to database foods, and asks for the number of servings; only on
    the English-language site.
  - Copy a meal to another day; "remember meal"; Recent / Frequent / My Foods
    lists; 2026 adds logging a photo now and the food later.
  - Premium+ adds meal planning.
- **UI & interaction**:
  - Diary is one long list grouped by meal with an add button per meal; the
    search sheet has tabs for recent, frequent, my meals, my recipes, my foods.
  - A swipe just below a meal name pulls forward what was last logged in that
    meal: the fastest repeat flow in this group (one gesture).
  - Copy works per meal only, not per item or whole day (per support docs).
  - Recent and frequent are reported to be filtered per meal, which makes
    moving leftovers from dinner to lunch awkward.
- **Strengths / complaints**:
  - + Database breadth, barcode coverage, integrations, familiarity.
  - − Wrong entries everywhere, including check-marked ones. **Correction
    (2026-12-18):** the earlier claim that the check mark reflects upvotes
    or popularity comes from forum posts and competitor blogs and contradicts
    the current help article, which defines it as reviewed or added by
    MyFitnessPal; treat the "popularity" claim as unverified. What is
    verified is that MyFitnessPal itself does not promise check-marked
    entries are correct. (Much of the loudest criticism online comes from
    competitor blogs; treat their error-rate figures as unverified.)
  - − Paywalls on barcode, macro quick-add and data export; ads in the free
    tier.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Source badge on every food and logged item (`label` / `fdc` / `off` / `own` / `estimate`), with quality per rule 3; no generic "verified" tick | Nutrition | S | fits (rule 3) |
| "Repeat last <meal>" one-tap action on each meal header, plus copy meal and copy day to another date | Nutrition | S | fits |
| Recents and frequents ranked by meal slot and time of day, but searchable across all meals (fixes the leftovers problem) | Nutrition | S | fits |
| Quick-add kcal and macros free, logged as quality `estimated` with an optional note | Nutrition | S | fits (D25) |
| Photo-now-log-later: store a placeholder entry with a time and note, fill in later; no AI photo estimation | Nutrition | S | fits; AI photo estimate would need an external service (backend / cloud), out of scope |
| Voice log | Nutrition | M | needs owner decision; speech recognition in iOS PWA is limited and parsing needs a model |
| Import adapter for a MyFitnessPal export (Nutrition and Progress CSVs: per-meal totals with timestamps, weights) | Nutrition / Energy | M | needs owner decision: only if Kuba has MyFitnessPal history; export needs Premium, a GDPR access request is the free route. Per-meal totals, not individual foods, so import as quality `estimated` intake |
| "Food Analysis" best / worst foods | Nutrition | – | conflicts: rule 6 (verdict without cited basis). Honest variant: top contributors to kcal, protein, fibre for a day or week, no judgement |

- **Sources** (help articles read through the help centre's public JSON
  API on 2026-12-18; the HTML pages sit behind a bot check):
  - https://support.myfitnesspal.com/hc/en-us/articles/360032625951-what-are-the-features-of-myfitnesspal-premium
  - https://support.myfitnesspal.com/hc/en-us/articles/360032273292-Check-Marked-items
  - https://support.myfitnesspal.com/hc/en-us/articles/34889191368077 (Free vs Premium vs Premium+)
  - https://support.myfitnesspal.com/hc/en-us/articles/360032624771 (barcode scanner)
  - https://support.myfitnesspal.com/hc/en-us/articles/360032621971 (Quick Add)
  - https://support.myfitnesspal.com/hc/en-us/articles/360032273352 (export)
  - https://support.myfitnesspal.com/hc/en-us/articles/360032623371 (export or share, free users)
  - https://support.myfitnesspal.com/hc/en-us/articles/34887801585549 (privacy rights)
  - https://support.myfitnesspal.com/hc/en-us/articles/360032271592-How-does-the-Recipe-Importer-on-the-website-work
  - https://support.myfitnesspal.com/hc/en-us/articles/39985611667341
  - https://blog.myfitnesspal.com/copy-and-remember-meals/
  - https://community.myfitnesspal.com/en/discussion/comment/43353395
  - https://community.myfitnesspal.com/en/discussion/comment/44334450
  - https://markets.financialcontent.com/woonsocketcall/article/gnwcq-2026-2-24-myfitnesspal-debuts-its-2026-winter-release
  - https://www.garagegymreviews.com/myfitnesspal-review
  - https://androidguys.com/news/myfitnesspal-introduces-voice-log-feature-for-faster-easier-food-tracking/

### Kalorické Tabulky (Dine4Fit)

- **What it is**: Czech calorie counter (web kaloricketabulky.cz, iOS,
  Android) by Dine4Fit, a.s. (Hradec Králové); sold abroad as
  "Calorie-counter by Dine4Fit". Free with ads; Premium on the website costs
  199 CZK a month or 899 CZK a year with a 4-day trial (Premium page,
  2026-12-18; App Store CZ prices differ). The Premium page claims more than
  7 million users; press reported 0.8–1.5 million monthly users (figures from
  different dates). Their terms say the full service is the mobile app and
  the website offers it only "in a limited scope".
- **Use case & user**: the default food diary in Czechia and Slovakia; people
  who want local supermarket products and Czech dishes findable by name or
  barcode.
- **Core features**:
  - Large database with Czech and Slovak branded products, restaurant meals,
    home recipes. A third-party tracker cites over 300,000 foods; the site's
    public sitemap index lists about 1.09 million food page URLs (22 files of
    49,000 plus one of about 17,600; counted 2026-12-18, URLs are not the
    same as distinct foods). Barcode scan of packaged products. Their terms
    say composition values come from product packaging or from databases run
    by third parties, for which they take no responsibility.
  - Diary, recipes, statistics, weight tracking, activities; web and app share
    one account. Imports activity from Apple HealthKit, Health Connect,
    Samsung Health and Garmin Connect (privacy policy).
  - Premium (per the terms and the Premium page): detailed nutrients, detailed
    statistics, diet analysis with the foods driving each macro, daily salt
    and sugar intake, no ads, e-shop discount.
  - Experimental AI photo estimate of a meal's energy, Android only, since
    autumn 2024 (press report); labelled by the maker as error-prone.
  - B2B offer for food companies (Forbes CZ).
- **UI & interaction**:
  - Reviewers call the diary quick to use; a redesign is seen by some as an
    improvement.
  - Reported not to work offline.
  - Full-screen video ads and frequent upgrade prompts in the free tier.
- **Strengths / complaints**:
  - + Czech product coverage and barcode hit rate; Czech-language food names.
  - − Entries with values that do not match the label; users cannot edit a
    wrong database entry; ads and premium pressure; one user complains that
    repeated activities are not remembered.
  - Ratings: App Store about 4.7 (≈ 73k ratings), Google Play about 4.1
    (≈ 106k reviews); a review aggregator shows a much lower recent average.
- **Data access and licensing** (read in their "Všeobecné podmínky užívání
  služby Kalorické Tabulky" and "Zásady ochrany osobních údajů" on
  2026-12-18; paraphrased, section numbers theirs):
  - *Licence to users* (§ 13): Dine4Fit grants each user a personal,
    non-transferable, non-sublicensable, non-exclusive, revocable licence to
    use the app for **personal, non-commercial** purposes. Users may not
    copy, redistribute, sublicense, adapt or build derivative works of the
    app or related software. § 10 adds: use the app only for its intended
    purpose and do not interfere with its servers or networks.
  - *User-submitted content* (§ 13): uploading own content ("zejména
    fotografií nebo receptů", i.e. "in particular photos or recipes")
    grants Dine4Fit a free, worldwide licence to use it in original or
    modified form, to put it into the app for other users, for promotion and
    for machine learning. Dine4Fit may sublicense or assign it; it runs
    24 months, renews automatically unless the user ends it, and survives
    the end of the user contract. So contributors keep authorship but give
    Dine4Fit broad rights; the terms do not hand the collection to anyone.
  - *The database as such*: the terms contain no separate clause on the
    food database and no explicit anti-scraping clause; the footer says all
    rights reserved. robots.txt lets search engines crawl food pages, which
    is not a licence to reuse them. No public API, developer page or data
    licence was found (site, sitemap of static pages, web search). Their B2B
    product Dinelytics sells anonymised eating-habit analytics to food
    makers (Forbes CZ: from about 30,000 CZK), not composition data.
  - **Corrected 2026-12-25: a diary export exists.** Kuba exported one day as a
    file. Format, from that file and an empty day: old binary Excel (`.xls`,
    not `.xlsx`), one day per file, every cell text. The **date stands only in
    the sheet name** ("Pátek 25.12.2026"). Six meal headings with their kcal,
    then per food: name, time (empty in the sample), amount ("1 x krajíc
    (50 g)"), kcal, protein, carbohydrate, sugars, fat, saturated and trans
    fat, cholesterol, fibre, sodium (mg), calcium, PHE; then activities, day
    totals and drinks. Decimal comma, a space between thousands. An empty cell
    differs from 0 and stays missing. Values are for the amount eaten, rounded,
    not per 100 g. An empty day reads "0 kcal" and must become missing
    (rule 3), never a day of 0 kcal. Whether several days can be exported at
    once is not known. Reading `.xls` in the browser needs a new library
    (rule 10) or a conversion to CSV first. The import stays a suggestion
    (M3d Q9). The rest of this item is as found on 2026-12-18.
  - *Own data and export*: no in-app or web export of the diary was found in
    the terms, the Premium list or by search. The privacy policy (§ 9)
    lists the GDPR rights of access with a copy and of data portability
    ("ve strukturovaném, běžně používaném a strojově čitelném formátu", "in
    a structured, commonly used and machine-readable format"), to be
    exercised through the support address it names. The terms (§ 9) also
    keep any statutory right to retrieve non-personal content the user
    created. Account and data deletion: "Smazat účet" in the app or by
    e-mail.
  - An unofficial GitHub script logs in with a hashed password and reads or
    writes body weight through undocumented endpoints; using it would be
    automated access outside the intended purpose. Not an option.
  - Consequence for us: no values copied from Kalorické Tabulky, by script
    or by hand in bulk. Kuba's own diary comes in through a GDPR export; see
    "Can we use the Kalorické Tabulky database?" below.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Czech-first food names with diacritic-insensitive, word-prefix search ("rohl pol" → "Rohlík … polotučný") | Nutrition | S | fits |
| Label-entry form in the order of an EU nutrition label (energy kJ and kcal, fat, of which saturates, carbohydrate, of which sugars, fibre, protein, salt) per 100 g, with kJ→kcal check; quality `measured from label` | Nutrition | S | fits (D24/D25 "values from a label") |
| Edit any food in our library at any time, with the edit versioned so past logs keep the values used at the time (snapshot nutrients into the log entry) | Nutrition | M | fits (rule 4 spirit: changes must not rewrite history) |
| ~~Import adapter for Kalorické Tabulky diary history~~ **Dropped (Kuba, 2026-12-25, M3d Q9): he does not use the app and will not use it or MacroFactor once ours is finished.** The format below is kept only as reference | Nutrition / Energy | M | not planned (format unknown until the export arrives; import his entries as logged intake with `source: 'kt-export'`, quality `assumed` for nutrient values; the export is his personal data, but it must not be used to rebuild their food database beyond the foods he actually logged) |
| Work fully offline (library local in Dexie) | Nutrition | M | fits (D2, D3) |

- **Sources**:
  - https://www.kaloricketabulky.cz/
  - https://www.kaloricketabulky.cz/smluvni-podminky (terms, read 2026-12-18)
  - https://www.kaloricketabulky.cz/osobni-udaje (privacy policy, read 2026-12-18)
  - https://www.kaloricketabulky.cz/user/premium/public (Premium page)
  - https://www.kaloricketabulky.cz/robots.txt and /sitemap.xml
  - https://www.denik.cz/zdravi/hubnuti-kaloricke-tabulky.html
  - https://cc.cz/ceske-tabulky-na-hubnuti-uspely-v-evrope-ji-s-nimi-pres-milion-lidi-trzby-jsou-v-desitkach-milionu/
  - https://forbes.cz/kaloricke-tabulky-pro-firmy-ceska-aplikace-vyrazi-menit-trh-s-potravinami/
  - https://www.svetandroida.cz/kaloricke-tabulky-umela-inteligence-kalorie/
  - https://chrome-stats.com/d/cz.psc.android.kaloricketabulky/reviews
  - https://keytrainings.cz/aplikace-kaloricke-tabulky-recenze-nejlepsi-vyber/
  - https://apps.apple.com/cz/app/id477039928
  - https://github.com/TomasHubelbauer/kaloricke-tabulky-api

### FÉR potravina

Identification: confident. A Czech consumer-information app run in
connection with the non-profit "FÉR potravina" food label ("we read the
labels for you"); developer Apps Dev Team s.r.o.; formerly named Nutriatlas;
Android package `cz.zdravapotravina.databaze_potravin`.

- **What it is**: free iOS and Android app with ads (small in-app purchase to
  remove ads; newer Android builds show a pay-or-accept-ads prompt).
- **Use case & user**: shoppers who want to know what is in a packaged product
  and avoid additives ("éčka"); not a calorie diary.
- **Core features**:
  - Search by product name or EAN barcode in a database the listing puts at
    over 14,000 products with photos, ingredients and nutrition.
  - Product page: ingredients, additives (E-numbers) with a danger rating,
    nutrition values, allergens, producer, and a point score.
  - Products scoring at least 20 points may carry the FÉR logo; producers can
    register products for rating.
  - E-number encyclopaedia; users can submit missing products.
- **UI & interaction**: scan → product card with score and colour-coded
  additive list; the score is the headline.
- **Strengths / complaints**:
  - + Simple, Czech, explains additives in plain language.
  - − Google Play ≈ 3.2 (≈ 2.5k reviews): many barcodes not recognised,
    ad/payment wall at start. iOS rating data is stale.
- **Evidence note**: the scoring method and additive "danger" ratings were not
  found with a cited basis. Additives approved in the EU have passed EFSA
  assessment; a per-additive danger grade is a score without stated evidence
  (rule 6/7: evidence `unknown`).
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Product "score" or additive danger rating | Nutrition | M | conflicts: rule 6 (score without cited basis) and rule 7 (evidence level unknown). Honest variant: below |
| Show product facts from Open Food Facts when a barcode is scanned: ingredient text, listed additives, allergens, per-100 g nutrients, with source and date, no verdict | Nutrition | S (with OFF lookup) | fits; needs owner decision whether this info is wanted at all |
| Processing level (NOVA group) as a neutral tag, only if an evidence entry is added to `docs/evidence/nutrition.md` first | Nutrition | M | needs owner decision + evidence pass |

- **Sources**:
  - https://apps.apple.com/cz/app/fér-potravina/id702939583?l=cs
  - https://play.google.com/store/apps/details?id=cz.zdravapotravina.databaze_potravin&hl=en_US
  - https://www.ferpotravina.cz/vyrobci
  - https://blog.givt.cz/2023/02/07/kvalitni-jidlo-bez-ecek-pomuze-najit-aplikace-fer-potravina-ktera-cte-etikety-za-vas/

### Eat This Much

- **What it is**: automatic meal planner (web, iOS, Android) by Eat This Much,
  Inc. Free single-day planner; Premium (around 5 USD/month billed yearly or
  about 15 USD month-to-month, sources differ) adds the weekly planner, grocery
  list, pantry, leftovers and delivery integrations.
- **Use case & user**: people who want to be told what to eat to hit a calorie
  and macro target without planning themselves; often lifters and dieters.
- **Core features**:
  - Inputs: calorie and macro targets (it can propose them), diet type,
    favourite and blocked foods, budget, schedule (how much time to cook per
    meal), meals per day.
  - Generates a day (free) or a week (Premium) of meals from its recipe and
    food database to hit the targets.
  - Recurring foods per meal with frequency "often" or "always", plus an
    "only use recurring" switch: the generator then picks only from those foods.
  - Per-meal shuffle (regenerates one meal only); lock meals or foods, then
    regenerate the day around them.
  - Weekly optimisation objective: least waste, most variety, tightest macros,
    or a balance.
  - Leftovers built into the plan; pantry that is decremented as you mark
    meals eaten; grocery list (emailed weekly in Premium); daily price limit.
- **UI & interaction**:
  - Day view of meal cards with food photos, each with shuffle and lock
    controls; a target bar at the top shows how close the day is.
  - Reviewers call the mobile app utilitarian compared to newer planners; one
    reports the app closing when the screen locks while shopping.
- **Strengths / complaints**:
  - + Hands-off plans that actually hit numbers; good grocery-list editing;
    CNN Underscored rated it the best planner it tested.
  - − Grocery list over-buys (whole units for fractional needs, e.g. six
    courgettes); too much variety means many different purchases; pantry is not
    checked when adding to the list; list cannot be ordered by store or aisle.
  - − Plans are for one person (fine for us: single user).
- **Ideas for us** (D24 planner, 1.2):

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Planner draws only from Kuba's own foods and recipes (equivalent of "only use recurring"), with per-meal-slot candidates and frequency (often / always) | Nutrition | M | fits (D24) |
| Lock a meal, regenerate the rest; shuffle one meal; plan stays within the energy range and protein range, and shows how far off it is as a range, not one number | Nutrition | L | fits (D24: "plan shows the range") |
| Objective switch: least waste (reuse ingredients across the week, respect prep batch size) vs. variety vs. tightest macros | Nutrition | M | fits (D24 constraints: prep batch size, excluded foods) |
| Deterministic solver with a seed, as a pure engine (`src/engines/planner`), so a plan is reproducible and testable | Cross-cutting | M | fits (rule 1) |
| Leftovers: a batch recipe cooked once fills later slots automatically | Nutrition | M | fits (D24 prep batch size) |
| Mark planned meal as eaten → becomes a food-log entry in one tap | Nutrition | S | fits (links D24 and D25) |
| Budget / price limit | Nutrition | M | needs owner decision (needs prices per food) |
| Delivery-service integrations | — | — | conflicts: needs online accounts/services; out of scope |

- **Sources**:
  - https://www.eatthismuch.com/how-it-works
  - https://help.eatthismuch.com/help/setting-up-recurring-foods
  - https://help.eatthismuch.com/help/how-do-i-track-what-ive-eaten-or-lock-meals-in-place
  - https://help.eatthismuch.com/help/can-the-generator-build-my-meal-plans-using-only-my-favorites-custom-recipes-or-other-preferred-foods
  - https://help.eatthismuch.com/help/what-do-i-get-for-subscribing
  - https://blog.eatthismuch.com/eat-this-much-tutorial-3-getting-meals-you-like-part-1-how-to-regenerate-meals-favorite-and-block-foods/
  - https://www.plantoeat.com/blog/2023/10/eat-this-much-app-review-pros-and-cons/
  - https://amp.cnn.com/cnn/cnn-underscored/reviews/best-meal-planning-apps
  - https://justuseapp.com/en/app/981637806/eat-this-much-meal-planner/reviews
  - https://www.producthunt.com/posts/eat-this-much-2

### Samsung Food (formerly Whisk)

- **What it is**: recipe saving, meal planning and shopping-list app (iOS,
  Android, web, Samsung Family Hub fridges) by Samsung. Free core; Food+
  subscription (about 7 USD/month or 60 USD/year) adds AI-personalised weekly
  plans, recipe customisation (servings, swaps) and Vision AI (photo of food
  items to add them to the food list; 2024).
- **Use case & user**: households that collect recipes from many websites and
  want one place to plan the week and shop.
- **Core features**:
  - Save a recipe from any website (browser extension or share), with
    ingredient extraction; instructions may link back to the source site.
  - Collections, community recipes, ratings.
  - Meal planner calendar; one-tap "add ingredients to shopping list"; list
    grouped by aisle; works offline; send list to an online retailer.
  - Nutrition per recipe and an automatic recipe "health score".
  - Food list (what is in the fridge) and appliance integration (Family Hub,
    Samsung ovens).
- **UI & interaction**:
  - Recipe card → servings stepper → add to plan or list; shopping list
    sorted by aisle with check-off.
- **Strengths / complaints**:
  - + Clipping recipes from the web and extracting ingredients works well
    (users usually edit after); list works without wifi; aisle sorting.
  - − Scaled servings were not carried to the shopping list (wrong amounts);
    importer sometimes leaves out instructions; browser extension broke after
    the rebrand; only one store per list.
  - − Some users object to the health score and its diet-culture framing.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Grocery list aggregated from the plan in base units (g, ml, pieces), carrying scaled servings, grouped by our own aisle categories, checkable offline | Nutrition | M | fits (D24) |
| Pack-size rounding: each food may store a pack size; list shows "buy 2 × 500 g (uses 850 g, 150 g left)" | Nutrition | S | fits; addresses the Eat This Much over-buying complaint |
| Recipe "health score" | Nutrition | — | conflicts: rule 6. Honest variant: show per-serving kcal, protein, fibre vs. Kuba's own targets (fibre target is already graded `moderate`) |
| Save a recipe from a website by URL | Nutrition | M | conflicts with D2 in practice: a backend-less PWA cannot fetch other sites (CORS). Honest variant: paste ingredient lines (or the page's recipe text) and parse locally |
| Community recipes, sharing, retailer checkout | — | — | conflicts: social features / accounts / online services out of scope |

- **Sources**:
  - https://www.samsung.com/us/explore/brand/samsung-food/
  - https://news.samsung.com/uk/upgraded-samsung-food-raises-the-bar-for-food-experiences-at-ifa-2024
  - https://apps.apple.com/us/app/-/id1133637674
  - https://www.plantoeat.com/?p=9210
  - https://justuseapp.com/en/app/1133637674/samsung-food-meal-planner/reviews
  - https://chromewebstore.google.com/detail/samsung-food/gfoijmnbedaipllfimaogeepohalbgka/reviews
  - https://www.samsung.com/au/support/home-appliances/find-recipes-and-plan-meals-on-your-family-hub-fridge/

### Supercook

- **What it is**: free recipe search engine by ingredients (web, iOS,
  Android), ad-supported. Indexes recipes from many recipe websites (listing
  claims millions of recipes from thousands of sites in 20 languages) and
  links out to them. (A separate, newer "SuperCook Track Calorie Recipe" app is
  a different product.)
- **Use case & user**: "what can I cook with what I have?"; reducing food
  waste.
- **Core features**:
  - Pantry built from a categorised list of about 2,000 ingredients, by tap or
    voice.
  - Results show only recipes you can make from the pantry; a newer filter
    shows recipes missing exactly one ingredient.
  - Filters: cook time, rating, number of ingredients, cuisine; exclude an
    ingredient; favourite ingredients.
- **UI & interaction**: two-pane idea: pantry on one side, matching recipes on
  the other, updating live as ingredients are toggled.
- **Strengths / complaints**:
  - + Simple, fast, free; good for using leftovers.
  - − Repeated recipes; reports of losing the whole pantry; cannot add
    custom ingredients; limited filtering.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| "Can make now" filter over Kuba's own recipe library, using a simple pantry flag per food (have / don't have), plus "missing one" | Nutrition | S | fits (D24, 1.2) |
| Pantry updated from the grocery list (bought → in pantry) and from logged/planned recipes (used → maybe out) | Nutrition | M | fits; keep manual override, never assume quantities precisely |
| Backup/export covers pantry and recipes (answers the data-loss complaint) | Cross-cutting | S | fits (D4 JSON export) |

- **Sources**:
  - https://apps.apple.com/us/app/id1477747816
  - https://www.cheapism.com/supercook-recipes-by-ingredients-app
  - https://www.paeats.org/news/2020/super-cook-recipe-app
  - https://appgoblin.info/apps/com.supercook.app

### Tasty (BuzzFeed)

- **What it is**: free recipe app from BuzzFeed's Tasty brand (iOS, Android),
  with ads and shopping integration. Over 10,000 recipes with short overhead
  videos.
- **Use case & user**: casual home cooks looking for ideas and video guidance.
- **Core features**: recipe videos; step-by-step cooking mode; personalised
  recommendations; ingredient search from a few ingredients you have; community
  tips and photos; send ingredients to an online grocery checkout (US).
- **UI & interaction**: feed of video cards; recipe page with ingredients and
  a "start cooking" mode that shows one large step per screen. No nutrition
  features found in search results.
- **Strengths / complaints**: + engaging video, easy step mode; − ad-heavy,
  US-centric shopping; little nutrition detail (not confirmed by reviews found).
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Cook mode for own recipes: one step per screen, large text, screen kept awake (Screen Wake Lock API; check iOS PWA support at build time), inline step timers | Nutrition | M | fits (1.2, D24) |
| Recipe videos, community feed | — | — | conflicts: content/social features, out of scope |

- **Sources**:
  - https://apps.apple.com/app/id1217456898
  - https://apps.apple.com/gb/app/id1217456898

### My Tefal

- **What it is**: free recipe and appliance app by Tefal (Groupe SEB) for
  iOS and Android (iOS listing "My Tefal, cooking together"). Works with and
  without connected appliances (Cookeo / Cook4me multicookers, Easy Fry air
  fryers and others); availability and features vary by country and model.
- **Use case & user**: owners of Tefal appliances who want guided recipes for
  their device.
- **Core features**:
  - Over 10,000 recipes with photographed steps; recipes filtered by the
    appliance you own.
  - Guided cooking: on connected models the app sends the programme to the
    device and shows progress; on others it walks through steps.
  - "In my fridge": recipe search from ingredients you have.
  - Shopping list from recipes; favourites and custom recipe booklets.
  - Connected multicookers ship with a few hundred offline recipes and get
    more over wifi.
- **UI & interaction**: appliance picker in onboarding drives the whole recipe
  catalogue; step screens with photos; progress view during cooking. No
  nutrition tracking found.
- **Strengths / complaints**: no independent reviews found by search;
  appliance-tied scope.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Recipe tag for the cooking method/appliance (air fryer, pressure cooker, oven, pan) used as a planner and search filter | Nutrition | S | fits; needs owner decision on which appliances Kuba has |
| Recipe stores cooked yield weight so portions can be weighed after batch cooking (per-100 g of cooked dish) | Nutrition | S | fits (D25 recipes); this is the key accuracy feature for batch cooks |
| Sending programmes to connected appliances | — | — | conflicts: device APIs/cloud, out of scope |

- **Sources**:
  - https://tefal.com/mytefal
  - https://apps.apple.com/lu/app/my-tefal-cooking-together/id1611372513
  - https://www.tefal.com/Rice-%26-Multicookers/Cook4Me/COOK4ME-%2B-CONNECT-/p/7211002901
  - https://www.tefal.com/instructions-for-use/csp/7211004895

---

## Food data sources for M3d (input to the §8 decision)

| Source | What it covers | Licence / terms | Czech fit | Notes for us |
| --- | --- | --- | --- | --- |
| Own foods from labels | Whatever Kuba eats | Ours | Best | Quality `measured` (label values). EU labels show kJ and kcal per 100 g. Always available. |
| USDA FoodData Central (Foundation, SR Legacy) | Generic raw and cooked foods, detailed nutrients | Public domain / CC0; USDA asks to be cited as the source | Weak: English names, US products | Good for a bundled offline subset of generic foods (meat, dairy, grains, vegetables) once we add Czech names ourselves. SR Legacy is frozen (2018); Foundation updated. |
| Open Food Facts | Crowd-sourced branded products by barcode, many EU products | Database ODbL (attribution + share-alike), individual contents DbCL, product images CC BY-SA (terms of use, 2026-12-18). API (docs, Dec 2026): v3 current, v2 deprecated; **15 product reads/min and 10 searches/min per IP**, global anti-crawl limits answer HTTP 503; identify the app; more than a few hundred products → use the bulk export, not the API | Partial: 22,358 products tagged Czechia, ≈ 76 % with nutrition facts complete; thin per brand (details below) | Crowd data → quality `assumed` until checked against the label in hand. Online lookup by barcode only, then store a local copy with source, date and "© Open Food Facts contributors, ODbL" attribution and a link to the product page. Product responses carry `Access-Control-Allow-Origin: *`, so a static PWA can call it. If we ever publish a bundled OFF subset (e.g. in the GitHub Pages build), that subset must be ODbL. The lookup sends only the barcode, no personal data. |
| NutriDatabáze.cz (Czech food composition database, ÚZEI) | 1,136 Czech generic foods and dishes, EuroFIR-based, version 11.26 (checked 2026-12-19) | Protected under the Czech Copyright Act; export file for registered users only (free registration); the user may not pass the file on to anyone, wholly or in part; any public use must cite the source (terms read 2026-12-19, section below) | Best for generic Czech foods; Czech and English names | Kuba downloads the export and imports it on his own devices; never bundled, committed or published. Quality `estimated`. |
| Kalorické Tabulky | Their own database | Terms: personal, non-commercial use licence; uploaded user content licensed to Dine4Fit; plus the EU database right (below). No API or data licence offered | — | Not usable as a source. Do not scrape or bulk-copy. Kuba's own diary via a GDPR portability request. |
| MyFitnessPal, FÉR potravina | Their own databases | Proprietary | — | Not usable. Do not scrape. Kuba's own MyFitnessPal diary only via its Premium CSV export or a privacy access request. |

### Can we use the Kalorické Tabulky database? (answer to Kuba)

Kuba's argument: the database is mostly user-submitted, so it is not really
Dine4Fit's and "we can use what's available to us". The facts, as far as we
can establish them (general background, not legal advice):

1. **The contract.** Using Kalorické Tabulky means accepting terms that give
   a personal, non-commercial licence to use the service for its intended
   purpose (§ 10, § 13). Feeding their data into another app, by script or by
   systematic copying, is outside that purpose.
2. **The contributors' rights went to Dine4Fit.** Whoever uploads content
   grants Dine4Fit a free, worldwide, sublicensable licence to use it and to
   show it to other users (§ 13). The contributors did not put their entries
   into a commons; they licensed them to the operator.
3. **Not all of it is user-submitted.** The terms say composition values come
   from packaging or from third-party databases (§ 14). Some of the data may
   be licensed to Dine4Fit by others, which Dine4Fit itself could not pass on.
4. **The database right does not care who typed the entries.** Under the EU
   Database Directive (96/9/EC, Art. 7) and the Czech Copyright Act
   (No. 121/2000 Coll., § 88 ff., "zvláštní právo pořizovatele databáze"),
   the maker of a database who made a substantial investment in obtaining,
   verifying or presenting its contents can forbid extracting or reusing all
   or a substantial part of it, and also the repeated, systematic extraction
   of small parts. The right lasts 15 years and restarts with substantial
   updates. Money spent on *creating* data does not count (CJEU, C-203/02,
   2004), but collecting, moderating and presenting a million crowd entries
   is exactly the kind of investment the right protects. A lawful user may
   still take insubstantial parts for any purpose (Art. 8), and single facts,
   such as one number printed on a label, are not protected.
5. **What is honestly "available to us":**
   - the label in Kuba's hand (typed in, quality `measured` from label);
   - Open Food Facts, which is crowd-sourced like Kalorické Tabulky but
     **openly licensed** (ODbL) for exactly this kind of reuse, and to which
     Kuba can add missing Czech products himself (below);
   - USDA FoodData Central (CC0) for generic foods;
   - Kuba's own diary history from Kalorické Tabulky through a GDPR
     data-portability request;
   - NutriDatabáze, imported by Kuba from his own registered download
     (section below).
   Looking up one value in Kalorické Tabulky now and then and typing it into
   his own food is, in our non-lawyer reading, ordinary personal use; the app
   must never automate that or copy in bulk, and such foods would carry
   `source: 'own'`, quality `assumed` and a note saying where the value came
   from.


### NutriDatabáze terms (answer to Kuba, 2026-12-19)

Kuba opened the site to this research environment and asked what the terms allow.
Read on www.nutridatabaze.cz on 2026-12-19 (pages "O databázi", "Data ke
stažení", "Licenční podmínky a zpracování osobních údajů", "Dokumentace k
databázi"); our summary, not legal advice:

- **What it is.** Databáze složení potravin ČR, version 11.26, run by the
  Centre for the Czech Food Composition Database at ÚZEI (a state body under
  the Ministry of Agriculture), compiled to EuroFIR rules, one value per
  food and nutrient, 1,136 foods. Every value carries a source code
  (analysis, another table, a label, or "calculated by the database").
- **The export file** ("základní balíček") is for registered users only;
  registration is free. Columns listed on the download page: food code,
  Czech name, English name, Latin name, edible-portion coefficient,
  conversion factors for fatty acids and protein, energy (kJ/kcal, ENERC),
  fat (FAT), saturated, monounsaturated, polyunsaturated and trans fatty
  acids, carbohydrates total (CHOT) and available (CHO), fibre (FIBT),
  sugars (SUGAR), protein (PROT), ash, sodium, salt, water. Values are per
  100 g of the edible portion. The file format is shown only after login.
- **Energy** is calculated with the EU factors per gram: carbohydrate
  17 kJ / 4 kcal, protein 17 / 4, fat 37 / 9, alcohol 29 / 7, organic acids
  13 / 3, fibre 8 / 2, polyols 10 / 2.4. That matches our `atwaterKcal`
  check, so the check should pass on these foods.
- **Licence terms, point by point:**
  1. personal data of registered users (GDPR);
  2. the database is protected under Act No. 121/2000 Coll. (Copyright Act);
  3. values are indicative, since composition varies, and may change
     between versions;
  4. no liability;
  5. **the user may not pass the data file on to a third party, wholly or
     in part, for money or free;**
  6. every time the data file is made available to the public, the source
     must be cited as „Na základě dat z NutriDatabaze.cz, verze X.X, ÚZEI,
     Praha" with a link to www.nutridatabaze.cz;
  7. Czech law applies.
- **What this means for us:**
  - Kuba, as the registered user, may use the file in his own app.
  - Putting the values in the repo or the GitHub Pages build would hand
    part of the file to everyone who opens the site. Point 5 rules that out.
  - So: **a local import.** Kuba downloads the file, and the app's Data
    screen imports it into his IndexedDB. Sync copies it to his own server
    (D28), which is his, not a third party. Each imported food shows the
    citation above (point 6 binds only for public use, but provenance is
    shown anyway).
  - Test fixtures use made-up rows in the same column layout, never real
    rows.
  - Before the adapter is written, Kuba sends only the header row and the
    file type, not the data. If the file is a spreadsheet, saving it as CSV
    keeps us on PapaParse with no new dependency.
- **Quality** of an imported food: `estimated` (a generic food from a
  composition table, not the product in hand), source `ndb`.
### Open Food Facts: Czech coverage and API facts (checked 2026-12-18)

Counts from the public search API (`countries_tags=en:czech-republic`,
anonymous, generic research User-Agent, no personal data):

| Measure | Products | Share |
| --- | ---: | ---: |
| Tagged as sold in Czechia | 22,358 | 100 % |
| Nutrition facts marked completed | 17,074 | ≈ 76 % |
| Nutrition facts still to be completed | 5,257 | ≈ 24 % |
| Ingredients completed | 7,306 | ≈ 33 % |
| Photos uploaded | 15,824 | ≈ 71 % |
| Every field complete (OFF state "complete") | 204 | ≈ 1 % |

"Nutrition facts completed" means a contributor filled in the table; it does
not mean the values were checked. Per brand (Czechia-tagged): Madeta 35
products (29 with kcal, fat, carbohydrate and protein), Olma 48 (24),
Penam 11 (10), Kofola 7 entries in total of which 2 are tagged Czechia.
Most of these have been scanned by only 1–7 unique users, so few people
check them.

Sample of five common products (data © Open Food Facts contributors, ODbL):

| Product | Barcode | Present | Nutrition | Note |
| --- | --- | --- | --- | --- |
| Madeta plnotučné trvanlivé mléko 1 l | 8593803224015 | yes | complete for label fields (64 kcal/100 ml) | fibre empty, as expected for milk |
| Madeta Jihočeské máslo 125 g | 8593803421605 | yes | **none** | default name stored in English; only photos |
| Olma Florian smetanový jogurt borůvka 150 g | 8593807567125 | yes | complete (OFF state "complete") | the best-kept of the sample |
| Penam Toustis světlý 300 g | 8590077921664 | yes | macros filled | **salt stored as 0.00275 g/100 g**, implausibly low for bread (usually around 1 g): an entry error |
| Kofola original 1 l | 8594003842153 | yes | complete (32 kcal/100 ml) | "< 0.5 g" on the label stored as 0.5 g |

Takeaway: a barcode hit in Czechia is likely for big brands, but values must
be shown as `assumed` with a one-tap "check against label" that upgrades the
food to `measured`. A plausibility check (kcal vs. 4/4/9 kcal per g of
protein, carbohydrate and fat; salt and sugar within physical bounds) would
catch errors like the Toustis salt value.

API and terms facts relevant to a static PWA:
- **Product lookup works from a browser.** `GET /api/v3/product/<barcode>`
  (v2 still served, deprecated) returned JSON with
  `Access-Control-Allow-Origin: *` on all five calls (also on error pages);
  the CORS configuration allows `User-Agent` and `X-User-Agent` request
  headers.
- **Identification.** The docs ask every app to send a custom User-Agent of
  the form `AppName/Version (ContactEmail)`. Browsers do not reliably let a
  page set `User-Agent` (Chrome ignores it), so the PWA should send
  `X-User-Agent: PersonalOptimiser/<version>`; whether to add a contact
  e-mail is an owner decision (it is personal data).
- **Search is not for us.** Anonymous search calls were intermittently
  refused with HTTP 503 and a page saying, in short, that heavy abuse by
  LLMs and scrapers restricts search pages to logged-in users. The docs
  forbid search-as-you-type and say full-text search is not part of the v2
  API. We search only our local library and use OFF for barcode lookups.
- **Limits.** 15 product reads/min and 10 searches/min per IP; IP bans are
  possible. For more than a few hundred products, OFF asks reusers to
  download the bulk export (CSV/JSONL) instead. A one-off Czech subset built
  in `tools/` from the official export would be legal, with attribution, and
  ODbL share-alike applies if we distribute it.
- **Licence and attribution.** Reusers must name the licence and credit Open
  Food Facts with a link to openfoodfacts.org or to the product page;
  derivative databases are shared under the same licence; OFF does not
  guarantee accuracy. The French version of the terms prevails.

### Adding a missing product to Open Food Facts

This is the legal version of "use what is available": Kuba improves the
open database and every app that uses it.
- Reading needs no account; **writing needs an Open Food Facts account**
  (free). Apps may use one app-level account and tag each edit with an
  anonymised per-user id and a comment without personal data; write
  requests should be queued and retried with backoff because the server
  can answer 503.
- Most useful contribution: photos of the front, ingredients and nutrition
  table; OFF runs OCR and its ML service on uploaded photos. Contributions
  are irrevocably licensed under DbCL (data) and CC BY-SA (photos).
- Suggested path for us:
  1. M3d: barcode not found (or incomplete) → Kuba types the label into an
     own food in our app (quality `measured`), and the app shows an
     "Add to Open Food Facts" link that opens the OFF website or app for that
     barcode. No credentials in our app, no new dependency.
  2. Later, if wanted: send the typed values and photos through the OFF
     write API with Kuba's own OFF account, stored locally and sent only on
     his action. Needs owner decision (credentials in a PWA, network queue).

## Barcode scanning on iPhone (input to the §8 decision)

- iOS Safari still exposes `BarcodeDetector` only behind a disabled feature
  flag (caniuse, WebKit bug 281848); developers report it broken even with the
  flag since iOS 18. Plan on it being absent.
- `zxing-wasm` (MIT, v3.1.9): `zxing-wasm/reader` reads EAN-13/EAN-8 from
  `ImageData` or a `Blob`; reader wasm ≈ 1.04 MiB. By default it downloads the
  wasm from jsDelivr; for an offline PWA we must serve the wasm ourselves
  (it supports overriding the file location). It is a new runtime dependency
  and needs Kuba's approval (rule 10).
- Pattern: feature-detect `BarcodeDetector`, else lazy-load the wasm reader
  only when the scan screen opens (no cost to the rest of the app); always
  offer manual EAN entry; on a hit, look up the local library first, then
  (online only) Open Food Facts via the v3 product endpoint. On a miss or an
  incomplete OFF entry, open the label-entry form pre-filled with the
  barcode and offer the "Add to Open Food Facts" link (see above).
  Kuba said a scanner would be good to have (chat, 2026-12-18); the
  dependency approval is still open.

## Recipe import from URLs

- Recipe sites usually embed schema.org `Recipe` JSON-LD
  (`recipeIngredient` as plain strings, optional `nutrition` with unit-bearing
  strings such as "240 calories", often wrapped in `@graph`).
- A static PWA on GitHub Pages cannot fetch other sites' HTML because of
  CORS, and a proxy would be a backend (D2). Options: (a) paste the
  ingredient list and parse lines locally ("200 g tvaroh", "2 vejce") into
  amount, unit, food, then match each line to the library with the user
  confirming; (b) paste JSON-LD copied from the page source (power-user path).
  Recipe nutrition published by sites is ignored or stored as `assumed`; we
  compute from matched ingredients.

---

## Ideas ranked

1. **Source and quality on every food and log entry** (MyFitnessPal, Kalorické
   Tabulky complaints): directly answers the trust problem and is required by
   rule 3; cheap to build into the M3d schema now, expensive to retrofit.
2. **Local Czech-aware food library with instant, diacritic-insensitive
   search and per-meal recents** (Kalorické Tabulky, MyFitnessPal): the core
   of fast logging; works offline.
3. **Hybrid data source**: label-typed own foods + bundled CC0 FDC generic
   subset with Czech names + optional OFF barcode lookup (v3, CORS-enabled,
   ≈ 76 % of 22k Czech products with nutrition filled) cached locally, with
   a link to add missing products to OFF; NutriDatabáze imported locally
   from Kuba's own download. Only
   combination that is legal, offline-capable and covers Czech products.
4. **Repeat last meal, copy meal, copy day, free quick-add**
   (MyFitnessPal): biggest time saver for a user who eats similar meals.
5. **Snapshot nutrients into each log entry; versioned food edits**
   (Kalorické Tabulky "cannot edit wrong entries"): fixes data in the library
   without silently rewriting past intake.
6. **Barcode scan via lazy-loaded, self-hosted zxing-wasm with manual EAN
   fallback**: only workable path on iOS; needs dependency approval.
7. **Recipes with cooked yield weight** (My Tefal batch cooking, MyFitnessPal
   recipes): accurate portions of batch-cooked food; also the building block
   for D24 leftovers.
8. **Planner: own foods only, lock and regenerate, shuffle one meal,
   objective switch, deterministic seeded engine** (Eat This Much): ready-made
   interaction model for D24 that keeps the engine pure and testable.
9. **Grocery list in base units with pack-size rounding, aisle grouping and
   pantry flags** (Samsung Food, Eat This Much, Supercook): fixes the two
   most common list complaints.
10. **Paste-to-import recipe parser and cook mode with wake lock and step
    timers** (Samsung Food, Tasty): honest substitute for URL import in a
    backend-less PWA; cook mode is a small 1.2 nicety.

## Open questions for Kuba

1. Do you have diary history in Kalorické Tabulky you want in the app? No
   export feature was found in their terms, Premium list or by search, so
   the route is a GDPR data-portability request (Art. 20) to the support
   address in their privacy policy, asking for a machine-readable file
   (CSV or JSON) with date, time, meal, food, amount, energy and macros,
   plus weight entries. If you see an export button in the app, tell us.
   Can you accept the answer above ("Can we use the Kalorické Tabulky
   database?") that their food database itself stays out of the app?
2. Are you OK with online Open Food Facts lookups by barcode (only the barcode
   leaves the device; results cached locally with attribution)? Or own foods
   and a bundled offline subset only? Should requests carry an app header
   without a contact e-mail (our default) or with one?
3. Do you want to contribute missing Czech products to Open Food Facts
   (needs a free OFF account)? Start with a link-out from the app, or later
   upload from inside the app with your own OFF login?
4. *Answered 2026-12-19:* Kuba pointed to the NutriDatabáze terms; they are
   summarised in the section "NutriDatabáze terms" above.
5. You said a barcode scanner would be good to have (chat, 2026-12-18).
   Approve `zxing-wasm` (MIT, ≈ 1 MiB wasm, lazy-loaded) as the runtime
   dependency for scanning on iPhone, or start with manual EAN entry only?
6. Do you have MyFitnessPal history worth importing? Its CSV export needs
   Premium; a privacy access request is free.
7. Food names: Czech only, or Czech plus English?
8. Do you want product facts (ingredients, additives, allergens) shown when
   scanning, FÉR-potravina style but without a score, or nutrients only?
9. Which cooking appliances do you use (e.g. a Tefal multicooker or air
   fryer)? This decides whether recipe appliance tags are worth adding.
10. For the 1.2 planner: should it consider food prices (budget), or only
    targets, preferences and prep batch size?
