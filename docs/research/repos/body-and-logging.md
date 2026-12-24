# Review 1: SparkyFitness and the measurements in wger

Date: 2026-12-23. Plan: `docs/plans/2026-12-23-repo-search.md`, *Review
sessions*, session 1. Questions A1–A4, B4 and E2, plus TDEE points that
`docs/research/repo-search.md` left open. Research only: no app code and no
register entry changed.

| Project | Commit read | Licence | What we may take |
| --- | --- | --- | --- |
| [SparkyFitness](https://github.com/CodeWithCJ/SparkyFitness) | `1a167eb`, 2026-12-23 | [Own, non-commercial][s-lic] | Ideas only |
| [wger server](https://github.com/wger-project/wger) | `d4ce46b`, 2026-12-22 | [AGPL-3.0][w-lic] | Ideas only |
| [wger phone app](https://github.com/wger-project/flutter) | `0c0ff53`, 2026-12-07 | [AGPL-3.0][f-lic] | Ideas only |

wger's phone app is included because the health import and the measurement
screens are there, not on the server.

**How sure this is.** Everything is read in the code at these commits, unless
it says *(docs)* or *(changelog)*. No code was run. Constants are the
projects' own choices: leads, not evidence (D26). *Not checked* at the end
lists the gaps.

## Summary

1. **Our model for measurements is better than both.** Neither project has
   left and right, or two readings that belong together. Nothing is missing
   except an optional note.
2. **Our app loses its goal history each time the goal changes.** The old goal
   offset is overwritten, so every past day is shown with today's goal. SparkyFitness had the same bug and fixed it with a small dated
   history. We should do that in Dexie v12, not wait for M6.
3. **Apple does document the locked-phone limit.** The M3g plan (§6.3) says no
   Apple page confirmed it. Two do. Expect spike check C1 to fail with Apple
   Health data.
4. **The inbox plan is sound, but four rules are missing** for late,
   incomplete and empty data (A4 below).
5. **The supplement model has no *skipped* state.** That is one field, and
   cheap only before v12.

### The three ideas that would help most

| # | Idea | Why it helps |
| --- | --- | --- |
| 1 | **Dated goal settings**, in v12 | The history cannot be rebuilt later. It also replaces writing down dates by hand (M3g plan §5) and probably the whole `TargetSnapshot` (`n-5`) |
| 2 | **Inbox safeguards**: empty is not "no sleep", *not known* never erases a value, keep the time a night arrived | Prevents silent loss of nights, the kind of bug SparkyFitness fixed again and again |
| 3 | **Food basket with last amounts** (`d-1`, `d-2`) | Saves the most taps every day, and is much simpler for us than for SparkyFitness |

### Where our current plan is wrong or too complicated

| Where | Problem | Proposed change |
| --- | --- | --- |
| M3g §5 | "Kuba writes the date down" when the goal changes | Store dated goal settings in v12 |
| M3g §6.3 and §12 | "No Apple page confirmed it", "probably not readable" | Apple states it (A4). Start the spike with C2 to C4. Try C1 only with AutoSleep's own action |
| M3g §2, `SupplementEntry` | No way to say *skipped*, although `g-3` asks for it | Add a status |
| M3g §2, `SleepNight` | No `sessions` (`g-1`), and no time of arrival, although `g-2` wants to show it. The inbox item that holds the time is deleted after the import | Add both fields |
| M3g §2, `Supplement.form` | Powder, capsule, tablet: nothing in the plan uses it | Leave it out. A field is easy to add later |
| M3g §4.1, form | 11 sites × 2 readings = 22 fields | Show the second field only after the first is filled. The model stays |
| `n-5` `TargetSnapshot` | Stores TDEE, target, weight and goal for every day, only so that a changed goal does not rewrite the past | Dated settings do that with one record per change. Decide in M6 if anything is left for a snapshot |

### Decided by Kuba, 2026-12-23

The M3g plan is amended in step 8 of the search plan, **before commit 6**.

| Decision | Goes into |
| --- | --- |
| Goal offset and protein range get a dated history | M3g, v12, about one extra commit |
| Supplement status *taken* or *skipped*; no `form` field | M3g, v12 and commit 11 |
| Optional note per measuring day; second reading shown after the first | M3g, v12 and commit 7 |
| All four import rules of A4 | M3g, commits 12 to 14 |
| "+" on recent foods, then the basket | Right after M3g |

## SparkyFitness

A self-hosted food, body, sleep and training app: a server with PostgreSQL, a
web app and a phone app.

### What it does well, and why it works

- **It remembers which settings applied when.** Each change of a calorie
  setting is stored with the day it starts. The first change also saves the
  old settings as valid "since always" ([migration][s-rulehist],
  [service][s-rulesvc]). It works because a change is rare, so the table stays
  tiny, and no past day has to be recalculated and stored.
- **"Taken", "skipped" and "nothing logged" cannot be mixed up.** The first two
  are records. The third is the absence of one ([contracts][s-medcon]).
- **It keeps imports separate from failures.** If the phone was locked and
  nothing could be read, the time of the last sync does not move, so the next
  run asks again ([background sync][s-bg]).
- **It tells apart "not sent" and "sent as empty"** for sleep: a value that the
  sync leaves out keeps the stored one, an explicit empty value clears it
  ([changelog][s-chg]).
- **Several foods in one go**, with one screen to check amounts before saving
  ([basket][s-basket], [review screen][s-multi]).

### What it does badly, or against our rules

- **Unknown becomes a plausible number** (rule 3). Without data, the TDEE
  formula uses 70 kg, 170 cm, 30 years and male ([service][s-tdee]). Most
  nutrient columns start at 0, so an unknown value looks like none
  ([schema][s-schema]). Only a newer column, added sugars, is left empty on
  purpose.
- **An import overwrites a typed weight.** The daily body record has no source,
  so the app cannot tell which one was typed ([schema][s-schema],
  [handler][s-handlers]).
- **The "partial day" mark does not reach the TDEE.** It only affects the
  averages in reports ([averages][s-avg]). Ours does: `food-intake-v1` turns an
  incomplete day into a missing one.
- **Marks can contradict entries.** I found nothing that clears "none today"
  when food is added.
- **Past supplement adherence changes** when the schedule changes, because
  only the current schedule is used ([adherence][s-adh]).
- **Not for us:** cycle tracking, wearable accounts (rule 8), scores and streaks
  (rule 6), a blood-alcohol curve and AI estimates.
- **Very broad.** Fixes for duplicates and double counting are a constant theme
  in its [changelog][s-chg]. Most of them come from having many sources for the
  same value. We should keep one source per kind of data.

### Data model

| What | How it is stored | File |
| --- | --- | --- |
| Body | One row per day: weight, neck, waist, hips, body fat and more. No source, no sides; a second value replaces the first | [`db_schema_backup.sql`][s-schema], `check_in_measurements` |
| Own measurements | A category with a unit and a frequency (daily, hourly, any); the value is text, with note and source | same file, `custom_measurements`; [docs][s-custom] |
| Supplements | A medication with a supplement flag and nutrients per dose; schedules in their own table; entries copy name, dose, unit and nutrients | [`contracts.ts`][s-medcon], [`schedules.ts`][s-sched] |
| Day marks | One row per day and category (food, drinks, medication, supplements): complete, none, partial | same schema file, `daily_completeness_status` |
| Goals | Kcal and nutrient goals from a date on; a day uses the latest one | [`goalRepository.ts`][s-goalrepo], [`goalService.ts`][s-goalsvc] |
| Calorie settings | The settings from a date on | [migration][s-rulehist] |

### Formulas and constants (leads only)

| What | Value | File | For us |
| --- | --- | --- | --- |
| Alcohol | grams = ml × % vol / 100 × 0.789 | [`alcoholUnits.ts`][s-alc] | Same as ours |
| Standard drink | 14 g by default; UK 8, EU and AU 10, Canada 13.45, Japan 20 | same | Not needed: we show grams |
| Drink presets | Beer 568 ml, 4.5 %, 215 kcal; beer 330 ml, 5 %, 140 kcal; wine 175 ml, 12 %, 147 kcal; spirit 25 ml, 40 %, 56 kcal | [`drinkPresetCatalog.ts`][s-presets] | Only a cross-check for commit 9; our values come from the register |
| Body fat, US Navy (men, inches) | 86.01 × log10(waist − neck) − 70.041 × log10(height) + 36.76 | [`bodyComposition.ts`][s-bodyfat] | Skip: no body-fat estimate |
| Body fat from BMI (men) | 1.2 × BMI + 0.23 × age − 16.2 | same | Skip |
| Same dose | A typed dose within 10 minutes of an imported one | [`medicationEntryRepository.ts`][s-medrepo] | Not needed: fixed ids |
| Same sleep | Overlap of at least 50 % of the shorter one; the more detailed record wins if it covers at least 80 % of the longest | [`sleepSameNight.ts`][s-same] | Only if two sleep sources are ever merged |
| New sleep session | Gap over 4 hours | [`dataAggregation.ts`][s-agg] | A lead for M3h and Apple Health samples |
| Import overlap | Reads again the last 6 hours; looks back 14 days at most | [`syncUtils.ts`][s-sync] | The idea, not the numbers |
| TDEE | See below | | |

### TDEE: what the first check left open

Files: [`adaptiveTdeeStability.ts`][s-stab], [`calorieConstants.ts`][s-const].

- **A day counts only from 200 kcal.** A day without food is therefore treated
  as unknown, not as zero. **Ours has the same gap:** `legacy-ewma-v0` treats a
  logged 0 kcal as missing (`src/adapters/legacy-energy.ts`), and fills in an
  imputed intake. Worth an item for the new version in M6.
- **Partial days count as full days**, as long as they have 200 kcal.
- **A new value appears only on a day with a weight.** After 14 days without
  one it is held, then fades to the formula in 7 days.
- **High confidence** needs 21 food days, 8 weigh-ins over 21 days, and 42 days
  of tracking.
- **Water jumps** are only smoothed by the line fit and the 28-day mean. The
  code does not try to name a cause.
- **No range is shown**, only a label. **No backtest found.**
- **Plateau rule** *(docs)*: at least 14 days, less than 0.1 % per week, within
  0.5 %, at least 6 weigh-ins, no gap over 7 days ([docs][s-meas]). A lead for
  M6. It needs a study or the label "convention".

## Measurements in wger

### What it does well, and why it works

- **One general model.** Weight, blood pressure, sleep and tape sites are all
  a category with values. A type on the category tells the app what it is
  ([category][w-cat]).
- **Every value knows where it came from:** source, outside id, and the unit
  it was typed in ([measurement][w-meas]). A repeated import updates the value
  and does not add another one.
- **Two offline devices create the same record,** because ids are calculated
  from the content and not random. Our M3g plan does this for "Take daily"
  and nights.
- **Two kinds of limits:** beyond the hard one a value is refused, beyond the
  soft one there is only a warning. Its comments add a useful warning: making a
  limit wider later is safe, making it tighter is not, because offline devices
  may already hold such values ([limits][w-lim]).
- **Careful import on the phone** ([importer][f-imp]). Each kind of data has
  its own "read up to here" mark. Every run reads the last 30 days again. A kind
  that failed keeps its old mark, and a value dated in the future cannot push
  the mark forward.
- **Sleep belongs to the day of waking,** with the day changing at 18:00, and
  with calendar days instead of "plus 24 hours", so clock changes are right
  ([daily windows][f-win], [metrics][f-metric]).

### What it does badly, or against our rules

- **One form per value** ([form][f-form]). Eleven sites would mean eleven
  forms.
- **No idea of measuring error.** The chart shows the change from the first to
  the last value without a hint that it may be noise ([change][f-change]).
- **Values out of range are dropped silently** at import; only the log has them
  ([writer][f-write]). Our inbox lists them with a reason, which is better.
- **Calculated ratios are stored as measurements:** BMI, waist to height, and a
  1RM ([types][w-dyn]). They are marked as calculated and kept up to date, but
  we compute on demand and need no stored copies.
- **No quality** (measured, estimated, assumed).

### Data model and constants

| What | How | File |
| --- | --- | --- |
| Category | Name, unit, type, chart type, one level of grouping | [`category.py`][w-cat] |
| Measurement | One value with date **and time**, note up to 100 characters, source, outside id, extra data. Unique per category, source and outside id | [`measurement.py`][w-meas] |
| Weight range | 20 to 350 kg (ours: 30 to 300) | [`limits.py`][w-lim] |
| Waist to height | waist in cm / height in cm | [`types.py`][w-dyn] |
| Chart data | Grouped by hour, day, week or month in the user's zone, at most 200 points, with lowest and highest | [`aggregates.py`][w-agg] |
| Moving weight to the general model | Ids kept, zeros dropped, old rows left alone | [`0007_migrate_weight.py`][w-mig] |

## Answers

### A1 Body measurements

| | SparkyFitness | wger | Ours, M3g plan §2 |
| --- | --- | --- | --- |
| Sites | 3 fixed, plus own categories | Own categories only | 11 fixed |
| Left and right | No | No | Yes |
| Repeated readings | Only as separate entries | Only as separate entries | Two that belong together |
| Time of day | Only own categories | Yes | No |
| Note | Only own categories | Yes | **No** |
| Source and quality | Source only for own categories | Source | Both |

**Does our model miss a case?** Almost none.

- **Note:** worth adding, one optional text per day ("after training", "new
  tape"). Without it an odd value cannot be explained later.
- **Time of day:** not needed. Our how-to says in the morning, and the note
  covers exceptions.
- **A third reading:** not needed. Our register follows the WHO rule: if the
  two readings differ too much, take **both** again. So "Measure again" should
  clear both fields, and the text should say so.
- **A new site later** needs a schema change, because the list is fixed. That
  is fine, but it is the reason to settle the list before v12.

**What we have today:** one waist value per day in `DayLog`, no limbs.

### A2 Supplements

- **Dose and unit:** both projects of this kind copy the dose, unit and name
  into the entry, so later changes leave the past alone. Our plan does too.
  (wger has no supplement log that I looked at.)
- **Daily routine:** a table of schedules with six patterns, from daily to
  tapering. Far more than our `daily` flag, and we do not need it.
- **The three states:** *taken* and *skipped* are entries, *not logged* is no
  entry. There is also *snoozed*, for reminders.

**For us:** give `SupplementEntry` a status, `taken` or `skipped`.

- A skipped entry has no dose and no caffeine.
- It uses the same fixed id as "Take daily", so tapping one replaces the other
  and a day never holds both.
- Do not calculate "missed" days from today's `daily` flag. It has no history,
  so past days would change. That is SparkyFitness's bug.
- Say nothing about streaks or percentages.

**"None today":** SparkyFitness has it per category. We need it for food only
(`d-12`), and not in v12:

- For supplements, *skipped* already says it.
- For food, 0 kcal can already be typed in the Log tab. The mark would only be
  a nicer way to do it.
- The TDEE cannot use it yet, because the legacy method treats 0 as missing.
  So it belongs with the new TDEE version in M6.
- If we build it, adding a food has to clear the mark.

### A3 Alcohol and drinks

- **Stored as grams**, calculated from ml and % vol. The % vol is kept next to
  it on the food ([`alcoholUnits.ts`][s-alc]).
- **A drink is a food.** A preset becomes a food in the user's own library when
  first used, and can then be edited. One tap logs it. This is our plan (M3g
  §4.2), so **the plan stands**.
- **Open Food Facts:** its alcohol value is % vol, not grams. Both apps handle
  that. SparkyFitness turns a missing value into 0. Ours keeps it unknown, and
  also rejects % vol on a food measured in grams. **Ours is better.**
- **Alcohol from leftover energy** (÷ 7, `g-4`): **not found** in either.
- **Alcohol in quick add:** not checked in SparkyFitness. We do not have it, and
  `g-4` stays right.
- **What to add to the plan:** next to the day's grams, say how many drinks have
  no known alcohol value, as our coverage numbers already allow.

### A4 Receiving data from Apple Health or Shortcuts

| Topic | SparkyFitness | wger | Our plan (M3g §4.5) |
| --- | --- | --- | --- |
| Sender | A key with full access or read only ([`apiKeyScope.ts`][s-key]). **No write-only key** | Normal account | A sender that can only add. **Safer** |
| Duplicates | Source and outside id; same-night rule for sleep | Source and outside id | Fixed id per night and source |
| Late data | Reads the last 6 hours again | Reads the last 30 days again | The Shortcut sends the last nights again |
| Unknown kind | Becomes a new measurement by itself | Not imported | Stays in the list with a reason. **Better** |
| Zone | From the record, else its offset, else the account ([`measurementService.ts`][s-msvc]) | Not checked | From the record (`g-1`) |
| Freshness | Time of the last sync, not moved after a failure | Time of the last complete run | **Not in the plan** |

**The locked phone.** Apple writes that the phone encrypts the Health data when
it is locked, so an app may not be able to read it in the background, while
writing still works ([Protecting user privacy][apple-privacy]). A query on a
locked phone gives an error of its own ([error page][apple-error]). From
SparkyFitness's comments: sometimes the answer is just **empty**, without an
error ([`healthkit/index.ts`][s-hk]). For our spike:

- C1 with *Find Health Samples* will most likely fail or send nothing.
- C1 with AutoSleep's own action might work, if AutoSleep keeps its own copy.
  Not known; that is worth one test.
- The watch test (D) only sends and reads no Health data, so this limit does
  not affect it.

**Four rules to add before commits 12 to 14:**

1. **Empty is not "no sleep".** A send without nights changes nothing. The
   Shortcut should send a note such as "nothing read", so the Log tab can say
   it.
2. **"Not known" never erases a value.** If a later send of the same night has
   `null` where we have a number, the number stays. A different number replaces
   it, because a night can be corrected later.
3. **Keep when the night arrived.** Store the server's `created` time in the
   night (`receivedAt`), because the item is deleted afterwards. Sending an
   unchanged night again does not change it. Two devices then still write the
   same record. This makes "received today at 07:10"
   (`g-2`) possible.
4. **No zone, no night.** A night without a time zone goes to the problem list.
   The app never fills in the phone's current zone silently, as SparkyFitness
   does with the account's zone. Spike check B6 tests whether the Shortcut can
   send the zone.

Known limit: one id per night and source leaves no place for a nap. That is
fine for AutoSleep's night, but not if the spike ends with Apple Health
samples. Then the plan needs a change first, as §6.4 already says.

### B4 Fast logging

How SparkyFitness does it on the phone:

- **Several foods:** tick up to 50 in the search. A bar shows the number. The
  next screen lists each with amount, serving and meal, and one tap sets the
  meal for all ([selection][s-sel], [basket][s-basket], [screen][s-multi]).
- **Saving:** one request per food. Some can fail while others are saved, so it
  needs extra code for retries ([batch][s-batch]). The selection is lost when
  the app closes.
- **Starting amount:** a setting: standard, serving, last used, or empty. The
  default is not the last amount ([preferences][s-qty]).
- **Named servings:** hidden in the text, such as "slice (30 g)", with all
  nutrients repeated for each serving ([portions][s-portion]). Our servings with
  a name and an amount are better.
- **Portions of a recipe:** the recipe has a number of servings, and there is
  also a way by cooked weight ([cooked weight][s-cooked]).

**What we have today:** recents, favourites and recipes, where each row opens
the amount screen, which already starts with the last amount. There is no "+"
and no way to pick several. The entry does not store the name of the serving
(`d-6`), and recipes only work per 100 g (`d-10`).

**For us:** build the basket (`d-1`) with last amounts filled in, and save it
in one database step: all or nothing, no retries. Build the "+" on recent rows
(`d-2`) first. It is smaller and covers most days. For `d-10`, a number of
portions on the recipe is enough.

### E2 Old goals: do they store the targets that applied then?

**Partly.** Stored with a date: the kcal and nutrient goals, and the settings
that the target is calculated from. **Not stored:** the TDEE and the final
target. They are calculated again from today's data with that day's settings. A
weight added late can therefore still move an old target.

**For us:** `EnergySettings` holds only the current goal offset and protein
range. `src/adapters/energy-view.ts` uses them for every day.
`DayLog.goalMode` exists, but nothing uses it. Proposal:

- A small table with one record per day on which the goal changed: start date,
  goal offset, protein range.
- One first record, "before the first change", made by the migration from
  today's settings and marked `assumed`, because earlier changes are not known.
- A day uses the latest record on or before it.
- The formula settings (`legacyConfig`) stay as they are, so golden parity
  (rule 5) is untouched.
- Nothing visible changes until the goal is changed for the first time.

Decided on 2026-12-23 (decision 46). It needs a migration test (rule 9) and about
one extra commit in M3g. Body goals with a target weight (`n-6`) can later use
the same table.

## Ideas

*Study* means: needs a primary study or the label "convention" before use
(step 7). Pure data and interface ideas do not.

| # | Idea | Verdict | Reason | Milestone | Study | Source |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Goal settings with a start date | **Adapt** | History is lost today. Only the goal and protein, not every setting | M3g, v12 | No | [migration][s-rulehist] |
| 2 | Supplement status *skipped* | **Adopt** | `g-3`; cheap before v12 | M3g, v12 | No | [`contracts.ts`][s-medcon] |
| 3 | Optional note on a measurement day | **Adopt** | Explains odd values; both projects have it | M3g, v12 | No | [`measurement.py`][w-meas] |
| 4 | Empty or failed read never counts as "no sleep" | **Adopt** | A locked phone can answer with nothing | M3g, commit 14 | No | [`healthkit/index.ts`][s-hk] |
| 5 | "Not known" never erases a stored value | **Adapt** | They clear on an explicit empty value; ours cannot tell why it is empty | M3g, commit 14 | No | [changelog][s-chg] |
| 6 | Time of arrival, for freshness | **Adapt** | `g-2` is impossible without it | M3g, v14 | No | [`health_sync.dart`][f-sync] |
| 7 | Send the last nights again on every run | Already planned | Confirmed by both projects | M3g | No | [importer][f-imp] |
| 8 | "+" with the last amount on recent rows | **Adapt** | Biggest saving for the least work | Food follow-ups | No | [preferences][s-qty] |
| 9 | Basket for several foods | **Adapt** | One database step instead of many requests | Food follow-ups | No | [basket][s-basket] |
| 10 | Number of portions on a recipe | **Adopt** | `d-10` | Food follow-ups | No | [schema][s-schema] |
| 11 | "Nothing eaten" mark | **Adapt**, later | Food only; useful when the TDEE accepts 0 kcal | M6 | No | [marks][s-bar] |
| 12 | Count a real 0 kcal day in the TDEE | Our own, from this review | Legacy method imputes it | M6 | Backtest | [`adaptiveTdeeStability.ts`][s-stab] |
| 13 | Soft limits: warn, do not refuse | **Adapt** | Catches typos such as 8.3 for 83. "Measure again?" is the same idea | Later | No, a convention | [`limits.py`][w-lim] |
| 14 | Never tighten a stored limit later | **Adopt** as a habit | Old records would stop loading | Always | No | [`limits.py`][w-lim] |
| 15 | *Held* and *fading* TDEE | Wait | `n-1`, decided for M6 | M6 | Yes | [`adaptiveTdeeStability.ts`][s-stab] |
| 16 | 6000 kcal per kg | Wait | Their reasoning is a comment in the code | M6 | **Yes** | [`calorieConstants.ts`][s-const] |
| 17 | Plateau rule | Wait | Numbers without a source | M6 | **Yes** | [docs][s-meas] |
| 18 | Same-night rule for two sleep sources | Wait | We plan one source | M3h | Yes | [`sleepSameNight.ts`][s-same] |
| 19 | Free categories for measurements | **Skip** | Loses sides, pairs and units | — | — | [`category.py`][w-cat] |
| 20 | Schedules, snooze, streaks, adherence | **Skip** | Too much for one user; scores (rule 6) | — | — | [`schedules.ts`][s-sched] |
| 21 | Day marks for four categories | **Skip** | *Skipped* and the food mark cover it | — | — | [marks][s-bar] |
| 22 | Body fat, BMI, waist to height | **Skip** | Not wanted; body fat from tape is a rough estimate | — | — | [`bodyComposition.ts`][s-bodyfat] |
| 23 | Blood-alcohol curve | **Skip** | A rough estimate that invites wrong decisions | — | — | [docs folder][s-docs] |
| 24 | Default person (70 kg, 170 cm, 30, male) | **Skip** | Against rule 3 | — | — | [`AdaptiveTdeeService.ts`][s-tdee] |
| 25 | Stored copies of calculated values | **Skip** | We calculate on demand | — | — | [`types.py`][w-dyn] |

## Not checked

- **User complaints in the issues.** This session may only open our own
  repository on GitHub. A web search found no independent reviews. The changelogs
  stand in for them, which shows what was fixed, not what still annoys people.
- **How the screens feel in use.** Nothing was run.
- **SparkyFitness's quick add**, and whether it has an alcohol field.
- **Whether AutoSleep's own action works on a locked phone.** Only the spike
  can tell.
- **Apple's pages describe apps in general.** They do not name Shortcuts. Users
  on forums report the same limit there.

<!-- Links: fixed commits -->

[s-lic]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/LICENSE
[s-schema]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/db_schema_backup.sql
[s-chg]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/CHANGELOG.md
[s-rulehist]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessServer/db/migrations/20261023000000_add_user_calorie_rule_history.sql
[s-rulesvc]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessServer/services/calorieRuleHistoryService.ts
[s-goalsvc]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessServer/services/goalService.ts
[s-goalrepo]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessServer/models/goalRepository.ts
[s-medcon]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/shared/src/medications/contracts.ts
[s-sched]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/shared/src/medications/schedules.ts
[s-adh]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/shared/src/medications/adherence.ts
[s-medrepo]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessServer/models/medicationEntryRepository.ts
[s-handlers]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessServer/services/healthDataHandlers.ts
[s-msvc]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessServer/services/measurementService.ts#L107
[s-key]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessServer/utils/apiKeyScope.ts
[s-bg]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessMobile/src/services/backgroundSyncService.ts#L374
[s-hk]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessMobile/src/services/healthkit/index.ts#L119
[s-agg]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessMobile/src/services/healthkit/dataAggregation.ts
[s-sync]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessMobile/src/utils/syncUtils.ts#L123
[s-same]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/shared/src/utils/sleepSameNight.ts
[s-avg]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/shared/src/nutrients/nutritionAverages.ts
[s-bar]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessFrontend/src/pages/Diary/DailyCompletenessBar.tsx
[s-alc]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/shared/src/nutrients/alcoholUnits.ts
[s-presets]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/shared/src/nutrients/drinkPresetCatalog.ts
[s-bodyfat]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/shared/src/utils/bodyComposition.ts
[s-stab]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessServer/utils/adaptiveTdeeStability.ts
[s-tdee]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessServer/services/AdaptiveTdeeService.ts#L111
[s-const]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/shared/src/constants/calorieConstants.ts
[s-sel]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessMobile/src/hooks/useFoodSearchSelection.ts
[s-basket]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessMobile/src/utils/multiAddFoodEntries.ts
[s-multi]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessMobile/src/screens/FoodEntryMultiAddScreen.tsx
[s-batch]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/SparkyFitnessMobile/src/hooks/useAddFoodEntriesBatch.ts
[s-qty]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/shared/src/constants/foodLoggingPreferences.ts
[s-portion]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/shared/src/utils/namedFoodPortions.ts
[s-cooked]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/shared/src/utils/cookedWeight.ts
[s-custom]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/docs/src/features/settings/custom-categories.md
[s-meas]: https://github.com/CodeWithCJ/SparkyFitness/blob/1a167ebc106af16e9d830108bd345942b0b464ea/docs/src/features/measurements.md
[s-docs]: https://github.com/CodeWithCJ/SparkyFitness/tree/1a167ebc106af16e9d830108bd345942b0b464ea/docs/src/features
[w-lic]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/LICENSE.txt
[w-cat]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/measurements/models/category.py
[w-meas]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/measurements/models/measurement.py
[w-lim]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/measurements/limits.py
[w-dyn]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/measurements/dynamic/types.py
[w-agg]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/measurements/api/aggregates.py
[w-mig]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/measurements/migrations/0007_migrate_weight.py
[f-lic]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/LICENSE
[f-imp]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/features/health/providers/health_importer.dart
[f-sync]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/features/health/providers/health_sync.dart
[f-write]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/features/health/providers/health_entry_writer.dart
[f-win]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/features/health/models/daily_windows.dart
[f-metric]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/features/health/models/health_metric.dart
[f-form]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/features/measurements/widgets/forms/entry.dart
[f-change]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/features/measurements/widgets/charts/overall_change.dart
[apple-privacy]: https://developer.apple.com/documentation/healthkit/protecting-user-privacy
[apple-error]: https://developer.apple.com/documentation/healthkit/hkerror/code/errordatabaseinaccessible
