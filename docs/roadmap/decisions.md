# Decisions

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

Everything decided, and the full text of every numbered question with its history. The questions that are **still open** stand
in short form in the [roadmap](../roadmap.md). When Kuba answers one: write the answer here at its number and delete its row
there. Big decisions also get a D-number in `spec.md`.

## Decided by topic

| Topic | Decision | Recorded in |
| --- | --- | --- |
| Timed holds | Yes, in M3e | spec D29 |
| Body weight as load for pull-ups and dips | Yes, from the trend weight | spec D29 |
| Plate calculator, warm-up generator | Yes | spec D29 |
| Body map | Yes, shaded by hard sets, no recovery colours | spec D29 |
| Climbing | Yes: sessions, logbook and progress views; TopLogger stays separate | spec D30 |
| Barcode scanning | Yes, in M3d; library settled in the M3d plan | spec D31 |
| Recovery view | Yes (already 1.1 item 2), as separate baseline-relative lines | spec §3 1.1 list |
| App identities | Perform = running app with music tempo matched to BPM (discontinued); Balance = meditation app; BodyState, Livity, Motra, LifeApp, Boulderama per Kuba's links | `research/apps/*` |
| Study list | Cut to the relevant studies; the rest listed with the reason in `research/literature/excluded-studies.md` | `research/literature/` |
| Sync (2026-12-19) | Own PocketBase server on the Pi over Tailscale; M3s before M3d | spec D28, `plans/2026-12-19-m3s-sync.md` |
| Food log (2026-12-19) | Times and meals; complete unless marked; Czech names with optional English; snapshots; USDA starter set, NutriDatabáze local import, Open Food Facts barcode lookup with product facts; `zxing-wasm` approved | spec D32, `plans/2026-12-18-m3d.md` §11 |
| Logger, from Ben Galper's programs (2026-12-19) | Multi-week programs in M3e; forearms split into flexors and extensors | spec D29 (amended) |
| Kalorické Tabulky import dropped (2026-12-25) | No import is built (M3d Q9 closed): Kuba does not use the app, prefers MacroFactor, and will use neither once this app is finished. Its one-day `.xls` export format is recorded as reference only | `research/apps/nutrition-and-recipes.md` |
| Caffeine sources and supplement ingredients (2026-12-25) | Generic caffeine drinks from the EFSA servings; yerba mate per gram of dry leaf, a filling spread over the session; supplement ingredient doses (L-theanine) shown beside the caffeine curve and never inside it | spec D36, `evidence/nutrition.md`, `evidence/circadian.md` |
| Log refit (2026-12-21) | Log keeps self-measured values; training day derived from Train with an override; sleep and weight via a Shortcuts inbox (spike); caffeine and alcohol from foods; drinks, not units; measurement sites; supplement log; Trenda import removed; new milestone M3g | spec D33, `plans/2026-12-21-owner-feedback.md` |
| History import and training areas (2026-12-21) | AutoSleep CSV and Apple Health history before M4 (M3h); AutoSleep values kept as listed; climbing logbook everywhere; running milestone M3r after M3f | spec D34, `research/apps/autosleep.md` |
| Recipe import strategy (2026-12-19) | Paste first, then links fetched by the Pi; Cook4Me only as manual-mode steps | `research/recipe-import.md` |
| Gap review (2026-12-21) | Web Push as M3p (failures and measurement reminders first, each use off by default); gap items §1–§14 adopted; local model spike after M3d; native app deferred | spec D35, `plans/2026-12-21-gap-ideas.md` |
| Screens digest (2026-12-23) | AutoSleep's bedtime and wake are `estimated`; M3e covers every workout type of Kuba's old programs (`e-1` to `e-8`); the date on the TDEE headline waits for M6; food: several foods at once, totals for sugars, saturated fat and salt, then more nutrients, portions next to weighing, optional "nothing eaten" mark; body goals with a history; no progress photos; no sandstone grades; no morning Breathe session | spec D29 (amended), `research/screens/README.md` |

