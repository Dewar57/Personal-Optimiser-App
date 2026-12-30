# Plan: design step 1 (the new shell)

Status: **written 2026-12-26 with Kuba's answers** (§13); approved with PR #101. All 10 commits are built and P1 to P16 are answered (27.12.2026).
Base: `main` after PR #100. Spec D37. Inputs: `2026-12-25-ui-design.md` (called *the design* here), `docs/roadmap/design.md`,
`2026-12-22-m3g.md` (the screens that come right after), and the code on `main`.

**Goal.** The app gets its new frame: five places, one shared day, cards, icons, themes. What the screens can do stays the same, except
that Log becomes a simple Today and that a delete can be undone.

**No storage change:** no Dexie version, no new backup version, no new `algorithmVersion`. **No new runtime dependency.**

## 1. Scope

| In step 1 | What exactly |
| --- | --- |
| Tab bar | At the bottom: Today, Food, Train, Body. Sleep joins with the first night (design step 6) |
| Header | Day or title, sync line (`g-10`), icons. Sub-pages: `‹` and a title |
| Shared day, week strip | One day for Today and Food; seven days with small pyramids of three steps |
| Cards, icons | One card and one icon component; every screen stands in cards |
| Themes | White, beige, grey, black, red; sets Standard, Neon, Warm, Cool; one colour per area; the half circle |
| Today | To log, Food, Train, Body, Sick and Travel. Replaces Log |
| Body | The present Energy screen in cards, and the goal on its own page |
| Settings | One list with today's Settings and Data |
| Sheets, Undo | The browser's own dialog; Undo for 8 seconds after every delete |
| Edit cards | On Today and Body |
| App icon | The pyramid, with the name Baseline, as the last commit |

| Left to later | Where |
| --- | --- |
| `+` on every meal, bars, *Add food* and *Amount*, `⋮` and `▤ Foods` on Food | Design step 2. Until then Food keeps its buttons *Add*, *Quick add*, *Copy from another day*, *Library* |
| Entries behind each number, `ⓘ`, the change over 7 to 90 days (`n-7`) | Design step 3 |
| Set table and keypad, the folded workout, load, Edit cards on Train | Design step 4. Until then Train keeps its row of links |
| Sport filter; Sleep tab and the fourth step of the pyramid | Design steps 5 and 6 |
| *What to do*, the day on one clock, the month with pyramids (`t-5`), weekly review, two columns | Design step 7 (M5) |
| Reason and three states of the training day, tape, supplements, alcohol from drinks | M3g commits 5, 7, 8, 10, 11, 11a |

## 2. "For the plan of step 1", point by point

The list is in `docs/roadmap/design.md`.

| Point | Answer | Commit |
| --- | --- | --- |
| Body shows the present Energy screen until step 3; M3g 7 and 8 are added there; no Sleep tab yet | Body is that screen in cards, plus a Goal row. Tape is one more card there. The tab bar has four tabs until step 6, and its width is shared by as many tabs as there are | 3, 7 |
| Room for the screens of M3g | A table in §3 gives each one its place and address. Each new card is one entry in the card list of §8 | 6, 9 |
| Pyramid with three steps until the first night | Food, training, body from the bottom. The picture takes its steps from a list, so sleep joins as the base without a new drawing. Old sleep values typed into the day log in December do not count as the first night | 4 |
| Old addresses lead to the new places | §3, by one function with a test for each address | 2, 3 |
| Themes from the first commit on | Commit 1 is only that: every colour gets a name, for all five backgrounds, and a test refuses a raw colour in a screen. Choosing comes with commit 8 | 1, 8 |
| Tap budgets and Playwright tests move with the screens | §10; each commit moves the tests of the screens it changes, so CI is green after each one | all |
| The icon last, with a backup and everything synced first | Commit 10, with the steps for the iPhone in §12. Two more things may only change when an app is added to the Home Screen, so they wait for the same moment (§11) | 10 |
| To try on the iPhone: red theme with the real filter, the bar with the clock, no white flash | P1 and P2 after commit 1, P4 after commit 3, P13 after commit 8 (§9), each with what we do if it fails (§11) | 1, 3, 8 |
| English only | No language row in Settings, no language table | 2 |

## 3. Where everything goes

### Present screens and addresses

| Now | New | Commit |
| --- | --- | --- |
| `#/log`, an empty or unknown address | `#/today` | 3 |
| `#/energy` | `#/body` | 3 |
| Settings: goal, protein, *Valid from*, list of changes | `#/energy/goal` in commit 2, `#/body/goal` from commit 3; a row on top of the screen opens it | 2, 3 |
| Settings: advanced energy settings | `#/settings/advanced` | 2 |
| Settings: strength | `#/settings/training` | 2 |
| `#/settings` | Stays: now the list | 2 |
| `#/data` | `#/settings`. Its parts: | 2 |
| – Status (day logs, storage), JSON backup, CSV, restore | `#/settings/backup` | 2 |
| – Import from Hevy and NutriDatabáze | `#/settings/import` | 2 |
| – Sync, conflicts, connection check | `#/settings/sync` | 2 |
| – Version | Last row of the list, without a page of its own | 2 |
| – | New: `#/settings/appearance` | 8 |
| `#/food` and all addresses below it | Unchanged | – |
| `#/train` and all addresses below it | Unchanged | – |

- An old address is **replaced**, not added, so Back does not return to it. What follows the first word is kept:
  `#/energy/goal` becomes `#/body/goal`.
- Rows for *Food*, *Sleep* and *Reminders*, which the design draws in Settings, appear with their first setting.
- **Texts that name an old place** change in the same commit: "Log your weight on the Log tab", "The basis of each target is on the Energy tab",
  "Review in Settings", "Data → Conflicts" in the dialog, *Data →* in `server/README.md`, and the note about the goal in `docs/roadmap.md`.

### The Log form, field by field

