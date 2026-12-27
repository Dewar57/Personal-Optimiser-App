# Recipe import from a link, and the Tefal Cook4Me Connect

Status: research note and proposal, 2026-12-19. Kuba agreed with the
strategy below on 2026-12-19 (paste first, then links through the Pi,
Cook4Me as manual-mode steps). Its place was decided on 2026-12-25: part 1 of 1.2, which since 2026-12-27 comes before 1.0, after the food storage step (decision 67).
Corrections from the review of four recipe projects (recipe data that is not valid
JSON, amounts at the end of a line, addresses the route must refuse) are in
[`repos/recipes.md`](repos/recipes.md). Builds on the M3d recipe model (ingredients in grams, cooked
yield weight) and the M3s server (D28).

## What Kuba asked

Paste a link to a recipe on any website, see its nutrition values, and add
the foods to cook to the database; maybe a recipe creator that works with
the Tefal Cook4Me Connect, "something similar is in the Samsung Food app".

## What the references do

**Samsung Food** (App Store listing, read 2026-12-19; its website refuses
automated readers):

- "Save any recipe from any website and make it your own";
- nutrition information and health scores on about 218,500 recipes;
- "Smart recipe customization — adjust servings, swap ingredients, or tweak
  nutrition" is listed under the paid Samsung Food+;
- recipes can send cooking settings to Samsung ovens through SmartThings
  Cooking (Samsung's own pages say this works only on Samsung ovens with
  SmartThings).

It is a cloud service: the page is fetched and parsed on Samsung's servers.
Its health scores conflict with rule 6 and are not copied
(`apps/nutrition-and-recipes.md`).

**My Tefal** (App Store listing, Czech store, read 2026-12-19): step-by-step
recipes for Tefal multicookers (Cook4Me), Easy Fry and Optigrill, adjusted
to the number of portions; a search by what is in the fridge; shopping
lists from recipes; collections; "Create your own recipes and make them
accessible to the whole community"; editing a recipe's ingredients and
saving it as a new recipe. The listing does not mention nutrition values,
importing from websites, exporting, or any interface for other apps.

**Cook4Me Connect** (Tefal UK manual and FAQ page, read 2026-12-19): the
cooker pairs with a phone or tablet over **Bluetooth**; the app is named
"My Cook4Me" there, with "more than 100" guided recipes. An internet
connection is needed only to download the app and sign in, not to use the
connection. The cooker has six manual cooking modes, delayed start and
keep-warm. Only one phone can be connected at a time.

**Own recipes:** Kuba confirmed on 2026-12-19 that he can create recipes
inside the Tefal app for his cooker. Tefal's Australian pages (which could
not be opened from this environment) describe the creation flow as ending
with an e-mail about the recipe's status, which suggests a review before a
recipe is published to the community; not checked.

## What a web page offers

