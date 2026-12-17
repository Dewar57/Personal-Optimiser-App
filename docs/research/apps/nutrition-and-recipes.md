# Nutrition tracking and recipe apps (part A3)

Scope: eight apps from Kuba's *Performance Tracker* list that log food or
plan and cook meals: MyFitnessPal, Kalorické Tabulky, FÉR potravina, Eat This
Much, Samsung Food, Supercook, Tasty and My Tefal. The goal is input for the
M3d food log (spec D25, open questions in §8: food database source, barcode
scanning on iOS Safari, offline use) and the 1.2 meal planner and grocery list
(D24). Each app is described in our own words for features and UX only; no
text, data, code or branding is copied (D25). Food databases owned by these
apps are proprietary and are **not** an option as a data source for us; the
sections on data licensing cover what we may use instead.

Date: 2026-12-17.
Sources: web search (app store listings, help centres, reviews and press as
returned by search; app stores and most app sites cannot be fetched from the
container) + raw.githubusercontent.com (zxing-wasm README and package.json).
Store ratings and prices come from search snippets of differing dates; treat
them as indicative.

## Key takeaways for our app

1. **Data source is the trust problem, not the UI.** MyFitnessPal's and
   Kalorické Tabulky's biggest complaints are wrong crowd-sourced entries, and
   MyFitnessPal's "verified" check mark is reported to mean "popular" for user
   entries. Our answer fits rule 3 directly: every food carries a visible
   source (`label`, `fdc`, `off`, `own`, `estimate`) and a quality, and the day
   total inherits the weakest relevant quality.
2. **A hybrid, local-first food library is feasible without any proprietary
   data**: own foods typed from the label (best quality for packaged Czech
   products), a bundled generic subset from USDA FoodData Central (CC0, needs
   Czech names), and optional online Open Food Facts lookup by barcode, cached
   locally with attribution (ODbL). The Czech national composition database
   (NutriDatabáze, ÚZEI) would be the best generic source for Czech foods, but
   its licence is unknown.
3. **Kalorické Tabulky has no official API or export** that search could find;
   only an unofficial reverse-engineered script exists. We must not scrape it.
   If Kuba has years of diary data there, a GDPR data-portability request is
   the clean route (open question).
4. **Barcode scanning on iPhone needs a WebAssembly decoder.** iOS Safari still
   ships `BarcodeDetector` only behind a disabled flag. `zxing-wasm` (MIT,
   reads EAN-13/EAN-8, reader wasm ≈ 1.04 MiB) works, but it is a new runtime
   dependency (rule 10) and its wasm must be self-hosted for offline use
   (default loads from a CDN).
5. **Speed comes from repetition, not search.** The fastest flows found are
   "repeat what I ate in this meal last time" (MyFitnessPal swipe), copy meal,
   recents/frequents per meal. MyFitnessPal puts macro quick-add and barcode
   behind a paywall, which users resent; for us these are free core features.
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
  - Very large, largely crowd-sourced food database; entries carry a green
    check mark meant to signal verification.
  - Diary by meal (breakfast, lunch, dinner, snacks) with daily calorie and
    macro totals versus goal.
  - Barcode scan, Meal Scan (photo) and Voice Log: all Premium in 2026 (barcode
    moved behind the paywall around 2022, per several reviews).
  - Quick Add calories (free) and Quick Add macros (Premium).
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
  - − Wrong entries everywhere, including check-marked ones; users report the
    check mark on user entries reflects upvotes, not accuracy. MyFitnessPal's
    own help says entries can be inaccurate. (Much of the loudest criticism
    online comes from competitor blogs; treat their error-rate figures as
    unverified.)
  - − Paywalls on barcode and macro quick-add; ads in the free tier.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Source badge on every food and logged item (`label` / `fdc` / `off` / `own` / `estimate`), with quality per rule 3; no generic "verified" tick | Nutrition | S | fits (rule 3) |
| "Repeat last <meal>" one-tap action on each meal header, plus copy meal and copy day to another date | Nutrition | S | fits |
| Recents and frequents ranked by meal slot and time of day, but searchable across all meals (fixes the leftovers problem) | Nutrition | S | fits |
| Quick-add kcal and macros free, logged as quality `estimated` with an optional note | Nutrition | S | fits (D25) |
| Photo-now-log-later: store a placeholder entry with a time and note, fill in later; no AI photo estimation | Nutrition | S | fits; AI photo estimate would need an external service (backend / cloud), out of scope |
| Voice log | Nutrition | M | needs owner decision; speech recognition in iOS PWA is limited and parsing needs a model |

