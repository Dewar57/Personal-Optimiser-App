# Bodyweight / coached-programme apps and climbing apps (part A2)

Scope: five bodyweight or coached-programme apps (Calisteniapp, Thenx, Fitify,
Freeletics, Perform) and three climbing names (Redpoint, TopLogger,
Boulderama) from Kuba's *Performance Tracker* list. For each: what it is, who
it serves, features, UI and interaction, praise and complaints, and what we
could take for the Personal Optimization Engine. Special focus: skill
progressions, adaptive programmes, timed sets (holds), and whether climbing
fits our strength / training-load pillar. Products are described in our own
words (D25). Nothing here changes the spec; ideas that touch locked decisions
or *Out of scope for 1.0* are marked.

Date: 2026-12-17.
Sources: web search (app-store listings, company blogs and help pages, user
forums and reviews as surfaced by search) + eutils.ncbi.nlm.nih.gov and
api.crossref.org (metadata checks of the few primary studies named below).
The app sites, help centres and app stores themselves were not reachable from
the container (freeletics.com, help.calisteniapp.com, apps.apple.com,
sensai.fit failed to resolve), so app detail rests on search summaries and is
less certain than a hands-on test.

## Key takeaways for our app

1. **Timed sets are the main gap.** Every bodyweight app treats holds
   (plank, L-sit, handstand, front-lever progressions, dead hangs) as
   first-class; our `Workout` sets only have `loadKg` and `reps`. We need an
   exercise-level metric (`reps` or `time`), a nullable `durationSec` per
   set, a hold timer in the logger, and "longest hold at load" records. The
   same model covers hangboard hangs (time + added or assisting load). See
   *What timed sets need* below.
2. **Progression chains beat e1RM for bodyweight skills.** Calisthenics apps
   show progress as moving along an ordered ladder of variations (knee
   push-up → push-up → archer push-up; tuck → straddle → full lever), not as
   load. Our e1RM skips bodyweight lifts by design, so a chain plus
   reps/hold records is the honest progress view. Ladders are coaching
   conventions (evidence `unknown`/`low`), labelled as such.
3. **Per-set effort is better input than one session rating.** Freeletics
   and Calisteniapp adapt the next session from a whole-session "how hard
   was it" rating; users complain they cannot say *which* exercise was too
   hard. Our logger already records RIR/RPE per set, which is the better
   input for the 1.1 progression suggestions (item 8).
4. **A climbing session already fits the training-load pillar.** sRPE load
   = duration × RPE (spec §3, Foster 2001) needs no climbing-specific model;
   adding `climbing` as a training type (or using `other`) is a small change.
   A full climbing logbook (grades, sends, attempts, grade pyramid) is a new
   module and needs an owner decision.
5. **If we log climbs, store the grade in its own scale plus an ordinal
   index.** Gyms use Font, V, UIAA, French or just colour circuits;
   conversions between scales are approximate. Charts (grade pyramid,
   "average of best 10 sends in 60 days") work on the ordinal index.
6. **Timers must survive the screen turning off.** The most repeated Thenx
   complaint is a workout or timer that resets when the phone locks. Our rest
   timer already stores an absolute start time in the draft; holds and
   timed items should do the same, plus auto-advance.
7. **Watch-based climbing trackers write workouts to Apple Health.**
   Redpoint stores climbing sessions in HealthKit, so our planned Apple
   Health XML import (1.1 item 1) can bring climbing duration in without any
   climbing API.
8. **Scores and leaderboards conflict with our rules.** The most plausible
   "Perform" is an HRV readiness-score app (conflicts with rule 6), and
   TopLogger and Freeletics lean on rankings and community (social features
   are out of scope). Honest variants are given per app.

## Bodyweight and coached-programme apps

### Calisteniapp

- **What it is**: iOS and Android calisthenics app. Freemium: a large free
  library (the help centre cites 450+ free routines) and a PRO subscription
  (listed around USD 4/month) that unlocks all programmes, challenges, "EVO"
  adaptive routines and advanced metrics. Maker: Calisteniapp (developer per
  the stores).