| Field | New place | Later |
| --- | --- | --- |
| Weight | Row in *To log*; once logged, it is on the Body card, and a tap opens it in a sheet to correct or delete it | – |
| Training, Rest | Two chips on the Train card; a tap saves. A second tap takes the mark away, as now | M3g 5 added the reason and *Automatic* (27.12.2026) |
| Sick, Travel | Two buttons near the end of Today; a tap saves | – |
| Waist, alcohol units | One quiet line *Waist, alcohol units* below them opens a sheet with the two fields and Save. The line shows the values of the day | Waist goes with M3g 7 (gone since 28.12.2026, the line is now *Alcohol units*), units went with M3g 10, and with them the line (29.12.2026) |
| Save, *Delete day* | Gone. Each value is saved and deleted by itself, with Undo | – |

### The screens of M3g that come next

The M3g plan §1 names old addresses. These replace them; what the screens do does not change.

| M3g commit | Place | Address there → new |
| --- | --- | --- |
| 5 Training day | Train card on Today | `#/log` → `#/today` |
| 7 Measuring form | Opened from the Tape card on Body | `#/log/measure` → `#/body/measure` |
| 8 Measurement history | Card *Tape* on Body, one page with a chart per site | `#/log/measurements` → `#/body/tape` |
| 10 Alcohol and caffeine of the day | Two lines on Food | `#/food` |
| 11 Supplement library | Behind *Library* on Food, *Foods* from step 2 on | `#/log/supplements` → `#/food/supplements`, its form `#/food/supplement/<id>` |
| 11a Supplement log | Row *Supplements* in *To log*, "Take daily (2)", and a card *Supplements* (M3g plan §11) | `#/log/supplement/<id>` → `#/today/supplement/<id>`, `#/log/supplement-entry/<id>` → `#/today/supplement-entry/<id>` |

M3g commit 5 asks what "Delete day" says: nothing, because there is no such button any more.

## 4. Look: names for colours, and the themes

### Named colours (commit 1)

The styles move from `index.html` to `src/styles/`. Every screen uses only these names. The values were
read from the design's pictures (`field` and `danger` are new), and the contrast was calculated again.

| Name | White | Beige | Grey | Black | Red |
| --- | --- | --- | --- | --- | --- |
| `page` | `#F1F3F5` | `#F8F1E4` | `#1E2024` | `#000000` | `#000000` |
| `card` | `#FFFFFF` | `#FFFCF5` | `#272A2F` | `#131313` | `#140000` |
| `bar` (tab bar) | `#FFFFFF` | `#FFFCF5` | `#24272B` | `#0C0C0C` | `#000000` |
| `line` (thin edge) | `#E2E5E8` | `#E6DAC5` | `#40434A` | `#2A2B2D` | `#5A0000` |
| `field` (edge of an input) | `#767B82` | `#857962` | `#7F848C` | `#6E6E6E` | `#C80000` |
| `track` (empty bar, pale step) | `#E3E6EA` | `#ECE1CE` | `#444851` | `#2E2E2E` | `#4F0000` |
| `band` (recommended zone) | `#B3B6BA` | `#C0B6AA` | `#7A7C7E` | `#65686C` | `#7A0000` |
| `quiet` (fill of a grey button) | `#ECEFF2` | `#F4EAD9` | `#3D4149` | `#282828` | `#140000` with an edge |
| `ink` | `#191919` | `#4E321E` | `#F1F1F1` | `#EFEFEF` | `#FF0000` |
| `ink-2` (small text) | `#5C6066` | `#705A45` | `#B8BBC0` | `#A3A3A3` | `#F50000` |
| `danger` | `#B3261E` | `#B3261E` | `#FF6B6B` | `#FF6B6B` | `#FF0000` |

Beside them stand the colours that a set or Kuba decides: `food`, `train`, `sleep`, `body`, `accent` (the button colour as text or line),
`button` and `on-button`, and `done` (the filled tick) with `on-done`. Each area colour is one of seven, in three versions:

| | blue | teal | green | amber | orange | pink | violet |
| --- | --- | --- | --- | --- | --- | --- | --- |
| On white and beige | `#1F6FC9` | `#007F69` | `#117A1F` | `#8F6000` | `#C2470A` | `#C2306D` | `#6A4CE2` |
| On grey and black | `#4A9BF0` | `#00B090` | `#2BB841` | `#D99A1C` | `#EC7436` | `#EA6299` | `#9887EF` |
| Neon, on grey and black | `#5C8DFF` | `#00F0FF` (cyan) | `#39FF14` | `#F6FF00` (yellow) | `#FF8A1F` | `#FF3DB8` | `#B985FF` |

| Set | Food | Train | Sleep | Body | Buttons |
| --- | --- | --- | --- | --- | --- |
| Standard | teal | orange | violet | pink | blue |
| Neon | green | orange | violet | pink | yellow |
| Warm | amber | orange | pink | violet | blue |
| Cool | green | blue | violet | teal | orange |

- **Coloured text stands on cards only.** All seven reach 4.5 : 1 on every card, but on the page itself they do not all: teal has 4.0 : 1 on
  beige and 4.45 : 1 on white. This corrects the sentence "on all four backgrounds" in the design §5.
- **A filled button** keeps the deep colour with white text also on grey and black; in Neon the text is black. On a grey card these
  fills have 2.6 to 2.9 : 1, just under 3 : 1, so on grey each is a little lighter, with white text still at 4.5 : 1 (blue `#2774CB`: 3.0 and 4.7).
- **The tile behind an icon** is the area colour at 15 % over the card, worked out by the style sheet, so it needs no name.
- **Exceptions:** the camera picture of the scanner, and the numbers inside the icon files.
- **Values may still move a little** while it is built. The tests below decide, not this table.
- **Decided in commit 1** (`src/styles/themes.css` has every value):
  - In the red theme all seven colours are `#F50000`, so every set is red too. The pictures use `#D80000`, which is too dark for text.
  - `surface` is no colour of its own: it is what the content stands on, the page now, and later the card. A card sets it, and the dots and gaps in a
    chart follow. Until the cards come, buttons have an edge in `field`, because `quiet` is almost the colour of the page.
  - Charts use the colour of their area: weight pink, food teal, 1RM orange. The TDEE line is `ink`, with a gap around it, so it shows on the bars in red.
  - Tick boxes are drawn by the app, because the phone's own are white or grey in the red theme.
  - On beige, blue links on the page itself have 4.1 : 1. So commit 7 (cards) should come before commit 8 (choosing beige), or commit 8 looks at the links.

