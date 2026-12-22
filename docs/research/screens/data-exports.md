# Kuba's data exports: formats and what to import

Date: 2026-12-22. Four files read locally for their structure. The files are
not in the repo, and this note has no personal values (D22). Test fixtures
must be synthetic.

| File | App support | Notes |
| --- | --- | --- |
| Hevy workouts, CSV | Imported since M3c | 1,238 set rows. RPE on about 24 %, duration on about 9 %, notes on about 1 %: the import must not assume any of them |
| NutriDatabáze, CSV | Imported since M3d | 1,136 foods, `;`, Windows-1250. Kuba's own download, never in the repo |
| AutoSleep, CSV | Planned, M3h; format in `apps/autosleep.md` §6 | 1,055 nights. Filled: sleep HRV and sleeping HR 100 %, respiration 73 %, SpO2 49 %, breathing disturbances 46 %, tags and notes 0 %. **Tags need no import** |
| **MacroFactor, XLSX** | **None. New, below** | 18 sheets |

## MacroFactor workbook

| Sheet | Columns | Import? |
| --- | --- | --- |
| Scale Weight | Date, kg, body fat % | **Yes**: weigh-ins, `measured` |
| Calories & Macros | Date, kcal, fat, carbs, protein | **Yes**, as day totals without entries, `estimated` |
| Partial Logging | Date, Yes or No | **Yes, together with the calories.** A day marked Yes is not a full day and must not reach the TDEE |
| Steps | Date, steps | With the Apple Health import (M3h), which has the same steps from the source; not from here |
| Weight Trend, Expenditure | Date, value; one row every day | **Not as data.** Useful as a comparison, see below |
| Body Metrics | 17 sites, left and right, plus a visual body-fat guess | Only by hand, if there is anything in it |
| Custom Foods | Name, serving, about 50 nutrients per serving | Optional: 13 foods, faster to scan again |
| Recipes | Name, total weight, servings, ingredients as lines `name \| amount \| grams`, times, nutrients | Optional: 3 recipes |
| Micronutrients | 51 columns | No: our food model does not carry them |
| History | Names of foods used | No |
| Nutrition Program Settings, Weight Goals | Targets and goals over time | No; goal history belongs to the timeline notes (M3h) |
| User Profile | Name, e-mail, birthday, height and more | **Never read or stored** |
| Fasting, Favorites, Micronutrient Goals, Food Log Notes | — | No |

**Format traps**

- Two date formats in one file: Excel serial numbers in the daily sheets, text
  such as `25. 12. 2024` in Partial Logging, Fasting and Program Settings.
- Sheets are in date order, and days without data are left out, except in
  Weight Trend and Expenditure, which have **every** day. They run on for
  months after the last weigh-in and the last logged food, with nothing that
  says so. An import that took them as readings would invent data (rule 3).
- XLSX is a ZIP of XML. A browser can read it with `DecompressionStream` and
  `DOMParser`, so it needs no new dependency (rule 10).

**How much is there.** 61 weigh-ins over about ten months, and 26 logged days
of food within two months. Enough to fill gaps in the weight history; too
little intake to test an expenditure method. The M6 backtest needs intake from
our own food log.

**Proposal.** A one-time import of weigh-ins and complete food days on the
Data screen, idempotent by day, never over a value typed in the app. Small,
effort medium. It is optional: ask Kuba if the old weights matter to him, since
the Trenda import that brought in older days is being removed (M3g commit 3).
MacroFactor's expenditure can be laid over ours once, by hand, as a sanity
check. It is another estimate, not the truth.