- **Use case & user**: bodyweight trainees from beginner to advanced who want
  ready-made routines and step-by-step skill progressions at home, in a park
  or at a bar setup.
- **Core features**:
  - Routines, multi-week programmes and challenges, filtered by level,
    goal and equipment.
  - Step-by-step progressions towards skills (the listing calls them safe,
    gradual progressions).
  - EVO routines (PRO): start with a level test, then after every session
    readjust sets, reps and rest from what you completed and how it felt;
    the app suggests whether to speed up, repeat or consolidate.
  - Session log, "training load" tracking and a muscle map of what was
    trained; trends and graphs in PRO.
  - Release notes mention more level tests and a better starting version of
    each EVO routine.
- **UI & interaction**:
  - Browse-first: a large catalogue (explore tab) of routines and
    programmes; the content density is noted as overwhelming for newcomers.
  - Muscle map body diagram as the visual summary of what a routine or week
    covers.
  - Feedback after the session drives EVO; the level test is the onboarding
    step for adaptive routines.
- **Strengths / complaints**: praised for depth of free content, logging and
  progress tracking; criticised for a dense interface for beginners and for
  putting analytics and personalised plans behind the paywall. A
  third-party "skill tree" description found by search appears to mix the
  app up with Calistree; not confirmed.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Level test for a bodyweight exercise (max reps or max hold, logged as a normal set tagged `test`) that seeds routine targets | Strength | S | fits (1.1 planning); starting-target rule is a convention, label `low` |
| Post-session "accelerate / repeat / consolidate" suggestion, driven by our per-set RIR rather than a whole-session feeling | Strength | M | fits spec 1.1 item 8 (double progression), labelled heuristic `low` |
| Muscle-map view of weekly hard sets (body diagram coloured by sets vs. the ≥ 10/week population reference) | Strength | M | fits; must show the reference as a reference, not a target (feature-summary) |
| Equipment tag on exercises (none, bar, rings, parallettes, bands, hangboard) with a library filter | Strength | S | fits |

- **Sources**:
  - https://apps.apple.com/app/calisteniapp/id1265489771 (via search summary)
  - https://apps.apple.com/at/app/calisteniapp/id1265489771?l=en-GB (via search summary)
  - https://help.calisteniapp.com/en/docs/explore (via search summary)
  - https://recime.app/blog/?p=2104 (third-party list; treated with caution)
  - https://dieringe.com/blog/calisthenics-apps

### Thenx

- **What it is**: iOS and Android calisthenics app from the Thenx brand
  (associated with the YouTube coach Chris Heria). Subscription for
  programmes; some free content.
- **Use case & user**: people who want follow-along calisthenics workouts and
  skill tutorials (muscle-up, handstand, planche, levers) with a strong
  coaching personality.
- **Core features**:
  - Daily workout offered in beginner, intermediate and advanced versions;
    the user previews and picks one, and can mix exercises between versions.
  - Multi-week programmes split by muscle group; skill challenges and
    technique tutorials for named skills.
  - Progress tracking of reps, sets and personal bests; muscle analytics.
  - Video-led workout player with timed and rep-based exercises.
- **UI & interaction**:
  - Video-first player: each exercise is a coach demo; timed exercises
    count down; rep exercises are ticked off.
  - Three-tier daily choice is the main personalisation; no adaptive
    engine mentioned.
- **Strengths / complaints**:
  - Praised: rich workout library, skill progressions, muscle-group focus.
  - Complaints (recurring): the app crashes or restarts the workout when the
    screen turns off; timer resets after switching away for a minute; wanted
    rest-timer notifications and audio cues; timed exercises stopped
    auto-completing and need a tap; offline mode fails; most workouts need
    equipment; level jumps (especially beginner → intermediate) too steep and
    inconsistent; no way to adjust reps or load during a workout; warm-ups
    missing from some programmes.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Hold timer and timed routine items that store an absolute start time in the workout draft (like our rest timer), so a locked screen or app switch never resets them | Strength | S | fits (M3c draft already persists after every change) |