**Which theme is shown** is one pure function: mode (Automatic, Light, Dark, Red), the two chosen backgrounds, the hours of the red theme,
whether the phone is dark, and the time. A short script in the head of `index.html` does the same before the first paint. A test runs both
on the same cases, so they cannot drift apart. In commit 1 nobody can choose yet: the app follows the phone with white and black, as today.

**Tests:** a table test calculates the contrast of every text, line and button colour on every background and set; the red theme has no
green and no blue part in any value; no file in `src/components` and `src/app` holds a raw colour (`#…`, `rgb(…)` or a colour name).

### Appearance and the half circle (commit 8)

- **The half circle** on Today opens a sheet: Automatic, Light, Dark, Red, and a row *Appearance*. Two taps.
- **Appearance** has the two backgrounds, the red hours, the four sets, and the colours one by one. A colour that is taken swaps places.
- **The red hours are off** until Kuba switches them on; 21:30 to 07:00 is already filled in (§13). They work only in *Automatic*. *Red* by hand
  stays until it is changed.
- The change at a set hour happens while the app is open, and on return to the app.
- **Kept on each device** in `localStorage` (`poe.appearance`), read with a Zod model; a broken or missing value gives the standard look.
- **What cannot be red:** the phone's own parts, such as the keyboard, the date picker, the drop-down list and the clock, and the camera
  picture. They follow dark mode. With the real filter they are red anyway.
- Motion is 150 ms, and none when the phone reduces motion.

**Decided while building (27.12.2026):**

- **Own colours** are stored beside the set (`own`, null while a ready set is chosen). The set then only says whether they are neon. A ready set takes own colours away, and when all five
  are back at those of the set, the set counts as chosen again.
- **In the red theme** the colours one by one are not offered, because seven red circles cannot be told apart; a sentence says so. The small pictures of the backgrounds and sets are red then too.
- **The name of the chosen colour** stands beside each area. In Neon on grey and black, teal is called Cyan and amber Yellow.
- **The hours are always visible,** also while they are off. An emptied time changes nothing. Equal times never turn red, and the page says so. It also says when the mode is not *Automatic*.
- **Links on the page itself** have the colour of the text and a line below them; on cards and in sheets they keep the button colour. So beige and own colours stay readable (the 4.1 : 1 of commit 1).
- **Another open tab** of the app follows a change at once. At a set hour the app changes at the start of the minute.
- **Beige after Safari's reader** (Kuba, 27.12.2026, with a screenshot): the page and the brown text have the colours of the picture; cards are a little lighter than the page. Text on
  beige keeps at least 4.5 : 1.
- **The tab bar is frosted** (Kuba, 27.12.2026, in the direction of Apple's Liquid Glass, which web apps do not get): 82 % of its colour over the blurred page, so the labels keep 4.5 : 1 over any colour of
  the app. The name of the open tab is `ink`; its icon and line keep the button colour. Solid in the red theme and with *Reduce Transparency*. To look at on the iPhone: **P14b**, readable, and scrolling stays smooth.
- *Appearance* has `‹` to Settings, also when it was opened from the half circle; the phone's own Back returns to Today.
- With two icons on Today, the date beside the button *Today* is a little smaller on a phone narrower than 390 px.

## 5. Frame: tab bar, header, day

### Tab bar and header (commit 3)

- **The bar is on** the main page of each tab, on the sections of Train, and on the workout in progress, because switching to Food between sets must stay
  one tap until step 4 brings the folded workout. **All other sub-pages** have `‹` instead, as drawn, which leaves room for Save above the keypad.
- Since commit 7 every sub-page of Food, Train and Body has its `‹` and no bar, and the old links back are gone; a page has either the bar or a `‹`, never neither.
- `‹` goes to the same parent page as today's links "Back to the day", "Back to the library" and so on. Those links then go (rule 1 of the design, one way for
  one thing).
- **Settings** opens with the icon on Today and has `‹` back to Today.
- **Safe areas:** the bar ends above the home line, and the header starts below the clock. The rest timer, which sticks to the top, sticks below
  the clock too.
- The page width stays capped at 50 rem on the iPad and the notebook, and the content of the bar with it.
- **Focus and scrolling:** a new page starts at the top. `scroll-padding` keeps a focused field from hiding behind the bar.

**The sync line (`g-10`)** stands under the title on Today, Food, Train and Body. It is one button:

| State | Text | A tap |
| --- | --- | --- |
| Sync is off | No line | – |
| Synced | "synced 2 min ago" | Syncs |
| Running | "syncing…" with a turning mark | Nothing |
| Changes wait | "3 changes waiting" | Syncs |
| Offline or an error | The reason, short: "server not reached · 3 changes waiting", "sync failed: HTTP 500" | Syncs |
| Sign in again, a newer app is needed, open conflicts | "sign in again", "needs an update", "2 conflicts" | Opens `#/settings/sync` |

The text comes from `storage/sync/status.ts`, where today's mark is made, so the order of importance stays in one tested place.

**Speed.** A tab opens in under 100 ms:

- `useLiveQuery` remembers the last result of each query while the app is open, and starts with it instead of "Loading…". The live query
  corrects it at once. Forms are safe: an untouched form follows the stored record (`useLiveForm`).
- **Decided in commit 3:** a form that copies its record once must not start from memory, because the old copy could be saved. So single foods, the food
  library and all sub-pages of Food and Train wait for the fresh read, and Start on Train looks for a workout in progress before it makes one.
- After the start, when the phone has nothing to do, the app loads the code of the other tabs, so the first visit does not wait either.

### The shared day (commit 4)

- `src/app/day.ts` holds the day for Today and Food. "Today" is kept as a word, not as a date, so the app moves on after midnight, as Food does now.
- **In the address:** `#/today?day=2026-12-24`, `#/food?day=today`. An address without a day keeps the day that is set and gets it written in,
  so the links of today need no change. Picking another day **replaces** the address: Back leaves the page and never steps through days.
  An impossible or future day in an address means today.
- **Body and Train do not use it.** Body keeps showing the state of today, as Energy does.
- **Header:** `Sat 26 Dec` (§13), with the year when it is not this year: `Fri 26 Dec 2025`. Everywhere else dates stay as they are, 26.12.2026.
  Day, month and weekday come from the ISO day, never from the zone of the host.