| The look of the app (2026-12-26) | Settled: five tabs (Today, Food, Train, Sleep, Body), cards, themes with a red one for the night, Edit cards. The main idea stays, details may change during building | spec D37, `plans/2026-12-25-ui-design.md` |
| Day marks and icon (2026-12-26) | The small pyramid, not coloured dots: **sleep at the base, then food, training, body on top**, Kuba's order. Icon on black in the lighter colours with a white top | `plans/2026-12-25-ui-design.md` §3, §11 |
| Czech (2026-12-26) | Dropped; the app stays in English. Food names stay Czech with an optional English one (D32) | spec D37 |
| Build order (2026-12-26) | M3g commits 3, 4, 5a, 6, 6a, then design step 1, then the other M3g screens in the new look | `plans/2026-12-22-m3g.md` §10 |
| Design step 1 (2026-12-26) | Day in the header as "Sat 26 Dec", all other dates 26.12.2026; the goal form moves to Body now; a tap on the date opens the phone's date picker until M5; the red theme starts switched off | `plans/2026-12-26-design-step-1.md` §13 |
| Roadmap (2026-12-26) | Split into a short page and one file per milestone, in four phases | `roadmap.md` |

## Numbered questions

Grouped by when they are needed. The M3d questions were answered on
2026-12-19 (plan §11); the list was renumbered then.

**Before M3e and M3f**

1. *Decided 2026-12-25:* M3e part 1, M3f part 1 (logbook), M3e part 2, M3f part 2 (`research/repos/climbing-sessions.md`).
2. Gym bar and plate set for the plate calculator; a warm-up scheme preference?
3. Which calisthenics skills are you training (for progression chains, 1.1)?
    *Material 2027-01-01* (`research/stronger-by-science.md`, *Second review, result*): four ladders for the basics; nothing on lever, planche or muscle-up. Still open.
4. Climbing: which grade scales do your gyms and crags use (Font, V, French, UIAA, colour circuits)? *Answered 2026-12-21 (D34): rope too (top rope), outdoor as well, logbook in every venue.* *Partly answered 2026-12-23:* the gyms differ, some use colours and some grades; no Saxon scale. *2026-12-24:* start with Font, V, UIAA, French and own scales (`research/repos/climbing-grades.md`). Still open: which gym uses which, the order of its colours, and whether it publishes a range for them.
5. TopLogger has no export: bring your history in through a Strava export or a GDPR request to TopLogger, or start fresh? *2026-12-25:* Kuba also climbs on LED boards and spray walls, and brings nothing in from a board app. Open: TopLogger, which boards, and whether their grades are Font or V.
6. *Decided 2026-12-19:* split `forearms` into flexors and extensors (D29 amended).
7. *Decided 2026-12-19:* multi-week programs go in M3e (D29 amended).

**Recipes and food history**

8. *Decided:* the strategy on 2026-12-19 (paste first, then links through the Pi, Cook4Me as manual-mode steps); the place on 2026-12-25: part 1 of 1.2, which may move forward after the storage step of `d-5` and `d-6` (`research/repos/recipes.md`). It moved there on 2026-12-27 (decision 67).
9. Your Kalorické Tabulky diary: a GDPR data-portability request, then an import adapter (kept as a suggestion, 2026-12-19).
   *Closed 2026-12-25:* no import is built (table above).

**Before M5 and M6**

10. Sleep need for the ledger.
11. *Decided 2026-12-24* (`research/repos/energy-and-body-clock.md`): weekly.
    One observation per due week on a fixed check-in weekday, the window frozen
    for that week, and the pre-update prior stored so a refresh inside the week
    is not a second update. Targets move once a week (`n-4`). *Changed the same
    day* (`research/repo-merge.md`): the harness picks the window (14, 21 or 28 days),
    and the prior is not stored, because the weeks are replayed from the logs.
12. Is it OK that past trend values shift slightly when new weigh-ins arrive?
13. Band around the target weight for maintain mode.
    *Starting point 2026-12-31* (`research/macrofactor.md`): ±0.7 kg, and outside it 0.15 % of body weight a week back towards the target. MacroFactor's
    convention, evidence `unknown`. Still open. *2026-12-31, the articles:* no other width; the reason for a band is that maintenance is itself a range (*Third review*).
    *2027-01-01, Stronger by Science:* no width either; only the trend can be compared with a band, because single days differ by water.

**Before 1.1 and the evidence track**

14. Protein default after reading the new studies.
    *Read in full 2026-12-26* (`evidence/nutrition.md`: tagawa-2020, nunes-2022, refalo-2025). *Decided the same day:* **keep
    1.6–2.0 g/kg, with a note for a cut.** The clear gain in adults under 65 starts at 1.6; above it gains go on without a plateau but are small
    (about 0.3 kg of lean mass between 1.6 and 2.0, our calculation). In a cut, lean mass held on average near 1.9 g/kg
    (`low`), which is inside the range, so the app adds "in a cut, aim for the upper part" (basis text and
    Settings note). *Built 2026-12-26:* `nutrition-targets-v7`.