- **Sources**:
  - https://support.myfitnesspal.com/hc/en-us/articles/360032625951-what-are-the-features-of-myfitnesspal-premium
  - https://support.myfitnesspal.com/hc/en-us/articles/360032273292-What-does-the-check-mark-mean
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
  Android) by Dine4Fit, a.s.; sold abroad as "Calorie-counter by Dine4Fit".
  Free with ads; Premium subscriptions (App Store CZ lists roughly
  179–399 CZK depending on length). Press reports 0.8–1.5 million monthly users
  and over five million registrations (figures from different dates).
- **Use case & user**: the default food diary in Czechia and Slovakia; people
  who want local supermarket products and Czech dishes findable by name or
  barcode.
- **Core features**:
  - Large database with Czech and Slovak branded products, restaurant meals,
    home recipes (a third-party tracker cites over 300,000 foods; not an
    official figure). Barcode scan of packaged products.
  - Diary, recipes, statistics, weight tracking, activities; web and app share
    one account.
  - Premium unlocks more detailed nutrients (users mention salt) and more
    detailed statistics, and removes ads.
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
- **Data access and licensing**:
  - No official public API or export was found. One unofficial GitHub script
    logs in with a hashed password and reads or writes body weight only; it
    relies on undocumented endpoints.
  - The database is proprietary. We must not scrape it or copy values from it.
    Kuba's **own** diary data is his personal data; a GDPR Art. 20
    data-portability request to Dine4Fit (or an in-app export, if one exists)
    is the clean way to bring his history into our app.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Czech-first food names with diacritic-insensitive, word-prefix search ("rohl pol" → "Rohlík … polotučný") | Nutrition | S | fits |
| Label-entry form in the order of an EU nutrition label (energy kJ and kcal, fat, of which saturates, carbohydrate, of which sugars, fibre, protein, salt) per 100 g, with kJ→kcal check; quality `measured from label` | Nutrition | S | fits (D24/D25 "values from a label") |
| Edit any food in our library at any time, with the edit versioned so past logs keep the values used at the time (snapshot nutrients into the log entry) | Nutrition | M | fits (rule 4 spirit: changes must not rewrite history) |
| Import adapter for Kalorické Tabulky diary history if Kuba obtains an export | Nutrition / Energy | M | needs owner decision (depends on what the export looks like) |
| Work fully offline (library local in Dexie) | Nutrition | M | fits (D2, D3) |

- **Sources**:
  - https://www.kaloricketabulky.cz/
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
| Open Food Facts | Crowd-sourced branded products by barcode, many EU products | Database ODbL (attribution + share-alike), product images CC BY-SA; API rate limits 100 product reads/min, 10 searches/min; apps must identify themselves | Partial: Czech pages exist; one source shows thousands of products with a Czech link, but no reliable Czech total was found | Crowd data → quality `assumed` until checked against the label in hand. Online lookup by barcode, then store a local copy with source, date and "© Open Food Facts contributors" attribution. If we ever publish a bundled OFF subset (e.g. in the GitHub Pages build), that subset must be ODbL. The lookup sends only the barcode, no personal data. CORS and how to identify a browser app (User-Agent cannot always be set from browsers) to be verified in the M3d plan. |
| NutriDatabáze.cz (Czech food composition database, ÚZEI) | Czech generic foods and dishes, EuroFIR-based, version 10.25 (2025) | Unknown; a 2013 project record mentions CSV and EuroFIR XML export | Best for generic Czech foods | Ask ÚZEI or read its terms before any use. |
| Kalorické Tabulky, MyFitnessPal, FÉR potravina | Their own databases | Proprietary | — | Not usable. Do not scrape. Only Kuba's own diary data via an export/GDPR request. |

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
  (online only) Open Food Facts.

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
   subset with Czech names + optional OFF barcode lookup cached locally;
   ask about NutriDatabáze. Only combination that is legal, offline-capable
   and covers Czech products.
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

1. Do you have diary history in Kalorické Tabulky you want in the app? If yes,
   check whether the app or website offers an export; otherwise a GDPR
   data-portability request to Dine4Fit is the clean route. No scraping.
2. Are you OK with online Open Food Facts lookups by barcode (only the barcode
   leaves the device; results cached locally with attribution)? Or own foods
   and a bundled offline subset only?
3. May we ask ÚZEI about the licence of NutriDatabáze.cz (Czech national food
   composition data)? It would be the best generic source for Czech foods.
4. Approve `zxing-wasm` (MIT, ≈ 1 MiB wasm, lazy-loaded) as a runtime
   dependency for barcode scanning on iPhone, or start with manual EAN entry
   only?
5. Food names: Czech only, or Czech plus English?
6. Do you want product facts (ingredients, additives, allergens) shown when
   scanning, FÉR-potravina style but without a score, or nutrients only?
7. Which cooking appliances do you use (e.g. a Tefal multicooker or air
   fryer)? This decides whether recipe appliance tags are worth adding.
8. For the 1.2 planner: should it consider food prices (budget), or only
   targets, preferences and prep batch size?
