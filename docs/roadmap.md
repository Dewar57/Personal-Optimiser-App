# Roadmap

The short page: where we are, what comes next, in which order, and what Kuba still has to decide. The details of each
milestone are in `docs/roadmap/`, one file each. Decisions and the data model are in `docs/spec.md`, the commits in `docs/plans/`.

## Where we are

**Finished and in daily use:** energy engine, daily log, workout logger with Hevy import, sync through the Pi, food log
with barcodes (M0 to M3d). Checked on the iPhone on 2026-12-25. More in [done](roadmap/done.md).

**Settled 2026-12-26:** the design of the whole app (`plans/2026-12-25-ui-design.md`, spec D37). The main idea stays; details may
change while it is built.

**Now:** the data commits of M3g part 1 and design step 1 are finished (27.12.2026). The app is called **Baseline** and has its new shell: four
tabs, Today in cards, one shared day with a week strip, themes, *Edit cards*, *Undo*, and the pyramid as icon. What it brought:
[done](roadmap/done.md). The icon is on all devices (P16). The first screen of M3g part 1 is there too: the Train card on Today says
whether the day is a training day, and why (commit 5). Evidence levels, sources and sentences now stand in one place in the code (`x-15`, 28.12.2026);
nothing changed on the screen. The measuring form is there (commit 7, 28.12.2026): *Body → Tape → Measure*. Waist is no longer on Today. The app uses the new TDEE engine (`plans/2026-12-28-tdee-fix.md`,
commits 1 to 5, 28.12.2026): on a cut the TDEE no longer reads too low, it looks at 42 days, and without enough data, or with data older than 14 days, there are
no targets, only what is missing. *Body* also names the earliest day of a TDEE (M3g commit 7a, 28.12.2026); the "enough data?" limits of the TDEE and the tape now stand in one place. M3g part 1 since then: the tape history
(*Body → Tape → History*, commit 8), generic drinks, coffee and yerba mate (9), alcohol and caffeine of the day on *Food*, where a day under 500 kcal counts for the TDEE only once it is marked complete (10), alcohol in
quick add (10a), all 29.12.2026; the supplement library (11, 29.12.2026, *Food → Library → Supplements*) and the supplement log (11a, 30.12.2026): *Take daily* and a card *Supplements* on Today, and one caffeine line on
*Food* for foods and supplements. Only commit 16 is left of part 1.

**Kuba, before you change the goal:** do this on every device (iPhone, iPad, notebook):

1. If the app still has the tab *Data* and shows a version from before 26.12.2026 there: first a JSON backup (Data).
2. Open the app with internet, close it, and open it again. *Body → Goal* must now show *Valid from*.
3. Settings → Sync → *Sync now*, with Tailscale on.

When all of them show *Valid from*, you may change the goal. A device with an older version ignores the new goals, and a goal changed there
still changes the past days too.

## Next steps

One session per line, one PR each, merged before the next one starts. Model: Opus, unless it says otherwise.

| # | What | Plan | Effort |
| --- | --- | --- | --- |
| 11 | **Next: M3g part 1,** commit 16, which closes part 1: tap budget, smoke test, demo note, roadmap | `plans/2026-12-22-m3g.md` §10 | medium |
| 12 | What a scanned drink is called: tap *plechovka*, *lahev*, *krabice* or *balení* (`d-33`), small | [food follow-ups](roadmap/food-follow-ups.md) | medium |
| 13 | Demo year (`x-19`), any time after the TDEE fix | [later](roadmap/later.md) | medium |
| 14 | TDEE fix, commit 4b: the check on Kuba's own data (§7), as soon as there is real food on 10 of the last 42 days. The export stays out of the repo | `plans/2026-12-28-tdee-fix.md` §6 | medium |

**Kuba, once, on the iPhone:** P18, once you have a past day with a workout: open that day on Today. The Train card shows only "Training: workout logged" (`plans/2026-12-22-m3g.md` §11).

**Kuba, once, soon:** install the changed service file on the Pi (`y-3`, `server/README.md` part 4).

**Kuba, any time before phase 2:** the Shortcuts test on the iPhone (M3g plan §6).

**Kuba, any time before the recipes:** 5 to 10 links of recipes you really cook, from the sites you use. They show which pages can be read.

## The order

