# Plan: design step 2 (Food day, Add food, Amount)

Status: **written 2026-12-30 with Kuba's answers** (§12), PR #151. **Finished 2026-12-31:** all 10 commits are built (§9). Demo note: `2026-12-31-design-step-2-demo.md`.
Base: `main` after PR #150. Spec D25, D32 and D37. Inputs: `2026-12-25-ui-design.md` (called *the design* here), `2026-12-27-ui-audit.md`,
`docs/roadmap/food-follow-ups.md`, decision 58, and the code on `main`.

**Goal.** Logging food gets faster, and Food shows the day and the week at a glance. A known food again takes 2 taps instead of 3.

**No storage change:** no Dexie version, no new backup version. Everything here fits in the records of today; each line was checked against the food schema (§8).
**No new runtime dependency.**

## 1. Scope

| In step 2 | What exactly | Line |
| --- | --- | --- |
| Add food | `+` logs the last amount and the list stays open, with Undo; *Recent*, *Favourites*, *Recipes*; the meal in the title | `d-2` |
| | The last such meal as one row | `d-17` |
| | A barcode number typed into the search finds the food | `d-3`, this part only |
| Food day | Every meal with its sums and its own `+`; bars; *Eaten / Left*; a thin line with the totals while scrolling; `▤ Foods` and `⋮` | `d-4` |
| Week strip on Food | Kcal of each day, made up of the macros | Decision 58 |
| Amount | New order, a part of a serving (typed since Q21), *Log and next*. "450−120" was dropped (Q20) | `d-27`, `d-2` |
| | The day after this entry, and the star | `d-8`, without sugars, saturated fat and salt |
| Scan | Values "as sold"; one portion from Open Food Facts | `d-19`, `d-20` |
| Food editor | Spoon, cup and scoop | `b-59`, spoons only |

| Left to later | Where |
| --- | --- |
| *Frequent* as a fourth list, search at the bottom, search on the day | Rest of `d-3`, decision 44 |
| Several foods at once | `d-1`, after some weeks with `d-2` |
| Tap a bar to see the day's foods | `d-7` |
| Sugars, saturated fat, salt; "piece (150 g)" on an entry; food icons; recipe portions | Food storage step (`d-5`, `d-6`, `d-10`, `d-23` to `d-25`) |
| Vitamins and minerals; water from drinks | `d-11`; water needs a rule for what counts, so not here |
| "Last 7 days" row of the audit §4 | Not planned: the weekly average already has its home on Body (one home per number) |

## 2. Taps

Counted as in the M3d plan §1: a press, or typing into one field, starting on the Food tab.

| Task | Now | Goal | Path in step 2 | From commit |
| --- | ---: | ---: | --- | --- |
| T1 Recent food, last amount | 3 | **2** | `+` on the meal → `+` on the food | 1 |
| Three known foods in one meal | 9 | **4** | `+` on the meal → `+` `+` `+` | 1 |
| T2 Search, other amount | 5 | 5 | `+` → type → food → grams → *Log* | 1 |
| T3 Scan a known product | 3 | 3 | `+` → scan → *Log* | 1 |
| T4 Quick add, kcal and protein | 4 | **5** | `+` → `⚡` → kcal → protein → *Log* | 3 |
| T5 Yesterday's meal again | 3 | **2** | `+` on the meal → *Add* on its row | 2 |
| Half a portion, food logged by portion last time | – | 4 | `+` → food → 0,5 → *Log* | 6 |

- Until commit 3 the first tap was the button *Add* instead of the meal's `+`; the numbers are the same.
- T4 gets longer, as settled in the design §6: quick add then has one place instead of two.
- Each budget stays a Testing Library test; T1, T4 and T5 are also counted as touches in `e2e/food.spec.ts`.

## 3. Add food

`#/food/add/<meal>`, from top to bottom:

1. **Title** "Add to Snacks ⌄": the phone's own picker changes the meal. Below it the date. `‹` leads to the day.
2. **Search**, with *Scan* and *Quick add* (`⚡`) beside it as buttons of 44 px. The field no longer takes the focus by itself, so the keypad does not cover the list.
3. **The last such meal** (commit 2): "Breakfast yesterday · 4 foods · 520 kcal" with *Add*.
4. **Recent · Favourites · Recipes**, one list at a time, *Recent* first. An empty list says so in one line.
5. **Rows:** name, below it "120 g · 107 kcal · 1 g protein" and `+`. A tap on the name opens *Amount*. A food never logged shows kcal per 100 g and has no `+`.

### What `+` does

**`+` logs exactly what opening the food and tapping *Log* at once would log.** So one function makes both entries, and a test compares them.

- **Amount:** the last one in this meal, else the last one in any meal, only in the unit that the food has now. It keeps how it was known (weighed, portion, guess), as Q38 decided.
  *Amount* is filled in by the same rule; today it takes the last one of any meal.
- **Values** are those of the food now, and the row shows them before the tap. A missing protein is "protein not known".
- **Time and meal:** the time of the tap and the open meal; on a past day no time.
- **Yerba mate:** the leaf as last time, without a length, because the length is never copied (rule 3).
- **The list stays as it is** while the page is open: a logged food does not jump to the top under the finger.
- **A double tap logs once.** The button shows a tick for one second and does nothing in that time; after that a tap logs one more.

### Undo of a logged entry

The line above the tab bar says "Logged: Banana, 120 g · Undo" for 8 seconds, as after a delete. A new `+` replaces it, and the entry before it stays and can be deleted on the day.
Undo deletes the entry only if it is still as it was logged; otherwise nothing changes and the line says so. Sync sees a normal new entry and a normal delete.

**As built (commit 1):**

- The row and the day use the same words, so a row also has the caffeine, where there is some, and the quality: "60 ml · 0 kcal · 0 g protein · 80 mg caffeine · assumed".
- The meal in the title is the one of the clock when the page was opened, and stays while it is open, also when the clock moves on to the next meal. After midnight the page goes on with the new day.
- The order of the search results stays as well.
- After Undo the line says "Removed again: Banana, 120 g", else "It was changed meanwhile, so it stays: …" or "It is deleted already: …".