| Auto-advance when a timed item ends, with a short count-in; optional sound (iOS PWAs have no vibration API; background notifications are out of scope for 1.0) | Strength | S | fits for in-app cues; notifications conflict with *Out of scope for 1.0* |
| "Swap to easier / harder variation" action on a logger entry, using the progression chain | Strength | S (after chains) | fits |
| Always allow editing reps/load/time of a planned set during the workout (Thenx users miss this) | Strength | — | already true in our logger; keep as a principle |

- **Sources**:
  - https://apps.apple.com/us/app/1192413645 (via search summary)
  - https://apps.apple.com/gb/app/thenx/id1192413645 (via search summary)
  - https://calisthenics-101.co.uk/?p=217
  - https://medium.com/@wealthishealth/my-favourite-workout-program-d6c71e080bd

### Fitify

- **What it is**: iOS and Android home-workout app by Fitify Workouts s.r.o.,
  a Czech company (relevant: local, Czech-language support likely).
  Freemium; Fitify Pro listed at about USD 70/year or ~USD 10/month (prices
  vary by country). A separate app from the same seller offers a human 1-on-1
  trainer who adjusts the plan weekly.
- **Use case & user**: people training at home with little or mixed equipment
  who want a ready plan and guided sessions; also mobility and recovery
  sessions.
- **Core features**:
  - Onboarding questions (experience, goal, available time, equipment) build
    a weekly plan mixing strength, cardio, mobility and recovery sessions
    (personalised plans are Pro).
  - Large video exercise library (listings say 900+), voice coach, offline
    workouts.
  - Equipment selection: bodyweight only or any of kettlebell, TRX, bosu,
    ball, bands, dumbbells, barbell, medicine ball, foam roller, pull-up bar;
    workouts are built around what you own.
  - Pick body part, training type and duration for one-off workouts; custom
    workout builder; adjustable rest times.
  - Stretching, yoga and foam-rolling sessions; an "AI Coach" chat assistant.
- **UI & interaction**:
  - Workouts are mostly time-based intervals in a guided player (demo
    video, countdown, voice cue for the next exercise), not set-by-set
    logging.
  - Onboarding is questionnaire-driven. A design-review site makes the
    useful general point that onboarding answers should visibly change the
    plan, otherwise the personalisation is fake.
- **Strengths / complaints**: high store ratings (Google Play about 4.7 from
  ~400k reviews per an aggregator); praised for equipment-based plans and
  video quality. No independent review of how well plans adapt; the only
  confirmed feedback prompt found was after breathing/meditation sessions.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Onboarding rule: every profile question must change an engine input or a visible target; drop questions that do not | Cross-cutting | S | fits (supports rule 3: no silent defaults) |
| Equipment profile used to filter the exercise library and routine templates | Strength | S | fits |
| Timed routine items (work seconds / rest seconds) for circuits and mobility blocks, logged as timed sets | Strength | M | fits once timed sets exist |
| Log mobility / foam-rolling sessions as training type `other` with duration and RPE, no recovery claims | Recovery | S | fits; any "speeds recovery" copy needs an evidence level (cold-water note in feature-summary shows the care needed) |
| AI coach chat | Cross-cutting | L | conflicts: needs a backend or third-party API (D2); out of scope |

- **Sources**:
  - https://apps.apple.com/us/app/fitify-home-workout-ai-coach/id1463386686 (via search summary)
  - https://apps.apple.com/cz/app/fitify-fitness-home-workout/id1463386686 (via search summary)
  - https://apps.apple.com/us/app/id1248388898 (1-on-1 trainer app, via search summary)
  - https://grand-screen.com/apps/fitify-fitness-home-workout/reviews/
  - https://screensdesign.com/articles/fitness-app-onboarding-examples/
  - https://www.sensai.fit/blog/freeletics-vs-betterme-vs-fitify-2026 (via search summary)

