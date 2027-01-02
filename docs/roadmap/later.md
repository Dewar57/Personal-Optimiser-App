# Later, deferred, not planned

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

## Wanted, without a fixed place

| Order | What | Detail | Size |
| --- | --- | --- | --- |
| Spike | Local model (D35) | Food text to entries on Kuba's desktop, after M3d | S |
| — | Body measurements and goals | Tape measurements per site go into M3g (D33); goals with a direction and a start value and time to goal as a date range: placement open **[decision]** | M |
| — | Occasional measurements | Lab values (with time of day, fasted or not, lab, unit and its own range; HbA1c in mmol/mol: `b-38`), blood pressure, VO2max test (D35); own small commit group after M3h | M |
| — | Analysis export | One table per day with a data dictionary (D35); any time | S |
| — | Native iPhone and watch app | Deferred 2026-12-21: no paid Apple account, and a rebuild every 7 days is not workable; route kept in the gap-ideas plan §N | L–XL |

## New ideas from Kuba (2026-12-27)

Wanted, without a fixed place and not planned yet. Pictures, homes in the app and first sources: `plans/2026-12-27-ui-audit.md` §8. Evidence for
all of them is `unknown` until the studies are read and in the register. "Influence" always means Kuba's own days with and without, with
the number of days, and never a proof. Most of them share two storage parts, *Sessions* and *Measurements* (§6 there).

- `x-3` **Sauna sessions:** kind, start, minutes per round, rounds, °C, cold water after. Influence on the next night, sleeping pulse, water, and a mark on
  the weight of the next morning. Safety text: not with alcohol, not when ill
- `x-4` **Cold water (otužování):** shower, plunge or river, °C, minutes, hours since lifting. A note when it follows lifting: it may blunt strength and
  muscle gains (`evidence/injury-recovery.md`, `moderate`). Safety text: never alone in open water, no forced breathing before or in it
- `x-5` **Sickness:** an episode with start, end, symptoms and how bad, instead of only the mark *Sick*. "Prevention" as far as it is honest: a note when two or
  more own values leave their usual range (`a-1`), and what is known about sleep and colds. Never a forecast. Goes with the easier session of `b-65`
- `x-6` **Supplements and their influence:** what is known per supplement, with level and source, and Kuba's own weeks with and without as an experiment
  (1.1 item 3). Builds on the log of M3g (11, 11a). Still no advice to take anything. *Decided 2027-01-02* (decision 61): a **full library**, also for supplements he does not take; D16 and rule 7 of AGENTS.md get their wording in its plan.
  What to measure is chosen before the start, and what else changed is written down (spec §5.4). Start of the texts: the table in `research/macrofactor.md`, *Third review* (claims, doses, studies to check; nothing graded yet).
  One row per effect, with who was studied; apart from each other: what people notice, side effects, only a blood value, only a mechanism. The active part counts, not the weight of the capsule. Two reviews may disagree. No page without a graded study; order of the reading in `research/websites-2027-01.md`
- `x-7` **Swimming logger:** pool length, laps, stroke, sets, pace per 100 m, effort; from the watch where possible. Extends the activity sessions of M3f (item 5b, `f-9`) and
  the workout import of M3h
- `x-8` **Body check through mobility:** a few fixed tests with a retest date (knee to wall `b-34`, overhead reach, sit and reach, hip rotation), left and right.
  Shows change and difference between sides. **Not a diagnosis** and no injury forecast; pain or loss of movement goes to a physiotherapist.
  Each test keeps every attempt, and whether it was before or after training
- `x-9` **Grip strength test:** best of three, both sides, same position. Needs a dynamometer **[decision 63]**. Says whether a change is larger than the error of
  the test. Useful next to climbing
- `x-10` **Flexibility drills:** own list with seconds and sides, ticked off, on training or rest days. One list format with the warm-up list (`e-7`, `e-33`)
- `x-11` **Balance:** one-leg stand with eyes open and closed as a test, a few drills as a list. No text about life expectancy
- `x-12` **Weather and temperature:** temperature and humidity per day next to water, steps and training. Joins 1.1 items 4 and 7 and `a-4`. Until now weather was to be
  typed, without a service; a free service through the Pi with a rounded place is proposed **[decision 62]**
- `x-13` **Red light (MITO LIGHT lamp):** start, minutes, distance, part of the body, red or near-infrared. Influence on the next night. A dose only if the
  output of the model is known, and then marked `assumed`, because it is the maker's figure **[decision 63]**. Eye protection as in the manual