- **A tap on the date** opens the phone's own date picker, with the technique of `DateField`. The month with pyramids comes in M5 (§13).
- On another day a button **Today** stands beside the date.
- **Week strip:** Monday to Sunday. A tap picks the day; days in the future cannot be picked. Two arrows show the week before or after without
  picking a day, with the keyboard the arrow keys. (A swipe did it first; on the iPhone it went back a page, §11.) The strip shows the week of the picked day when it opens.
- **Pyramid:** food = at least one food entry, or a kcal value in the day log; training = a logged workout, not a mark; body = a weight, and
  from M3g 7 on a measurement. The rule is a pure function in `src/adapters/day-marks.ts`, read for the shown week only. For a screen reader
  a day says "Thursday 24.12.2026, logged: food, body".
- `DateSwitcher` stays only on *Copy from another day*, which picks the day to copy from.
- **Decided in commit 4:**
  - The pages below Food have the day in their address too, so a reload there does not move an entry to today. Their title stays *Food*; the
    day and the strip stand only on Today and on the day of Food.
  - An address with a day wins, also on the way back: after picking a day on Food, Back to Today shows the day that Today had.
  - A tap on the tab that is already open does nothing. Otherwise Back would need one more tap for each.
  - After midnight Today and Food move on within half a minute. A page below Food keeps the day and time it was opened with, so an entry
    begun at 23:58 stays on its day.
  - Until the week is read, the strip shows no pyramids, because pale steps would say "nothing logged".

## 6. Sheets and Undo (commit 5)

**Sheet:** one component on the browser's `<dialog>`, at the bottom of the phone, centred on wide screens. Closes with ×, a tap beside it, Escape, and when
the address changes. A sheet with typed text asks nothing: it holds one or two fields. `ChangedDialog` gets the same look; what it does stays.

**Undo** is one line above the tab bar: "Deleted: Banana · Undo", for 8 seconds, also after moving to another page. A new delete replaces the
line. The delete happens at once; Undo writes the record back, and sync sees a normal change.

| Deleted | Undo writes back | Care |
| --- | --- | --- |
| Food entry, quick add | The entry | – |
| Food, recipe | The food as it was | One that is in use is only archived by a delete; then Undo takes it out of the archive |
| Exercise, routine, workout | The record | An exercise in use cannot be deleted, as now |
| Goal change | The change | Its days get their goal back |
| Weight, waist, units | The value into the day | Only that value; the rest of the day may have changed since. Since commit 6, in place of *Delete day* |

- **Undo never overwrites.** If the record exists again by then (a sync, another tab), nothing is written, and the line says so.
- **Questions that stay,** because there is no way back: *Replace all data with this backup*, *Discard workout*, and "Changed while you were editing". Also
  *Confirm copy* on a meal that has entries, which goes with design step 2 (gone since 2026-12-30, its commit 2).
- Every "Confirm delete" and `window.confirm` goes.
- A record goes back through its repository, so it is checked like any other save. Food needs its own call there, because a normal save would refuse or change `updatedAt`.

**Decided while building (27.12.2026):**

- The record comes back as it was stored, not as it stood on the screen: typed text that was never saved is not in it.
- After Undo the line says "Back again: Banana", or "It exists again, so nothing was changed: Banana". An archived food says "Archived, still in use: Banana".
- An exercise does not come back when its name was given to another one meanwhile; the line says why.
- A second tap on *Delete* changes nothing, and the line of the first one stays.
- The line has the same height for every text: a long name goes over two lines and is then cut. While it is shown, the page is longer by its height, so its last
  row can always be scrolled above it.
- The sheet also closes when another day is picked, because the day is in the address. A question ("Changed while you were editing") has no × and stays on a tap
  beside it; Escape means *Back to the form*, as before.

## 7. Today (commit 6)

From top to bottom, for the day that is picked:

1. **To log:** the row *Weight* with a field, `kg` and `✓`. The last weigh-in stands in the field as a pale hint, never as a value, so no
   weight is saved that was not typed. The row goes when the weight is logged, and the card with it.
2. **Food:** kcal eaten of the target, short bars for protein, carbs and fat with their numbers, one line with confidence and evidence, `+` to
   *Add food* for this day. Ranges are drawn as a zone with their kind in words. Without a target: only what was eaten, and "Targets appear once there is a TDEE estimate."
3. **Train:** the last workout with its day, or "Workout in progress"; the chips Training and Rest; `▶` opens Train, or the workout in progress. There is no
   "next workout" and no load before M3e, because the app does not know them.
4. **Body:** trend weight with its small line over 28 days and the change against 7 days before, the weigh-in of the day; a tap on it opens the sheet
   *Weight*; `›` leads to Body.
5. **Sick, Travel**, then the line *Waist, alcohol units* (§3).
6. **Edit cards** (commit 9).

**Size** (decision 54, 2026-12-27): every field and button on Today and in its sheets is at least 44 px high, with text of at least 16 px in the font of the
page. Until this commit they are 19 px high, with 13 px text (`2026-12-27-ui-audit.md` §3).

On a day without a weight, today's sentence that the day is not used by the energy engine stays, below the row.

**Numbers** come from `src/adapters/today-view.ts`, which reuses `buildFoodDayView` and `buildEnergyView`. Nothing new is estimated. The bars and
the small line are hand-written SVG, so the start does not load Recharts.

**Saving one value of a day.** Several small forms now edit the same `DayLog`. With today's `put`, a tap on *Travel* while a weight is being typed
would make the app ask "Changed while you were editing", although nobody else changed anything. So `dayLogRepo` gets one new function that, in one
transaction, reads the stored day, checks only the value that was edited against the version it was opened with, and writes only that value:

- another value of the day changed meanwhile: both are kept, no question;
- the same value changed meanwhile: the question of `y-1`, and *Save mine* keeps the other version in the conflict list, as now;
- the last value of a day goes: the empty record goes too, so that no empty day is counted or exported. A day that still holds a kcal value,
  sleep, sessions or caffeine from before stays;
- everything the form does not show stays as it is.

**Decided while building (27.12.2026):**