15. Fat floor: keep 0.8 g/kg or consider SBS's height-based minimum?
    *Material 2026-12-31* (`research/macrofactor.md`, *Third review*): MacroFactor's articles use at least 20 % of the energy. Our 0.8 g/kg is stricter
    in a usual cut (64 g against 53 g for an invented 80 kg and 2400 kcal). No study is named for the 20 %. Still open.
    *Material 2027-01-01* (`research/stronger-by-science.md`, *Second review, result*): the lowest useful amounts by purpose, at most 40 to 60 g a day. 0.8 g/kg is 64 g for an invented 80 kg, above all of them. Still open.
16. Bulk rate: keep up to 0.5 %/week, or cap at 0.25 %? Goal presets as % of body weight per week?
    *Decided 2026-12-26* (Kuba): goals stay kcal offsets, but the list shows their % of the trend weight per week
    and holds only goals up to 1 % loss or 0.5 % gain (`goal-rate-v1`; `nutrition.md`, goal-rate presets, `low`).
    The goal a day already has stays. Lead for the evidence track, not in the register yet: Helms et al. 2023,
    *Sports Med Open*, doi:10.1186/s40798-023-00651-y (17 lifters, 8 weeks: faster gain went with more skinfold
    growth), which speaks against raising the 0.5 %.
17. PR noise band (stall-v2)?
    *Material 2027-01-01* (`research/stronger-by-science.md`, *Second review, result*): no band stated. Progress slows with the years, so the fixed 4-week window belongs to the same question. Still open.
18. Set modifiers: do you use a belt or straps? *Straps: yes, answered 2026-12-22.* The belt is open.
19. Rename `hrvMs` to `hrvSdnnMs` (field exists in storage; needs a migration)?
    *2026-12-26:* due before M3h, not 1.1, because M3h stores the first real HRV values (`h-2`).
20. Baseline window for recovery: 28 days or 60 days?
21. Which source writes your sleep to Apple Health? (The M3g spike checks; the
    inbox takes AutoSleep, decided 2026-12-22.)
22. Monthly literature watch: manual or a script?

**From the Hevy posts and Kuba's ideas (2026-12-19)**

23. *Answered 2026-12-21 (D33):* sites are waist, upper arm, forearm,
    thigh, calf, chest and shoulders, in M3g; the flexed upper arm added 2026-12-25. Still open: where goals per
    site go.
24. *Decided 2026-12-19:* logging conventions as proposed, with the bar
    included for barbells (`research/apps/hevy-community.md` §4). Still
    open: plate-loaded machines (recommended: plates only).
25. *Answered 2026-12-19:* Kuba has a Mac, so a native watch app is
    possible after M3s. *Deferred 2026-12-21* (D35): see 29.
26. *Decided 2026-12-19:* one app.
27. *Decided 2026-12-19:* Google Takeout is not relevant; not used.

**From Kuba (2026-12-20)**

28. Weigh-ins at irregular times (M6 item 9): add a per-day "not a morning
    weigh-in" mark, and should the trend skip such weights or down-weight
    them? Built with M6, or earlier as a logging field only?
    *Numbers since 2026-12-28* (`plans/2026-12-28-tdee-fix.md` §2, *Late weigh-ins*;
    simulated, the extra weights are assumptions): with the 28-day window, a late
    weigh-in now and then, only at weekends or every day hardly changes the TDEE.
    Two weeks of only late ones after two weeks without read it up to about 100 kcal
    (a coffee) or 400 kcal (a breakfast) too low. Subtracting the logged food and
    drink removes most of that; counting less does not. Skipping needs no mark:
    the weight of that day stays empty, and its food still counts in v1.
    *Decided 2026-12-28:* skip. Until M6 the weight of such a day stays empty; a
    coffee now and then may stay in. The mark is built with M6, so that a late weight
    can be logged and still be skipped. Known limit: after two weeks with only late
    weigh-ins there is no TDEE.

**From the gap review (2026-12-21, `docs/plans/2026-12-21-gap-ideas.md`)**

29. Ask VUT whether it has an Apple Developer team under the education fee
    waiver (the only free route to a native app without weekly re-signing)?
    *Not now (2026-12-21).* Kuba does not want a yearly fee. The paid program
    is 99 USD a year with no one-time option, and TestFlight builds expire
    after 90 days; Kuba would reconsider only a one-time cost.