### Freeletics

- **What it is**: iOS and Android bodyweight / HIIT app from Freeletics
  (Munich). Limited free tier; the Coach subscription is listed by
  third-party 2026 reviews at roughly USD 100/year (prices vary).
- **Use case & user**: people who want a coach-like plan for bodyweight
  strength and conditioning, running or gym work, without thinking about
  programming.
- **Core features**:
  - The Coach generates each next session. Inputs named by the company:
    the post-workout rating, logged workout times, technique feedback, body
    weight and declared limitations/equipment. A third-party review says it
    does not use heart rate, sleep or imported workouts.
  - After every Coach session a five-step rating from "too easy" to "too
    hard" (inspired by RPE scales), with an option to flag a specific
    exercise as the problem.
  - Training Journeys: 6–12 week cycles, typically an assessment week,
    training weeks and a final hard week; bodyweight journeys mix technique
    work, individual intervals and named benchmark workouts done for time.
  - Personal bests are fastest completion times of fixed workouts or
    exercises with good form; the app compares a new time with previous ones.
  - Company claim of about 90 % "accuracy" after week one, with no published
    method (treat as marketing, not evidence).
- **UI & interaction**:
  - Today view with the next session; a guided player; a feedback screen
    after each session that feeds the next one.
  - Benchmark workouts done "for time" turn conditioning into a measurable PB.
- **Strengths / complaints**:
  - Praised: coaching feels personal; adaptation said to have improved.
  - Complaints: feedback is too coarse (three exercises fine, one too hard,
    but only the whole session can be rated); progress lost when stopping a
    session midway; poor response to soreness feedback and after long
    breaks (forum thread: plan is "off" after a long pause); no feedback on
    warm-up/cool-down; price.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Use per-set RIR (already logged) as the input for next-session suggestions; never ask a single whole-session "too hard" question for strength | Strength | M | fits 1.1 item 8; heuristic `low` |
| Session RPE prompt at workout finish (one tap, 1–10) that fills `DayLog.training[].rpe` for sRPE load | Strength / Recovery | S | fits (sRPE is in scope) |
| Return-after-break handling: when the gap since the last session of an exercise is long, prefill from the last session but mark the prefill "last done N weeks ago" instead of assuming continuity | Strength | S | fits; no physiological detraining claim without an evidence level |
| "For time" benchmark (fixed work, record completion time; PB = fastest) | Strength / Cardio | M | needs owner decision: new set kind; cardio is 1.1 |
| Assessment week to set starting targets | Strength | S | fits as a convention (same as level test) |

- **Sources**:
  - https://www.freeletics.com/en/blog/posts/coach-feedback/ (via search summary)
  - https://www.freeletics.com/en/blog/posts/what-is-the-purpose-of-the-feedback-i-am-asked-to-give-after-each-workout (via search summary)
  - https://www.freeletics.com/en/blog/posts/how-freeletics-coach-gets-you/ (via search summary)
  - https://www.freeletics.com/en/blog/posts/the-freeletics-dictionary/ (via search summary)
  - https://help.freeletics.com/hc/en-us/articles/360008600540 (via search summary)
  - https://forum.freeletics.com/t/workouts-not-adapting-based-on-my-feedback/3027
  - https://forum.freeletics.com/t/when-you-haven%E2%80%99t-trained-for-a-really-long-time-freeletics-is-off/9086
  - https://forum.freeletics.com/t/cannot-provide-feeback-on-warmupcooldown-excersizes/13077
  - https://www.sensai.fit/blog/freeletics-review (via search summary)
  - https://apps.apple.com/us/app/id654810212 (via search summary)

### Perform (identity uncertain)

No single well-known app is called just "Perform". Candidates found:

| Candidate | What it is | Likelihood |
| --- | --- | --- |
| **Perform: Fitness, Health, HRV** (Infinite Idea Machine LLC, iOS, 2025) | Reads HR, HRV, sleep and respiration from Apple Health on-device and turns them into recovery, strain and sleep scores; "Peak+" subscriptions; small user base | Best guess, about 40 %: recent, Apple-Watch-centred and local-processing, like the recovery apps (Athlytic, Bevel, HeartWatch) on the same list |
| **Perform** (PerformFitness / "PerformbyNC", iOS) | Structured strength, conditioning and athletic-performance programmes; ~USD 30/month or 240/year | about 25 % |
| Perform Better App, Perform Coaching App (Trainerize white-label), Perform Fitness (ZA trainer app), Perform: Mental Game Training, Perform24 (gym booking) | Education app for coaches; personal-trainer client apps; sport psychology; gym check-in | low each |

Description below is for the best guess (HRV app); it overlaps with part A4
(recovery apps).

- **What it is**: iOS + Apple Watch app; free with in-app subscriptions;
  processes HealthKit data locally.
- **Use case & user**: Apple Watch owners who want a morning "readiness" or
  "recovery" number and a daily strain number, Whoop-style, without a Whoop.
- **Core features**: one-tap Health permission; morning recovery score from
  HRV, resting HR, respiratory rate and last night's sleep; strain and sleep
  scores; local storage, export on request.
- **UI & interaction**: score-dial dashboard (inferred from category and
  listing; not verified hands-on).
- **Strengths / complaints**: no independent reviews found; accuracy claims
  unverified.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| "Recovery %" or "readiness" score | Recovery | M | conflicts: rule 6 (score dressed up as physiology) |
| Honest variant: HRV and resting HR relative to the user's own 28-day baseline ("HRV 14 % below 28-day baseline"), with the number of nights used | Recovery | M | fits spec 1.1 item 2 |
| On-device processing as a selling point | Cross-cutting | — | already our design (D2, D22) |

- **Sources**:
  - https://apps.apple.com/us/app/-/id6745765434 (via search summary)
  - https://appgoblin.info/apps/6745765434 (via search summary)
  - https://appadvice.com/app/perform-fitness-health-hrv/6745765434 (via search summary)
  - https://apps.apple.com/mx/app/perform-coaching-app/id6742759449 (via search summary)
  - https://apps.apple.com/us/app/perform-better-app/id1528746188 (via search summary)
  - https://www.appbrain.com/app/perform-coaching-and-fitness/app.prfrm.perform

## Climbing apps

### Redpoint

- **What it is**: iOS + Apple Watch climbing tracker by riedel.wtf (Frederik
  Riedel). Free download; Redpoint Pro (monthly, 3-month, yearly or
  lifetime; MacRumors reported about USD 5/month in 2022) is needed for the
  watch features and training content.
- **Use case & user**: climbers who want sessions logged automatically from
  the watch rather than typing each route.
- **Core features**:
  - Automatic session tracking for bouldering, top rope, sport, trad,
    alpine, free solo, aid, via ferrata and ice.
  - Uses the watch barometer to detect the top of each route and its height,
    and a machine-learning classifier for climbing movement.
  - After a session: height climbed, heart rate, duration, ascent speed and
    route difficulty; personalised training suggestions and a plan towards
    the next grade goal.
  - Pro training sections (nine, from finger strength to injury recovery).
  - Workouts saved to Apple Health; theCrag can match watch ascents to its
    route database.
- **UI & interaction**: start on the watch, climb, review the session on the
  phone; grade is added to detected ascents.