- A value that is stored already is no change, so a double tap, or the same weight typed on two devices, writes nothing and asks nothing.
- *Training*, *Rest*, *Sick* and *Travel* save with the tap and ask nothing; a second tap takes the mark away. They have no Undo line, because the next tap is the undo.
- The row *Weight* stays while a weight is typed in it, also when one arrives from another device; then *Save* asks. An empty field with `✓` is an error, never a value.
- In the sheet *Weight* a weight goes only with *Delete*. In the sheet *Waist, alcohol units* an emptied field takes the value away. Both have Undo, which puts back only
  what went. If one of those values exists again, nothing is written and the line says so.
- The trend weight on the Body card is the one of the Body tab, up to the picked day. It has the confidence of the targets that use it and evidence `unknown`, because the smoothing is a
  convention. Days without a weigh-in are dotted in the small line.
- All cards show the picked day as it was: the last workout, the hint and the trend look only at days up to it.
- Kcal typed into the old day log are shown with "From the day log; no food is logged."
- The sheet stands above the keypad: iOS lays the keypad over the page, so the sheet asks the browser how much of the page is still seen. No browser here has a keypad, so
  Kuba looks on the iPhone (P9, answer in §11).
- **What stays as before:** sync still sends a whole day. Two devices that change the same day while both are offline make one conflict; the later one wins, and the other version is in the
  conflict list.

## 8. Cards and Edit cards

**One card component** (commit 2, for the Settings list): a title, an optional area icon, one button on the right, content. A thin edge, rounded corners, spacing 4,
8, 12, 16 or 24 px. Text 16 to 17 px, details 12 to 13 px, main number 28 px.

**Commit 7 puts the rest into cards**, without changing any number:

| Tab | Cards |
| --- | --- |
| Body | Goal · Estimated TDEE · Today's targets · Trends (range buttons and both charts) · Weekly summary · Data quality |
| Food | Totals with the day status · one card per meal |
| Train | Start or resume · Last workouts; on the sections one card per routine, workout, exercise |

**Added by Kuba's answers of 27.12.2026** (decisions 55 to 57, reasons in `2026-12-27-ui-audit.md` §3 to §6):

- **55:** the long explanations on Body are folded behind an `ⓘ`; numbers, ranges, the kind of range and confidence stay on the screen. *Volume* shows the present week first.
- **56:** cards have three sizes: one lead card per tab (on Body the weight), normal cards, and rows for small things. So the order of the Body cards above changes.
- **57:** the evidence level is a small mark with three steps (three filled = high, two = moderate, one = low, none = unknown). A tap shows the level in words and the reason; a
  screen reader reads the level. Confidence stays a word. It also replaces the words on the cards of Today. Where a recommendation is given in words, its text still names the level (AGENTS rule 7).

It also corrects the one date that is still written year first: "started 2026-12-26 10:00" on Train.

**Decided while building (27.12.2026):**

- **Order on Body:** Weight (lead card, with the range buttons and its chart) · Goal (row) · Estimated TDEE · Today's targets · Intake and TDEE · Weekly summary · Data quality.
  The two charts stand on two cards now; the range buttons are on both and set one range for both.
- **Lead cards:** Today: Food. Food: Totals, with the kcal as its number. Train: Start or the workout in progress. Body: Weight. The number is 42 px, 28 px on a normal card.
- **Behind the `ⓘ`:** what the TDEE and the kcal target are based on, and how the weekly table counts. "Point estimate, no range", the kind of a range, confidence, the raise to the
  kcal floor and the note on an assumed or unknown rest day stay on the card.
- **The mark** is a button of 44 px with three rising steps. Several numbers with one line share it: one mark per level, with their names. Its reason is the basis of the number, with the
  reason from the register where the basis says nothing about it. "Confidence" stays a word everywhere.
- **Evidence stays in words** in tables (*Show as table*, *Weekly summary*), because they are the exact form of a chart, and in sentences that recommend something (goal page, *Volume*).
- ***Volume*:** the present week first, the muscle column stays while the table scrolls, and the explanation stands below the table.
- **An exercise opened from a workout** leads back to that workout, because the address says where it was opened (`#/train/exercise/<id>/workout`).
- **The cards of the logger** are 8 px wider on each side than other cards, so that load and reps of a set stay on one line. They have no ⋮ menu; that is step 4.
- Forms and lists of Food are in cards too. *Save* stays on the line of the first number, above the keypad.

**Edit cards** (commit 9) is the last line of Today and Body. A page with one row per card: handle to drag, a switch, and after a tap on the row
two arrows. Hidden cards stand in their own list. "Back to the standard order" resets.

- **One list of cards** in `src/app/cards.ts` with id, title, icon and standard place. A pure function joins it with the stored order: a card
  the app adds later appears at its standard place, switched on; an id the app no longer knows is ignored.
- Kept on each device in `localStorage` (`poe.cards`), read with a Zod model. Sleep and Train join the list with their design steps.
- Dragging uses pointer events, written by hand. The arrows do the same without dragging.

**Kuba's answers of 27.12.2026:**

- **The large number stays with its card** (Food on Today, Weight on Body), wherever the card stands.
- **The page has only `‹`, no button *Done*.** Every change is saved at once.
- ***Waist, alcohol units* goes together with Sick and travel:** one row moves and hides all of them.

**Decided while building (27.12.2026):**

- The pages are `#/today/cards` and `#/body/cards`. While a row shows its arrows, they stand in place of its switch, as drawn; a second tap brings the switch back.
- A hidden card keeps its place in the order, so it comes back where it was. "Back to the standard order" also shows the hidden cards, and changes only its own page.
- A switch shows on and off by the place of its knob, its fill and a tick, so it also works in the red theme.
- Another open tab of the app follows at once. A weight that is being typed stays, also when *To log* is moved or hidden there.
- *Goal* is one of the seven cards of Body. The range buttons stand on both charts, so either one can be hidden.
- While *Body* is hidden on Today, the weigh-in of a day cannot be corrected there; while *To log* is hidden, no weight can be logged there.

**Icons** (commit 3): one component, line icons as SVG paths in `src/components/icons.tsx`, about 25 in step 1. Drawn by us, or copied from
a set whose licence allows it in a public repo, with source and licence in the file. No icon package.

## 9. Commits

One session and one PR each, in this order. Each leaves a complete app. Model: Opus for all.