- `x-14` **Lab reports and blood tests:** one report with date, time, fasted or not, lab, and many values with unit and the lab's own range. History per value, and
  whether a change is larger than normal variation. No interpretation; own notes "to ask the doctor". Import from a PDF later, on Kuba's own devices only. Extends
  *Occasional measurements* above (`b-38`). Also kept: results that are not a plain number ("negative", "<0.5"), the unit as printed, and the lab's own flag. **No real report goes into this public repo, also not as test data**
- `x-26` *(proposed 2027-01-02)* With `x-14`: a lab report lists the supplements logged in the two weeks before the blood was taken, with dose, as a fact to tell the doctor. Some change lab values without changing health (creatine and creatinine, biotin). No interpretation; studies first. S

From the audit itself: `x-15` **evidence in one place**, one entry per rule that engines and screens read, so that a new review changes one entry (§6 there).
**Done 2026-12-28** (decision 64, PR #120; `src/evidence/rules.ts`, plan `plans/2026-12-28-evidence-in-one-place.md`). Nothing new on the screen; sources and dates can come with design step 3.

- `x-18` **Fat target, evidence per kind of day** (Kuba, 28.12.2026): the target says `low` every day, but the register gives `low` only to the 0.8 g/kg minimum. On days that use
  more (1.0 or 1.2 g/kg, Trenda defaults) it becomes `unknown`. A PR of its own with a new `nutrition-targets` version and changelog entry. S

From Kuba's questions the same day (`plans/2026-12-27-enough.md`), proposed:

- `x-16` **Against guidelines:** one page over all areas, the last 28 days next to a guideline (fish, fibre, vegetables, moving, steps, sleep), what is below first,
  no score. Says so where no guideline exists, as for sauna. Needs its reading pass, `d-32` and `x-15` **[decision 66]**
- `x-17` **Small steps:** every frequent step in food, training, body and recovery looked at by itself, with taps now and a goal (§5 there), one per session. *Proposed 2026-12-31 (MF):* first the four usual tasks: search, several foods, scan, quick add

From Kuba, 2026-12-28, after the TDEE fix, as a PR of its own:

- `x-19` **Demo year:** a made-up year of weight, food, workouts, tape measurements and supplements as a JSON backup, made from a seed by a script in `tools/`, to try charts, weekly tables and speed.
  Only for an empty test browser: a restore replaces everything. The TDEE tests keep their 600 simulated people; one person is too few to score a method. S
  **Answers (Kuba, 2026-12-30):** the file is marked as made-up, and the app refuses to restore it on a device where sync is set up, and says why; Kuba opens it in a separate browser profile on the notebook.
  The year is realistic, with gaps: a cut, maintenance and a bulk, a holiday, illness, missed days and incomplete food days. Only the script goes into the repo, never the file; the same seed and end date give the
  same file, which Claude sends to Kuba in the chat. **Done 2026-12-30 (PR #150):** `node tools/make-demo-year.ts [seed] [end date] [folder]`. Sync cannot be set up later either while the made-up data is there (spec §4)

Found with the demo year (`x-19`), 2026-12-30; when they are built was decided by Kuba the same day:

- `x-23` **Weight chart over a long time**, with design step 3: at 6 months and *All* the dots of the weigh-ins cover the trend line almost completely. For example smaller and paler dots without a white edge, and the line on top. The
  same choice also takes longest: about 0.9 s for *All* on a processor slowed down four times, against about 0.02 s for the intake chart. S
- `x-24` **Train → History after a year**, with M3e part 1: all 172 workouts stand in one list, about 26 iPhone screens long. For example by month, with the older months closed. It still opens fast. S

Found while building the week strip on Food, 2026-12-30; no place yet:

- `x-25` **Food and Today open slower than planned** with a year of data: about 0.25 to 0.4 s with the processor slowed down four times (about 0.06 s at full speed), against the 0.1 s of the design. Both work out the TDEE of every day of the year to show
  the targets of one day; `kcalTargetOn` in `src/adapters/energy-view.ts` shows how one day can do with 42 days. Measure on the iPhone first. S

From Kuba, 2026-12-30, while M3g commit 11a was in review:

- `x-20` **Blood pressure** (Kuba has a monitor). With the *occasional measurements* above, after M3h. Not single readings but **blocks**: 3 to 7 days, two readings each morning and evening, the first
  day left out (ESH position paper 2021, [PMC9904446](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9904446/); only a summary was read, so read it in full and put it into the register first). The app shows which readings of the block are missing, and the average. No diagnosis.
  How often a block is due is a convention: "every few months" was only a suggestion. Until then the values go into Apple Health
- `x-21` **Medication as needed:** name, dose, time and an optional reason. The forms and the card of the supplement log, but marked as medication and never in *Take daily*. Records only: no dose advice, no warning about combinations,
  no schedule and no reminder. Needs a line in the spec (D16 is about supplements) and probably a storage step. It can explain other data. Leads, for the register: ibuprofen 1200 mg a day for 8 weeks and less
  muscle gain than low-dose aspirin (Lilja 2018, PMID 28834248), no difference at 400 mg a day (PMID 18461099), higher blood pressure at high doses over months (PRECISION-ABPM 2017, PMID 29020251). S

From the app review, 2027-01-02:

- `x-27` **Several gyms,** each with its own plates, dumbbells and machine steps. Not planned: one gym is enough (Kuba, 2027-01-02). Comes back only with lifting in a second place; `e-39` covers the one gym

## Export and native app

From the screens digest (2026-12-23), proposed:

- `x-1` Analysis export: one tap for everything plus groups, one sentence on what is inside, no identity data
- `x-2` (Kuba, 2026-12-25) "Delete all data". It must offer an export first and, with sync on, say clearly whether it empties this device or all of them. *Detail:* and how many changes are not sent yet
- `w-1` Native app, if ever built: log a climb, grade and result with the Action button; one task per screen; height detection with the altimeter that can be hidden or corrected

## Deferred, no milestone

From the review-fixes plan §7; each comes back only when its condition is met:

- **Property-based tests:** would need a new dependency (fast-check), so Kuba approves it first (rule 10). Ask when an engine would clearly benefit.
- **Licence:** only needed if the code is meant for reuse by others.

## From the books (2026-12-23, chosen 2026-12-25)

The digest of Kuba's books proposed 64 lines, `b-1` to `b-64`, and nine questions. They stood only in his private library
repo (`notes/books/roadmap-proposal.md`, with the full text of each code) and were missing here until 2026-12-25.
Kuba chose in groups; the chosen lines are in the milestone files. The programs are paid and stay out of this repo.
`b-65` to `b-68` are ideas that the book notes had dropped or advised against, and Kuba brought in.

**Offered and not chosen; comes back only if Kuba asks:** a total to reach and back-off rules (`b-5`, `b-9`), targets from
an earlier set (`b-6`), full tempo (`b-11`), clock sets (`b-12`), a free-choice slot (`b-17`), a program that bends (`b-20`),
add-on sessions and the program view (`b-21`, `b-23`), bands as a level (`b-28`), effort help text (`b-29`), warning signs per
area (`b-33`), a meal or symptom note (`b-37`), a food-and-symptom test, a morning and evening checklist, energy moved
between days, neck and hips as tape sites, a program with fewer days, a depth mark, mood or hunger per meal, skinfold,
counting portions, a movement-pattern view.

Only if program sheets are ever imported: Excel turned rep ranges into dates in them (`b-63`).
The book notes also skipped 108 ideas themselves, with the reasons there. Kuba was asked about five of them (flexed arm and
glutes as tape sites, depth mark, mood or hunger per meal, skinfold, counting portions); the rest are unsafe or unsupported
advice, content we may not copy, or defaults that our registers contradict, and a few small tags.

## Not planned (conflicts or impossible)

- **Scores:** readiness, recovery, strain and energy scores; strength scores, ranks and population standards. Rule 6; the honest variants are listed in `research/ui-patterns.md`.
- **Biological age:** D18.
- **Supplement advice:** D16.
- **Social and third-party cloud:** social features, leaderboards, coaching, third-party accounts and cloud sync, AI photo logging, cloud AI chat (D2). Sync through Kuba's own server is planned (D28). A local model on Kuba's own desktop over Tailscale is not third-party cloud (D35; spike after M3d).
- **Cooker control:** the Tefal Cook4Me Connect talks only to Tefal's app over Bluetooth, and iOS web apps have no Web Bluetooth; recipes can carry manual-mode steps instead (`research/recipe-import.md`).
- **Native-only features:** a logging app on the watch, a rest timer that
  buzzes on time, Live Activities, widgets, background sync and direct
  HealthKit reads need a native iPhone app. That needs the paid Apple
  Developer Program or signing again every 7 days; deferred (2026-12-21),
  route kept in `docs/plans/2026-12-21-gap-ideas.md` §N. The watch is used
  through Apple's Workout app, Apple Health and Shortcuts instead (§W).
  Notifications do not need a native app: Home Screen web apps support Web
  Push since iOS 16.4 (M3p).
- **Gym route sync:** no public TopLogger API; Kuba uses TopLogger on its own (D30).
