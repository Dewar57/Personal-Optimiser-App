# Hevy community posts and Hevy's Apple Watch app

Date: 2026-12-19. Source: Kuba pasted the text of five posts from r/Hevy
(Reddit blocks this research environment) and sent screenshots of Hevy's
Apple Watch app, the Hevy routine list, a Hevy "year in review" card and an
AI-drawn mockup that came with one feature request. Screenshots are not
stored in the repo; everything below is described in our own words (D25).
Posts are user requests and self-promotion, not evidence: evidence level
`unknown` for any claim in them. Kuba's own ideas from the same message are
in the last section.

## 1. The posts

| Post | What it asks for or shows | What we take |
| --- | --- | --- |
| Hevy Dashboard (open source, web and Android; already in `strength-loggers.md`) | More detailed progress views than the logger gives, without Hevy Pro | Confirms that people want analysis on top of logging. We hold the data locally, so this is a view, not an integration |
| Measurement goals | A target per body measurement (arm 38 → 45 cm), remaining cm, progress %, estimated time to goal, a visual per measurement | Yes, with corrections (§2) |
| Days since each routine | A small "−12 d" next to each routine, so after a break you know where you are in a Push/Pull/Legs rotation. Hevy has shipped it (the routine screenshot shows "−15 d", "−12 d", "−18 d") | Yes: cheap, and it answers "what is next" without a calendar. "Last done 12 days ago" on each routine card |
| Liftmap for Hevy (web app on the Hevy API) | Body map coloured by trend per muscle (progressing, stable, slipping); per-muscle exercises, e1RM and weekly volume; plateau flags; a session builder; animated glossary; no analytics or third-party scripts | Per-muscle drill-down and the glossary fit (M3e body map, content track). Plateau flags are our `stall-v1`. Colouring a muscle by "slipping" mixes several exercises into one verdict; we keep the status per exercise and the map shaded by hard sets (D29) |
| Separate warm-up rest | Warm-up sets use the working-set rest today; asks for a separate warm-up rest, or no automatic timer after warm-ups | Yes: a warm-up rest setting (default: no automatic timer, or a short one) next to the D27 rest rules. Fits M3e with the warm-up generator |

## 2. Measurement goals, done honestly

The mockup in the request gets two things wrong that the design must not:

- **Goals have a direction.** It marks waist 95 cm with goal 85 cm as "Goal
  reached, 100 %, −10 cm remaining". For a waist goal the user wants to go
  down, so 10 cm are still to go. Each goal needs `direction: 'up' |
  'down'`, and "reached" means crossing the target in that direction.
- **Progress needs a start value.** The mockup shows percentages (biceps
  38 → 45 cm at 54 %) that cannot be computed without one, and it shows
  none. Progress is (start − current) ÷ (start − goal), with the start
  value and date stored on the goal. A goal set today is at 0 %.
- **Time to goal is an estimate, not a countdown.** From the trend of the
  logged measurements: shown only with enough measurements over enough
  weeks (thresholds set in the plan), as a range of dates, quality
  `assumed`, confidence `low`. When the trend is flat or goes the wrong way:
  "no estimate: the trend does not point to the goal". Tape measurements
  vary from one day to the next, so a single reading never moves the ETA
  much. Same rules as the M6 weight-goal ETA (roadmap M6 item 7).
- **No "overall progress 78 %".** An average across unrelated goals is a
  composite score (rule 6). Each goal is shown on its own.

Data model: today only `waistCm` exists, in the day log (spec §4). Goals
for many sites (shoulders, chest, arms, forearms, waist, hips, thighs,
calves; left and right) need a measurements table and a goals table: a
storage change with a migration (rule 9) and an engine for the trend and
ETA (rule 2). Where it goes is open (roadmap, open decisions).

## 3. Hevy's Apple Watch app (screenshots)

What the watch screens do, and what of it applies to our phone logger:

| Watch screen | What it does | For us |
| --- | --- | --- |
| Workout overview | Routine name, elapsed time, "1/8 exercises", heart rate; one card per exercise with an image and "0/4 sets", a check mark when all sets are done | Our exercise cards could show "2/4 sets" and a done mark |
| Set screen | "Set 1/4"; load and reps as two scroll wheels turned with the crown; "Previous: 60 kg × 20"; a large ✓ with ◀ ▶ for the previous and next set | We have the previous value and ✓; the wheel is watch-only |
| Effort after a set | A dial from 1 to 10 with a plain-words label ("10: no more reps possible"); skip or done | Our effort field could show the same plain-words label per value (RIR 0 = no more reps possible) |
| Rest | Countdown, progress bar, −15 s / +15 s, skip, and **the next set**: "Next: Bench Press, Set 2/4: 100 kg × 12" | Our rest bar has the countdown and ±15 s; adding the next set saves a scroll |
| Record | A full-screen "New record" with the value, skippable | Our PR tiers item (M3e, proposed): banner for headline PRs only |
| Exercise info | Animation, "how to" steps, progress chart, pinned note | Our exercise detail has the chart; technique notes are the content track |
| Finish | "Invalid sets: discard and save, or fix sets"; then "Update routine?" when the workout differed from the routine; then a summary (duration, volume, sets, records, average heart rate) | Our finish keeps only ticked sets and drops the rest without saying so. A prompt ("3 sets not ticked: finish without them, or go back") and an "update the routine with today's changes?" question are both cheap |

The watch app itself: see §4.

## 4. Kuba's ideas (2026-12-19)

- **Apple Watch app later.** A web app cannot run on watchOS: Apple Watch
  has no browser for installed web apps. A watch app has to be native
  (Swift), built in Xcode on a Mac, and installed with an Apple Developer
  account (free accounts' installs expire after 7 days). It also cannot
  hand sets to our web app on the phone directly: watch-to-phone transfer
  goes to a native iPhone app. So the realistic shape is a small native
  watch app plus a small native iPhone companion that writes to the Pi
  server, from where the web app pulls the sets at its next sync. That
  means sync later, not live mirroring. (A watch app can also make its own
  network requests; whether they reach the Pi through the iPhone's
  Tailscale connection would need a test.) This environment cannot build or
  test Swift, so Kuba would build it on his Mac. Not before M3s works.
  Spec: out of scope for 1.0 ("native HealthKit", wearables); recorded as a
  later option.
- **One app or several (training, nutrition, sleep)?** Recommendation: keep
  one app. The estimates combine areas: TDEE needs food and weight, the
  recovery view sets training load against sleep and HRV, meal times feed
  the circadian engine. Separate apps would each need their own database,
  sync and backup, and would have to exchange data to compute anything
  across areas. The benefit of separate apps, a focused screen, can come
  from the tabs we have plus an option to hide the areas not in use.
- **Logging guide per exercise.** How to log dumbbell work, one arm at a
  time on a cable, lunges and similar, so that numbers stay comparable.
  Conventions (agreed by Kuba 2026-12-19, except where marked):
  - two dumbbells at once (dumbbell bench, curls together): the weight of
    one dumbbell, the number printed on it. This does not change weekly
    volume, which counts hard sets, not kilograms (`strength-volume-v1`).
    e1RM stays comparable within the exercise. Only tonnage (kg × reps,
    e.g. the proposed session-volume chip) needs both dumbbells, so the
    exercise records that it uses two and tonnage counts the load twice;
  - one side at a time (one-arm row, single-arm cable, lunges, split
    squats): the load in that hand (or both hands for lunges with two
    dumbbells), reps **per side**, and both sides done = one set for each
    side's muscles;
  - barbells: bar plus plates (Kuba: include the bar);
  - cable stacks: the number on the stack, as shown; different machines are
    not comparable, so a different machine is a different exercise;
  - plate-loaded machines (e.g. a plate-loaded row) and the Smith machine:
    plates only, since the weight and leverage of the arm, sled or
    counterbalanced bar are usually unknown. *Recommended; Kuba was unsure
    for plate-loaded machines (2026-12-19).* If a machine's own resistance
    is known, a per-exercise base load could be added later;
  - bodyweight, assisted and weighted: as in D27 and D29.
  Each exercise would carry its convention (`perImplement` with an
  implement count, `total`, `perSide`), and the load field shows it ("kg
  per dumbbell", "kg, reps per side"). The one-line "how to log" text goes
  with each seeded exercise (content track); the field is an M3e item.
- **Calendar of logged days.** A month calendar with one mark per kind of
  log on each day (food, workout, weight), like Hevy's dot calendar of
  training days. Facts, not streaks: no "streak broken" messages
  (MacroFactor's adherence-neutral approach, roadmap M5). M3d's day status
  (complete unless marked) gives food days a clear meaning.
- **Google Takeout (3.5 GB).** Kuba looked: not relevant to the app, so
  not used (2026-12-19).
- **Answers (2026-12-19):** one app, not several; Kuba has a Mac, so a
  native watch app can be built later (after M3s).