### The last such meal

- It is the latest day before the picked one with food in this meal: "yesterday", else "Mon 21 Dec". No row without one.
- The kcal are what the copy will log, so with the present values of the foods (Q55). Times are copied as they are, as now.
- *Add* copies at once, also into a meal that has entries, and Undo takes back all copied entries together. This replaces *Confirm copy* (Q56), also on the page *Copy from another day*; design step 1 §6 planned it so.
- After the tap the row is gone until the page is opened again, so the meal is not copied twice by accident.

**As built (commit 2):**

- The row also names the quality of the sum, as every row does: "4 foods · 520 kcal · estimated". Every entry counts as one food, a quick add too.
- "Yesterday" is always the day before the current one. On a past day the row names the date, so for 15 December it says "Mon 14 Dec".
- The button shows its tick for 0.4 seconds, then the row goes. So the second tap of a double tap does not land on the list that moves up. The row is gone for this meal and day; another meal has its own row. It does not come back after Undo.
- The line says "Logged: Breakfast, 4 foods"; from *Copy from another day* also "Logged: Whole day, 12 foods". After Undo: "Removed again: …", or "Removed again, but 1 was changed meanwhile and stays: …". Undo takes all entries back in one step or none.
- If one entry cannot be copied, nothing is, and the page says why.

### Search

- As now: results while typing, *New food "…"* below them. Results have `+` too, when the food was logged before.
- **A barcode** (8, 12 or 13 digits with the right check digit, spaces allowed): the food of the library that has it is the result. If there is none, one row says "Look up 8594… on Open Food Facts".
  **Nothing is sent before that tap**, and then only the barcode. It opens `#/food/scan/<meal>/<barcode>`, which goes on as after a scan. A wrong check digit is searched as text and shows a hint.

**As built (commit 8):**

- The row says "Look up 8590000000015 on Open Food Facts", below it "Not in your library. Only the barcode is sent." It is a button, not a link.
- For a right barcode there is no *New food "…"*, because a number is no name. The look-up leads to a new food with the barcode filled in, also offline or when Open Food Facts does not have it.
- **The tap is remembered in the page only, not in the address.** So a reload, a link or *forward* to `#/food/scan/<meal>/<barcode>` sends nothing: the page looks into the library, and for an unknown number says so and has the
  button *Look up on Open Food Facts*. A number that is in the library by then goes on to its amount. An address with a wrong number opens the camera, like the one without a number.
- Two foods with the same barcode are both results, the last changed first. An archived one is a result only when no active food has the number. The search and the scan share one function (`foodsWithBarcode`), so they cannot differ.
- The hint, "Not a valid barcode: type all 8, 12 or 13 digits and check them.", stands from the 8th digit on until the number is right, so it does not come and go while a long number is typed.
- MacroFactor: its help centre says nothing about typing a number into the search (looked up 2026-12-31). Its way for an unknown barcode, a new food that keeps the barcode, is the one the app already has.

## 4. The Food day

![The week strip and the Food day](2026-12-30-design-step-2/week-strip.png)

*A drawing with invented numbers.*

1. **Header:** date, sync line, `▤ Foods` (the library with recipes and supplements) and `⋮` with *Copy from another day*. The four buttons of today go.
2. **Week strip** (§5). The button *Today* on another day is already there.
3. **Lead card:** the kcal as the large number, *Eaten / Left*, and five bars: energy, protein, carbs, fat, fibre. A line is a target, a zone a recommended band, both with numbers beside them.
   One small line has confidence and the evidence mark. The notes that exist stay: what is not known, "Targets are for …", the kind of a range, missing targets. Alcohol and caffeine keep their lines.
4. **Meals:** all of the settings, also empty ones ("nothing yet"), each with "380 kcal · 36 g protein" and `+`. A protein sum with unknown entries has `≥`.
   An entry shows its name, time, amount, quality and caffeine; kcal and protein stand on the right. A tap opens it, as now.
5. **Day status,** the last line: what the day does for the TDEE, in today's words, and a picker *Automatic, Complete, Incomplete*. The sentence about 500 kcal stays.

**As built (commit 3):** points 1, 4 and 5. The lead card followed with commit 4 (below).

- **Header:** *(changed with commit 5, Kuba, 2026-12-30: the word is gone, because it moved the sign out of line with `⋮`. The sign is now an open book with fork and knife; the page is called *Food library* since then, and a screen reader says the same.)* The word *Foods* stands below its sign, as in the tab bar. Beside it there is no room next to a day with its year and the button *Today*. `⋮` opens a sheet from the bottom, as every choice in the app.
  A page below it says "Back to Food library".
- **Meals:** `+` opens *Add food* for that meal, also when the clock is in another one. A sum where no entry states its protein says "protein not known". A meal removed from the settings shows its entries and sums under its id, without a `+`,
  because nothing can be added to it. The page *Copy from another day* still lists only meals with entries.
- **Day status:** a card of its own after the meals, with three buttons side by side, like the training day on Today. *Automatic* means no mark. A tap on the picked state writes nothing. A day without food has only the sentence, unless it has a mark (Q11).
- `‹` on *Quick add* leads to the day, as before.

**Eaten / Left.** *Left* changes the numbers, not the bars: "1,041 kcal left", "27–59 g left" for a band. Above a target it says "130 over" in the normal text colour, without a verdict. Where something is not known, it says
"at most … left". Without a target there is no switch. The choice is kept on the device, like the look (`localStorage`).

**The thin line** appears below the clock once the large number has left the screen: "1,109 of 2,150 kcal · 100 g protein". It covers no button, and a screen reader does not read it a second time.

**Bars on Today:** protein, carbs and fat get the same colours there (Q7). The energy bar and the pyramid keep the colour of Food.

**As built (commit 4):** point 3, *Eaten / Left*, the thin line, and the colours of §5.

- **Card:** as in the drawing, so without a visible title; a screen reader still has the heading "Totals". The numbers have their unit ("100 g of 127–159 g"). Without targets there are words and numbers, but no bars.
  The line "In the week above …" comes with the strip in commit 5.