- **Strengths / complaints**: praised for low-effort logging indoors;
  complaints about altitude accuracy on long outdoor days, battery drain
  after a session ends, Action Button problems on Watch Ultra, ascents not
  detected until a session restart, and thin statistics (users ask for
  trends, flash grade, averages and totals).
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Map Apple Health "Climbing" workouts (duration, HR) into `DayLog.training` during the 1.1 Apple Health XML import; ask for RPE to get sRPE load | Strength / Recovery | S (inside the importer) | fits (D12, 1.1 item 1) |
| Native watch-based auto-detection | Strength | L | conflicts: needs native HealthKit/watch app (D12, out of scope 1.0) |
| Climbing stats users ask for: sessions per week, flash grade, best grade per period, totals | Strength | M | needs owner decision (part of a climbing log module) |

- **Sources**:
  - https://apps.apple.com/us/app/id1324072645 (via search summary)
  - https://www.macrumors.com/2022/09/23/climbing-app-redpoint-apple-watch-ultra
  - https://appadvice.com/post/track-climbing-bolder-sessions-automatically-redpoint/772816
  - https://www.thecrag.com/en/article/applewatch

### TopLogger

- **What it is**: indoor-climbing logging platform (developer Koen Swinkels;
  web app at app.toplogger.nu, iOS and Android). Free for climbers; gyms pay
  (one software roundup lists a free plan and a paid gym tier at about
  EUR 75/month). Used by many bouldering gyms in the Netherlands, Germany,
  Denmark and the UK; no Prague gym could be confirmed by search.
- **Use case & user**: gym climbers who want to tick off the gym's current
  problems and routes; gyms that publish their route set and run
  competitions.
- **Core features**:
  - The gym's current boulders and routes, set by the gym (grade, colour,
    wall, setter), on an interactive map of the gym or as a list grouped by
    circuit.
  - Log a top (flash or later send), number of attempts, and top-rope vs
    lead for routes.
  - Personal dashboard: progress, strengths, grades; optional gym ranking.
  - Gym rankings by grade "on average of top 10 ascents in the last 2
    months" or by number of tops.
  - Notifications for new problems in chosen gyms and grades.
  - Competitions with jury-only logging.
- **UI & interaction**:
  - Map view of the hall: tap a wall, tap a problem, tick it; or a circuit
    list (fast when the gym uses colour circuits).
  - What is "yet to be done" is shown against what you topped, which turns
    the gym's set into a checklist.
  - The best-10 rolling average turns noisy single sends into a stable
    grade level.
- **Strengths / complaints**: concept praised; complaints about slow loading,
  lag and an unresponsive map scroll ("great concept, poor implementation").
  No public API or user data export found.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Climbing log entry: grade (text in its own scale) + ordinal index, style (`flash`, `send`, `attempt`, `project`), attempts count, optional gym and colour | Strength | M | needs owner decision: new module not in spec; storage change needs schema bump + migration test (rule 9) |
| "Average grade of best 10 sends in the last 60 days" as the climbing progress line, with send count shown | Strength | S (after log) | fits as a stated convention (evidence `unknown`, it is a definition) |
| Grade pyramid chart: sends per grade, stacked by flash / send | Strength | S (after log) | fits |
| Pull the gym's route set from TopLogger | Strength | L | conflicts or unknown: no public API found; an online dependency, and scraping is not acceptable; ask whether TopLogger offers a user export |
| Gym ranking | Cross-cutting | — | conflicts: social/accounts out of scope (D2); personal bests only |

- **Sources**:
  - https://apps.apple.com/au/app/toplogger/id1289479862 (via search summary)
  - https://app.toplogger.nu/en-us/bossche-boulders/gym/rankings (via search summary)
  - https://alternativeto.net/software/toplogger/about
  - https://www.guideflow.com/blog/climbing-gym-software
  - https://climbingbusinessjournal.com/apps-for-routesetting-management-in-2022

### Boulderama

- **What it is**: not an app. The only match is **Boulderama, an indoor
  bouldering gym in Klagenfurt am Wörthersee, Austria** (boulderama.at):
  over 1000 m² of climbing surface, about 200 problems, a timed standard
  speed route, Kilter Board, campus board, training area, yoga room and
  bistro; adult day ticket about EUR 17.50 (Dec 2025). Nothing found under
  this name in Prague or Czechia, and no app called Boulderama. Whether the
  gym uses TopLogger (or another logging app) could not be confirmed.
  Confidence that this is the intended item: moderate (about 60 %).
