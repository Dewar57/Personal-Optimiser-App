# Personal Optimization Engine — Specification

Status: draft 8 (2026-12-19; amended 2026-12-31: §3 UI, *The day after this*, a barcode in the search, values as sold and one portion from Open Food Facts, spoons in the food editor, and the `ⓘ` of the Food cards; amended 2026-12-30: §4, made-up data and sync; §3 UI, the Food day and its bars, the week strip on Food, *Amount*; §12, energy by macro; §3 UI, §4 and §5.3, supplement log, what M3g commits 6a and 7a show, and the name of a scanned package in ml; amended 2026-12-29: D36, §3 UI, §4 schema v14 and §5.3, generic drinks, energy of the caffeine drinks, length of a mate session, alcohol and caffeine of the day, alcohol in quick add and from the energy, supplement library, tape history, §3 Daily log, alcohol units gone; §12, a day under 500 kcal; amended 2026-12-28: §5.4, what else changed during an experiment; §3 UI and D26, where evidence levels live in the code, measuring form, §3 Daily log, waist gone; D38, §5.1 and §12, the new TDEE; amended 2026-12-27: D24, recipes before 1.0, §3 Daily log, the training mark; amended 2026-12-26: D37, the look of the app, §3 UI (cards, the evidence mark, appearance, Edit cards, icon and name: 2026-12-27), §7; D28, forms that were open during a sync, §4 schema v12 and v13, backup version 5; §3 Data, Trenda import gone, CSV from the food log; §12, training day and dated goals; amended 2026-12-25: D36, caffeine drinks, yerba mate per filling and supplement ingredients beside the caffeine curve, §5.3; amended 2026-12-21: §4 food-log data model and a D32 note, M3d Q12–Q15; amended 2026-12-24: M3g in two parts and dated goals, D33, §3 Profile, §4, §7, §9): D29–D31 (owner decisions after the app and literature research in `docs/research/`: logger additions, climbing module, barcode scanning; numbered D28–D30 on the research branch before the sync decision took D28) and proposed milestones M3e and M3f added; D32 (M3d food log answers) added, §8 food questions closed; D29 amended (multi-week programs, forearm split); §8 sync question closed with the M3s spike result (2026-12-20); D35 (gap review: notifications, new scope items, a local model spike) and milestone M3p added (2026-12-21). Draft 7 (2026-12-19): D28 (self-hosted sync) and milestone M3s added; D2 and D22 amended. Draft 6 (2026-12-16): D27 (logger UX) and the M3c storage types (routines, workout draft, strength settings, supersets) added. Draft 5 (2026-12-13): D26 (evidence policy) and the strength data model (M3b) added. Draft 4 (2026-12-13): D25 (food logging in 1.0) added. Draft 3 (2026-12-06), merged; D14, D15, D18 confirmed by Kuba. Draft 1 plus the Trenda review chat
(Claude, Gemini, Grok feedback), a Gemini caffeine/biohacking chat, and the
owner's expanded scope (strength training and nutrition). Items marked
 are not yet confirmed by Kuba. Distilled from design
discussions with ChatGPT, Gemini and Claude, plus review of the two existing
prototypes:

- **Trenda** (`index.html`) — adaptive TDEE PWA with EWMA weight smoothing,
  localStorage, CSV import/export. Working longitudinal core.
- **Circadian Optimizer 2.0** (`circadian_optimizer_2_0.html`) — one-shot
  form that scores a single day; no persistence, no solar maths, no DLMO.

## 1. Purpose

A personal longitudinal model, not a calculator, for living a healthy life
with evidence-based methods (longevity and quality of life). Four pillars:

1. **Energy**: how much energy does my body most likely need? (TDEE)
2. **Circadian**: when is my body most likely set up for activity, food and sleep?
3. **Strength**: track and plan resistance training (progression, volume, load)
4. **Nutrition**: daily targets (kcal, protein range, fat floor, fibre, hydration)
   and food logging (D25); later, meal planning

Cardio/VO2max and recovery follow in 1.1. The first two pillars are the
longitudinal core; all four feed one prioritized action list.

The engines turn the answers into a short list of prioritized actions under
explicit constraints, with honest uncertainty.

Optimization means the best achievable configuration under constraints,
not maximizing every metric. Example: a 550 kcal deficit that is "on target"
combined with short sleep, high training load and suppressed HRV should
produce "consider reducing the deficit or training load", not "good".

## 2. Locked decisions