| # | Commit | Model | Effort | Done |
| --- | --- | --- | --- | --- |
| 1 | Named colours: `src/styles/`, five backgrounds, area colours, the theme function and the script before the first paint, contrast and raw-colour tests (§4). Looks almost as before | Opus | medium | 26.12.2026, PR #102 |
| 2 | Settings and Data become one list with pages; card, row and page header with `‹`; goal on its own page; `#/data` leads there (§3) | Opus | medium | 26.12.2026, PR #103 |
| 3 | Tab bar, header with the sync line, icons, new addresses, safe areas, tabs from memory (§5). Today still holds the Log form | Opus | medium | 26.12.2026, PR #104 |
| 4 | Shared day, header date, week strip with pyramids on Today and Food (§5) | Opus | medium | 27.12.2026, PR #106; arrows instead of the swipe: PR #108 |
| 5 | Sheet and Undo; every delete without a question (§6) | Opus | high | 27.12.2026, PR #110 |
| 6 | Today: cards instead of the Log form, saving one value of a day (§7), spec §3 | Opus | high | 27.12.2026, PR #111 |
| 7 | Body, Food and Train in cards, `‹` on their sub-pages; folded texts, three card sizes, evidence mark (§5, §8, decisions 55 to 57) | Opus | medium | 27.12.2026, PR #112 |
| 8 | Appearance, sets and own colours, red theme with its hours, the half circle (§4) | Opus | medium | 27.12.2026, PR #113 |
| 9 | Edit cards on Today and Body (§8) | Opus | medium | 27.12.2026, PR #115 |
| 10 | **Closes step 1:** the new icon and what is fixed at adding to the Home Screen (§11), demo note, `design.md`, roadmap | Opus | medium | 27.12.2026, PR #116 |

- **Fixed order:** 1 first, 10 last; 3 before 4; 5 before 6; 6 before 9. Commits 7 and 8 can change places.
- Commits 5 and 6 have effort `high`, because they write and delete records that sync carries to every device.
- **If a session gets too long:** commit 3 can leave the tabs from memory to a small PR of their own, and commit 8 the colours one by one.
- Each session ticks its commit here with date and PR number, and writes a changed detail into the design file.

### How each commit is checked

**In every session:** `npm run typecheck`, `npm run test`, `npm run lint`, then `npm run e2e -- --trace off`. Then the built app at 390 × 844 with made-up data: the changed
screens as screenshots in white, black and red, nothing wider than the page, nothing hidden behind the bar.

**On the iPhone,** after the merge and the deploy: open the app, close it, open it again, and compare the version (Data; from commit 2 on the last row of
Settings).

| Commit | In the running app (session) | On the iPhone (Kuba) |
| --- | --- | --- |
| 1 | All present screens in the five backgrounds, forced by the test; charts included | **P1** Phone in dark mode, app closed: opening it shows no white flash. **P2** Phone in light mode: is the clock readable? Tell what you see |
| 2 | Every old address; backup and restore; sign in to a test server; goal saved | **P3** Settings: all parts of Data are there, *Sync now* works, the goal opens from Energy. **Answer (Kuba, 26.12.2026): yes, all of it is fine** |
| 3 | The four tabs offline; each state of the sync line; second visit to a tab without "Loading…" | **P4** The bar stands above the home line and does not jump with the keypad open; the clock does not cover the title. **P5** A tap on the sync line syncs; with Tailscale off it says why |
| 4 | A day picked on Today shows on Food; Back; midnight with a set clock; a week across New Year | **P6** Swipe the strip to last week without the phone going back a page; pick a day by the date; *Today* returns |
| 5 | Each row of the table in §6, then Undo; also after changing the page; two tabs open | **P7** Delete a test food entry, Undo, it is back. **P8** Do the same with sync on and look at the notebook |
| 6 | Weight in two taps, with "80,4"; *Travel* tapped while a weight is typed; correct and delete a weight; a past day | **P9** Log the real weight in the morning; correct it on the Body card: with the keypad open, the field and *Save* of the sheet are above it. **P10** An older day still has its values |
| 7 | Each page of Food, Train and Body with its `‹` | **P11** A short test workout: rest timer below the clock, Food and back between sets. **P12** On *Add food*, Save is not covered by the keypad |
| 8 | All sets on all backgrounds; change at the red hour with a set clock; reload in red | **P13** Red theme with the real filter, by night: everything readable? **P14** *Automatic* follows the phone; the red hours, if you want them |
| 9 | Drag, arrows, hide, reset, reload; a new card in the list | **P15** Drag a card with the finger; the page does not scroll with it |
| 10 | Manifest and icon files in the build; the icon at 60 px and with the simulated filter | **P16** The steps of §12, one device after the other |

## 10. Tests and tap budgets

A tap is counted as in the M3d plan §1: a press, or typing into one field, starting on the tab.

| Budget | Now | After step 1 | Where it is counted |
| --- | ---: | ---: | --- |
| L1 weight | 2 | 2 | From commit 6 in the test of Today, and in Playwright |
| T1 recent food | 3 | 3 | Unchanged; design step 2 makes it 2 |
| T2 search, T3 scan, T5 copy | 5, 3, 3 | 5, 3, 3 | Unchanged |
| T4 quick add | 4 | 4 | Unchanged; becomes 5 in design step 2, not earlier |
| A set as planned; reps, load and effort | 1; 6 | 1; 6 | Unchanged |
| New: switch the theme | – | 2 | Commit 8 |

L2 and L3 of M3g come with M3g 11a and 5. L3 (mark a planned session) will need 1 tap instead of 2, because the chip saves by itself.