30. *Decided 2026-12-21:* Web Push, as M3p (D35).
31. *Decided 2026-12-21:* timeline notes, with the automatic categories as
    proposed (D35). *Moved from M3g to M3h 2026-12-22* (M3g plan §5).
32. *Decided 2026-12-21:* pain log in M3f, body areas as proposed (D35).
33. Benchmark tests: which tests, and how often? (Before M3f part 2.)
34. *Decided 2026-12-21:* occasional measurements are their own small commit
    group after M3h, not part of M3g (D35).
35. *Decided 2026-12-21:* spike food-text parsing on the desktop after M3d.
36. Analysis export (adopted, D35): which columns? Proposed: weight trend,
    intake, protein, sRPE load, sleep, daylight minutes, caffeine at bedtime,
    pain, flags, annotation categories.
37. Sharing with friends: when? (Then accounts on the Pi and an app lock.)
38. *Decided 2026-12-21:* the Action button menu has a favourite drink with
    its time, "supplement taken" and "climbing session started".
39. *Decided 2026-12-21:* use a climbing type in Apple's Workout app if it
    offers one, otherwise *Other*; the M3g spike checks which.

**From the screens digest (2026-12-23, `research/screens/README.md`)**

40. *Partly decided 2026-12-24* (`research/repos/strength.md`): M3e starts with one storage
    step (set lines, routine link, set targets), then `e-9`, `e-10`, `e-1`, `e-11`, `e-13`.
    *Decided 2026-12-25* (`research/repos/strength-2.md`): M3e in two parts, and what the
    storage step also keeps (`e-35`). Open: is the "one set" view (`e-24`) wanted?
41. "% of max" on pull-ups in Ben Galper's program: of the added weight, or of body weight
    plus added weight? The pages do not say. Proposed: store the basis per set line.
42. Do his explosive pulls carry the same load as the lowerings? The linked video may show it.
43. *Decided 2026-12-24:* a myo-rep match set counts as one hard set, mini sets included; a
    stated convention, not evidence (`research/repos/strength.md`).
44. *Partly decided 2026-12-23:* `d-2` and then `d-1` are built right after M3g (*2026-12-24:* after its part 1, before part 2). *Decided
    2026-12-24:* the sources and nutrients of `d-11`
    (`research/repos/food-databases.md`). *Decided 2026-12-25*
    (`research/repos/food-logging.md`): `d-1` waits; after `d-2` come `d-17` to `d-20`, and
    `d-5` with `d-6` as one storage step after M3p, with four small recipe and
    food fields (`research/repos/recipes.md`). Open: the order of the rest, and `d-1`
    after some weeks with `d-2`. *Decided 2026-12-26:* quarter and half portions
    (`d-27`), spoons weighed once per food (`b-59`) and the portions offered after a
    scan (`d-20`), all with design step 2. *Decided 2026-12-31:* `d-35` and `d-36` come with the storage step (decision 70).
45. Body goals with a history (`n-6`): in M6 or earlier?
46. *Decided 2026-12-23:* past days keep the goal they had then. M3g stores the goal offset
    and protein range with a start date (`research/repos/body-and-logging.md`, E2; plan §4.5, commit 6a).
    *Decided 2026-12-24:* no daily `TargetSnapshot` (`n-5`); only accepted weekly targets
    are stored.
47. A second MacroFactor export for the food-by-food log, or leave it behind (proposed)?
48. A test before M3h: switch AutoSleep's mode, export one week again and compare. Does the
    export follow the mode for old nights?
49. Use *Lights Off* in the evening to get the time to fall asleep (proposed: no)?
50. *Decided 2026-12-24:* the list of review ideas to drop is accepted, and a goal change
    counts at once (`research/repo-merge.md`, *Review of steps 6 and 7*).
    *Changed 2026-12-25:* Kuba went through the dropped ideas in groups; what came back is in
    `research/repo-merge.md`, *Second look at the dropped ideas*.
51. Which muscle groups should be added (`e-32`)? *Neck: decided 2026-12-23* (`b-2`). Open: hip
    abductors, or a finer split of the ones we have? (Before the M3e storage step.)