- **Use case & user**: a climbing venue; relevant to us only as a place where
  sessions happen and as a possible TopLogger gym.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Optional `venue` on training sessions (free text, recent list) | Cross-cutting | S | fits |
| Board climbing (Kilter, campus) logged as a climbing session or as timed/rep sets | Strength | S | fits once timed sets / climbing type exist |

- **Sources**:
  - https://climbing.place/climbing-gym/detail/klagenfurt-am-woerthersee/boulderama-121635
  - https://www.mamilade.at/kar/klagenfurt-am-worthersee/ausflugstipps/bewegung-sport/boulderama-klagenfurt
  - https://www.mountainproject.com/gyms/austria

## What timed sets (holds) would need in our model

Today (spec §4, D27): `Exercise.loadType` is `external | bodyweight |
bodyweightPlus | assisted`; a set has `loadKg`, `reps`, effort; e1RM skips
bodyweight and assisted lifts; records keep load-at-reps and reps-at-load
(least assistance wins for assisted).

Proposed (for an M3c follow-up or the 1.1 planning milestone):

| Change | Detail |
| --- | --- |
| `Exercise.metric: 'reps' \| 'time'` | Default `reps`; `time` for plank, L-sit, handstand, lever and planche holds, dead hang, hangboard hang, wall sit. Load type still applies (weighted plank = `bodyweightPlus`; band-assisted lever or pulley hang = `assisted`). |
| Set field `durationSec: number \| null` | Required when metric is `time`; `reps` becomes `null` or 1 for those sets. Zod refinements keep the pair consistent. Dexie schema bump + migration test (rule 9); the Hevy CSV import maps a per-set duration column if the export has one (check against a real export). |
| Routine item targets | `durationSecMin/Max` in place of `repsMin/Max` for timed items; work/rest seconds for circuits. |
| Logger | Hold timer with count-in, start/stop, auto-fill of `durationSec`; based on an absolute start time in the draft (like `rest.startedAtMs`) so screen-off does not reset it; one tap to accept. Keeps the ≤ 3 taps per set target. |
| Records | Longest hold at a load (or with least assistance); load at a hold time (hangboard: most added load for a 7–10 s hang). No e1RM for holds. |
| Hard sets | Whether a hold near failure counts as a hard set for weekly volume is a convention, not established evidence; label `unknown` and make it a setting. |
| Hangboard extras | Optional `edgeMm` and `grip` (half crimp, open hand) per set, since load at different edges is not comparable. |
| Progression chains | Optional ordered list of exercise ids (`progressionOf`, `level`) so the history view shows the highest level reached plus reps or hold time at that level; the logger offers "easier / harder variation". Levels are coaching conventions. |

Related but separate: our bodyweight-plus and assisted e1RM could use the
energy engine's trend weight as the bodyweight part (system load = body mass
+ added, or − assistance). That makes the estimate depend on another
estimate (quality `estimated`, wider range) and for push-ups or dips the
share of body mass lifted is an assumption. Needs an owner decision and an
algorithm version.

## Does a climbing log fit our pillars?

- **Training load (fits now)**: a climbing session is duration × session RPE
  like any other session. Foster et al. 2001 introduced session-RPE load
  (J Strength Cond Res 15(1):109–115, PMID 11708692; metadata verified,
  abstract not read for this file). The spec already uses it with no
  "optimal ratio" claims. Minimal change: add `climbing` to the training
  `type` union (or use `other` until then), which is a schema change.