| Test | What moves | Commit |
| --- | --- | --- |
| `src/app/routes.test.tsx` | Four tabs, every old address, Settings under Today; later the day in the address | 2, 3, 4 |
| `src/components/settings/SettingsScreen.test.tsx` | Split: goal page, advanced, training; the list and its values. The test that no form writes the goal into the settings stays as it is | 2 |
| `src/components/log/LogScreen.test.tsx`, `formModel.test.ts` | Become the tests of Today and of saving one value; every present case stays: decimal comma, limits, kept old fields, no mark from last week, Enter | 6 |
| `src/components/changedMeanwhile.test.tsx` | "the Log" → the weight row; new: another value of the same day changes, no question | 6 |
| `FoodScreen.test.tsx`, `AddFood.test.tsx`, `AmountPicker.test.tsx` | "Previous day" → the week strip; `CopyEntries.test.tsx` keeps it | 4 |
| Tests with "Confirm delete" or `window.confirm` (food, train, goal) | Delete, then Undo | 5 |
| `src/test/setup.ts` | `close()` for `<dialog>`, which jsdom lacks | 5 |
| `EnergyScreen.test.tsx`, `EnergyCards.test.tsx` | New texts and headings | 3, 7 |
| `e2e/backup.spec.ts` | Backup, sync, training settings and goal at their new addresses in 2 and 3; weight through the row and read from the Body card in 6. The comparison of all tables stays word for word | 2, 3, 6 |
| `e2e/sync.spec.ts` | `#/settings/sync`; the mark "· synced" becomes the sync line on Today | 2, 3, 6 |
| `e2e/food.spec.ts`, `e2e/scan.spec.ts`, `e2e/workout.spec.ts` | Addresses stay. In each: no overflow, no button behind the bar | 3, 7 |
| New `e2e/shell.spec.ts` | Offline: the four tabs, an old address, a day picked on Today and seen on Food; from 8 on one page in each background | 3, 4, 8 |
| New `e2e/areas.spec.ts` | Each page of Food, Train and Body: `‹` and where it leads, bar, sizes with a wide font, nothing behind the bar; Food and back between sets; the evidence mark | 7 |
| New `e2e/appearance.spec.ts` | Two taps to a mode, red before the first paint after a reload, the red hours with a set clock, own colours in another tab, sizes, coloured text on cards only | 8 |
| New `e2e/cards.spec.ts` | Drag with a finger while the page stays, arrows, hide, reset, reload, a new and an unknown card, never the standard order first, sizes | 9 |
| New `e2e/install.spec.ts` | Name, colours, address and icon files of the manifest; the maskable icon inside its safe zone | 10 |
| New `e2e/today.spec.ts` | A weight in 2 taps kept after a reload offline, Travel while typing, a past day, two tabs, the sheet above the keypad, sizes with a wide font | 6 |

New unit tests: theme function and the script in `index.html` (1), sync line text (3), day in the address, header date and pyramids over month, year
and clock changes (4), Undo when the record exists again (5), one value of a day in all four cases of §7 (6), swapping colours (8), card order (9).

**Spec** changes with the commit that builds it: §3 *UI* (3, 7), §3 *Daily log* (6), D37 when a detail changes. M3g plan §15 has the rest.

## 11. Risks

- **The clock on a light background.** The app asks iOS to draw the page behind the clock, and then the clock is [always white][clock]. In a light theme
  that is white on white. Plan: a dark strip behind the clock in every theme, in commit 3, as high as the space that iOS reports. Since iOS 26.1 some
  installed apps no longer reach behind the clock, and the space is reported as 0; that [bug][ios261] was still open on 2026-12-09. Then the strip
  has no height and iOS decides the colour. So P2 looks first at how it is on Kuba's phone, and commit 3 follows that. Asking iOS for its own bar
  instead is no plan: our themes, above all the red one, would have no say in its colour.
  **Answer to P2 (Kuba, 26.12.2026, after commit 1): yes, the clock is readable in light mode.** So the strip has the colour of the page, as it was when Kuba
  looked, and not a dark one; it only keeps scrolled text from showing behind the clock.
- **White flash at the start.** Our own page is dark from the first paint (commit 1). Before that iOS shows a [white screen][clock] when the app brings no start
  picture, and a [report][flash], still open, says that a short white frame stays in dark mode whatever the page does; it does not say whether a start
  picture was tried. If P1 fails, commit 10 adds a black start picture for Kuba's iPhone and iPad (the session needs their models). If the flash is
  still there after that, we cannot remove it.
  **Answer to P1 (Kuba, 26.12.2026, after commit 1): no flash in dark mode.** So commit 10 needs no start picture for this.