### Phase 1: the base and the new look

| Milestone | What it brings | Size |
| --- | --- | --- |
| [M3g](roadmap/m3g-log-refit.md) part 1, data | Training day from Train, dated goals, new tables. Done 2026-12-26 | M |
| [Design](roadmap/design.md) step 1 | The new shell: tabs, Today, cards, themes, icon. Done 2026-12-27 | M |
| M3g part 1, screens | Measurements, drinks and alcohol, supplements | M |
| [Food follow-ups](roadmap/food-follow-ups.md) with design step 2 | New Food day; "+" on recent foods and meals; ¼ and ½ portions, spoons (`d-2`, `d-4`, `d-17` to `d-20`, `d-27`, barcode part of `d-3`, spoons of `b-59`) | M |
| [Sync](roadmap/m3s-sync.md) check `y-4` | Weekly comparison with the server | S |

### Phase 2: data that comes in by itself

| Milestone | What it brings | Size |
| --- | --- | --- |
| M3g part 2 | Sleep and quick logs from the watch through the Pi; only if the Shortcuts test passes | M |
| [M3p](roadmap/m3p-notifications.md) | Notifications, sync and backup failures first | M |
| Food storage step (`d-5`, `d-6`, `d-10`, `d-23` to `d-25`) | Sugars, saturated fat, salt; servings; recipe portions | M |
| Recipes ([1.2](roadmap/v1.2.md) part 1) | Recipe from a link or pasted text, with steps and nutrition facts; cook mode. Moved here 2026-12-27 | L |
| Design step 3 | Body tab, one page behind every number, "how is this computed", a drawing per tape place (`x-22`) | M |
| [M3h](roadmap/m3h-history-import.md) with design step 6 | Five years of AutoSleep, Apple Health history, the Sleep tab | L |
| [M6](roadmap/m6-energy.md) item 1, test bench | Scores TDEE methods on past data, in `tools/`, no screens. Moved here from phase 4 so that logged data can show early what M6 needs | – |

### Phase 3: training

| Milestone | What it brings | Size |
| --- | --- | --- |
| [M3e](roadmap/m3e-logger.md) part 1 with design step 4 | New workout screen, programs, holds, training load, Hevy history | L |
| [M3f](roadmap/m3f-climbing.md) part 1 with design step 5 | Climbing logbook, other sports | M |
| M3e part 2 | Plate and warm-up calculators, body map, exercise pages | M |
| [Reading pass](roadmap/evidence-and-content.md): climbing | Before M3f part 2 | docs |
| M3f part 2 | Progress views, pain log, benchmark tests | L |
| [Reading pass](roadmap/evidence-and-content.md): running | Before M3r; new register `evidence/running.md` | docs |
| [M3r](roadmap/m3r-running.md) | Running | L |

### Phase 4: body clock, Today and energy, then 1.0

| Milestone | What it brings | Size |
| --- | --- | --- |
| [Reading pass](roadmap/evidence-and-content.md): body clock | Before M4 | docs |
| [M4](roadmap/m4-circadian.md) | Body clock and caffeine model, their cards on Sleep | L |
| [Reading pass](roadmap/evidence-and-content.md): dieting and hard training | Before M5 | docs |
| [M5](roadmap/m5-today.md) with design step 7 | "What to do", the day on one clock, weekly review, iPad and notebook layout | L |
| [Reading pass](roadmap/evidence-and-content.md): energy | Before M6 | docs |
| [M6](roadmap/m6-energy.md) | Energy v1: better TDEE with a tested range, weekly check-in, body goals | L |
| M7 | Live use for 3 to 4 weeks; the M6 test bench runs on the new data too | – |

### After 1.0

| Milestone | What it brings | Size |
| --- | --- | --- |
| [1.1](roadmap/v1.1.md) | Strength planning, recovery view, experiments, insights | XL |
| [1.2](roadmap/v1.2.md) | Part 2: week plan, things at home, shopping list. Part 1, recipes, is in phase 2 | L |

**Beside the phases:** [evidence and content](roadmap/evidence-and-content.md) (no app code), and
[wanted without a fixed place, deferred, not planned](roadmap/later.md) (occasional measurements after M3h, analysis export, local-model test, and Kuba's new ideas of 2026-12-27: sauna, cold water,
lab reports, body tests, weather, red light and more).