- **Strength (partial)**: climbing loads finger flexors, lats, biceps and
  forearms, but it has no sets or reps, so it should not be counted in
  weekly hard sets per muscle. Show climbing days next to strength sessions
  so heavy pulling weeks are visible. A narrative review on resistance
  training, climbing performance and injury prevention exists (Saeterbakken
  et al. 2024, Sports Med Open, doi:10.1186/s40798-024-00677-w; metadata
  only) and could be graded if climbing advice is ever given.
- **Grades (needs a convention)**: the IRCRA position statement on
  comparative grading scales for research (Draper et al. 2015, Sports
  Technology, doi:10.1080/19346182.2015.1107081; metadata only) gives a
  common numeric scale across systems. Using it for an ordinal index would
  be a cited convention; conversions remain approximate.
- **Energy**: climbing days feed the training-day flag and sRPE like other
  sessions; no climbing-specific kcal estimate (no evidence checked).
- **Scope**: a full logbook (problems, grades, attempts, pyramid) is not in
  spec §3 or the 1.1 list. It would need a new decision (D-number) and a
  place in the roadmap, probably after strength planning.

## Ideas ranked

| # | Idea | Rationale |
| --- | --- | --- |
| 1 | Timed sets: `Exercise.metric`, `durationSec`, hold timer, hold records | Biggest gap vs. every bodyweight app; also unlocks hangboard and mobility logging; fits the strength pillar with a schema bump |
| 2 | Session RPE at workout finish + `climbing` training type | Small change; makes sRPE load complete for strength and climbing sessions; evidence base already in scope (Foster 2001) |
| 3 | Progression chains with "easier / harder variation" swap | Honest progress view for bodyweight skills where e1RM does not apply; fixes the "levels too steep" complaint by letting the user step between rungs |
| 4 | Per-set-RIR-driven next-session suggestion (1.1 planning) | Avoids Freeletics' coarse whole-session feedback; uses data we already collect; labelled heuristic `low` |
| 5 | Timers based on absolute start time + auto-advance for timed items | Top complaint in Thenx reviews; cheap because the rest timer already works this way |
| 6 | Apple Health XML import maps Climbing workouts (from Redpoint / Watch) | Gets climbing duration and HR with no climbing integration; already planned (1.1 item 1) |
| 7 | Climbing log module: grade in own scale + ordinal index, style, attempts; grade pyramid; best-10-in-60-days line | Most useful climbing view, but new scope: needs owner decision |
| 8 | Level / baseline test (max reps or max hold) to seed routine targets | Simple onboarding for bodyweight routines; convention, labelled |
| 9 | Equipment profile and exercise equipment tags | Cheap filter that makes the library usable for home or travel training |
| 10 | Return-after-break prefill note ("last done 6 weeks ago") | Addresses Freeletics' long-break complaint without claiming a detraining rate |

## Open questions for Kuba

1. **Perform**: which app did you mean? Best guess is *Perform: Fitness,
   Health, HRV* (on-device Apple Health recovery scores, ~40 % sure); second
   guess the "PerformFitness" strength & conditioning programme app.
2. **Boulderama**: is it the bouldering gym in Klagenfurt, Austria, or
   something else (a Czech gym or an app)? Do you climb there, and does it
   use TopLogger?
3. **Climbing**: do you climb regularly? Is a session entry with duration
   and RPE enough, or do you want a full logbook (grades, attempts, pyramid)?
   Which grade scale do your gyms use (Font, V, UIAA, French, colours)?
4. **TopLogger export**: can you check in the app whether it offers an
   export of your ascents? That would decide whether an import adapter is
   possible.
5. **Holds now or later**: do you need timed sets (planks, L-sits, hangs,
   hangboard) in the logger soon (an M3c follow-up), or can they wait for
   1.1 strength planning?
6. **Calisthenics skills**: are you training any skill progressions
   (handstand, levers, planche, muscle-up)? If yes, which, so the seeded
   progression chains match what you do.
7. **Bodyweight in e1RM**: should weighted pull-ups/dips use your trend
   weight from the energy engine for e1RM (an estimate built on an
   estimate), or stay as added-load records only?