Most large recipe sites publish the recipe as structured data
(schema.org `Recipe` in JSON-LD), because search engines use it for recipe
results. Its fields include the name, `recipeIngredient` (one text line per
ingredient), `recipeYield` (servings), `recipeInstructions`, times, and
sometimes `nutrition` (the site's own figures). Whether Kuba's usual Czech
sites carry it is checked in the spike below, on links he picks.

## Why a link cannot simply be opened by the app

The app is a static site on GitHub Pages running in the browser. A browser
blocks a page from reading another site's content unless that site allows
it (CORS), and recipe sites do not. A static PWA therefore cannot fetch a
recipe page by itself. The options:

| Option | How | Verdict |
| --- | --- | --- |
| A. Own server fetches the page | The PocketBase server on Kuba's Pi (D28) gets a small route: the app sends the link, the server downloads the page and returns only the JSON-LD block (or the plain HTML). The server already has the owner's login, so nobody else can use it as a proxy. | **Proposed.** No third party sees what Kuba cooks. Needs Tailscale connected, like sync. |
| B. Paste the ingredient text | Kuba copies the ingredient list from the page and pastes it into the app. | **Proposed as the first step.** Works offline and without the server, on every device. |
| C. Share from Safari to the app | iOS web apps cannot be a share target: Safari does not support the Web Share Target API (known browser limit, recheck at build time). | Not possible on iPhone. |
| D. A public CORS proxy or a recipe API | A third-party service fetches the page. | Rejected: a third party sees every recipe link, and D2/D28 rule out third-party services for personal data. |

## From ingredient lines to nutrition values

1. **Parse each line** ("200 g hladké mouky", "2 lžíce olivového oleje",
   "1 cibule", "sůl") into amount, unit and food text. Grams and kilograms
   are direct; millilitres and litres use a density (water 1 g/ml unless
   the food has its own); spoons and cups use the usual volumes (lžíce
   15 ml, lžička 5 ml), labelled as conventions; pieces ("1 cibule") need a
   typical weight per piece, entered once per food and labelled `assumed`.
2. **Match each line to a food** in the library with the M3d search
   (Czech, diacritic-insensitive, English names too). The best match is
   preselected; Kuba confirms or picks another, once per line. The choice
   is remembered for the next import.
3. **Unmatched or unparsed lines stay visible** as "not counted", and the
   total says so ("8 of 9 ingredients counted"). Nothing is filled in with
   a guess (rule 3). "Sůl, pepř podle chuti" is counted as zero only if
   Kuba says so.
4. **Quality:** each ingredient inherits the food's quality, capped by the
   unit: weighed amounts keep it, volumes and spoons cap at `estimated`,
   pieces and "a pinch" cap at `assumed`. The recipe total is the weakest,
   as for a logged day.
5. **The site's own nutrition figures**, when present, are shown beside
   ours as "the site says", never used as the value: their method is
   unknown.
6. **Cooked yield:** weighing the finished pot gives nutrients per 100 g of
   the dish (M3d `cookedYieldG`), which is what a batch cook logs.
7. The result is an ordinary M3d recipe (`kind: 'recipe'`), editable, with
   the source link kept. Ingredient lists are facts. The instructions are
   the author's text, so the app keeps the link and, at most, a private
   copy of the steps in Kuba's own database. Nothing goes into the repo,
   and the app never republishes a recipe.

## Cook4Me: what "support" can honestly mean

- **No device control from our app.** The cooker talks only to Tefal's app
  over Bluetooth, through an undocumented protocol. Safari on iOS has no
  Web Bluetooth (a known WebKit limit), so a web app on the iPhone cannot
  reach the cooker at all.
  Reverse-engineering the protocol would be fragile and legally unclear, and
  no public project doing it was found (search, 2026-12-19). Not proposed.
- **What we can do:**
  - Recipe steps in our recipe editor can carry an optional cooker step
    ("Cook4Me manual: pressure cook 8 min"; "brown 5 min"), so a recipe can
    be followed in the cooker's manual modes with the phone showing our
    steps.
  - A recipe from the My Tefal app is logged by entering its ingredients in
    our recipe editor (or pasting them, option B), then weighing the cooked
    dish. Its nutrition then comes from our food data.
  - If Kuba builds his own recipe in My Tefal to cook it in guided mode, the
    two apps hold separate copies; there is no sync between them.

## Proposal

A small milestone after M3s and M3d (it needs the food library for
matching and the server for links), or a part of the 1.2 meal-planner
milestone (D24), in this order:

1. Paste import (option B): parser, matching, coverage line, quality.
   Pure functions plus the existing recipe editor. Czech and English unit
   words.
2. Spike: Kuba sends 5–10 links from the sites he uses; check which carry
   JSON-LD `Recipe` data and how their ingredient lines look. The result
   decides how much HTML fallback the server route needs.
3. Link import (option A): one PocketBase route (a JS hook; its HTTP client
   is checked against the pinned version) that fetches a page for the
   signed-in owner, with a size limit and a time-out, and
   returns the JSON-LD; the app reuses step 1 on `recipeIngredient`.
4. Optional cooker steps in the recipe editor.

No new runtime dependency: the JSON-LD is plain JSON, and the parser is our
own code. **[decision]** milestone and order; whether the Cook4Me steps are
worth having.