| ID | Decision | Why |
| --- | --- | --- |
| D1 | Working name *Personal Optimization Engine*; Circadian and TDEE are subsystems. *Since 2026-12-27 (owner) the app itself is called* Baseline*: under the icon, in the manifest and as the page title. Repo, address, database and backup file keep their names.* | The project outgrew a circadian app. |
| D2 | Single user, local-first PWA. No backend, accounts or cloud in 1.0. *Amended by D28 (2026-12-19): an optional self-hosted sync server of the owner's; no third-party backend or cloud. Amended by D35 (2026-12-21): a model that runs on the owner's own hardware, reached over Tailscale, is allowed; it is not cloud AI.* | No value for validating the maths; big cost. |
| D3 | Storage: Dexie (IndexedDB), not localStorage. | Hourly environment data later; indexed date queries; localStorage reserializes everything. Supersedes the localStorage plan from earlier discussions. |
| D4 | Backup: JSON (full fidelity) and CSV export; call `navigator.storage.persist()` on start. Run installed to the home screen on iOS. | iOS Safari may evict script-writable storage of non-installed sites after 7 days without use. |
| D5 | Engines are pure TS, independent of input source. Adapters map manual / CSV / Apple Health XML / (later) HealthKit to the same engine input types. | Wearables later without touching models. |
| D6 | Data quality model: every value `measured \| estimated \| assumed`; every conclusion `high \| moderate \| low \| unknown`. | Core principle: interval over false precision. |
| D7 | Every stored or displayed estimate carries `algorithmVersion`. | Formula changes must not look like physiology changes in history charts. |
| D8 | TDEE port reproduces legacy output exactly first (`legacy-ewma-v0`), improvements ship as new versions. | Verifiable port; regressions are visible. |
| D9 | Caffeine is in MVP (user takes it daily). | Relevant and pharmacokinetically modellable. |
| D10 | *Superseded by D25 (2026-12-13).* No gram-level macro logging in MVP. Optional manual protein/fat/carb totals may be entered later from food tables. | Keeps daily logging under ~30 s. |
| D11 | No melatonin module. | User does not plan to supplement. |
| D12 | Wearable and sensor data are wanted, but in 1.1+, starting with Apple Health XML import rather than native HealthKit. | Native HealthKit needs an iOS wrapper; XML import needs nothing. |
| D13 | Remove from copy: "0.8 g/kg fat for testosterone"; "diet break every 8–12 weeks" as a rule. Keep a minimum-fat *nutritional constraint* without the hormone claim. Protein shown as a range (default 1.6–2.0 g/kg) with confidence. | Evidence does not support the claims as stated. |
| D14 | Strength module with an in-app workout logger. 1.0: exercise library (own exercises, muscle groups), routines, session logger (exercise → sets: load, reps, RPE or RIR; previous-session load and reps prefilled, effort never (`e-34`); rest timer; fast entry for gym use), plus engine and views: estimated 1RM, weekly hard sets per muscle group, load progression, PR and stall detection. 1.1: planning (templates, double progression, deload suggestions flagged as low-evidence heuristics). | Owner's training is dialled in; Hevy's free tier limits routines and the API needs Pro, so the logger lives in the app. |
| D15 | *Logging limits superseded by D25 (2026-12-13); targets stand.* Nutrition in 1.0 = targets only, ported from Trenda `calculateMacros` (kcal, protein range, fat floor), plus Trenda's coach-modal fibre (per 1000 kcal of target) and hydration (per kg bodyweight); shipped as `nutrition-targets-v1` (now `nutrition-targets-v2`, §12). No gram-level logging (keeps D10). 1.1: optional daily protein total; meal-prep templates. | Resolves tension between "nutrition" scope and D10. |
| D16 | No supplement or nootropic recommendations in app copy. A supplement log (name, dose, time) may come later, with no efficacy claims unless an evidence level and source are attached. | Source chat recommended Lion's Mane, Bacopa, Rhodiola, ginseng and mushroom blends with strong, uncited claims; see §10. |
| D17 | Caffeine: show the 400 mg/day guideline for healthy adults as a reference line (evidence: high, general population); bedtime residual comes from the half-life model, not a fixed cutoff. Show withdrawal/dependence as a note only if the user stops logging caffeine after regular use. | From the caffeine chat; the guideline claim is standard, the rest of that chat is not used. |
| D18 | Cardio: log Zone 2 sessions and (manual) VO2max in 1.1; no "biological age" outputs. | Owner names VO2max as the weak area; "biological age" is a score dressed up as physiology (AGENTS rule 6). |
| D19 | Weekend calorie shift is removed (Trenda `weekendShift`); not ported, not in v1. In `calculateTargets` golden cases, only `shiftPercent: 0` cases are parity-tested; cases with a non-zero shift are ignored by the port. | Owner decision. |
| D20 | Evening light input is categorical (`bright / dim / filtered`) plus optional minutes after sunset. No lux estimates. | Lux cannot be measured without a sensor; a guessed number is false precision. Owner uses filters and red light after ~22:00, which the category captures. |
| D21 | DLMO v1 = estimate from habitual sleep onset (MCTQ, free days corrected), shown as a window centred about 2 h before onset and at least ±1.5 h wide, quality `estimated`, confidence `low` (lower still when work-day and free-day sleep differ a lot). A measured CBTmin overrides it. Offset and width set by the literature pass of 2026-12-16 (`docs/evidence/circadian.md`: sletten-2010, burgess-2005, cheng-2021). | No saliva data; sleep-timing is the available proxy. Melatonin onset sits about 2 h before sleep onset on average, but sleep timing predicts it much less well when sleep is work-constrained. |
| D22 | Hosting: GitHub Pages (chosen by Kuba 2026-12-16), deployed from `main` by `.github/workflows/pages.yml` at `https://dewar57.github.io/Personal-Optimiser-App/`. Pages serves code only. Health data lives in the browser's IndexedDB (Dexie) on the owner's device and is never committed or uploaded. Repo must never contain real exports, backups or fixtures built from real data. *Amended by D28 (2026-12-19): the data may also be synced to the owner's own server over Tailscale; never to GitHub or a third-party cloud.* | See §12. |
| D23 | Hevy is a one-time history source, not a dependency: an optional adapter imports a Hevy CSV export (if the free app offers it; check in-app) into the same strength model. Import is idempotent (dedupe by date + exercise + set). No Hevy API, no Pro. | Keeps past training history without tying the app to Hevy. |
| D24 | Meals and planner (1.2), building on the D25 food library: favourite foods and meals stored with per-serving kcal and protein/fat/carb/fibre; planner builds a 7-day plan meeting the energy target and protein range under constraints (meals per day, prep batch size, excluded foods), plus an aggregated grocery list. Targets come from the energy engine; plan shows the range, not one exact number. *Amended 2026-12-27:* the recipe part (steps, import from pasted text and from a link through the owner's server, cook mode) comes before 1.0, after the food storage step; the planner and the grocery list stay in 1.2. | Owner request. Food composition values are `assumed` unless taken from a label. |
| D25 | Food logging is in 1.0 (owner request, 2026-12-13). MacroFactor-style: foods and amounts per day and meal, each food with kcal, protein, fat, carbs and fibre per serving or per 100 g; quick-add of kcal/macros; own foods and recipes. Logged totals feed `intakeKcal` (quality `estimated`; food values `assumed` unless taken from a label). Food database source, barcode scanning and offline use are decided in the M3d plan (§8). The ≤ 30 s core daily log stays; food logging is its own flow. MacroFactor, Hevy and RP Hypertrophy are product references for features and UX only: no code, data, text or branding is copied. | Owner wants a MacroFactor- and Hevy-like app in one, with evidence-graded recommendations tailored to him. Supersedes D10 and the logging limits of D15. |
| D26 | Evidence policy (2026-12-13): `docs/evidence/README.md` defines the evidence levels (high, moderate, low, unknown) for rules and recommendation copy, separate from the confidence of personal estimates. Only primary research sets a level; books, Stronger by Science, MacroFactor, RP and similar are secondary and count as `low` unless traced to primary studies. Every citation is verified (PubMed, Crossref or arXiv) and its read depth recorded in a register per area (`docs/evidence/<area>.md`). Copyrighted books stay in the private library repo or the git-ignored `reference/books/`. | Owner wants recommendations backed by high-confidence research, tailored to him. |
| D27 | Logger UX (2026-12-16, M3c): supersets are a grouping of adjacent workout entries (`supersetGroup`), in workouts and routines; set types stay warm-up / working / drop (a set to failure is a working set at RIR 0); assisted lifts log the assisting load (lower is progress), bodyweight lifts log reps only, bodyweight-plus lifts log the added load. Load stepper 2.5 kg by default, 1.25 kg smallest, with a keypad for any value. Rest: 2 min default, settable per exercise (e.g. longer for compounds) and per routine item; the routine item wins, then the exercise, then the default. The free Hevy app exports CSV, so the D23 importer is built in M3c. | Owner's answers to the M3c plan; Hevy-like logging with supersets. |
| D28 | Self-hosted sync (2026-12-19, plan `docs/plans/2026-12-19-m3s-sync.md`): IndexedDB stays the primary store on every device; an optional sync server of the owner's (PocketBase on the home Raspberry Pi Zero 2 W, reachable only over Tailscale with `tailscale serve` HTTPS) relays changes and keeps a copy. Sync metadata lives in side tables (domain schemas unchanged); changes are captured by a Dexie middleware; record-level last-write-wins on a hybrid clock, losers kept in a conflict list, never dropped silently. The server stores records per account (one account in 1.0, sign-up off), in one generic collection; validation stays in the client's Zod models. Client uses plain `fetch` (no SDK). Server on microSD; nightly server backups copied off the Pi to the desktop and to an encrypted cloud bucket; JSON export stays (D4). Conflicts: record-level, with a conflict list. *Amended 2026-12-26 (M3g commit 5a): this holds for open forms too. A form whose record changed or was deleted elsewhere while it was open asks at Save; "Save mine" puts the other version in the conflict list. While the server holds records this app cannot read, the app says that they need a newer version and never says "synced". The server starts only once the Pi's clock is right.* Auth token lifetime 30 days. iCloud rejected: no client on the owner's Linux machines, and a shared database file is unsafe. Hosted sync services rejected: health data on third-party servers (D2). | Two devices logging into two separate databases give two incomplete histories; the data is the product. The Pi is ample for one user (a few MB a year); its limits are reliability, handled by local-first and off-Pi backups. |
| D29 | Logger additions (owner, 2026-12-18): timed sets (holds: exercise metric `reps` or `time`, `durationSec` per set, hold timer, longest-hold records); body weight as the load for bodyweight, bodyweight-plus and assisted lifts, taken from the day's trend weight (quality `estimated`), so pull-ups and dips get volume and e1RM; plate calculator (bar and plate inventory in settings); warm-up set generator (percentage ramp to the first working set, labelled a convention); body map shaded by weekly hard sets (direct 1, indirect 0.5), no recovery percentages. Proposed milestone M3e. *Amended 2026-12-19 (owner):* multi-week programs (weeks × days with week-specific prescriptions: % of a tested max, computed on system load for bodyweight lifts; time on / time off per rep; eccentric tempo; eccentric plus concentric reps in one set; drop sets with a % drop) are in M3e, from the needs list in `docs/research/coaching/ben-galper-programs.md`; the muscle group `forearms` is split into `forearmFlexors` and `forearmExtensors` (a `MuscleGroup` change with a Dexie migration, rule 9). *Amended 2026-12-23 (owner, `docs/research/notes/kuba-notes.md` §3):* M3e must cover every type of workout in the owner's old programs, not the programs themselves. Added: set groups with their own count, reps, RIR and load inside one exercise (heavy plus lighter, top set plus back-off); alternatives in one slot; repeating a block with more load; added load to assistance inside one exercise; myo-rep match sets (how they count in weekly volume is open); timed blocks; a warm-up list to tick off, outside volume, records and e1RM; reps per side. | From the app review (`docs/research/apps/strength-loggers.md`, `bodyweight-and-climbing.md`); the first two close gaps listed in the M3c demo. |
| D30 | Climbing module (owner, 2026-12-18): climbing is the owner's main sport. Climbing sessions count as training (duration × session RPE, existing sRPE load); a logbook of climbs with the grade in its own scale plus an ordinal index for charts, style (boulder / lead / top rope), attempts and send; views such as a grade pyramid and best sends over time. No gym-route sync: the owner uses TopLogger on its own. TopLogger has no user export or public API (checked 2026-12-18); history could come through a Strava export or a GDPR request, decided after seeing a real file. A climbing literature pass (finger strength, hangboard, injury, training load) comes before the plan; grades and charts are conventions, not physiology. Proposed milestone M3f. | Owner request after the app review (`docs/research/apps/bodyweight-and-climbing.md`). |
| D31 | Barcode scanning is in M3d (owner, 2026-12-18). The decoder library and its dependency approval (rule 10) are settled in the M3d plan; manual EAN entry stays as the fallback. | iOS Safari has no usable `BarcodeDetector` (`docs/research/apps/nutrition-and-recipes.md`). |
| D32 | Food log (owner's answers to the M3d plan, 2026-12-19, `docs/plans/2026-12-18-m3d.md` §11): every food entry has a time and a meal, the day is grouped by meal; food data = foods typed from labels, own estimates, a bundled USDA FoodData Central starter set (CC0) with Czech names, Open Food Facts barcode lookup (only the barcode leaves the device; ingredients, allergens and traces shown as facts, no scores), and a local import of the NutriDatabáze export that the owner downloads as a registered user (its terms forbid passing the file on, so it is never bundled, committed or published; each food cites the source); a day with entries counts as complete unless the owner marks it incomplete, and an incomplete day's intake is missing; Czech food names with an optional English name, both searched; entries keep a nutrient snapshot, and fixing a food changes past entries only on explicit choice; `zxing-wasm` approved as a runtime dependency for barcode decoding (rule 10). M3d is built after M3s, so its tables are synced (D28). A Kalorické Tabulky diary import stays a suggestion (GDPR request first). *Data model answers (2026-12-21, plan §11 Q12–Q15, recorded in §4): protein, fat and carbohydrate may be missing (`null`) like fibre, kcal is required; a recipe has source `recipe` and its quality is the weakest ingredient, at most `estimated`; a food is per 100 g or per 100 ml, and amounts carry their unit (`g` or `ml`); a quick add has no food, amount or portion and is always `assumed`.* | Owner's answers; NutriDatabáze terms read 2026-12-19 (`docs/research/apps/nutrition-and-recipes.md`). |
| D33 | Log tab refit (owner feedback after daily use, 2026-12-21, `docs/plans/2026-12-21-owner-feedback.md`): the Log tab keeps only what the owner measures himself (weight, body measurements, flags). Training is logged in Train; a day with a logged workout, climb or other session is a training day, with a manual override for a planned session not yet logged. Sleep and weight are to come automatically from Apple Health through an iOS Shortcut posting to an inbox on the owner's sync server, validated by the client (spike first, D28). Caffeine and alcohol come from food-log entries (`caffeineMg` and `alcoholG` per food, an extra M3d commit); alcohol is logged as drinks and shown in grams, not units. The intake, sleep, caffeine and training-session fields leave the Log form at once (Kuba, 2026-12-21, replacing the earlier manual fallback); stored values are kept and still read, and until a replacement works that input is missing. The training-day toggle stays until the training day is derived from Train. Body measurement sites: waist, upper arm (relaxed, and flexed since 2026-12-25), forearm, thigh, calf, chest, shoulders, with how-to and frequency notes labelled as conventions. A supplement log (D16: name, dose, time, no efficacy claims) is built. The Trenda CSV import is removed (amends §3 *Data*); the CSV export stays (D4). Built in a new milestone M3g after M3d; activity sessions for other sports go with climbing in M3f. *Amended 2026-12-22 (plan `docs/plans/2026-12-22-m3g.md` §11): a past day with neither a workout nor a mark counts as rest, `assumed`, from the first logged workout on; the inbox takes sleep from AutoSleep first, and weight only once the owner has a scale that writes to Apple Health; measurements are taken left and right with two readings each; daily supplements are logged with one tap, never by themselves; the timeline notes of D35 are built in M3h.* *Amended 2026-12-24 (owner, `docs/research/repo-merge.md`; plan amended the same day): M3g is built in two parts, first everything that does not need the inbox (training day, measurements, drinks, supplement log), then the inbox after its spike. The goal offset and the protein range are stored with a start date, so past days keep the goal they had; the other energy settings are not dated. A supplement is "taken" or "skipped", and no entry means not logged. A measuring day may carry a note, and each tape site gets one chart of its whole history. Every "enough data?" limit sits in one place and says what is missing. Period pages and a "how is this computed" sheet come with M5.* *Amends §3 Daily log and Data.* | Owner's impressions after a few days of logging: manual typing only for what cannot come from another source. |
| D34 | History import and new training areas (owner, 2026-12-21, `docs/research/apps/autosleep.md`): sleep and Apple Health history are imported **before M4**, in a new milestone M3h (moves the history part of the 1.1 Apple Health XML import forward): first the AutoSleep CSV (bedtime, wake, in bed, asleep, awake, fell asleep in, sessions, sleep/waking/day BPM, both HRV columns, SpO2, respiration, breathing disturbances; not AutoSleep's quality, deep or 7-day averages), then the full Apple Health export read on a desktop browser and kept as daily aggregates (no raw heart-rate samples), synced to the other devices; imports are idempotent per day, type and source, with one sleep source per night. Breathing disturbances are shown as a number without clinical AHI bands or apnea wording. The climbing logbook (D30) is kept for every venue, TopLogger gyms included, plus other gyms, outdoor crags and top rope. A running module (runs from Apple Health workouts, pace and distance trends, evidence-labelled suggestions for VO2max and progression, a drills library) is a new milestone M3r after M3f, after its own literature pass; it widens 1.1 item 9. *Amends §3 1.1+ item 1 (history part) and item 9.* | Owner's answers after the AutoSleep analysis. |
| D35 | Gap review (owner, 2026-12-21, `docs/plans/2026-12-21-gap-ideas.md`). **Notifications** through Web Push are adopted as their own milestone M3p, right after M3g: sync and backup failures and measurement reminders first, the morning summary and caffeine later, every use off by default; the sender runs on the owner's sync server, and the encrypted messages pass through Apple's push service. **Gap items** §1–§14 are adopted in the places the plan proposes: Time in Daylight and sleeping wrist temperature from Apple Health; a pain log; dated timeline notes; benchmark retests; a flag for dieting while training hard (evidence track first); occasional measured values (lab, blood pressure, VO2max test), as their own small commit group after M3h; gear wear; a weekly review across all areas; accounts and an app lock only when sharing is planned (until then multi-user accounts stay out of scope); an analysis export; protein per meal; trip mode. **Local model:** a spike of food-text parsing after M3d, on the owner's desktop over Tailscale; it only suggests entries that the owner confirms, and never computes numbers or recommendations. **Watch:** the owner's watch is an Apple Watch Ultra 2, used through Apple's Workout app, Apple Health and Shortcuts; a native iPhone and watch app stays deferred (plan §N). *Amends D2, §3 Out of scope for 1.0 (notifications) and D34 (M3h also imports Time in Daylight and wrist temperature).* | Owner's answers to the gap review. |
| D36 | Caffeine sources and supplement ingredients (owner, 2026-12-25). **Caffeine drinks**: the food library gets generic caffeine drinks next to the generic alcoholic drinks of D33 (espresso, filter coffee, black tea, energy drink, cola; cocoa powder is already in the starter set), per 100 ml, `assumed`, from the EFSA serving figures; a label value replaces them. *2026-12-29:* a food needs an energy value, so coffee, tea and mate have 0 kcal (without sugar or milk), cola and the energy drink typical USDA values, all `assumed`. A day with nothing but such drinks of 0 kcal counts for the TDEE only once it is marked complete, as every day under 500 kcal does (`food-intake-v3`, §12). **Yerba mate** is logged per filling of dry leaf, not per refill: an optional `caffeineMgPerG` on a food lets the app take the caffeine of a whole gourd filling from the grams of leaf (about 8–9 mg/g, measured over 15 successive servings), spread evenly over the session, a convention, when its length is entered (*2026-12-29:* optional; without it the whole dose counts at the start); green tea and matcha stay without a value until one is read. **Non-caffeine ingredients** of a supplement (L-theanine first) are logged as a dose with a time and shown on the caffeine timeline as their own mark. They never change the caffeine curve, the residual or the bedtime copy: the human evidence is one small crossover trial, and no study shows an effect on caffeine clearance or on a “crash” (`nutrition.md`, `circadian.md`). Replacing a combined pill (such as Madmonq) with single substances is therefore logged as its parts, each with its own dose. *Amends D16 (a supplement may carry ingredient doses, still with no efficacy claim), D17 and §3 Data.* | Owner asked for mate and other caffeine sources, and for single supplements in place of combined pills. |
| D37 | The look of the app (owner, 2026-12-26, `docs/plans/2026-12-25-ui-design.md`): five tabs, Today, Food, Train, Sleep and Body. The Log tab becomes a simple Today, Energy becomes Body, Settings and Data become one list; Sleep appears with the first night. Every number has one home tab. Light, dark, neon and red (night) themes from a fixed set of colours; cards can be hidden and moved. The mark of a day and the app icon are a pyramid: sleep at the base, then food, training and body. That order is the owner's choice for the picture, not an evidence claim, and a filled step means "logged", not a score (AGENTS rule 6). English only; food names stay as in D32. Built in seven steps (`docs/roadmap/design.md`); details may change while it is built. *Amends §3 UI and the tab names in D33.* | Owner settled the design after seven rounds. |
| D38 | TDEE from a 42-day regression (owner, 2026-12-28, `docs/plans/2026-12-28-tdee-fix.md`): the app uses `tdee-regression-v2` instead of `legacy-ewma-v0` (between the two, `tdee-regression-v1` with 28 days). TDEE = mean logged intake minus the slope of a robust line through the weigh-ins × `energyDensity`, over 42 calendar days; nothing is filled in. It needs 10 weigh-ins, 10 days with food and 13 days between the first and the last weigh-in, and the last weigh-in and the last day with food may be at most 14 days old. **Without a TDEE there are no targets**, and Food, Today and Body say what is missing instead of guessing. Past TDEE values on the chart follow the new method; the target still moves every day until the weekly check-in (M6). `calculateTargets` and `calculateMacros` stay the legacy ports, and `legacy-ewma-v0` stays in the code for its golden parity (D8). *Outlier threshold* and *Fallback intake* leave Settings; stored values still load and do nothing. *Replaces the `ewma-v1` planned in §6; range, hold and check-in stay in M6.* | On a cut the old damping of outliers read the TDEE about 140 kcal too low (550 kcal deficit) to 380 kcal too low (825), on simulated people with a known TDEE, and the target followed it down. 42 days instead of 28 make the error at a steady goal 43 % smaller there (75 against 132 kcal); the price is that the TDEE follows a real jump over about six weeks instead of four (plan §10). |

## 3. Scope for 1.0 (MVP)

### In scope

#### Profile (entered once, editable)

- Location as a time series: `{ validFrom, lat, lon, timeZone }` (travel-ready; UI may expose only one entry in 1.0)
- MCTQ inputs: work-day and free-day sleep onset / wake, number of work days → MSFsc
- Body: sex, birth year, height (for sanity bounds only, not as TDEE source)
- Goal: a daily kcal offset from the TDEE (below 0 a cut, 0 maintain, above 0 a bulk, as Trenda's auto-bulking mode; drives target kcal and fat floor) and a protein range; from M3g on both have a start date, so past days keep the goal they had (D33). The app lists goals up to 1 % loss or 0.5 % gain of body weight per week (`goal-rate-v1`)
- Self-reported habits that seed the circadian engine (editable): evening red/orange lighting from ~22:00, screen filters; bedtime varies, mean sleep about 7.5 h; recommended anchor is a fixed wake window

#### Daily log (target ≤ 30 s)

*D33 (2026-12-21): sleep, caffeine, intake and training move to their own sources (Apple Health inbox, food log, Train); the Log tab keeps weight, body measurements, flags and, for now, the training-day toggle. The other fields are already gone from the form; until their new sources work, those inputs are missing.*

*Design step 1, commit 6 (2026-12-27): Today takes the place of the Log form. Weight, waist, alcohol units, the training mark, sick and travel are each saved by themselves; the rest of the day stays as it is stored. The app asks only when the same value changed on another device or tab meanwhile. A deleted value becomes missing and can be taken back for 8 seconds; a day with nothing left on it is deleted. The last weigh-in is only a hint in the empty field, never a value.*

*M3g commit 5 (2026-12-27): the training-day toggle is gone. The Train card on Today shows the result of `training-day-v1` with its reason, and the manual mark as Automatic (`null`), Training or Rest; one tap saves. On a day with a logged workout only the reason is shown; an old mark stays stored.*

*M3g commit 7 (2026-12-28): waist has left Today; only alcohol units stay in that sheet, until commit 10. Body measurements have their own form on Body (below, UI). They are stored in `bodyMeasurements`; an old `DayLog.waistCm` stays where it is, is shown on its day as an old entry, and counts only where the day has no new waist.*

*M3g commit 10 (2026-12-29): alcohol units have left Today. Alcohol comes from the drinks in the food log and is shown in grams on Food (below, UI). An old `alcoholUnits` value stays stored through every save, is shown on its day on Food as units, and is never converted to grams.*

- Sleep: onset, wake (subjective quality 1–5 optional)
- Morning outdoor light minutes; evening light condition (bright / dim / screen-filtered)
- Weight (morning, after toilet)
- Body measurements with a tape (optional; waist weekly, the rest every 2 to 4 weeks): 13 sites, one or two readings each, one note per day
- Energy intake kcal (nullable — missing stays missing)
- Training: duration min, type (strength / cardio / mixed / other), session RPE 1–10
- Strength sessions : exercise, sets with load kg, reps and RPE or RIR (quick-repeat of last session)
- Caffeine: list of `{ time, mg }` (presets: espresso, coffee, energy drink)
- Meals: first and last substantial meal time
- Food log (own flow, D25): foods and amounts per meal, quick-add, own foods and recipes; daily totals feed intake kcal
- Flags: `sick`, `travel`
- Optional measured inputs: CBTmin time, resting HR, HRV (manual entry from watch)

#### Engines

- Energy: legacy-parity EWMA (v0), then v1 with intake provenance and an uncertainty range (see §6)
- Circadian: solar times per day and location; MSFsc chronotype; estimated DLMO window; alignment of light/sleep/caffeine/meals vs. that window
- Caffeine: one-compartment elimination with configurable half-life (default 5 h, range shown), residual mg at bedtime
- Training load: sRPE load = duration × RPE; 7-day and 28-day sums (no "optimal ratio" claims)
- Strength : estimated 1RM per exercise (formula and rep range stated, shown as a range), weekly hard sets per muscle group, personal-record and stall detection

#### UI

*D37 (2026-12-26): these parts move into five tabs, step by step; the design file says where each one goes.*

- Frame (design step 1, commit 3): a tab bar at the bottom with Today, Food, Train and Body (Sleep joins with the first night). Under the title of a tab
  stands the sync state, a tap on it syncs. Settings opens from Today. Old addresses (`#/log`, `#/energy`, `#/data`) lead to the new places. A tab
  opens with the last data read; the forms that copy a record wait for the fresh one
- Shared day (design step 1, commit 4): Today and Food show the same day, which stands in the address (`#/food?day=2026-12-24`) and in the header (`Thu 24 Dec`);
  all other dates are day first (24.12.2026). A week strip shows seven days. On Today each has a small pyramid: food, training, body from the base up, sleep
  with the first night. A coloured step means "logged" and nothing more; body counts a weight or a tape measurement. On Food each has its kcal (next line). Body and Train do not use the day
- Week strip on Food (design step 2, commit 5; decision 58): a bar for each day with its kcal below it, always the number of the Food card. From the bottom: protein, carbs, fat, fibre (`macro-energy-v1`, §12); energy that no macro explains is striped and never
  spread over them. One scale from 0 for the seven days, up to the highest day or target. The target the app gave on that day is a line behind the bar, without a verdict. A day that does not count for the TDEE (marked incomplete, or a past day under
  500 kcal that is not marked complete) has `≥` and a dashed line on top; the `≥` stands also at the kcal on the Food card, in the thin line and on Today. A screen reader hears the kcal, the target and every part, and how much of the rest is known alcohol
- Goal (M3g commit 6a, `#/body/goal`, from Body): the daily offset and the protein range with *Valid from*, today or earlier, never a future day. The fields show the goal of that day; a change holds until the next one. Below stand
  the changes, newest first, each with *Delete*, and last the goal before the first change, marked as assumed
- Enough data (M3g commit 7a): one component shows loading, nothing yet, not enough yet and an error in the same way for the TDEE and the tape, and names what is missing. The limits stand in one place
  (`src/engines/quality/sufficiency.ts`) and are conventions. Only the TDEE on Body also names the earliest day it can have a value; tape has no daily rhythm, so no date
- Measuring form (M3g commit 7, `#/body/measure`, from the card *Tape* on Body): waist on top, the rest folded in Torso, Arms and Legs; the second field appears
  after the first; mean and difference while typing, as descriptions of measured values, not estimates. Above 1.0 cm (waist, chest, shoulders) or 0.5 cm (limbs)
  it offers *Measure again?*, which clears both fields and never blocks saving. One Save for the day; leaving with unsaved values asks first. Where and how often
  to measure are shown as conventions
- Tape history (M3g commit 8, `#/body/tape`, from the card *Tape* on Body): one chart per place with its whole history, in the order of the form. Points are the
  mean of each day, left and right in the same chart with their own numbers. Below it the change since the first reading and the average difference of two readings
  of a day, which the copy calls only part of the measuring error; both are descriptions of measured values, not estimates, and wait for the limits of
  `sufficiency.ts`. Old waist values (`DayLog.waistCm`) stand in the same series; a dashed line marks the first new waist after them. The table has the note of
  the day, and a row opens its day in the form. Places never measured are only named
- Drinks (M3g commit 9): generic drinks are in the library like the starter foods. An entry of yerba mate asks for the dry leaf in the gourd and, if wanted, *Drunk over … min*, and says how its
  caffeine then counts (D36). Any food with caffeine shows it on its entry form and in the day. Beside a mate entry stands the 400 mg reference, in the same words below and above it: a
  fact, never a warning
- Alcohol and caffeine of the day (M3g commit 10, Food): a line each, only on a day that has some, never "0 g". It shows the sum with its quality, the entries it comes from, and by name the entries logged in ml that
  do not state the value; then the sum is a lower bound. The 400 mg reference stands behind the `ⓘ` of the card with its evidence level, in the same words for every amount (since 2026-12-31; before, beside the caffeine). No limit, score or judgement for either
- Alcohol by hand (M3g commit 10a, `g-4`): quick add has it folded under *More*, in g or as the ml and % vol of the drink; only the grams are stored, and empty is not known. The food editor offers *Fill from the energy*
  for a NutriDatabáze food whose energy its macros do not explain: the rest ÷ 7 kcal/g. The food stays `estimated` and keeps its source, the editor says how the value was found, and a new import works it out again
- Name of a scanned package (`d-33`, food editor after an Open Food Facts lookup): a product with a package size in ml, drink or not, asks what the package is called: *plechovka*, *lahev*, *krabice* or *balení*.
  Nothing is preselected and Save asks for it; the word becomes the serving ("1 plechovka"). The size stays as found, also for a multipack, and can be corrected or removed. A package in g is "1 balení" without a question
- Values and portion of a scanned product (design step 2, commit 9, `d-19`, `d-20`): only values as sold are filled in; if Open Food Facts has only prepared ones, or only the energy as prepared, the editor says so and leaves them empty. Its own estimates
  are never taken. The size of one portion becomes a second serving, "1 porce", after the package, and can be renamed or removed before saving. Left out are 100 g or ml, a portion equal to the package, and one in another unit than the food;
  one larger than the package, or without a usable number, is left out and named. The name listed there is not asked for
- Spoons (design step 2, commit 10, `b-59`, food editor): *Add serving* adds an empty row and offers *lžička*, *lžíce*, *hrnek* and *odměrka* below it, without those that another serving has. A tap fills in "1 lžička" and leaves the grams empty for a level
  spoon that the owner weighs; Save asks for them. No table of weights. It is a normal serving, so an entry is `estimated` at most
- `ⓘ` of the Food cards (design step 2, commit 10, `d-34`, Food and Today): how to read line and band, where each target comes from, the fat value of a rest day, what a TDEE is and needs, estimated and assumed; on Food also the caffeine reference and the parts
  of the week strip. On the card stay the range and its kind, confidence, evidence, the quality of the totals, what is not known, an assumed or unknown training day, and what is missing for the targets
- Supplement library (M3g commit 11, `#/food/supplements`, from the food library): add, edit, archive and bring back. Caffeine and other ingredients are typed for the usual dose; the form shows the value per unit
  beside each and stores that, unrounded. Another usual dose leaves a stored value per unit as it is, and the amount shown follows. Empty is not known, never 0. Nothing but the fields decides what a supplement is:
  the notes on creatine and L-theanine are one folded part at the end, always the same, each sentence with its evidence level; no efficacy claim and no advice (D16)
- Supplement log (M3g commit 11a, Today): *Take daily* in *To log* logs with one tap the usual dose of every daily supplement without an entry that day, at the current time, on a past day without a time. The card
  *Supplements* shows each as taken, skipped or not logged, with *Skip* and *Log another*; it is not there while the library is empty. One dose has a page (`#/today/supplement/<id>`), an entry too (`#/today/supplement-entry/<id>`).
  An entry is a snapshot. Nothing says "missed"; no count of days, no percentage. The caffeine goes into the caffeine line of the day on Food, one sum with the foods; the other ingredients are only shown
- Add food (design step 2, commit 1, `#/food/add`): the title names the meal and changes it; below it the search with *Scan* and *Quick add*, then *Recent*, *Favourites* and *Recipes*, one list at a time. A food logged before shows its last
  amount with its present values and has a `+`, which logs exactly what opening the food and tapping *Log* at once would log: the last amount in the same meal, else in any, counted the same way (weighed, portion or guess), at the time of the tap, on a
  past day without a time. The amount screen is filled in by the same rule. The list stays open and keeps its order; a double tap logs once. *Undo* for 8 seconds takes the entry back, only if it is still as it was logged
- Amount (design step 2, commit 6, `#/food/amount`, `#/food/entry`): one form for a new and a logged entry: the number with its unit, the last time, *Estimated*, then kcal, protein, carbs, fat and fibre while typing, with the quality; the servings, up to
  four, the one used last first; time and meal; *Edit food*. After a tap on a serving the number counts servings, also parts ("0,5 × 1 krajíc = 30 g"); a second tap goes back to g or ml. It is saved in grams as `serving`, and the count is worked out again from
  them, whole ones first. *Log* leads to the day, *Log and next* to the list of the meal with an empty search, both on the day of the entry and with *Undo* for 8 seconds. A double tap logs once. A logged entry has *Save* and *Delete*
- The day after this (design step 2, commit 7, on *Amount*): energy and protein of the day of the entry with this entry in it, as two bars with the targets of that day, following the number while typing; for a logged entry its old amount is taken out
  first. The same rules and marks (`≥`, "not known", day log) as on the Food day; only sums, no advice; without targets only the numbers. The star in the title marks the food as a favourite at once, without logging; a food that is archived or no longer in the library has none
- New recipe (design step 2, commit 6): the list *Recipes* on *Add food* has *New recipe*, which goes on to the amount of the saved recipe in the same meal
- A barcode in the search of *Add food* (design step 2, commit 8): 8, 12 or 13 digits with the right check digit, spaces allowed, find the foods of the library with that barcode, by the same rule as a scan (an archived one only when there is no other). For an
  unknown one a row offers to look it up on Open Food Facts; nothing is sent before that tap, and then only the barcode (D32). It opens `#/food/scan/<meal>/<barcode>` (`-` for no meal picked) and goes on as after a scan, offline too. Opened again or reloaded,
  that address sends nothing before a new tap. A number with a wrong check digit is searched as text, with a hint
- The last such meal (design step 2, commit 2): one row above the lists, "Breakfast yesterday · 4 foods · 520 kcal" with the quality of the sum. It is the latest day before the picked one with food in this meal. *Add* copies all of it at once, also
  into a meal that has entries, with the present values of the foods, which the kcal already show, and the times as they were; then the row is gone until the page is opened again. *Undo* for 8 seconds takes back all copied entries together; one
  that was changed meanwhile stays, and the line says so. *Copy from another day* works the same way and no longer asks first
- Food day (design step 2, commit 3, `#/food`): beside the date an open book with fork and knife for the *Food library* (with recipes and supplements) and `⋮` with *Copy from another day*. Below the totals every meal of the settings, also an empty one ("nothing yet"), with the sums of
  its kcal and protein (`≥` where an entry does not state its protein) and its own `+`, which opens *Add food* for that meal. An entry shows name, time, amount, quality and caffeine, with kcal and protein on the right; a tap opens it. A meal removed
  from the settings still shows its entries, without a `+`. Quick add opens only from *Add food*
- Bars of the Food day (design step 2, commit 4): the first card has the kcal as the large number and a bar with numbers each for energy, protein, carbs, fat and fibre; a line is a target, a zone a recommended band, and one line has the kind of the range, confidence and evidence.
  *Eaten / Left* changes the numbers, not the bars: what is left up to the target or the band, or how much is over it, in the normal text colour and without a verdict; "at most" where something is not known or the day is marked incomplete. It is there only today and with
  targets, and the choice is kept on each device in `localStorage`; a past day shows what was eaten. Where the kcal of the day log count (`food-intake-v3`), they are the large number and the energy bar, with "From the day log", and the macros show only the logged food.
  Once the large number has left the screen, a thin line below the clock says kcal, target and protein. The macros have colours of their own, for bars only, on Food and on Today; red text still means delete or error
- Day status (Food), the last line of the day: what the day does for the TDEE, and a picker *Automatic* (no mark), *Complete*, *Incomplete*. A day without logged food has only the sentence, unless it has a mark. A day under 500 kcal counts for the TDEE only once it is marked complete (`food-intake-v3`). On the current day the line only says that it counts from tomorrow, unless it stays under 500 kcal; on a
  past day it says what is missing, and that the 500 kcal are a convention and not advice on how much to eat
- Today (design step 1, commit 6): what is still to log (weight), and cards for food against its targets with their ranges, the last workout, and the trend weight; each opens its tab. Top 3 actions with evidence level come with M5
- Cards (design step 1, commit 7): Body, Food and Train stand in cards of three sizes: one lead card per tab, normal cards, and rows. Every sub-page of Food, Train and Body has `‹` to
  its parent page instead of the tab bar; the sections of Train and the workout in progress keep the bar
- Evidence mark (design step 1, commit 7): beside a number the evidence level is a mark of three steps (three filled = high, two = moderate, one = low, none = unknown). A tap says the
  level in words and the reason; a screen reader reads the level. Confidence stays a word. Tables, and recommendations in words, name the level (AGENTS rule 7)
  In the code each rule has one entry with level, sources, date checked and sentence (`src/evidence/rules.ts`, D26); engines and screens read it, and a test compares it with `docs/evidence/`
- Appearance (design step 1, commit 8): the half circle on Today chooses the mode: Automatic (light and dark with the phone, red at set hours), Light, Dark or Red. *Settings → Appearance* chooses what
  they look like: white or beige, grey or black, the red hours (off until switched on), a ready set, or one of seven colours each for Food, Train, Sleep, Body and the buttons; a colour that is taken swaps
  places. Kept on each device in `localStorage`, not in the database, the backup or sync. The app says nothing about what red light does for sleep
- Edit cards (design step 1, commit 9): the last line of Today and Body opens a page where each card can be moved (dragged, or with arrows) and hidden; *Back to the standard order* resets. Hiding removes a card
  from its page only, its data stays. A card the app adds later appears at its standard place. Kept on each device in `localStorage`, not in the database, the backup or sync
- Icon and name (design step 1, commit 10): the app is *Baseline* on the Home Screen, with a pyramid of four steps as icon, sleep at the base. A device shows a new icon or name only after the app is
  removed and added again, which can delete its data there, so both change rarely and together
- Body (was Energy): weight raw vs. trend, intake, TDEE estimate with band, weekly table (avg kcal, TDEE, balance, logged days x/7, training vs rest averages). Long explanations are behind an `ⓘ`; numbers, ranges, the kind of range and confidence stay visible
- Strength : session logger, exercise history, weekly volume (present week first)
- 24h timeline: daylight, sleep, light exposure, DLMO window, caffeine curve, meals
- Data quality panel: per metric, measured / estimated / assumed

#### Data

- JSON export/import (full)
- CSV export (flat: `Date,Weight,Calories,Waist,Training`), one row per logged day, also without a weight (Kuba, 2026-12-26); calories as on the screens (`food-intake-v3`), so from the food log where there is one; training day by `training-day-v1`, so "No" can be an assumed rest day; waist is the mean of the readings, or the old value on days that have only that, and a day with only a new waist has a row too (M3g commit 7)
- *The Trenda CSV import of M2 is gone (D33, removed 2026-12-26); days it stored keep the source `csv-import`*

### Out of scope for 1.0

Native HealthKit / Health Connect APIs, third-party backend or cloud sync, multi-user accounts
(the self-hosted sync of D28 is in scope, milestone M3s), melatonin,
supplement/nootropic recommendations, menstrual-cycle
module, PVT, bedroom sensors, insight engine, N-of-1 experiment runner,
strength program planning (1.1), cardio/VO2max (1.1). Notifications left this
list with D35 (2026-12-21): Web Push from the owner's server, milestone M3p.

### Planned for 1.1+ (in order)

0. Strength planning and progression suggestions (see item 8)

1. Apple Health XML import (sleep, HRV, RHR, workouts, weight)
2. Recovery view: HRV / RHR vs. personal 28-day baseline (owner confirmed 2026-12-18: separate baseline-relative lines, no composite score; design in `docs/research/apps/recovery-sleep-health.md`)
3. N-of-1 experiments as first-class objects (§5.4)
4. Environment time series (CO₂, temperature, humidity) via CSV from sensors
5. Insight engine: lagged correlations as *candidates* for experiments, with
   a false-discovery warning when many pairs are tested
6. Subjective scales (KSS sleepiness, mood, hunger) and PVT
7. Hydration in context of weather and training
8. Strength planning: templates, double progression, deload suggestions
9. Cardio: Zone 2 log, manual VO2max trend 
10. Nutrition: weekly meal planner and grocery list (D24; recipes and their import come before 1.0); food logging and the food library moved to 1.0 (D25)

## 4. Data model (TypeScript sketch)

```ts
type DataQuality = 'measured' | 'estimated' | 'assumed';
type Confidence = 'high' | 'moderate' | 'low' | 'unknown';     // of a personal estimate
type EvidenceLevel = 'high' | 'moderate' | 'low' | 'unknown';  // of a rule (D26, AGENTS rule 7)
type Source = 'manual' | 'csv-import' | 'apple-health' | 'food-log' | 'workout-log' | 'imputed' | 'missing' | 'default';  // 'food-log' and 'workout-log': computed from food entries and workouts, never stored

// Missing data has no quality: if there is nothing, there is nothing to qualify.
type Reading<T> =
  | { value: T; quality: DataQuality; source: Exclude<Source, 'missing'> }
  | { value: null; source: 'missing' };

// What a range means: equation/assumption sensitivity, a recommended band, or a
// statistical prediction interval (reserved until a method supports it, M6 at the earliest).
type RangeKind = 'sensitivity' | 'target' | 'prediction';

interface Estimate<T> {
  value: T;
  range?: [T, T];
  rangeKind?: RangeKind;  // required whenever `range` is set (enforced in src/types/quality.ts)
  quality: Exclude<DataQuality, 'measured'>;
  evidence: EvidenceLevel; // the rule or method; a convention is `unknown`, and the basis says so
  confidence: Confidence;  // this personal estimate only (rule-based targets: the input they use)
  algorithmVersion: string;
  basis: string;          // short human explanation, e.g. "21 logged days, 3 imputed"
}

interface DayLog {
  date: string;                       // YYYY-MM-DD, local day
  timeZone: string;                   // IANA
  sleep?: { onset: string; wake: string; quality?: 1|2|3|4|5 };
  weightKg: Reading<number>;
  waistCm?: Reading<number>;          // old values only, never written since M3g commit 7; new ones in `bodyMeasurements`
  intakeKcal: Reading<number>;
  isTrainingDay: boolean | null;      // the manual mark, null = none; a logged workout wins over it (`training-day-v1`)
  // Log form sessions until 2026-12-21; kept, but not read by `training-day-v1`.
  training?: { durationMin: number; type: 'strength'|'cardio'|'mixed'|'other'; rpe: number }[];
  goalMode?: 'cut'|'maintain'|'bulk'; // never used; the goal is in the energy settings, and from M3g its changes in `energyGoals`
  caffeine?: { time: string; mg: number }[];
  meals?: { first?: string; last?: string };
  light?: { morningOutdoorMin?: number; evening?: 'bright'|'dim'|'filtered' };
  flags?: { sick?: boolean; travel?: boolean; alcoholUnits?: number };  // alcoholUnits: old values only, never written since M3g commit 10
  measured?: { cbtMin?: string; restingHr?: number; hrvMs?: number };
  schemaVersion: number;
}
```

Strength lives in its own tables since Dexie schema v2 (M3b Q7); a v1
`DayLog.strength` is moved there on upgrade and on import of a version 1 backup.

```ts
type MuscleGroup = 'chest'|'lats'|'upperBack'|'traps'|'frontDelts'|'sideDelts'|'rearDelts'
  |'biceps'|'triceps'|'forearms'|'abs'|'lowerBack'|'glutes'|'quads'|'hamstrings'|'adductors'|'calves';

interface Exercise {
  id: string;                          // UUID, or seed-… for the seeded library
  name: string;                        // unique, case-insensitive
  loadType: 'external'|'bodyweight'|'bodyweightPlus'|'assisted';
  muscles: { direct: MuscleGroup[]; indirect: MuscleGroup[] };  // conventions, editable
  archived: boolean;
  origin: 'seed'|'user';
  restSec?: number | null;             // M3c: own rest, e.g. longer for compounds; else the default
  schemaVersion: number;
}

interface Workout {
  id: string;
  date: string; timeZone: string; startTime?: string; endTime?: string;
  source: 'manual'|'hevy-csv';         // provenance of every value in the workout
  entries: { exerciseId: string; note?: string;
    supersetGroup?: number | null;     // D27: adjacent entries with the same number form a superset
    sets: { type: 'warmup'|'working'|'drop'; loadKg: number; reps: number;
            effort: { kind: 'rir'|'rpe'; value: number } | null }[] }[];
  schemaVersion: number;
}

interface Routine {                    // M3c
  id: string; name: string; archived: boolean;
  items: { exerciseId: string; sets: number; repsMin: number; repsMax: number;
           targetRir: number | null; restSec: number | null; supersetGroup?: number | null; note?: string }[];
  schemaVersion: number;
}

// The workout being logged; at most one (id 'active'), saved after every change,
// not backed up. Sets carry `done`; only done sets become the Workout.
interface WorkoutDraft extends Omit<Workout, 'id' | 'startTime'> {
  id: 'active'; startTime: string; routineId: string | null;
  rest: { startedAtMs: number; durationSec: number } | null;
}

interface StrengthSettings {           // in `settings`, id 'strength'
  effortInput: 'rir'|'rpe'; hardSetMaxRir: number;
  loadStepKg: 1.25 | 2.5 | 5; defaultRestSec: number;
}
```

The food log (M3d, D32) adds Dexie schema v5: tables `foods`, `foodEntries`
and `foodDays`, and a settings document `food`. Zod models in
`src/storage/schema/food.ts`; owner's answers Q12–Q15 in
`docs/plans/2026-12-18-m3d.md` §11. A backup holds them since version 4, every
food included (seeded ones too). Schema v6
(D33) adds optional `caffeineMg` and `alcoholG` to foods and entries, with no
data step and no backup format change; absent or `null` means not known, 0 is
a stated zero. Schema v7 marks the food tables joining sync (D28), with no
table change; a food that entries or recipes use is archived when another
device deletes it. Schema v8 adds an optional `note` to foods, with no data
step (M3d Q45). Schema v9 lets a recipe's `rawTotalG` be `null` (not known: a
drink in ml without a density), only with a cooked weight, with no data step
(M3d Q52), and leaves recipes out of the sugars and saturated fat checks,
since their values are computed; it also adds `densityQuality`, the quality of
a typed density (M3d Q60). Schema v10 raises the most energy a food may have
from 900 to 902 kcal per 100 g or ml, USDA's value for lard, with no data step
(M3d Q71). Schema v11 has a data step: starter foods already in a library get
USDA's stated 0 mg of caffeine and three clearer names, where the owner did not
change them, and the recipes made with them their caffeine; it is no edit for
sync (M3d Q80, Q81). Schema v12 lists the server records this app cannot read
in the device's sync state (M3g commit 5a); no synced record or backup changes.
Schema v14 adds the generic drinks (M3g commit 9; D33, D36): 15 foods with fixed ids
`drink-…`, seeded like the starter foods (`src/storage/seed/drinks.ts`), and two
optional fields, `caffeineMgPerG` on a food and `drunkOverMin` on an entry. There is
no table change and no data step, and the backup stays at version 5. An app with
schema v13 lists such a record as not readable until its update, and refuses a
backup from v14.
A backup lists the starter foods and generic drinks the owner deleted
(`deletedStarterFoods`, optional); restoring it keeps every other one
it does not have (M3d Q79). Saving a food recomputes the recipes that use it,
and each sync recomputes the recipes whose foods another device changed (M3d
Q57); logged entries stay as they are (M3d Q49). A recomputed recipe is
stamped just after the version it corrects, so the owner's edit of the recipe
on another device wins (M3d Q62).

```ts
type FoodSource = 'label'|'own'|'fdc'|'ndb'|'off'|'recipe';  // 'recipe': computed from ingredients (Q13)
type AmountUnit = 'g'|'ml';                                   // Q14

interface Nutrients {                  // per 100 g, or per 100 ml for a '100ml' food (Q14)
  kcal: number;                        // required
  proteinG: number|null; fatG: number|null; carbsG: number|null; fibreG: number|null;  // missing = null (Q12)
  sugarsG?: number|null; saturatedFatG?: number|null; saltG?: number|null;
  caffeineMg?: number|null; alcoholG?: number|null;  // D33
}

interface Food {                       // a food or a recipe
  id: string;                          // UUID, or fdc-… / drink-… / ndb-… for seeded and imported foods
  kind: 'food'|'recipe';
  name: string; nameEn?: string;       // Czech name, optional English name, both searched
  brand?: string; barcode?: string;    // EAN-8, UPC-A or EAN-13, check digit valid
  basis: '100g'|'100ml';               // a recipe is '100g' of the cooked dish
  nutrients: Nutrients;
  caffeineMgPerG?: number;             // D36: mg per g of dry leaf (yerba mate); a '100g' food, never a recipe or beside caffeineMg
  densityGPerMl?: number|null;         // '100ml' foods used by weight
  densityQuality?: 'measured'|'assumed'; // of the density alone; absent counts as assumed (Q60)
  servings: { label: string; amount: number; unit: AmountUnit }[];  // unit = the basis unit
  source: FoodSource; quality: DataQuality;  // quality allowed by the source (conventions, `nutrition.md`)
  sourceRef?: { fdcId?: number; ndbCode?: string; ndbVersion?: string; offCode?: string; retrievedOn?: string };
  ediblePortion?: number|null;         // 0–1, NutriDatabáze
  facts?: { ingredientsText: string|null; allergens: string[]; traces: string[]; source: 'off'; retrievedOn: string };
  note?: string;                       // owner's own words, e.g. where an estimate comes from
  recipe?: { ingredients: { foodId: string; amount: number; unit: AmountUnit }[]; rawTotalG: number|null; cookedYieldG?: number };  // rawTotalG null = not known (Q52); foods only (Q50)
  favourite: boolean; archived: boolean;
  revision: number;                    // bumped on every edit; entries keep the one they copied
  createdAt: string; updatedAt: string; schemaVersion: number;
}

interface FoodEntry {                  // one logged item; a nutrient snapshot, never recomputed silently
  id: string; date: string; timeZone: string; time: string|null;
  meal: string;                        // meal id from the food settings
  foodId: string|null;                 // null for a quick add
  name: string;                        // snapshot
  amount: number|null; unit: AmountUnit|null;
  portion: 'weighed'|'serving'|'guess'|null;  // null, with food and amount, for a quick add (Q15)
  drunkOverMin?: number;               // D36: length of a mate session; absent = not known, all its caffeine counts at `time`
  nutrients: { kcal: number; proteinG: number|null; fatG: number|null; carbsG: number|null; fibreG: number|null;
               caffeineMg?: number|null; alcoholG?: number|null };  // for the amount, not per 100
  quality: DataQuality;                // at most the source's and the portion's cap; a quick add is 'assumed'
  source: FoodSource|'quick-add';
  foodRevision?: number;               // required unless quick add
  schemaVersion: number;
}

interface FoodDay {                    // a row exists only once a day is marked (Q3)
  date: string; status: 'complete'|'incomplete'; schemaVersion: number;
}

interface FoodSettings {               // in `settings`, id 'food'
  meals: { id: string; name: string; window: { start: string; end: string }|null }[];  // Breakfast, Lunch, Dinner, Snacks
  defaultMealId: string;               // used when the clock is in no window
}
```

A backup entry whose food is not in the backup imports with its snapshot,
and a recipe whose ingredient is missing imports with its nutrients; the
import summary counts both (M3d Q16, Q20).

Goals, measurements and supplements (M3g part 1, D33, D36) have four synced tables
since Dexie schema v13: `energyGoals` and `bodyMeasurements`, keyed by date, and
`supplements` and `supplementEntries`, keyed by id. There is no data step: the
energy settings keep the goal before the first change, and old waist values stay
in `DayLog.waistCm`. The goal page (`#/body/goal`) writes `energyGoals`, never the goal in
the energy settings, because that would change all days before the first change.
The measuring form (`#/body/measure`) writes `bodyMeasurements`, the supplement form (`#/food/supplement/<id>`) `supplements`. Today and its pages (`#/today/supplement/<id>`, `#/today/supplement-entry/<id>`) write `supplementEntries`. A day
never holds a supplement as both taken and skipped. Zod models in `src/storage/schema/energyGoal.ts`, `body.ts` and
`supplement.ts`; decisions in `docs/plans/2026-12-22-m3g.md` §2.

```ts
interface EnergyGoal {                 // one per day on which the goal changed
  date: string;                        // valid from this day until the next record
  goalOffsetKcal: number;              // same limits as in the energy settings
  proteinGPerKgRange: [number, number];
  schemaVersion: number;
}

type LimbSite = 'upperArm'|'upperArmFlexed'|'forearm'|'thigh'|'calf';
type SiteKey = 'waist'|'chest'|'shoulders'|`${LimbSite}Left`|`${LimbSite}Right`;

interface BodyMeasurement {            // one per day
  date: string; timeZone: string;
  note?: string;
  sites: Partial<Record<SiteKey, {     // at least one; a site not measured is absent
    readingsCm: [number]|[number, number];  // as typed; the mean is computed, never stored
    quality: 'measured'; source: 'manual';
  }>>;                                 // torso 40–200 cm, limbs 10–100 cm (limits against typos)
  schemaVersion: number;
}

interface Supplement {
  id: string; name: string;
  doseUnit: 'g'|'mg'|'µg'|'IU'|'ml'|'piece'; usualDose: number;
  doseQuality: 'measured'|'estimated'; // weighed or counted, or a scoop
  caffeineMgPerUnit?: number|null;     // absent or null = not known
  ingredients?: { name: string; perUnit: number; unit: 'mg'|'µg'|'g' }[];  // D36; absent = not known
  daily: boolean; archived: boolean; note?: string;
  createdAt: string; updatedAt: string; schemaVersion: number;
}

type SupplementEntry = {               // a snapshot, like a food entry
  id: string;                          // `<date>-<supplementId>` from "Take daily" and "Skip", else a UUID
  date: string; timeZone: string; supplementId: string; name: string;
  source: 'manual'; schemaVersion: number;
} & (
  | { status: 'taken'; time: string|null; dose: number; unit: Supplement['doseUnit'];
      caffeineMg: number|null;         // for the dose; null = not known
      ingredients?: { name: string; dose: number; unit: 'mg'|'µg'|'g' }[];  // for the dose; absent = not known
      quality: 'measured'|'estimated' }
  | { status: 'skipped' }              // no dose, time or caffeine field at all
);
```

A supplement with entries, skipped ones too, is archived instead of deleted, also
when another device deletes it. An entry stays valid without its supplement.

**Backup version 5** (Dexie schema v13) adds these four tables and the **open sync
conflicts** (`openConflicts`, `y-5`), because the version set aside exists nowhere
else. Versions 1 to 4 still import, with the new tables empty. A restore replaces
all data; a conflict open in the backup is open again, and one found on the
device since the backup stays.

**Made-up data** (`x-19`): a backup may carry `madeUp: true`, as the demo year from
`tools/make-demo-year.ts` does. It is an optional field of version 5; an app from
before it refuses the file. Such a file is refused, and nothing changes, on a device
where sync is set up, signed out too. Where it is restored, the device's sync state
keeps the mark: sync cannot be set up there, and a backup made there is marked too.
Restoring a real backup removes the made-up records, their sync meta and the mark, so
neither a made-up record nor its delete reaches the server. A backup without the mark
is restored as before.

## 5. Engine contracts

All engines: `(input, config, now) => output`, no I/O.

### 5.1 Energy

```ts
// tdee-regression-v2; weight and intake of a day are Readings
estimateEnergyRegressionV2(days: TdeeDay[], cfg: { alpha: number; energyDensity: number }, today: string): {
  series: { date: string; trendWeightKg: number | null; weighIns: number; loggedIntakes: number;
            tdee: Estimate<number> | null;
            missing: ({ what: string; have: number; need: number }
                    | { what: string; ageDays: number; maxAgeDays: number })[] }[];  // every calendar day up to today
  current: Estimate<number> | null;
}
```

- `tdee-regression-v2` (D38): the TDEE and the trend weight of the app. TDEE over
  the 42 calendar days ending on the day: mean of the logged intakes − slope of a
  robust line (Huber) through the weigh-ins × `energyDensity`. `null` with what is
  missing below 10 weigh-ins, 10 logged intakes or 13 days between the first and
  the last weigh-in, and when the last weigh-in or the last logged intake is more
  than 14 days before the day. Confidence `moderate` from 32 weigh-ins and 32
  intakes, else `low`; no range yet. Trend weight: alpha per calendar day, no damping.
- `tdee-regression-v1`: the same with 28 days, `moderate` from 21 and 21, and no
  limit for the age of the last entry. Not used by the app any more; it stays with its tests (rule 5).
- `legacy-ewma-v0`: exact port of Trenda `processEWMA`, `calculateTargets`,
  `calculateMacros`. The app still uses the last two; `processEWMA` stays for the
  golden parity (rule 5).

### 5.2 Circadian

```ts
solarTimes(date, lat, lon, timeZone) -> { sunrise, sunset, civilDawn, civilDusk, solarNoon }
chronotype(mctq) -> Estimate<{ msfsc: string; socialJetlagH: number }>
dlmoWindow(days, profile) -> Estimate<{ start: string; end: string }>
alignment(day, dlmo) -> { item: string; status: 'ok'|'warn'|'bad'; evidence: EvidenceLevel; note: string }[]
```

DLMO is an estimate from sleep timing (and CBTmin if measured); it is always
shown as a window, with quality `estimated` and the basis stated.

### 5.3 Caffeine

`residualCaffeine(doses, halfLifeH, at) -> Estimate<number>`; half-life shown
as a range because individual variation is large. Doses come from food entries,
from supplement entries and from mate fillings, spread evenly over the session
when its length is logged, else at the start (D36); `caffeineDoses` lists them
from both logs. Other supplement ingredients are drawn next to the curve and
never enter it.

### 5.4 Experiments (1.1)

```ts
interface Experiment {
  id: string; hypothesis: string;
  intervention: string;               // "caffeine cutoff 13:00"
  baseline: { from: string; to: string };
  active: { from: string; to: string };
  outcomes: string[];                 // metric keys, chosen before the start
  otherChanges: string[];             // what else changed meanwhile, e.g. "more training"; shown with the result
  result?: { metric: string; baselineMean: number; activeMean: number; note: string }[];
}
```

## 6. Known issues in the legacy TDEE engine (measured on fixtures)

Measured by running the legacy `MathEngine` verbatim on synthetic data
(`tools/extract-legacy-golden.mjs`). `tdee-regression-v2` (D38) settles 1, 3 and 5
to 7 and eases 2, each without a range; "v1" below is what was planned before it. The largest
flaw was found later, on simulated people with a known TDEE: the damping of item 2
hits the low readings of a cut, so the TDEE reads too low (plan `2026-12-28-tdee-fix.md` §1).

1. **Imputation bias.** Missing intake is filled with the median of the
   previous 7 `effectiveCal` values, which may themselves be imputed. In the
   `missing_calorie_run` scenario (two 3100 kcal weekend days missing among
   2100 kcal weekdays) both weekend days were imputed as 2100, and the TDEE
   estimate was **190 kcal too low** at the worst point; the error decayed to
   21 kcal by the end of the series. v1: keep `source: 'imputed'`, impute only
   from logged days, widen the range by the number of imputed days in the
   window.
2. **Outlier threshold too wide for water swings.** The trend uses
   `alpha = 0.02` only when the swing exceeds 1.5 % of trend weight (~1.2 kg
   at 80 kg). In `water_spike`, a +1.6 kg spike on a low-noise day produced a
   1.04 kg swing, under the threshold, so the full `alpha = 0.1` applied and
   the TDEE estimate moved by ~180 kcal for several days. v1: robust update
   (e.g. clipped residual / Huber) and report the swing as noise in the range
   instead of in the point estimate.
3. **TDEE from a 7-day trend difference** is sensitive to short-term water
   changes; v1 should use a regression over a longer window (e.g. 14–21 days)
   and derive the range from residual variance.
4. **7700 kcal/kg** stays as a configurable approximation labelled `assumed`.
5. Date gaps: `i >= 7` indexes records, not days. With missing weigh-ins,
   "7 entries back" spans more than 7 calendar days while still dividing by
   7. v1 must use calendar days.
6. **Missing intake on the first record becomes 0**, not `baselineCals`:
   imputation only runs for `i > 0`, so the calorie trend starts at 0 and
   needs weeks to recover. Found in the recovered source (§10.2); not in the
   golden scenarios. v1: never start a trend from a missing value.
7. **0 kcal is treated as missing** (`!cal`), so a genuine zero-intake day
   cannot be logged. v1: missing is `null` only (rule 3).

## 7. Milestones

Each milestone ends with typecheck + tests + lint green and a short demo note
in `docs/plans/`. The order is in `docs/roadmap.md`.

| # | Milestone | Done when |
| --- | --- | --- |
| M0 | Scaffold | Vite/React/TS strict, Vitest, ESLint, PWA manifest, CI script; `AGENTS.md` in place |
| M1 | Energy engine parity | `legacy-ewma-v0` in `src/engines/energy/` passes all golden fixtures within 1e-6 |
| M2 | Storage + import | Dexie schema v1, Zod models, Trenda CSV import, JSON export/import round-trip test |
| M3 | Daily log + Energy UI | Usable daily form (≤ 30 s), weight/trend/TDEE charts with data-quality markers |
| M3b | Strength engine | Exercise/session/set Zod models and Dexie tables, 1RM and weekly-volume engine with unit tests |
| M3c | Workout logger | Library, routines, session logger UI usable in the gym (≤ 3 taps per set, offline), previous-session prefill, rest timer; optional Hevy CSV import |
| M3s | Self-hosted sync | Schema v4 sync tables and change capture; PocketBase server from `server/`; pull/push with conflicts; two-device convergence tests; Sync section on the Data screen; off-Pi backup and a written restore drill (D28) |
| M3d | Food log | Food, recipe and food-log Zod models and Dexie tables (synced, D28); fast food entry (search, recent, quick-add); daily totals vs. targets; logged totals feed `intakeKcal` (`food-intake-v1`, now `food-intake-v3`); USDA starter set, NutriDatabáze local import, Open Food Facts lookup and barcode scanning (D31, D32) |
| M3g | Log refit (D33), in two parts | Part 1: training day derived from Train, dated goals, body measurements, generic drinks and alcohol in grams, supplement log, Trenda import removed; schema v12 to v14 with migration tests. Part 2, only if the Shortcuts spike passes: inbox on the owner's server for sleep and quick logs from the watch |
| Design | The look of the app (D37), in seven steps next to the milestones | Step 1, the shell, after M3g commit 6a with its own plan; the other steps with the milestone that brings their data (`docs/roadmap/design.md`) |
| M3e | Logger additions (D29), in two parts | Timed sets with a Dexie migration test, body weight as load, plate calculator, warm-up generator, body map; engines unit-tested |
| M3f | Climbing (D30), in two parts: the logbook right after M3e part 1, the rest after M3e part 2 | Climbing literature pass, climbing session and logbook models with Dexie migration, logbook UI and progress views |
| M3p | Notifications (D35; after M3g, its own plan first) | Web Push from the owner's server to the Home Screen app: sync and backup failures and measurement reminders, each off by default; morning summary and caffeine later |
| – | Recipes (D24, part 1 of 1.2; after the food storage step, its own plan first) | Recipe steps, import from pasted text and from a link through the owner's server, every uncertain ingredient confirmed by hand, cook mode |
| M4 | Circadian engine | Solar times verified against a reference table for Prague in Jan/Jun; MSFsc test cases; DLMO window; caffeine model |
| M5 | Timeline + Today view | 24h timeline, top-3 actions with evidence level |
| M6 | Energy v1 | The next version after `tdee-regression-v2` (D38), with a tested range, held estimates and a weekly check-in; compared on own data |
| M7 | Live use | 3–4 weeks of own data before starting 1.1 |

## 8. Open questions

- DLMO offset constant and its uncertainty (D21): short literature pass before M4.
- *Closed 2026-12-19:* sync from the Pages origin (D28): the spike passed on iOS and iPadOS (WebKit) and Firefox on Linux, so the app stays on GitHub Pages and calls the Pi cross origin (plan §12); desktop Chrome is untested. The other M3s questions were answered the same day (plan §10).
- *Closed 2026-12-19:* food database (D25): a mix, see D32.
- *Closed 2026-12-19:* barcode scanning (D25, D31): iOS Safari has no usable `BarcodeDetector` (checked 2026-12-17); `zxing-wasm`, self-hosted for offline use, approved (D32).

## 9. Trenda feature carry-over

| Trenda feature | Disposition |
| --- | --- |
| EWMA trend (alpha 0.1), TDEE from 7-day trend delta, 7700 kcal/kg | Ported exactly as `legacy-ewma-v0`; replaced by `tdee-regression-v2` (D38), alpha and 7700 kept |
| Outlier damping (1.5 % swing, alpha 0.02) | Ported in v0; replaced by a robust line without damping (D38) |
| calFloor 1500, base/min fat floors, bulk fat floors | Port in v0 as configurable constants; fat floor stays as a nutritional constraint (D13) |
| Weekend calorie shift | Removed (D19) |
| Training toggle per log, T/R split in weekly table | Keep; superseded by structured sessions where present |
| Goal modes incl. auto-bulking | Kept as the goal offset (above 0 is a bulk); dated from M3g on (D33) |
| Advanced Settings (live sliders), custom-config badge, config merge with defaults | Keep as settings screen; version the config schema |
| Adherence (logged days x/7), balance column | Keep; compute from calendar days (§6.5) |
| Coach modal (fibre, hydration targets) | Keep as nutrition targets with ranges and evidence level |
| Trenda CSV `Date,Weight,Calories,Waist,Training` (Training Yes/No) | Import adapter (M2), removed in M3g (D33); the CSV export keeps the columns |
| localStorage | Replaced by Dexie (D3) |

## 10. Reconciliation log (source conflicts and how they were handled)

1. **Storage:** Trenda review assumed localStorage; D3 supersedes it with Dexie.
2. **Fixture provenance:** `fixtures/legacy-tdee-golden.json` was generated verbatim from the owner's latest Trenda build, which contains a `MathEngine` object (`processEWMA`, `calculateTargets`, `calculateMacros`) and `baselineCals: 2500`. The six Trenda versions reviewed in the review chat predate that refactor (no `MathEngine`; baseline 2700, then 2000), so they cannot regenerate it. The generating build was recovered as `reference/trenda/Trenda_final.html` (2026-12-06); rerunning `tools/extract-legacy-golden.mjs` on it reproduces the fixture byte for byte except `generatedAt`. **The fixture remains the parity contract**; do not hand-edit it. Tests also run the recovered `MathEngine` directly for paths the fixture does not exercise.
3. **Bulk fat floors:** Trenda went 1.3/1.1 → 1.2/1.0 after external review; the final values are 1.2 and 1.0.
4. **0.8 g/kg fat:** the Trenda review called it more defensible than 0.6; D13 and AGENTS rule 7 only remove the testosterone claim. The constant remains as a labelled minimum-fat constraint.
5. **Scope:** spec draft 1 had no strength or nutrition modules and listed gram-level macros out of scope; the owner now wants lifting tracking/planning and nutrition. Resolved by D14, D15 (proposed).
7. **Food logging:** D10 kept daily logging under 30 s by excluding gram-level macros. On 2026-12-13 the owner asked for MacroFactor-style food logging in 1.0; D25 supersedes D10 and the logging limits of D15, and keeps the 30 s core log by making food logging its own flow.
6. **Caffeine/biohacking chat:** used only for D17 and the self-reported habits. Not adopted: supplement stacks, mushroom/adaptogen claims, "double the antioxidant capacity" and similar comparisons, the Pasteur Institute quote, and the DIY-stack advice, because they carry no citations and conflict with AGENTS rules 6 and 7. The "up to 10 hours" caffeine duration in that chat is a ceiling, not a half-life; the model default stays 5 h with a range.

## 11. Data location and hosting (D22)

- **GitHub Pages hosts static files only** (HTML, JS, CSS, manifest, service worker). It never receives what you type into the app.
- **Data stays in IndexedDB** in the browser profile of each device. It is scoped to the site's origin, so it is not visible to GitHub, to other sites, or to Claude Code.
- **Sync between devices (D28).** Each device keeps a full database; the owner's sync server (PocketBase on the home Pi, reachable only over Tailscale) relays changes and keeps a copy. Without the server, devices still work alone; JSON export/import (D4) moves data too. On iOS, add the app to the home screen and call `navigator.storage.persist()`; keep regular JSON backups.
- **Pages sites are publicly reachable**, even when the repo is private on most plans. Do not rely on obscurity: the app must contain no personal data (no real baseline values, location or birth year in code or fixtures). Personal values live only in the database.
- **Never commit** exports, backups, CSVs or fixtures generated from real logs. Add `*.csv`, `backup*.json` and `data/` to `.gitignore` (golden fixtures use synthetic data only).
- Claude Code works on the repo (code); it does not see the app's database unless you paste or upload an export yourself.

## 12. Algorithm changelog

| Version | Date | Change |
| --- | --- | --- |
| legacy-ewma-v0 | 2026-12-06 | Port of Trenda MathEngine, unchanged behaviour. `Estimate` wrapper adds metadata only: TDEE confidence `low` below 28 records, `moderate` from 28 (error plateau on golden scenarios), no range. |
| nutrition-targets-v1 | 2026-12-06 | New. Protein 1.6–2.0 g/kg (D13) via the legacy macro split at both ends (moderate); fat floor (low); carbs as remainder (low); fibre 14 g/1000 kcal (Trenda; moderate); water 35–45 ml/kg (Trenda; low). Values are the lower end, ranges shown. |
| legacy-ewma-v0 | 2026-12-13 | No formula change. Additions computed from v0 outputs: weekly summary (calendar weeks Mon–Sun; logged days over calendar days elapsed; average TDEE and balance carry the lowest TDEE confidence of the week) and goal-preset labels, approx. kg/week = offset × 7 / `energyDensity` (Trenda's rule, returned as an `assumed`, low-confidence `Estimate`). |
| e1rm-v1 | 2026-12-13 | New. Estimated 1RM from working sets of external-load exercises: Epley at reps to failure (reps + RIR; RPE → RIR as 10 − RPE from RPE 6.5 up). Range: Epley and Brzycki at ±1 rep to failure (halperin-2022), never below the reps done. Moderate up to 10 reps to failure and 4 RIR (reynolds-2006, halperin-2022), low up to 15, none beyond. RIR not logged (or RPE ≤ 6): low-confidence lower bound, range up to 3 reps more. Evidence: `docs/evidence/strength.md`. |
| e1rm-v2 | 2026-12-20 | Confidence by exercise (review-fixes plan §3, Q1). The engine takes `validation: 'validated' \| 'extended'`; the class comes from `E1RM_VALIDATED_EXERCISE_IDS` (config, passed as an argument): `seed-barbell-bench-press` and `seed-leg-press` only (reynolds-2006). Every other exercise, incline and dumbbell bench and the owner's own exercises included, is `extended`: confidence at most `low`, and the basis says the lift is an extension. Validated lifts keep the `e1rm-v1` rules. Values, ranges and the set ranking within one exercise are unchanged; nothing stored changes (estimates are computed when shown). Evidence: `docs/evidence/strength.md`. |
| nutrition-targets-v2 | 2026-12-20 | Same values as v1; `confidence` changes meaning (review-fixes plan §4, Q2). `evidence` now holds the rule's level (protein moderate, fat floor low, carbs low, fibre moderate, water low; `docs/evidence/feature-summary.md`). `confidence` is that of the input each target uses: carbs and fibre take the TDEE estimate's; protein, fat floor and water take the trend weight's, `moderate` with a weigh-in today or in the 6 days before (`recentWeighInDays: 7`, a convention stated in the basis), otherwise `low`. When the kcal target cuts protein or fat, they take the lower of the two. New inputs: `tdeeConfidence`, `lastWeighInDate`, `today`. |
| e1rm-v3 | 2026-12-20 | Same values and ranges as v2. The validation class moves from `confidence` to the new `evidence` field (review-fixes plan §4): `moderate` for validated lifts, `low` for extended ones. `confidence` reflects the set only (reps to failure and RIR, the `e1rm-v1` rules), so an extended lift can now show moderate confidence with low evidence. The e1RM chart still draws points hollow when either is low. |
| e1rm-v4 | 2026-12-20 | Evidence change only; values, ranges and confidence as in v3 (review-fixes plan §9 F3). `evidence` is `low` when reps to failure exceed 10 (`E1RM_MODERATE_MAX_RTF`), whatever the lift (reynolds-2006: no more than 10 reps in linear equations); up to 10 it follows the lift class as in v3. So a bench press set at 12 reps to failure now shows evidence `low`. Sets up to 15 reps to failure (`E1RM_MAX_RTF`) are still estimated; the basis says that 11–15 are estimated with `low` evidence. Nothing stored changes (estimates are computed when shown). |
| e1rm-v5 | 2026-12-21 | Basis text only; values, ranges, evidence and confidence as in v4 (review-fixes plan §9 F5, Kuba's decision). For the exercises in `E1RM_DEADLIFT_EXERCISE_IDS` (config, passed as an argument like `E1RM_VALIDATED_EXERCISE_IDS`): `seed-conventional-deadlift` only, the lift lesuer-1997 tested, not the Romanian deadlift or other variants), the extended basis adds one sentence: "Equations tend to underestimate deadlift 1RM (lesuer-1997)." Back squat stays `extended`; `E1RM_VALIDATED_EXERCISE_IDS` is unchanged. Nothing stored changes (estimates are computed when shown). |
| e1rm-v6 | 2026-12-21 | Basis text only; values, ranges, evidence and confidence as in v5 (review-fixes plan §9 F10, Kuba's decision). The basis says "Epley (convention) for the value": Epley as the point value is a convention (epley-1985 unverified, brzycki-1993 not read; `docs/evidence/strength.md`). Nothing stored changes (estimates are computed when shown). The RIR ≤ 4 trust limit, the 4-RIR hard-set threshold and counting drop sets like working sets are marked as conventions in code comments and the strength register; `strength-volume-v1` is unchanged. |
| e1rm-v7 | 2026-12-26 | Leg press only, evidence and basis text; values, ranges and confidence as in v6, and every other lift unchanged (decision 53, Kuba's decision). For the exercises in `E1RM_LEG_PRESS_EXERCISE_IDS` (`seed-leg-press`; new validation class `validatedLegPress`), `evidence` is `moderate` only up to 5 reps to failure (`E1RM_LEG_PRESS_MODERATE_MAX_RTF`) and `low` above. reynolds-2006 tested Epley and Brzycki at 5 reps only; by its averages at 10 reps they fit the bench press but run 6–7 % low on the leg press (our calculation, `docs/evidence/strength.md`). Above 5 the basis adds one sentence that says so. The e1RM chart draws these points hollow. Nothing stored changes (estimates are computed when shown). |
| legacy-ewma-v0 | 2026-12-20 | No value change (rule 5). Every `Estimate` gains `evidence` (review-fixes plan §4): TDEE, weekly average TDEE and balance `moderate` (adaptive estimate from the weight trend; `feature-summary.md`); goal-preset kg/week `low` (7700 kcal/kg as a linear forecast; nutrition.md, hall-2011). |
| legacy-ewma-v0 | 2026-12-20 | Metadata only, no value change (rule 5; golden parity untouched). TDEE evidence `moderate` → `low`, and with it the weekly average TDEE and balance (review-fixes plan §9 F2, Kuba's decision). No study validates TDEE from self-logged intake plus the trend-weight change; the sources support the energy-balance identity and show that logged intake and the 7700 kcal/kg constant add error (`nutrition.md`, "Adaptive TDEE estimate"). |
| legacy-ewma-v0 | 2026-12-20 | Display and metadata only, no value change (rule 5; golden parity untouched). Goal presets are labelled in kcal/day ("Lose: −550 kcal/day"); the kg/week figure (offset × 7 / `energyDensity`, unchanged) is no longer a label but a secondary note under the chosen goal, with its basis and evidence `low` (quality `assumed`, confidence `low`). The basis now says that 7700 kcal/kg is an approximation and that the figure is a rough short-term one, not a forecast (review-fixes plan §9 F1, Kuba's decision; `nutrition.md` "Weight forecasts"). |
| legacy-ewma-v0 | 2026-12-21 | Metadata only, no value change (rule 5; golden parity untouched). The daily kcal target becomes an `Estimate<number>`, built in the adapter (`src/adapters/energy-view.ts`); the legacy `calculateTargets` port is unchanged (review-fixes plan §9 F4, Kuba's decision). Value = `targetKcal` as before; quality `estimated`; no range (the TDEE has none). Evidence and confidence are the TDEE's. When the calorie floor applies, evidence is `unknown` (the floor is an app convention, said in the basis) and confidence stays the TDEE's. The basis names the TDEE and the goal offset. The structured floor warning is kept. |
| nutrition-targets-v3 | 2026-12-21 | Basis text only; values, ranges, evidence and confidence as in v2 (review-fixes plan §9 F6, Kuba's decision). The fat basis separates the 0.8 g/kg minimum (a nutritional constraint, rule 7) from the day-type value, a Trenda default (convention): "0.8 g/kg minimum (nutritional constraint); X g/kg on this day type is a Trenda default (convention)", X the value used. Settings labels drop "minimum" for the four day-type fat values and show a note, nothing clamped, below 0.8 g/kg. Nothing stored changes (targets are computed when shown). |
| nutrition-targets-v4 | 2026-12-21 | Basis text only; values, ranges, evidence and confidence as in v3 (review-fixes plan §9 F7, owner decision of 2026-12-16). The protein basis says "1.6 g/kg is where the average benefit levelled off, imprecisely; the range allows for individual variation"; the Settings protein note says the same. The evidence of the range stays `moderate`. Nothing stored changes (targets are computed when shown). |
| nutrition-targets-v5 | 2026-12-21 | Carbs evidence `low` → `unknown` and basis "remainder of the kcal target (convention)" (review-fixes plan §9 F8, Kuba's decision). Carbs are the arithmetic remainder of the kcal target (D13), not a studied rule, and the EFSA carbohydrate range is not used; by `docs/evidence/README.md` a convention is `unknown`. Values, ranges and confidence as in v4. Nothing stored changes (targets are computed when shown). |
| nutrition-targets-v6 | 2026-12-21 | Basis text only; values, ranges, evidence and confidence as in v5 (review-fixes plan §9 F14, Kuba's decision). The fibre basis names EFSA's 25 g/day adequate intake as a reference next to the 14 g per 1000 kcal rule; the water basis names EFSA's total-water references (2.5 L/day men, 2.0 L/day women) and says they count water in food, so they do not compare one-to-one with drinks. Both values are shown; no sex setting is read. Nothing stored changes (targets are computed when shown). |
| legacy-ewma-v0 | 2026-12-21 | Copy and docs only, no version bump, no value change (rule 5; golden parity untouched; review-fixes plan §9 F9, Kuba's decision). The legacy constants (`calFloor` 1500, `baselineCals` 2500, `alpha` 0.1, the 1.5 % outlier threshold with alpha 0.02, the 7-record lookback) are labelled Trenda or app conventions in `nutrition.md` (Conventions) and `feature-summary.md`; the 28-record rule for moderate TDEE confidence is named an internal check on synthetic data. The floor warning in the targets card and the Settings field say "app floor (convention)" instead of "minimum". |
| food-intake-v1 | 2026-12-21 | New. Chooses the intake of a day for the energy engine from the food log and the day log (M3d plan §4, Q3 and Q11; `src/engines/nutrition/foodIntake.ts`, applied in `src/adapters/energy-view.ts`). In this order: a day marked incomplete is missing, even with a manual value; a day without food entries keeps the manual value; the current day with food entries is missing until it is over or marked complete; otherwise the food total counts and wins over a manual value. An unmarked past day counts as complete. The result is a `Reading` (source `food-log`, `manual` as stored, or `missing`), with the quality of the weakest entry capped at `estimated`; it adds no evidence or confidence. All rules are conventions (`docs/evidence/nutrition.md`). `legacy-ewma-v0` is unchanged (rule 5; golden parity untouched) and fills a missing intake as before. Days without food entries that are not marked incomplete give the same results as before. |
| training-day-v1 | 2026-12-26 | New. Decides whether a day was a training day (M3g plan §3 and Q1; `src/engines/training/trainingDay.ts`, applied in `src/adapters/energy-view.ts`). The first rule that fits: a logged workout makes it a training day, also over a mark (`measured`, source `workout-log`); then the manual mark, the stored `isTrainingDay` (`measured`, `manual`); the current day is not known yet (`missing`), and its targets use the rest-day fat value as before; a past day from the first logged workout on is a rest day (`assumed`, `default`); an earlier day is not known. The result is a `Reading<boolean>`; it adds no evidence or confidence. All rules are conventions (`docs/evidence/strength.md`). **What changes in shown numbers:** the fat and carbohydrate targets of days whose type changes, and the training and rest averages of **past weeks**: more days count, and a day marked as rest with a workout is now a training day. The CSV export uses the same type. The formulas of `nutrition-targets-v6` are unchanged. The TDEE does not use the training day, so `legacy-ewma-v0` is untouched (rule 5; golden parity unchanged). Nothing stored changes. The Log form no longer suggests the mark of the same weekday a week earlier; marks saved that way before stay, because they look like any other mark. |
| nutrition-targets-v6 | 2026-12-26 | Input only, no version bump: no formula or constant changes (M3g plan §4.5, roadmap decision 46). The goal offset and the protein range now have a start date: the kcal target, the protein target and whether the day is a bulk (its fat value) use the goal of the day the targets are for, the latest change on or before it, otherwise the goal in the energy settings (`goalOn`, `src/engines/energy/goalHistory.ts`, applied in `src/adapters/energy-view.ts`). **What changes in shown numbers:** targets shown for past days no longer follow a new goal. Until the goal is changed for the first time, nothing changes. An earlier start date gives the days since then, up to the next change, the new goal. The other settings (app floor, fat values, trend constants) still count for every day. The TDEE and the weekly table do not use the goal, so `legacy-ewma-v0` is untouched (rule 5; golden parity unchanged). |
| nutrition-targets-v7 | 2026-12-26 | Basis text only; values, ranges, evidence and confidence as in v6 (roadmap decision 14). On a day whose goal is a cut (goal offset below 0), the protein basis adds "In a cut, aim for the upper part of the range (evidence: low)." The level in the sentence is that of this advice (`docs/evidence/nutrition.md`, "Protein in cut mode"); the evidence of the range stays `moderate`. New input `isCutting`, from the goal of the day the targets are for (`goalOn`), so a past day keeps the text of its own goal. The protein note in Settings adds the same sentence while the goal chosen in the form is a cut. Nothing stored changes (targets are computed when shown). |
| goal-rate-v1 | 2026-12-26 | New. The weekly change of a goal as % of the trend weight: offset × 7 / `energyDensity` / trend weight (`src/engines/energy/goal.ts`), an `assumed` `Estimate` with evidence and confidence `low`, like the kg/week figure it is made from. Settings lists only goals up to 1 % loss or 0.5 % gain per week, the top of the ranges in `docs/evidence/nutrition.md` (*Goal-rate presets*, `low`), and shows the % in the list and in the note under it (Kuba, 2026-12-26, roadmap decision 16; the kg/week figure stays out of the list). +550 kcal is a new choice, listed from 100 kg up. The goal a day already has stays in the list and is marked when it is faster. Without a weigh-in the list is not limited, and says so. No target changes. |
| tdee-regression-v1 | 2026-12-28 | New, and used by the app from this day on instead of `legacy-ewma-v0` (D38; `docs/plans/2026-12-28-tdee-fix.md`; `src/engines/energy/tdee-regression-v1/`, applied in `src/adapters/energy-view.ts`). TDEE = mean logged intake − robust slope of the weigh-ins × `energyDensity`, over 28 calendar days; rules in §5.1, constants in `docs/evidence/nutrition.md` (*Conventions: TDEE estimate*). Evidence stays `low`; confidence `moderate` from 21 weigh-ins and 21 logged intakes; no range. **What changes in shown numbers, also in the past:** the TDEE, the trend weight, the weekly TDEE and balance, and every target that follows from them, because they are computed when shown. No logged value changes. A day with food but without a weigh-in now counts, a missing intake is left out instead of filled in, 0 kcal is a value, and every calendar day has a TDEE, so the weekly average covers days without an entry too. The first TDEE comes after about two weeks instead of 8 weigh-ins, and there is none again after a long gap; without one there are no targets. The kcal target keeps the formula of the legacy `calculateTargets` and carries the version of its TDEE, as do the weekly figures. The settings `outlierThreshold` and `baselineCals` are read no more and do not count as custom. `legacy-ewma-v0` is untouched (rule 5; golden parity unchanged); the kg/week figure of a goal keeps that version. |
| tdee-regression-v2 | 2026-12-28 | New, and used by the app from this day on instead of `tdee-regression-v1` (D38; `docs/plans/2026-12-28-tdee-fix.md` §10, Q7, Q11 and Q12; `src/engines/energy/tdee-regression-v2/`, applied in `src/adapters/energy-view.ts`). The formula is the same; three things differ: the window is 42 calendar days instead of 28; confidence is `moderate` from 32 weigh-ins and 32 logged intakes instead of 21 and 21; and there is no TDEE, and so no target, when the last weigh-in or the last logged intake is more than 14 days before the day (exactly 14 days still counts). Evidence stays `low`; still no range. The other limits and the trend weight are unchanged. **What changes in shown numbers, also in the past:** the TDEE, the weekly TDEE and balance, and every target that follows from them, because they are computed when shown. In the first 28 days after the first entry the values stay as they were, unless the last food is too old. No logged value and no trend weight changes. A TDEE can now rest on entries spread more thinly (10 in 42 days). In a gap after full logging it stops after 14 days without a weigh-in, as in v1, and now also after 14 days without food, where v1 went on for 18. Confidence can fall from `moderate` to `low` until 32 of each are logged. *Data quality* on Body counts the same 42 days. `tdee-regression-v1` stays in the code with its tests, and `legacy-ewma-v0` is untouched (rule 5; golden parity unchanged). |
| food-intake-v2 | 2026-12-29 | One rule more than `food-intake-v1` (Kuba's decision, M3g plan §11, commit 9; `src/engines/nutrition/foodIntake.ts`). Since `tdee-regression-v1` takes 0 kcal as a value, a past day with nothing but a black coffee on it counted as a whole day without food. Now a day whose entries all have 0 kcal counts like a day without food entries until it is marked complete: its intake is missing, or the manual value where there is one. Marked complete, it counts as 0 kcal. With one entry that has any energy it is a day like any other, and the other rules are unchanged. It adds no evidence or confidence; the rules are conventions (`docs/evidence/nutrition.md`). **What changes in shown numbers, also in the past:** only what rests on such a day: the TDEE, the weekly TDEE, intake and balance, the targets that follow from them, and the calories in the CSV, because they are computed when shown or exported. No logged value changes. |
| food-intake-v3 | 2026-12-29 | Rule 6 of `food-intake-v2` is wider (Kuba's decision, M3g plan §11, commit 10; `src/engines/nutrition/foodIntake.ts`): a day whose entries add up to less than 500 kcal counts like a day without food entries until it is marked complete. Until then its intake is missing, or the manual value where there is one; marked complete, it counts with what was logged. Before, only a day with exactly 0 kcal waited, so a past day with only a coffee with milk or only a breakfast on it counted as a whole day. The whole kcal that the screens show are compared, so 499.6 is shown as 500 and counts. The 500 is an app convention, a sign that a day was not logged to the end, not advice on how much to eat. The other rules are unchanged, and no evidence or confidence is added (`docs/evidence/nutrition.md`, *Conventions: food log*). **What changes in shown numbers, also in the past:** only what rests on a day under 500 kcal that is not marked complete: the TDEE, the weekly TDEE, intake and balance, the targets that follow from them, and the calories in the CSV. No logged value changes. |
| macro-energy-v1 | 2026-12-30 | New. Divides the logged kcal of a day for the week strip on Food (decision 58, `docs/plans/2026-12-30-design-step-2.md` §5; `src/engines/nutrition/macroEnergy.ts`): 4 kcal per g of protein and carbohydrate, 9 of fat, 2 of fibre (Reg. (EU) 1169/2011 Annex XIV). Worked out for each entry and then added up. Macros that explain less than the kcal leave a rest; macros that explain more are made smaller together until they fit. A macro that is not known counts as nothing, so its energy is in the rest. Known alcohol is named as a part of the rest, with 7 kcal per g. Where the kcal of the day log count (`food-intake-v3`), they are the kcal of the day, and what the logged food does not explain is rest. Level `unknown` (convention); quality of the weakest value, at best `estimated`. **What changes in shown numbers:** none; the logged kcal, the targets and the TDEE do not use it. |
| strength-volume-v1 | 2026-12-13 | New. Weekly hard sets per muscle group, calendar weeks Mon–Sun: direct sets 1, indirect 0.5 (pelland-2026); warm-ups excluded; hard = RIR ≤ 4 (convention, adjustable); sets without usable effort counted apart. Counts, not estimates. |
| stall-v1 | 2026-12-13 | New. Per exercise: progressing if a record (e1RM, load at a rep count, reps at a load) was beaten in the last 4 weeks; flat with ≥ 3 sessions and none; otherwise not enough data. Heuristic, evidence low. |