## Open decisions for Kuba

Only the open ones, in the order they are needed. The numbers are those of [decisions](roadmap/decisions.md), which has the full text and
everything already decided.

| Needed before | No. | Question |
| --- | --- | --- |
| Design step 2 | 58 | Kcal in the week strip on Food? From the [UI audit](plans/2026-12-27-ui-audit.md), as are 59 to 63 |
| The new ideas `x-3` to `x-14` | 59 to 63 | "Log something else" on Today, *Sleep* → *Recover*, supplements (D16), weather service, lamp model and dynamometer |
| Food, after the storage step | 44 | Order of the remaining food lines, and `d-1` (several foods at once) after some weeks with `d-2` |
| Food storage step | 65, 68 | Vitamins page with a reference from the start? One row per food in the search? From ["Is it enough?"](plans/2026-12-27-enough.md) |
| M3g part 2 | 21 | Which source writes your sleep to Apple Health? The Shortcuts test shows it |
| M3h | 19 | Rename `hrvMs` to `hrvSdnnMs`? Best before M3h stores the first real HRV values |
| M3h | 47 | A second MacroFactor export for the food-by-food log, or leave it behind (proposed)? |
| M3h | 48 | Test: switch AutoSleep's mode, export one week again, compare |
| M3h | 49 | Use *Lights Off* to get the time to fall asleep (proposed: no)? |
| M3e part 1 | 24 | Plate-loaded machines: count the plates only (recommended)? |
| M3e part 1 | 41, 42 | Ben Galper's pull-ups: % of the added weight or of the whole system? Same load for explosive pulls? |
| M3e part 1 | 51 | More muscle groups: hip abductors, or a finer split? |
| M3e part 1 | 40 | The "one set" view (`e-24`): the new keypad should cover it; the test in the gym decides |
| M3f part 1 | 4 | Which gym uses which grades or colours, and in which order? |
| M3f part 1 | 5 | TopLogger history: Strava export, data request, or start fresh? Which boards, and Font or V? |
| M3e part 2 | 2 | Bar and plates of the gym; how you like to warm up |
| M3f part 2 | 33 | Which benchmark tests, and how often? |
| M4 or M5 | 10 | Your sleep need |
| M5 | 66 | A page that puts your last 28 days next to guidelines (fish, steps, fibre, sleep)? |
| M6 | 12, 13 | May past trend values shift a little? How wide is the band for "maintain"? |
| M6 | 45, 23 | Body goals with a history: in M6 or earlier? And goals per tape site? |
| 1.1 | 3, 17, 18, 20 | Calisthenics skills; record noise band; belt; baseline of 28 or 60 days |
| Evidence track | 15, 22 | Fat floor, monthly literature watch by hand or script |
| Any time | `g-13` | Supplement library: names to pick from, or the name from a barcode? ([M3g](roadmap/m3g-log-refit.md)) |
| Any time | 36, 37 | Columns of the analysis export; sharing with friends |

Technique notes (content track) and the sources for a TopLogger import also still wait for a yes; they have no number.

## How to keep this in order

- **This page stays short.** A new idea gets a code and one line in the file of its milestone, or in `roadmap/later.md`.
- **A code is used once.** Look for the highest number first (`grep -rn "g-1" docs/roadmap`); two sessions gave `g-8`, `g-9` and `c-4` twice.
- **A finished step** leaves *Next steps*; a finished milestone gets a few lines in `roadmap/done.md`.
- **An answered question** leaves the table above; the answer goes to `roadmap/decisions.md` at its number.
- **Codes:** `d-` food, `e-` logger, `f-` climbing, `g-` log refit, `h-` history import, `y-` sync, `r-` running, `c-` body clock, `t-` Today,
  `n-` energy, `a-` 1.1, `m-` 1.2, `b-` from the books, `x-` and `w-` later.
- **Sources** in the milestone files: SL strength loggers, BW bodyweight and climbing, NR nutrition and recipes, RS recovery, sleep and health,
  MF MacroFactor, SBS Stronger by Science, LIT study triage, BG Ben Galper's programs, HC Hevy community posts, DIG the digest of Kuba's
  screenshots, exports and notes (`research/screens/README.md`).
- Every milestone gets its own plan in `docs/plans/` before it is built.