- **Fixed bar and keypad on iOS.** A bar at the bottom can jump while the keypad opens. If P4 shows that, the bar hides while a field has the focus.
  **Answer to P4 (Kuba, 27.12.2026, with pictures):** the notebook is fine. On the iPhone the bar does not move, but on short pages it stood too high, by the height
  of the clock; the same on the iPad, where it also went away while the page was pulled down, and the title was a little blurred. Long pages were right. So
  every page is now a little longer than the screen, cannot be pulled past its end, and starts lower on the iPad. No browser here shows the fault, so
  Kuba looks again (**P4b**). If the bar still goes away on the iPad, only the content between the title and the bar scrolls, not the page.
  **Answer to P4b (Kuba, 27.12.2026, after PR #105): the bar is right on the iPhone and on the iPad.** So the page keeps scrolling as it does.
  **Answer to P5: ok.**
- **Swiping the strip** can start the phone's own "back" at the edge of the screen. The strip starts 16 px from the edge; if P6 fails, two arrows replace the swipe.
  **Answer to P6 (Kuba, 27.12.2026): the swipe goes back a page; the date and *Today* are ok.** So the swipe is gone, and the arrows stand on every device.
  **Answer on the arrows (Kuba, 27.12.2026, after PR #108): they work.** They turn the week, are easy to hit, and the page does not go back.
- **Undo and sync.** A delete and its Undo go to the other devices like any other change.
  **Answer to P7 (Kuba, 27.12.2026, after commit 5): yes, the deleted entry was back after *Undo*.**
  **Answer to P8 (Kuba, 27.12.2026): yes, both arrived on the notebook,** the delete and the entry that came back.
- **Keypad over a sheet.** iOS lays the keypad over the page, and no browser here has one.
  **Answer to P9 (Kuba, 27.12.2026, after commit 6): logging the weight and correcting it on the Body card work,** and with the keypad open the field and *Save* of
  the sheet are above it, as Kuba's screenshots show. One of them also shows the title of Today faintly behind the clock while the keypad is open for the row *Weight*; the
  field and `✓` are not affected. Looked at in commit 8 and left: iOS probably moves the whole page up for the keypad, with the strip behind the clock (no browser here can show it), so a cure would have to follow the keypad by script.
- **Old days** after the change from the Log form to the cards.
  **Answer to P10 (Kuba, 27.12.2026): yes, an older day still has all its values.**
- **Food and Train in cards** on the real phone.
  **Answer to P11 (Kuba, 27.12.2026, after commit 7): ok,** the rest timer stands below the clock, and Food and back between sets works.
  **Answer to P12 (Kuba, 27.12.2026): ok,** on *Add food* the keypad does not cover *Save*.
- **The red theme, Automatic and the frosted bar** on the real phone.
  **Answer to P13 (Kuba, 27.12.2026, after commit 8 and PR #114): ok,** everything is readable by night with the real filter.
  **Answer to P14 (Kuba, 27.12.2026): ok,** *Automatic* follows the phone, and the red hours work.
  **Answer to P14b (Kuba, 27.12.2026): the frosting is not noticed, so it is fine;** scrolling is smooth and the bar stays at the bottom. The bar stays as it is.
- **Dragging a card** on the real phone.
  **Answer to P15 (Kuba, 27.12.2026, after commit 9): yes, it works,** the page does not scroll with the card.
- **The new icon** on each device (§12).
  **Answer to P16 (Kuba, 27.12.2026, after commit 10 and PR #116): iPhone ok, synced; iPad ok, synced; notebook ok, synced.**
- **Old results from memory** (§5) must never be saved. Forms save against the version they were opened with (`y-1`), and a test opens a form
  from memory while the record has changed.
- **Two versions during the change.** An older device keeps its old screens. No stored record changes its form, so nothing can go wrong between
  them; this also makes it safe to stop after any commit.
- **Appearance, card order and the date of the last backup** live outside the database: they are not in the backup and not synced, and they are gone after
  removing the app from the Home Screen (§12).
- **Kuba logs mainly weight so far.** Food and Train are checked with test entries, so P7, P11 and P12 matter more than a daily look.

## 12. The new icon on the iPhone and iPad (P16)

iOS keeps the old icon until the app is removed and added again, and it can delete the app's data with it. The demo note of commit 10 repeats these steps with
the exact names on the screen. One device at a time; the notebook last.

1. Finish or discard a workout in progress: it is neither in the backup nor synced.
2. Settings → Sync: *Sync now*. It must say synced, 0 changes waiting, 0 conflicts. Do the same on another device and look whether the last weight is there.
3. Settings → Backup: *Download JSON backup*, and check in the Files app that the file is there.
4. Remember what you chose in Appearance and Edit cards.
5. Remove the app from the Home Screen. Open its address in Safari, reload once, then Share → *Add to Home Screen*. The preview must show the pyramid.
6. Open it, sign in under Settings → Sync, and wait for "synced". Compare the number of day logs under Backup with the other device.
7. Only if sync cannot bring the data back: restore the file. **With sync on, a restore replaces the data on every device.**

What does not come back by itself: the look, the card order, the sign-in.

**What commit 10 changes together,** so that this has to be done once: icon files under new names (so that Safari cannot show a stored old one), colours `#BDB0FA`, `#9BE6D0`, `#F79A68`, `#FFFFFF`
on `#0C0C0C` from the base up, name and colours of the manifest, the start picture if P1 needs it, and the way the clock is drawn if P2 needs it. The icon has four steps
from the start, sleep included; only the marks in the week strip wait for the first night.

**Built (27.12.2026):** no start picture (P1), and the clock stays as it is (P2). The name is **Baseline** (§13). The files are `pyramid.svg` and the PNGs made from it by
`tools/make-icons.mjs`. Android cuts icons to a circle, so it gets a drawing of its own with smaller steps. The steps for each device, with the names on the screen, are in
`2026-12-27-design-step-1-demo.md`. They also say to note the server address, email and password, because the sign-in is gone.

## 13. Questions and Kuba's answers (2026-12-26)

- **Q1 The day in the header:** "Fri 25 Dec" as drawn, or 26.12.2026? **Answer: `Sat 26 Dec`, as drawn.** All other dates stay 26.12.2026.
- **Q2 Where the goal form goes now.** The design has it in Body, and also says that Body stays as Energy is until step 3. **Answer: to Body now**, as a row that
  opens the present form on its own page.
- **Q3 A tap on the date.** The design shows a month with pyramids, the roadmap has it in M5. **Answer: the phone's date picker now**, the month in M5.
- **Q4 Red theme by itself after the update?** **Answer: off until Kuba switches it on**, with 21:30 to 07:00 filled in.
- **Q5 The name under the icon** (asked after commit 9). **Answer (27.12.2026): "Baseline"**, also as the long name in the manifest and the title of the page. The repo, the
  address and the database keep their names, and so does the backup file.

Decided in this plan, not asked:

- Food has no `⋮` and no `▤ Foods` before design step 2, and Train no Edit cards before step 4: their cards do not exist yet.
- The weight field stays empty with a pale hint; the picture shows a number, but a prepared value could be saved without weighing.
- Waist and alcohol units stay reachable until M3g 7 and 10, although the design no longer shows them.
- `▶` on the Train card opens Train, because the app does not know a next workout yet.
- Picking a day replaces the address, so Back never steps through days.

## 14. Check against the rules

| Rule | Here |
| --- | --- |
| AGENTS 1, 2 | No new formula. Food and Body cards show range, kind, confidence and evidence from the present estimates |
| AGENTS 3 | A hint in the weight field is no value. A deleted weight becomes `null` with source `missing` |
| AGENTS 4, 5 | No constant changes; golden parity is not touched |
| AGENTS 6, 7 | A pyramid step means "logged". No verdict, no word about red light and sleep |
| AGENTS 8 | Nothing from *Out of scope* |
| AGENTS 9 | No storage change, so no version step. `localStorage` holds only the look of a device |
| AGENTS 10 | No new dependency |
| Spec D37 | Followed. *Sleep appears with the first night* |

No conflict with the spec was found. Three details differ from the design file and are written there (§8): the date picker, the goal page, and Edit cards on Train.

[ios261]: https://bugs.webkit.org/show_bug.cgi?id=301994
[clock]: https://web.dev/learn/pwa/enhancements
[flash]: https://bugs.webkit.org/show_bug.cgi?id=311569