52. *Decided 2026-12-25:* the look of the app gets a short design step after M3g part 1, before
    the food follow-ups, because `d-2` to `d-4` rebuild the same screens: colours, type,
    spacing, the tab bar and shared parts, tried on the Food tab first. The wide-screen layout
    and the Today screen stay in M5.
    *Changed the same day* (`plans/2026-12-25-ui-design.md` §9): Log becomes a simple Today in this
    step; its actions and the 24h timeline stay in M5. The metric page (`h-5`) and "how is this
    computed" (`t-8`) come before M3h. Sleep gets its own tab once there is data. No global "+"
    (replaces `t-4`); a "+" on every meal and card instead. *2026-12-26:* themes are part of this
    step: white, beige, grey or black, a colour per area from a fixed set, neon, and a red theme for
    the night (§5 there); so are hiding and moving cards (§3) and the pyramid as app icon (§11).
    *Changed 2026-12-26* (Kuba): the design step comes after M3g commit 6a, not after all of part 1, so that the
    remaining screens of M3g are built once.
53. 1RM estimate on the leg press (2026-12-26, `evidence/strength.md`, reynolds-2006 in full): Epley and Brzycki were
    tested at 5 reps only. By the study's averages at 10 reps, both fit the bench press but run 6–7 % low on the
    leg press, where the average falls outside the app's range. *Decided the same day:* `moderate` for the leg press only up to 5 reps to failure, `low`
    above, with a sentence that the equations run low there; the bench press stays as it is (`e1rm-v7`).
    *Built 2026-12-26.*