- **Left:** "27–59 g left" takes the place of eaten and target, so the bars keep their width; *Eaten* shows the target number again. Inside a band it says "0–19 g left", up to the end of the band. "Over" counts from the end of the band and has its unit: "130 kcal over",
  "≥ 11 g over" where something is not known. It counts with the rounded numbers on the screen, so eaten and left add up. A nutrient that no entry states stays "not known".
  In the morning, without food, the whole target is left. On a day marked incomplete every number has "at most".
- **Past day:** always *Eaten*, without the switch (Q12).
- **Kcal from the day log** (Q13): also in the thin line. With *Left* a macro then says "at most … left", or "–" without food, because something was eaten that the food log does not know.
- **Thin line:** always says what was eaten, also with *Left*. It is as wide as the screen and about 28 px high. A button that scrolls half under it still takes the tap, because taps go through the line.

## 5. The week strip on Food (decision 58)

Today keeps the pyramids. On Food each day has a bar with its kcal below it. One component draws both strips; only the mark of the day differs, so arrows, keyboard and picked day stay the same.

### What a bar is made of

- **The height is the logged kcal,** the same number as the large one of that day. The factors below never change it.
- **From the bottom: protein, carbs, fat, fibre, then the rest.** Protein stands on the base line, so it can be compared from day to day.
- **The split** uses 4 kcal per g of protein and of carbohydrate, 9 of fat, 2 of fibre: the factors of Reg. (EU) 1169/2011 Annex XIV, which the register already has. It is worked out for each entry, then added up:
  - macros explain less than the kcal: the difference is **rest**;
  - macros explain more (rounding on the label, USDA's own factors): the parts of this entry are made smaller together until they fit its kcal;
  - a macro that is not known counts as nothing, so its energy is in the rest. It is never guessed (rule 3).
- **The rest is striped grey** and is never spread over the macros. It holds quick adds without macros, alcohol, values that are not known, and small differences from rounding. Known alcohol is named in words with 7 kcal per g.
- **A day with only kcal in the old day log** is all rest.
- **Rounded:** every part has rounded corners like the rest of the app (Kuba, Q9): 4 px, or half its height where it is lower. So fibre looks almost like a line.
- **Small parts:** fibre is only 2 to 3 % of the energy, about 1 px. A known part is at least 2 px high and the largest part gives the difference, so the full height stays right. A rest under 2 px is not drawn, only told in words.
- **The scale** starts at 0 and is the same for the seven days: up to the highest day or target of the shown week. The space for the bars always has the same height.

It is a new pure function, `macro-energy-v1`, in `src/engines/nutrition/`, with unit tests. Its quality is that of the day's total, at best `estimated`.

### Target, incomplete days, today

| Day | Bar | Number | For a screen reader |
| --- | --- | --- | --- |
| Counts for the TDEE | Full | `2,140` | "Monday 21.12.2026, 2,140 kcal, target 2,150: protein 600, carbs 840, fat 585, fibre 60, not explained 55 kcal" |
| Marked incomplete, or a past day under 500 kcal that is not marked complete | A dashed line on top | `≥ 1,240` | "… at least 1,240 kcal, does not count for the TDEE" |
| Today | As it is so far, no mark | `1,109` | "… so far" |
| Nothing logged | None | `–` | "nothing logged" |
| Future | None, pale, cannot be picked | – | As now |

- **The target** is a short line in the text colour behind the bar, at the target the app gave on that day (goal and data of then, as the card shows it). No TDEE, no line. Range, confidence and evidence stand on the card of the
  picked day, so nothing is said without them. No colour changes above the line (design rule 8).
- **Speed:** seven targets mean seven energy views. The commit measures it with the demo year and the processor slowed down four times: a tab still opens within 100 ms. If not, only the picked day has a line.

**As built (commit 5):**

- **Space:** 52 px for the highest day or target, and 4 px above it for the dashed line. The target line is wider than the bar and has a gap around the bar, so it also shows in the red theme.
- **Low bars:** where a day is too low for all its parts at 2 px, the largest ones stay (738 kcal beside 3,500: protein, carbs, fat). If one part cannot give all the difference, the next larger one gives too. A rest of 2 to 4 px has only stripes and no
  edge, because with an edge it looked like the line of fibre in the red theme.
- **Number:** `≥` stands close to the number, so that "≥ 1,240" fits on one line at 390 px. With a wide font at 360 px it takes two lines, and the bars stay on one base line.
- **Words:** as in the table, also with "from the day log" where those kcal count, "of it about 140 from alcohol" after the rest, and the target on a day without food. Once today is marked complete, "so far" goes away.
- **Line on the card:** below the notes, with the evidence mark (unknown, a convention); on a day with known alcohol it says how many kcal of the striped part come from it. The parts keep their amounts as they are, so on a day that does not
  count only the kcal have `≥`, not the macros.
- **`≥` on Today** (Q15): the large number there comes from the same place, so it has the `≥` too: "≥ 320 of 2,150 kcal".
- **Data:** the strip reads only the 42 days that the targets of its week look at, and remembers a week it has shown. A test compares its kcal and targets with those of the card, day by day, with the demo year.
- **Speed** (demo year, processor slowed down four times): the seven targets take about 10 ms. Food opens in 250 to 310 ms and did so in about 250 ms before this commit; the difference is within the noise, and at full speed it is about 60 ms.
  So the 100 ms were not kept before either, and fewer lines would not help. Kuba kept all seven (Q16); the opening itself is `x-25` in `docs/roadmap/later.md`.

### Colours

New names in `src/styles/themes.css`. They belong to the background, not to a set, so protein is red in Neon and Cool too.

| Name | White | Beige | Grey | Black | Red theme |
| --- | --- | --- | --- | --- | --- |
| `macro-protein` | `#EB4034` | `#EB4034` | `#FF6257` | `#EB4034` | `#F50000` |
| `macro-carbs` | `#F5C400` | `#F5C400` | `#F2C93A` | `#F2C93A` | `#A00000` |
| `macro-carbs-edge` | `#8A6600` | `#8A6600` | as the fill | as the fill | `#F50000` |
| `macro-fat` | `#1F6FC9` | `#1F6FC9` | `#5AA5F5` | `#5AA5F5` | `#480000` |
| `macro-fat-edge` | as the fill | as the fill | as the fill | as the fill | `#F50000` |
| `macro-fibre` | `#117A1F` | `#117A1F` | `#3ECB55` | `#3ECB55` | `#F50000` |
| `macro-rest`, striped | `#767B82` | `#857962` | `#A3A3A3` | `#A3A3A3` | `#F50000` |

Lowest contrast, calculated for this plan; the rule is 3 : 1 for a bar:

| On page, card and empty bar | White | Beige | Grey | Black | Red theme |
| --- | ---: | ---: | ---: | ---: | ---: |
| Protein | 3.2 | 3.1 | 3.1 | 3.4 | 3.7 |
| Carbs (light and red: the edge) | 4.2 | 4.1 | 5.8 | 8.5 | 3.7 |
| Fat (red: the edge) | 4.0 | 3.9 | 3.6 | 5.3 | 3.7 |
| Fibre | 4.4 | 4.2 | 4.3 | 6.4 | 3.7 |
| Rest | 3.4 | 3.3 | 3.6 | 5.4 | 3.7 |

- **Yellow on white** has only 1.5 : 1. So it gets a dark edge on white and beige instead of turning brown.
- **Protein on grey** is a little lighter than Kuba's `#EB4034`, which has 2.3 : 1 on the empty bar there.
- **Errors and delete get a purer red** (Kuba, Q1), so that the two reds differ. `#FF0000` is too weak as text on white (4.0 : 1) and on a grey card (3.6 : 1); the rule for text is 4.5. So `danger` becomes `#D60000` on white and beige (at least
  4.8 : 1) and `#FF0000` on black (4.65 : 1). Grey keeps `#FF6B6B`, because no purer red is light enough there.
- **No text and no button is ever in a macro colour.** Red text still means delete or error, and a red bar is always protein.

**Never by colour alone:** the order is always the same, with a gap of 1 px between the parts. The bars of the card stand below the strip in the same order with word and number, so they are its legend, and one line says how to read it. The rest is
striped, an incomplete day has a dashed line and `≥`. **In the red theme** the parts are three shades of red:
protein bright, carbs medium, fat dark, fibre a thin bright line. Carbs and fat have a bright edge of 1 px, because their fill alone is too dark on black. No lines and no dots (Kuba, Q9). The bars with the amounts have the same shades, with word and
number beside them, so they are the legend there too; so have the small bars on Today. The shades differ in brightness, so they should also stay apart under the phone's red filter; Kuba looks after commit 4 (P27).

**Tests:** the table test of the themes gets the new names (3 : 1 on page, card and `track`; `danger` 4.5 : 1 as text), and the red theme stays without green and blue.

## 6. Amount

`#/food/amount/<food>/<meal>` and `#/food/entry/<entry>`, one form for both:

1. **Title** with the food, the star (commit 7) and `‹` to where it was opened: *Add food* for a new entry, the day for a logged one.
2. **Amount:** the number field with its unit, "last time 250 g", *Estimated*, and below them kcal, protein, carbs, fat and fibre while typing, with the quality.
3. **Servings as buttons** (Q5), up to four; the others are behind *More*. The last portion used comes first.
4. **After a tap on a serving:** ¼ · ½ · ¾ · 1, and `−` / `+`.
5. **The day after this** (commit 7).
6. **Time and meal,** *Edit food*, and *Delete* for a logged entry, as now.

***Log* and *Log and next*** stand in the line of the amount, because the keypad covers the end of the form. *Log* leads to the day, *Log and next* back to the list of the meal. A logged entry has *Save* only. The mate fields and the note on peel and bones stay.

**Quarters (`d-27`).** The four buttons set the count; `−` and `+` change it by one and keep the part, so ½ and `+` make 1½. The smallest count is ¼. The entry keeps its grams and is saved as `serving`, so `estimated` at most. When an entry is
opened, whole counts are tried first over all servings, then quarters; an own serving "1/2 balení" so still shows as one.

**A jar before and after (`d-18`).** The field takes "450-120" and shows "= 330 g". It counts as weighed. Spaces, a comma and every kind of dash are fine; a result of 0 or less is an error, and "450-" is not finished yet. **The number keypad of
the iPhone has no minus,** so a button `−` stands beside the field, named "Weigh before and after". It puts the minus in and keeps the keypad open. It is there only while the field has a number that was typed, not beside a serving, so it is not mixed up with the count.

**As built (commit 6).** Kuba tried the first version of PR #157 before the merge and changed two things of this section (Q20, Q21), so the two paragraphs above are **not** in the app:

- **No "450−120" and no button `−`.** The field takes a number from the numpad and nothing else. `d-18` is dropped.
- **A part of a serving is typed, not tapped.** After a tap on a serving the field counts servings: "[ 0,5 ] × 1 krajíc", below it "= 30 g". There is no ¼ · ½ · ¾ · 1 and no `−` / `+`. A tap on another serving starts at 1 of it; a second tap on the same one goes
  back to the same amount in g or ml. After such a tap the number is marked and the numpad open, so the count can be typed at once.
- **When an entry is opened,** its count is worked out from the grams: whole counts first over all servings, then quarters, then other counts with two decimals; of several that fit, the smallest. Where none fits, the field shows g or ml.
  An amount counted in a serving stays `serving`, so `estimated` at most, until g or ml are typed.

The rest is as planned, with these details:

- **On top** "Amount" and "Last time: 250 g on 28.12.2026". Below it one line: the field, its unit or serving, *Log* and *Log and next* (its words on two lines). With a very wide font on a narrow phone the two buttons can go one line lower, still above the keypad.
  Then "= 30 g" with *Estimated*, and kcal, protein, carbs, fat and fibre in five columns as in the drawing of the design, with the quality and any caffeine below. The columns keep their place without an amount, so nothing moves while typing.
- **The serving used last** is that of the same meal, else of any meal, also when the food was weighed since. A tap on *More* shows all servings.
- **A double tap logs once.** The button shows a tick, and the page changes 0.4 seconds after the tap, as with the last such meal; else the second tap would land on the week strip or on *Add* of the last such meal.
- ***Log and next*** goes to the meal the entry was logged in, also when it was changed on this page. After midnight both ways stay on the day of the entry.
- **Quick add and the other forms** keep *Save*, and a new quick add still has no *Undo* line. *(So T4 in §2 ends with Save.)*
- **New recipe on *Add food*** (Q22): the list *Recipes* has a button *New recipe*, also when it is empty, so nobody has to go to the Food library for it. `‹` leads back to the list. *Save* goes on to the amount of the new recipe in the same meal, as for a new food from the search.

**The day after this (`d-8`).** Energy and protein as two bars with their targets, for the day with this entry in it. For a logged entry its old amount is taken out first. Only sums, no advice. Without a target only the numbers.

**As built (commit 7).** The day is computed by the same function as the Food day, with the entry as it is typed in place of the logged one, so the card shows what Food will show after *Log* or *Save*.

- **Place:** a card of its own after the servings, before time and meal. Without an amount it shows the day without this entry.
- **Numbers:** always what is eaten ("891 of 3,345 kcal"), also when Food is set to *Left*. `≥`, "not known" and "–" as on the Food day. Below them one line for both targets with the kind of the range, the confidence and the evidence marks.
- **Kcal from the day log** (Q13): while they count, the card shows them and says so. Once the food reaches 500 kcal the line goes, but its place stays.
- **Nothing moves while typing,** also with a wide font. For this, a nutrient the food does not state says "not known" from the start in the first card, not only once there is an amount.
- **Star:** on the right of the title, the same one as in the Food library. If it cannot be saved, a line below the title says so.
- **No star for an archived food** either: deleting a food that has entries only archives it (Q47), and *Favourites* leaves archived foods out. For a new entry it comes back after logging.
- **Empty *Favourites*:** "No favourites yet. Tap ☆ where you enter the amount of a food, or in the Food library."
- **Speed** (demo year, processor slowed down four times): 65 to 105 ms from a key to the new numbers.
- **MacroFactor** shows the day with the new foods too, but further down on its plate, behind a switch. Its favourite also keeps a serving size and a name; ours is only a mark, because `+` already logs the last amount.

## 7. Scan, Open Food Facts, spoons

**"As sold" (`d-19`).** Most products that also have values "as prepared" come back empty today. The session first reads the present answer of the API for such products, then changes the fields that are asked for. Only values as sold are used. If a
product has only prepared ones, the editor says so and leaves the fields empty. Tests use invented products; nothing but the barcode is sent, as now.

**One portion (`d-20`).** The lookup also asks for the serving size. The editor then has a second serving "1 porce = 30 g" next to the package, and its name can be changed before saving. Left out are 100 g or ml, a portion equal to the package, and one in another
unit than the food. Only the grams are used, never the foreign name. The question about a package in ml (`d-33`) stays as it is.

**As built (commit 9):**

- **The API, read on 2026-12-31** with 12 public products. Up to v3.4 the API gives one mixed set of values, and it is the prepared one if there is any. From v3.5 on it gives the sets themselves: each has its preparation (`as_sold`, `prepared`), its
  source, its amount (100 g, 100 ml or a serving) and its values with units. The products read had 2 to 4 sets, the prepared ones first. So the lookup moved from v3 to v3.5.
- **No scores.** A whole set holds the NOVA score. But a single value can be asked for by the place of its set (`nutrition.input_sets.0.nutrients.proteins`), so the app asks for 11 values by name in the first 8 places, and no score is sent (M3d Q10).
- **Which set counts:** as sold only, in their order; a gap is filled from the next set as sold, never from a prepared one. Left out are values that Open Food Facts estimates from the ingredients, and energy that it computes itself from the macros.
  Salt worked out from the listed sodium stays, and so do values per serving of known size (from 5 g or ml), worked out per 100. Values per 100 g and per 100 ml are not mixed, except for a package sold in ml, because "100 g" is also their default for drinks.
- **What the editor says:** with prepared values only, "Open Food Facts has only the values as prepared, not as sold, so they are left empty. Type in the values from the label." When only the energy is missing as sold, it says that of the energy.
  Name, package, portion and facts are filled in as always.
- **One portion:** "1 porce" stands after the package, as an ordinary serving whose name is a text field. The foreign name is not even asked for.
- **A fourth rule for a portion, found while building:** one larger than the package is left out and named ("Listed there, but not usable: Portion"). Instant noodles of 61 g have a portion of 241 g there, with the water. A portion of 0 or without a number
  is named too; the three rules of `d-20` leave it out without a word.
- MacroFactor: a portion there is a weight with a name, for example a slice of 80 g, and values typed per 100 g can get one such portion. The same idea as here. Its help pages do not say whether the portion of a scanned food can be renamed
  or which one is picked first (looked up 2026-12-31).

**Spoons (`b-59`; changed 2026-12-31, Q23).** The food editor offers *lžička, lžíce, hrnek, odměrka* after a tap on *Add serving*, not all the time. The tap adds an empty row with the words below it; a tap on a word fills in "1 lžička" and puts the
cursor into the empty grams. A name of your own can still be typed. One line says to weigh one level spoon. *Save* asks for the grams, as for every serving. A word that is already there is not offered again. No table of weights, because a spoon of flour
and one of cocoa differ.

**As built (commit 10):**

- **Spoons.** The picked word stays marked and the others stay beside it, so a wrong tap is changed with one more. The words go once the row has another name, and they stand only below the row added last. "Lžička", "1 lžička" and "1 LŽIČKA" are the
  same word; "1 lžíce medu" is another serving. For a food per 100 ml the line says "Measure one level spoon once and type the ml." The recipe editor uses the same rows but has no words, because its servings are portions of a dish.
- **Behind the `ⓘ` (`d-34`):** one text for both cards (`FoodInfo.tsx`), called "Food". It has only what fits the day: without targets no line, band or fat value; without caffeine no 400 mg. The caffeine and the week strip are explained only on Food.
  Where a target comes from is the same text as behind its evidence mark, and what a TDEE is the same as on Body. Levels stand there as words, because a mark opens a sheet of its own.
- **On the cards stay:** "shaded = recommended band · confidence … · evidence" (the kind of the range, AGENTS rule 2), "Logged totals: estimated.", what is not known, what is missing for the targets, and on Food "Training day not known yet: fat as on a
  rest day." or "Counted as a rest day (assumed)." The date of the targets of a past day went behind the `ⓘ`. *Amount* keeps its texts, also the 400 mg beside a mate entry.
- **Place:** on Food to the right of *Eaten / Left*, on Today left of `+`.
- MacroFactor: a serving there has a weight and a name that is typed; its help names no ready words for spoons and no `ⓘ` on the dashboard, only detail pages with links to articles (help articles 5, 8, 20 and 22, looked up 2026-12-31).
  So both follow our own design rules.

## 8. Addresses and storage

| Now | Step 2 |
| --- | --- |
| `#/food` | Stays: the day |
| `#/food/add`, `#/food/add/<meal>` | Stay. Without a meal the clock decides, as now (the `+` on Today) |
| `#/food/quick`, `#/food/quick/<meal>` | Stay; opened by `⚡` only, from commit 3 on |
| `#/food/copy` | Stays; opened from `⋮` |
| `#/food/library` | Stays; the page is called *Food library* |
| `#/food/scan/<meal>` | Stays; new: `#/food/scan/<meal>/<barcode>` for a typed number, `-` for "no meal picked" |
| `#/food/amount/…`, `entry`, `edit`, `recipe`, `supplements`, `supplement` | Unchanged |

No address goes away, so no old link breaks. All keep `?day=`.

| Line | Why it needs no storage |
| --- | --- |
| `d-2`, `d-17` | The last amount and the last meal are read from the entries |
| `d-27` | The entry keeps its grams, and the count is worked out from them |
| `d-20`, spoons | Normal servings of the food |
| Star, day status | Both fields exist |
| *Eaten / Left* | `localStorage`, like the look |

**If a commit finds that it needs a new field, it stops and asks Kuba.**

## 9. Commits

One session and one PR each, in this order. Each leaves a complete app. Model: Opus for all.

| # | Commit | Size | Model | Effort | Done |
| --- | --- | --- | --- | --- | --- |
| 1 | **First.** Add food: new page, `+` with the last amount, Undo of a logged entry (§3, `d-2`) | M | Opus | high | 2026-12-30, PR #152 |
| 2 | The last such meal as a row; Undo instead of *Confirm copy* (§3, `d-17`) | S | Opus | high | 2026-12-30, PR #153 |
| 3 | Food day: meals with sums and `+`, `▤ Foods`, `⋮`, day status as last line (§4, `d-4`) | M | Opus | medium | 2026-12-30, PR #154 |
| 4 | Food day: bars, macro colours, *Eaten / Left*, thin line; the bars on Today; the purer red for errors (§4, §5 *Colours*) | M | Opus | medium | 2026-12-30, PR #155 |
| 5 | Week strip with kcal and macros, `macro-energy-v1`, register and spec (§5, decision 58) | M | Opus | high | 2026-12-30, PR #156 |
| 6 | Amount: new order, parts of a serving, *Log and next* (§6, `d-27`; without `d-18`, Q20) | M | Opus | high | 2026-12-30, PR #157 |
| 7 | Amount: the day after this, and the star (§6, `d-8`) | S | Opus | medium | 2026-12-31, PR #158 |
| 8 | Barcode in the search (§3, `d-3`) | S | Opus | medium | 2026-12-31, PR #159 |
| 9 | Open Food Facts: "as sold" and one portion (§7, `d-19`, `d-20`) | S | Opus | medium | 2026-12-31, PR #160 |
| 10 | Spoons (§7, `b-59`), and the long texts of the two Food cards behind an `ⓘ` (`d-34`, below). **Closes step 2:** demo note, `design.md`, roadmap | M | Opus | medium | 2026-12-31, PR #161 |

- **Why 1 first** (Kuba, Q8): it saves the most taps, and it works with the present day page. More logged food also brings the TDEE check (fix commit 4b) nearer.
- **Fixed order:** 1 before 2; 4 before 5; 6 before 7; 10 last. The others can change places; 8 and 9 can come any time after 1.
- 1 and 2 have effort `high`, because they write and take back records that sync carries to every device; 5, because of the new rule and its cases; 6, because it writes such records in two new ways (Kuba, 2026-12-30).
- **If a session gets too long:** 4 can leave the thin line, to a small PR of its own.
- Each session ticks its commit here with date and PR number, and writes a changed detail into the design file.

### Tests

**In every session:** `npm run typecheck`, `npm run test`, `npm run lint`, then `npm run e2e -- --trace off`. Then the built app at 390 × 844 with the demo year (never committed): the changed screens in white, black and red, nothing wider than the page, every
button at least 44 px, nothing hidden behind the bar.

| # | New or changed tests | On the iPhone (Kuba) |
| --- | --- | --- |
| 1 | `+` equals open and *Log* (weighed, portion, guess, mate, past day, other unit); same meal first; double tap; Undo, also when the entry changed; T1 and three foods; `AddFood.test.tsx`, `add-lists.test.ts`, `undo.test.tsx`, `e2e/food.spec.ts` | `+` on two foods, *Undo* on the second; the list does not jump |
| 2 | Last meal over a gap; present values; copy into a filled meal; Undo of all; T5; `CopyEntries.test.tsx` | – |
| 3 | Sums with `≥`; empty and removed meals; the three states of the day; T4 is 5; `FoodScreen.test.tsx`, `e2e/areas.spec.ts` | – |
| 4 | *Left* below, inside and above a band, and with unknown values; contrast table; `e2e/theme.spec.ts`, `today.spec.ts` | The thin line stands below the clock and does not flicker. The three shades of red on the card, with the real filter |
| 5 | The split: less, more and exact; nulls; quick add; alcohol; day log only; every row of the table in §5; week over New Year; two strips, one day; speed with the demo year | Colours by day, and the shades in the strip with the real filter |
| 6 | Counts there and back, whole ones first, "1/2 balení"; *New recipe* from *Add food*; T2, T3; `amountModel.test.ts`, `AmountPicker.test.tsx` | A tap on a serving opens the numpad |
| 7 | New and logged entry, a past day, no target, values not known, star on and off | – |
| 8 | Known, unknown and wrong numbers; nothing is sent before the tap; offline; `e2e/scan.spec.ts` | – |
| 9 | Sold, prepared and both; the three rules for a portion; `openFoodFacts.test.ts`, `ScanFood.test.tsx` | Scan one product with a portion |
| 10 | Offer after *Add serving*, empty grams, word already there; what stays on the two cards and what is behind the `ⓘ`; `foodEditorModel.test.ts`, `FoodLibrary.test.tsx`, `FoodScreen.test.tsx`, `e2e/areas.spec.ts` | – |

**iPhone checks.** Each commit takes its numbers when it is built; the next free number is P31.

| # | Commit | Do this | It is right when | Answer |
| --- | ---: | --- | --- | --- |
| P24 | 1 | *Food → `+` on a meal*: tap `+` on two foods, then *Undo* | The list does not move. The line names the second food, and only that one is gone from the day | open |
| P25 | 1 | *Food → `+` on a meal*: tap the title "Add to …" and pick another meal; then tap into the search | The phone's own picker opens, and the title and the amounts follow. No keypad opens before you tap the search, and the page does not zoom in | open |
| P26 | 4 | *Food*, on a day with some food: scroll slowly down until the large number is gone, then up and down a little around that place | The thin line "… kcal · … g protein" stands right below the clock, not behind it, and comes and goes once, without flicker | ok (Kuba, 2026-12-30) |
| P27 | 4 | *Today → half circle → Red*, turn on the red colour filter of the iPhone, open *Food* with some food logged | Protein, carbs and fat are three shades you can tell apart, and the edge of the bars of carbs and fat can be seen. The same on the small bars of Today | ok (Kuba, 2026-12-30) |
| P28 | 5 | *Food* with the made-up year: look at this week and, with `‹`, at the week before, first in white or black, then in *Red* with the red colour filter of the iPhone | The parts of a day can be told apart, also fat from carbs with the filter; the stripes can be seen; `≥` and its number stand below their day and touch no other number; the kcal of the picked day are the large number of the card | ok (Kuba, 2026-12-30) |
| P29 | 6 | *Food → `+` on a meal →* a food with a serving: tap the serving, then type 0,5 | After the tap the numpad opens and the 1 is marked, so 0,5 replaces it. Below it stands "= …" with the grams, and *Log* and *Log and next* can be seen above the numpad | ok (Kuba, 2026-12-31) |
| P30 | 9 | *Food → `+` on a meal → Scan*: scan a packaged product that is not in your library yet and has a portion on its label, for example biscuits or cereals. Change "1 porce" to a word of yours, *Save*, tap that serving, *Log*. Then open the same food again | The editor shows "1 balení" and below it "1 porce" with the grams of the label. After *Save* both are buttons on *Amount*, with your word. The next time your serving comes first | open |

P26, P27 and P28 were checked on the iPhone in Safari with the made-up year.

**The red filter needs the app's own *Red* look too** (P28, Kuba, 2026-12-30). In *Black* with only the filter of the iPhone on, protein and carbs look the same and fibre is almost invisible. This is expected: the filter keeps only the red part
of a colour, and an app cannot see that the filter is on. The colours stay as they are.

**Long texts behind an `ⓘ` (`d-34`, Kuba, 2026-12-30).** The line is in `docs/roadmap/food-follow-ups.md`. **Decided (Kuba, 2026-12-30):** commit 10. No later commit of step 2 changes the two cards, so the texts are sorted once, and the demo note
of that commit can explain the `ⓘ`. It has size M instead of S for this. Design step 3, whose "how is this computed" (`t-8`) needs the same texts, takes them over from there.

**Commit 1 also repairs one test** that can fail on a busy computer: "count the supplements in one sum" in `FoodScreen.test.tsx` reads the page before the fresh data has replaced the remembered one. It should wait for the text. The app itself is right.

In e2e the addresses of Food and Today get `?day=today` a moment after opening, so no address pattern ends with `$` there, and a test waits for a save before it reloads.

## 10. What changes in the spec and the registers

Each change is written with the commit that builds it, not now.

| Where | Change | Commit |
| --- | --- | --- |
| Spec §3 *UI* | New lines for Add food with `+` and Undo, the Food day, Amount, and the portion from Open Food Facts | 1 to 10 |
| Spec §3 *UI*, *Shared day* | "Today and Food … a small pyramid" becomes: the pyramid on Today, kcal and macros on Food | 5 |
| Spec §3 *UI*, *Day status* | Three states in a picker; the rules stay `food-intake-v3` | 3 |
| Spec §12 | `macro-energy-v1`, the split of the logged kcal. No other algorithm changes | 5 |
| `evidence/nutrition.md`, *Atwater factors* | "Used only as a typo check" becomes: also to divide the logged kcal in the week strip; never to replace a label value | 5 |
| `evidence/nutrition.md`, `feature-summary.md`, `src/evidence/rules.ts` | A row for the split: factors from the regulation, the way of splitting is an app convention, level `unknown (convention)` | 5 |
| M3d plan | Q37 (quarters), Q38 (the same meal first), Q56 (Undo instead of a question), budgets T1, T4, T5 and no focus on the search field: a note at each | 1, 2, 3, 6 |
| Design file | Red also for protein bars; servings as buttons; the yellow with an edge; no *Frequent*, no water and no icons yet | 1, 4, 6 |

The locked decisions of spec §2 stay as they are.

## 11. Risks

- **`+` logs something wrong unseen.** The row shows amount and kcal before the tap, the line names both after it, and Undo is there for 8 seconds.
- **Undo and sync.** Another device can have changed the entry meanwhile. Undo compares it with what was logged and leaves a changed one alone.
- **The strip can look like a score.** It has no colour for "good" or "over", and the line is only the target. The number stands below each bar.
- **Red for protein can look like a warning.** Bars only, always with the word on the card. If it still disturbs Kuba in daily use, one value in `themes.css` changes it.
- **A wide phone font.** `≥ 1,240` is about 40 px wide in the drawing (12 px text), and a day has about 44 px. The test uses the wide font of `areas.spec.ts`; if it does not fit, the number stands on two lines.
- **Open Food Facts** changes its answer without notice. Every field is still checked alone, and a missing one stays empty.
- **Two versions during the change.** No stored record changes its form, so it is safe to stop after any commit.

## 12. Questions and Kuba's answers (2026-12-30)

- **Q1 Red for protein,** although the design keeps red for delete and errors? **Answer: yes, in bars only,** something like `#EB4034`; errors can be `#FF0000` or close to it. The exact values are in §5.
- **Q2 The energy factors for the split,** although the register had them only for the typo check? **Answer: yes,** as a convention, written into the register.
- **Q3 Fibre in the strip?** **Answer: green, at least 2 px high.**
- **Q4 A past day that does not count?** **Answer: `≥` at the number and a dashed line on the bar.**
- **Q5 Servings as a drop-down, as drawn, or as buttons?** **Answer: buttons.**
- **Q6 "The day after this" and the star (`d-8`) now?** **Answer: yes, as a commit of its own.** Its sugars, saturated fat and salt wait for the storage step.
- **Q7 The macro colours also on the Food card of Today?** **Answer: yes.**
- **Q8 Which commit first?** **Answer: `+` on Add food** (Opus, high).
- **Q9 The macros in the red theme** (Kuba asked while the plan was written). First: a legend, or the same look in the bars with the amounts? **The same look,** because the word and number already stand there. Then Kuba did not like lines and dots, and chose
  from four drawings: **three shades of red** (not: full and hollow in turn, one plain bar per day, lines and dots). Kuba also wants the parts under each day **rounded**, not boxes.

- **Q10 Undo of a copied meal, when one of its entries was changed meanwhile** (for commit 2, asked after commit 1). **Answer: the copied entries that are still as they were copied go, the changed one stays,** and the line says so. The same
  rule as for a single `+`.

- **Q11 The picker on a day without logged food** (for commit 3, asked after commit 2). **Answer: such a day shows only the sentence, as now.** The picker appears with the first food of the day, or if the day already has a mark, so that Kuba can
  remove it.

- **Q12 *Eaten / Left* on a past day** (for commit 4, asked after commit 3). **Answer: a past day always shows *Eaten*.** The switch is only there for today, and the choice stays stored.

- **Q13 A day whose kcal come from the day log** (no food logged, or under 500 kcal and not marked complete; for commit 4, asked after commit 3). **Answer: the large number and the energy bar on Food show the kcal of the day log,** with the line
  "From the day log", as the Food card on Today does. The macros show only what was logged, "–" without food.

- **Q14 A day whose day log kcal count, with a little food logged too** (for commit 5, asked after commit 4). **Answer: the bar has the full height of the day log kcal,** the same number as the large one. The macros of the logged food stand at the
  bottom in their colours, the rest is striped.

- **Q15 `≥` on the card too?** (for commit 5, asked after commit 4). **Answer: yes.** A day that does not count for the TDEE (marked incomplete, or a past day under 500 kcal that is not marked complete) shows `≥` in the strip and also on the Food card: at the
  large number, in the energy row and in the thin line.

- **Q16 The target line on all seven days,** although Food does not open within 100 ms on the slowed-down processor (asked during commit 5)? **Answer: yes, all seven,** because the lines are not the reason: Food took as long without the strip.

- **Q17 The list after *Log and next*** (for commit 6, asked after commit 5). **Answer: an empty search,** also when the food was found by a search.

- **Q18 *Undo* after *Log* and after *Log and next*** (for commit 6, asked after commit 5). **Answer: yes, after both,** the line "Logged: … · Undo" for 8 seconds, the same as after `+`.

- **Q19 The scale of the week strip** (asked after commit 5). **Answer: it stays as built:** the highest day or target of the week fills the space and the other days shrink. A very high day is meant to stand out.

- **Q20 "450−120" and the button `−`** (Kuba, after trying commit 6). **Answer: out.** Only the numpad to write the amount. `d-18` is dropped.

- **Q21 ¼ · ½ · ¾ · 1** (Kuba, after trying commit 6: not the best way). **Answer: type the count.** A tap on a serving makes the field count servings, so 0,5 or 1,5 is typed on the numpad; no `−` / `+` either. Not chosen: only whole servings with `−` / `+`, or `−` / `+` in steps of a half.

- **Q22 No recipes on *Add food*** (Kuba, after trying commit 6). **Answer: a button that makes one** instead of a text that sends to the Food library.

- **Q23 The four spoon words always visible?** (for commit 10, answered 2026-12-31). **Answer: no, only after a tap on *Add serving*,** below the new empty row. A tap on a word fills in the name and puts the cursor into the empty grams.

No question was open for commits 7, 8 and 9. Decided in this plan, not asked:

- The search field does not take the focus by itself.
- *Log* leads to the day, *Log and next* to the list; `+` always stays on the list.
- *Eaten / Left* is remembered on each device.
- Alcohol has no part of its own in the bar: it is in the striped rest and named in words.

## 13. Check against the rules

| Rule | Here |
| --- | --- |
| AGENTS 1, 2 | The split is a pure function with a version. Targets keep range, kind, confidence and evidence on the card |
| AGENTS 3 | A macro that is not known stays not known and shows as rest; `≥` where something is missing |
| AGENTS 4, 5 | New `macro-energy-v1`; no present constant changes; golden parity is not touched |
| AGENTS 6, 7 | No verdict above or below a target; no advice in "The day after this" |
| AGENTS 8 | Nothing from *Out of scope* |
| AGENTS 9 | No storage change (§8) |
| AGENTS 10 | No new dependency |
| D25, D32, D37 | Followed |

Two conflicts were found and answered by Kuba: red in the design (Q1), and the use of the factors in the register (Q2). None with the spec.