54. to 64. Questions from the UI audit (2026-12-27, `plans/2026-12-27-ui-audit.md`; reasons in the sections given). **59, 60, 62 and 63 are open**, proposed answer in brackets:
    - 54: fields and buttons on Today at 44 px with 16 px text now, before commit 5 (§3)? *Decided 2026-12-27:* no, with design commit 6, as planned.
    - 55: commit 7 also folds the long texts on Body and shows the present week first on *Volume* (§3)? *Decided 2026-12-27:* yes, both.
    - 56: three card sizes, one lead card per tab (§4, §6)? *Decided 2026-12-27:* yes; on Body the weight leads.
    - 57: evidence as a small mark of three steps, the reason on tap (§5)? *Decided 2026-12-27:* yes. Three steps filled = high, two = moderate, one = low, none = unknown; a tap shows
      the level in words and the reason. Confidence stays a word.
    - 58: the week strip shows kcal on Food and hours on Sleep; Today keeps the pyramid (§5)? *Decided 2026-12-30:* yes, kcal on Food, and each day's bar is made up of the
      macros: protein red, carbohydrate yellow, fat blue; fibre green. The colours are a habit of some apps, not a standard. *Details decided the same day*
      (`plans/2026-12-30-design-step-2.md` §5): energy that no macro explains is a striped rest; fibre is at least 2 px high; a past day that does not count for the TDEE has `≥` and a dashed line; the target is a line.
      *Built for Food 2026-12-30* (PR #156).
    - 59: "Log something else" as the last line on Today, with the first new kind (yes; §4).
    - 60: Sleep becomes *Recover* when sauna, cold water or the lamp is built (yes; §4).
    - 61: supplements show evidence and Kuba's own comparison, without advice; a small change of D16 (yes; `x-6`). *Decided 2027-01-02:* yes, as a **full library**, also for supplements Kuba does not take. Never advice to take one; one row per effect, each with level and source. Material: `research/macrofactor.md`, *Third review*, and `research/websites-2027-01.md`.
    - 62: weather through the Pi with a rounded place, instead of typing (yes; `x-12`).
    - 63: which MITO LIGHT model, and is there a grip dynamometer (`x-13`, `x-9`)?
    - 64: evidence in one place in the code (`x-15`, §6)? *Decided 2026-12-27:* yes, as a PR of its own right after M3g commit 5 and before commit 7 (Opus, medium).
      *Answer of 28.12.2026:* it shows nothing new in the app. Only the code moves; every level and text on the screen stays exactly the same. Sources and dates can be shown later, with the
      page behind every number (design step 3). Built the same day (`plans/2026-12-28-evidence-in-one-place.md`).
65. to 68. Questions from "Is it enough?" (2026-12-27, `plans/2026-12-27-enough.md`). **65, 66 and 68 are open**, proposed answer in brackets:
    - 65: the vitamins page has the EFSA reference from the first version and answers over 28 days (yes; `d-11`, `d-16`, `d-29`).
    - 66: a page *Against guidelines*, opened from Today, built with M5 after its reading pass (yes; `x-16`).
    - 67: recipes, 1.2 part 1, right after the food storage step in phase 2? *Decided 2026-12-27:* yes. Everything after it comes later by one large milestone; week plan, things at home and shopping list stay after 1.0.
    - 68: the same food from several sources is one row, NutriDatabáze first where it is imported (yes; `d-31`).
69. *Decided 2026-12-30:* the questions of the plan of design step 2 (`plans/2026-12-30-design-step-2.md` §12):
    - Protein may be red although the design keeps red for delete and errors: in bars only, about `#EB4034`; errors get a purer red, about `#FF0000`, as far as it stays readable in each theme.
    - The factors 4/4/9/2/7 kcal per g may also divide the logged kcal in the week strip. Before, the register had them only for the typo check. A convention of the app; the label value is never replaced.
    - The macro colours also stand on the Food card of Today. The pyramids stay as they are.
    - In the red theme the macros are three shades of red (protein bright, carbs medium, fat dark, with a bright edge), without lines and dots; the bars with the amounts have the same shades, so they are the legend of the strip. The parts of a day are rounded, not boxes.
    - Servings on *Amount* stay buttons, not a drop-down as drawn.
    - "The day after this" and the star (part of `d-8`) are built in this step, as a commit of their own.
    - First commit: `+` on *Add food* (Opus, high).
70. *Decided 2026-12-31:* the questions of the second MacroFactor review (`research/macrofactor.md`, *Second review, result*):
    - Enter kcal or protein and get the amount: drawing A, a tap on the number, with the food storage step (`d-35`). Drawing B, a list behind the unit, is not built.
    - Split a recipe for one day, and save a logged meal as a recipe: both in recipes part 1 (`m-16`).
    - Saved weights of empty pots: yes, in recipes part 1 (`m-17`).
    - One sentence about half-logged days at *Incomplete*, with a number from our own engine: with the food storage step (`d-36`).
71. *Decided 2026-12-31:* the questions of the third MacroFactor review (`research/macrofactor.md`, *Third review, the articles*):
    - Own foods sorted by protein per 100 kcal: yes, with the food storage step (`d-37`).
    - Protein per portion in a recipe, to get the amount of one ingredient: yes, in recipes part 1 (`m-18`).
    - A planned higher day with the same total for the week: later, decided in the M6 plan (`n-16`).
72. *Decided 2026-12-31 and 2027-01-01:* the questions of the second Stronger by Science review (`research/stronger-by-science.md`, *Second review, result*):
    - Technique notes for squat, bench press and deadlift: yes (2026-12-31). In our own words: what is individual (stance, grip, depth) and what to check, no injury-risk numbers.
    - They are written just before M3e part 2, in a docs session of their own (`b-60`).
    - A range of sets in the plan, such as 2–4: yes, optional, in the M3e storage step (`e-51`).
73. *Decided 2027-01-02:* the rest of the relevant Stronger by Science articles is read in parts, each just before the milestone it serves, not in one more review (`research/stronger-by-science.md`, *The rest of the relevant articles, planned*).
74. *Decided 2027-01-02:* the questions of the review of three websites (`research/websites-2027-01.md`):
    - Supplement pages as a full library: number 61.
    - Westside's blog may be read slowly, a picked list, nothing copied. ExRx is read by Kuba in his own browser, not by a program.
    - Kurz's book, other books from Kuba's desktop and ExRx: a local session after the app review and before the food storage step, one book per session, docs only.
75. *Decided 2027-01-02:* the questions of the app review (`research/apps-2027-01.md`):
    - Cronometer, MyFitnessPal, Boostcamp, Caliber, Lose It!, Fitbod and Fud AI are not read by a program. They are left for the local session, Cronometer and Fitbod first.
    - From 2027-01-01: food and training get the same depth. If a site does not want AI programs to read it, Kuba is asked each time, for several sites at once.
    - Several gyms: no, one is enough (`x-27`).
    - A workout or an exercise that "does not count": yes, both, in M3e part 1 (`e-52`).
    - Repeat a meal without some foods (`d-38`) and two foods side by side (`d-39`): yes, with the food storage step. Ask about an odd weight (`g-14`): yes, a commit of its own.
76. *Decided 2027-01-02:* the body map may use the outlines of `react-native-body-highlighter` as its base (Kuba pointed to the original of Train Libre's copy). This is not a product reference in the sense of D25: the MIT licence allows it if the licence note stays. Side delts are cut out by us (`e-20`, `research/apps-2027-01.md`, *Addition*).
