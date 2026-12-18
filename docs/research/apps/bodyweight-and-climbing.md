# Bodyweight / coached-programme apps and climbing apps (part A2)

Scope: four bodyweight or coached-programme apps (Calisteniapp, Thenx, Fitify,
Freeletics), three climbing apps (Redpoint, TopLogger, Boulderama) and one
discontinued running app (Perform, which Kuba confirmed is a running app, so
it sits in its own short section) from Kuba's *Performance Tracker* list. For
each: what it is, who it serves, features, UI and interaction, praise and
complaints, and what we could take for the Personal Optimization Engine.
Special focus: skill progressions, adaptive programmes, timed sets (holds),
and how climbing fits our strength / training-load pillar. Climbing is
Kuba's preferred sport and he wants climbing features in the app; he can keep
using TopLogger on its own for gym route sets. Products are described in our
own words (D25). Nothing here changes the spec; ideas that touch locked
decisions or *Out of scope for 1.0* are marked.

Date: 2026-12-17; updated 2026-12-18 after Kuba's answers (Perform,
Boulderama) and a check of the official sites.
Sources: web search (app-store listings, company blogs and help pages, user
forums and reviews as surfaced by search) + eutils.ncbi.nlm.nih.gov and
api.crossref.org (metadata checks of the few primary studies named below) +
(2026-12-18) apps.apple.com, boulderama.cz, app.toplogger.nu (public page and
its static interface files only; no API calls), www.freeletics.com,
calisteniapp.com, thenx.com, gofitify.com. help.calisteniapp.com,
www.toplogger.nu (redirects to a blocked host) and Reddit stayed unreachable.
No app was used hands-on.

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
3. **Effort per exercise or per set is better input than one session
   rating.** Older Freeletics versions and Calisteniapp's EVO routines adapt
   from a whole-session "how hard was it" rating, and forum users complained
   they could not say *which* exercise was too hard; Freeletics' own 2026
   blog now says its five-step rating is given per exercise (verified on
   www.freeletics.com, 2026-12-18). Our logger already records RIR/RPE per
   set, which is finer still and the right input for the 1.1 progression
   suggestions (item 8).
4. **A climbing session already fits the training-load pillar; Kuba wants
   more.** sRPE load = duration × RPE (spec §3, Foster 2001) needs no
   climbing-specific model; adding `climbing` as a training type (or using
   `other`) is a small change. Kuba confirmed (2026-12-18) that climbing is
   his preferred sport and he wants climbing features, so a climbing log
   (grades, sends, attempts, grade pyramid) is now a wanted module. It still
   needs a spec decision (D-number) and a roadmap slot. Since TopLogger keeps
   the gym's route set, our module should cover what TopLogger does not:
   climbing next to strength, sleep and energy, hangboard and other timed
   holds, and sRPE load.
5. **If we log climbs, store the grade in its own scale plus an ordinal
   index.** Gyms use Font, V, UIAA, French or just colour circuits;
   conversions between scales are approximate (TopLogger itself converts
   between systems on request). Charts (grade pyramid, "average of best 10
   sends in 60 days") work on the ordinal index.
6. **No climbing app on the list offers a user export.** TopLogger's web app
   has no export or download option (only data removal), and Boulderama
   mentions none. An import adapter therefore has no file to read today. The
   realistic routes are a GDPR data-access request to TopLogger, or
   TopLogger's Strava sync followed by Strava's own data export; both need
   checking with a real file before any adapter is planned.
7. **Timers must survive the screen turning off.** The most repeated Thenx
   complaint is a workout or timer that resets when the phone locks. Our rest
   timer already stores an absolute start time in the draft; holds and
   timed items should do the same, plus auto-advance.
8. **Watch-based climbing trackers write workouts to Apple Health.**
   Redpoint stores climbing sessions in HealthKit, so our planned Apple
   Health XML import (1.1 item 1) can bring climbing duration in without any
   climbing API.
9. **Leaderboards and community conflict with our rules.** TopLogger,
   Boulderama and Freeletics lean on rankings, points and feeds (social
   features are out of scope). Honest variants (personal bests, own rolling
   grade level) are given per app.

## Bodyweight and coached-programme apps

### Calisteniapp

- **What it is**: iOS and Android calisthenics app. Freemium. Free tier
  (verified on calisteniapp.com, 2026-12-18): 500+ sessions for all levels,
  a dictionary of 700+ exercises, up to 3 own sessions and 10 exercise-video
  plays a day. PRO (EUR 9.99/month or 69.99/year, 7-day trial; country
  prices vary) adds 20 challenges, unlimited own sessions, 40+ programmes
  and 24 "EVO" adaptive routines. The site's FAQ stresses that no AI is
  involved. Maker: Calisteniapp (developer per the stores).
- **Use case & user**: bodyweight trainees from beginner to advanced who want
  ready-made routines and step-by-step skill progressions at home, in a park
  or at a bar setup.
- **Core features**:
  - Routines, multi-week programmes and challenges, filtered by level,
    goal and equipment.
  - Step-by-step progressions towards skills, packaged as PRO programmes
    with phases, weeks and sessions (named examples on the site: first
    muscle-up, front lever, back lever, handstand by strength). The site
    says the log keeps records, times and the exercises you unlock, i.e.
    progress is shown as unlocked variations (verified on calisteniapp.com,
    2026-12-18).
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
  - https://calisteniapp.com (read 2026-12-18)
  - https://apps.apple.com/app/calisteniapp/id1265489771 (via search summary)
  - https://apps.apple.com/at/app/calisteniapp/id1265489771?l=en-GB (via search summary)
  - https://help.calisteniapp.com/en/docs/explore (via search summary)
  - https://recime.app/blog/?p=2104 (third-party list; treated with caution)
  - https://dieringe.com/blog/calisthenics-apps

### Thenx

- **What it is**: iOS and Android calisthenics app from the Thenx brand
  (associated with the YouTube coach Chris Heria). Subscription for
  programmes; some free content. Note (2026-12-18): thenx.com is now mainly
  a gear shop (weight vests, parallettes, bands, apparel) that links to the
  app; it gives no detail on the app's skill progressions, so the
  progression and complaint points below still rest on store listings and
  third-party reviews.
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
  - https://thenx.com (read 2026-12-18)
  - https://apps.apple.com/us/app/1192413645 (via search summary)
  - https://apps.apple.com/gb/app/thenx/id1192413645 (via search summary)
  - https://calisthenics-101.co.uk/?p=217
  - https://medium.com/@wealthishealth/my-favourite-workout-program-d6c71e080bd

### Fitify

- **What it is**: iOS and Android home-workout app by Fitify Workouts s.r.o.,
  a Czech company (the s.r.o. and the 900+ exercise library verified on
  gofitify.com, 2026-12-18; Czech-language support likely).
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
  - https://gofitify.com (read 2026-12-18)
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
    the post-workout rating, logged workout times, a technique-quality
    slider (poor to excellent), body weight, age and sex, unlocked skills
    (pull-ups, pistols, muscle-ups) and declared limitations/equipment. A
    third-party review says it does not use heart rate, sleep or imported
    workouts.
  - After every Coach workout a five-option rating from "too easy" to "too
    hard" (the company calls it its own RPE-style scale). Freeletics' 2026
    blog says the rating is applied to each individual exercise, so the user
    can say which movement was the problem (verified on www.freeletics.com,
    2026-12-18; the forum complaints below about whole-session feedback are
    older).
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
  - Complaints: feedback was too coarse in older versions (three exercises
    fine, one too hard, but only the whole session could be rated; the
    current per-exercise rating answers this); progress lost when stopping a
    session midway; poor response to soreness feedback and after long
    breaks (forum thread: plan is "off" after a long pause); no feedback on
    warm-up/cool-down; price.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Use per-set RIR (already logged) as the input for next-session suggestions; never ask a single whole-session "too hard" question for strength (Freeletics itself moved to per-exercise ratings) | Strength | M | fits 1.1 item 8; heuristic `low` |
| Session RPE prompt at workout finish (one tap, 1–10) that fills `DayLog.training[].rpe` for sRPE load | Strength / Recovery | S | fits (sRPE is in scope) |
| Return-after-break handling: when the gap since the last session of an exercise is long, prefill from the last session but mark the prefill "last done N weeks ago" instead of assuming continuity | Strength | S | fits; no physiological detraining claim without an evidence level |
| "For time" benchmark (fixed work, record completion time; PB = fastest) | Strength / Cardio | M | needs owner decision: new set kind; cardio is 1.1 |
| Assessment week to set starting targets | Strength | S | fits as a convention (same as level test) |

- **Sources**:
  - https://www.freeletics.com/en/blog/posts/coach-feedback/ (read 2026-12-18)
  - https://www.freeletics.com/en/blog/posts/what-is-the-purpose-of-the-feedback-i-am-asked-to-give-after-each-workout (read 2026-12-18)
  - https://www.freeletics.com/en/blog/posts/how-freeletics-coach-gets-you/ (via search summary)
  - https://www.freeletics.com/en/blog/posts/the-freeletics-dictionary/ (via search summary)
  - https://help.freeletics.com/hc/en-us/articles/360008600540 (via search summary)
  - https://forum.freeletics.com/t/workouts-not-adapting-based-on-my-feedback/3027
  - https://forum.freeletics.com/t/when-you-haven%E2%80%99t-trained-for-a-really-long-time-freeletics-is-off/9086
  - https://forum.freeletics.com/t/cannot-provide-feeback-on-warmupcooldown-excersizes/13077
  - https://www.sensai.fit/blog/freeletics-review (via search summary)
  - https://apps.apple.com/us/app/id654810212 (via search summary)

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
| Climbing stats users ask for: sessions per week, flash grade, best grade per period, totals | Strength | M | wanted by Kuba (climbing features); part of the climbing log module, needs a spec decision |

- **Sources**:
  - https://apps.apple.com/us/app/id1324072645 (via search summary)
  - https://www.macrumors.com/2022/09/23/climbing-app-redpoint-apple-watch-ultra
  - https://appadvice.com/post/track-climbing-bolder-sessions-automatically-redpoint/772816
  - https://www.thecrag.com/en/article/applewatch

### TopLogger

- **What it is**: indoor-climbing logging platform by Koen Swinkels
  (Netherlands): iOS, Android and a web app at app.toplogger.nu. Free for
  climbers with no paid tier (App Store listing, CZ storefront, 4.8 from 39
  ratings); gyms pay for the setting and management side (one software
  roundup lists about EUR 75/month). Used by many bouldering gyms in the
  Netherlands, Germany, Denmark and the UK; whether Kuba's gyms use it was
  not checked. Rebuilt in December 2024 (iOS 6.0.2), social feed added in
  April 2025; latest iOS release in the CZ store is 7.6.2 (December 2025).
- **Use case & user**: gym climbers who tick off the gym's current problems
  and routes; gyms that publish their route set, plan resets and run
  competitions. Kuba can keep using it for exactly that.
- **Core features** (verified from the web app's English interface text and
  the App Store listing, 2026-12-18):
  - The gym's current boulders and routes on one interactive map of the
    hall or as a list, grouped by wall and colour circuit; filters for
    grade, colour, circuit, wall, setter, climbed / tried / to-do status,
    style tags (crimpy, dyno, technical, reachy, pumpy and more), and
    "suitable for short people".
  - Logging styles: top, flash, on-sight, red-point; repeats; number of
    tries; zones and "reached hold" for partial progress; top-rope vs lead
    for routes; logs can be moved to another date; a climb can be marked as
    a personal "project".
  - Grade votes from climbers (revealed after a delay), star ratings, beta
    videos from setters and users, comments that can be flagged as beta.
  - Statistics: sessions (bouldering, sport or combined) with a "top N
    average" grade, flash rate, on-sight rate and total height climbed; an
    all-time grade pyramid with an "include repeats" switch; grade grouping
    (none / medium / rough); weekly streaks.
  - Personal grading system: all grades shown in the system you choose
    (not for gyms with a custom grading system), with a "compare grading
    systems" view.
  - Gym rankings by grade (average of your best 10 ascents in the last few
    months at that gym) or by number of tops; privacy settings can keep you
    out of them.
  - Social feed, follows, kudos and comments; competitions (IFSC-style and
    custom scoring, multi-round, multi-gym, jury-only logging).
  - **Strava integration**: climbing sessions are uploaded to the user's
    Strava account automatically about an hour after the last logged
    ascent, and past sessions can be uploaded by hand.
- **Data export (checked 2026-12-18)**:
  - The web app's account settings offer email/password changes and a
    request for data removal (permanent deletion). Its English interface
    text contains no export, download or CSV option, and no public API is
    documented. The search found no TopLogger export guide either.
  - The web app talks to its own server through an undocumented GraphQL
    endpoint (path `/graphql` on app.toplogger.nu, seen in the public script
    files). We did not call it. Pulling a logbook through it would need
    Kuba's login and an unpublished interface, which is scraping by another
    name; not acceptable.
  - Two legitimate routes remain: (1) a GDPR data-access / portability
    request to TopLogger (a Dutch company, so the right applies; format not
    guaranteed); (2) TopLogger → Strava sync, then Strava's own account data
    export, which carries the session as an activity (what TopLogger writes
    into the activity, e.g. a list of tops and grades, is unknown until one
    synced activity is looked at).
- **UI & interaction**:
  - Map view of the hall: tap a wall, tap a problem, tick it; or a circuit
    list (fast when the gym uses colour circuits). "Smart multi-select"
    ticks several climbs at once.
  - What is "yet to be done" is shown against what you topped, which turns
    the gym's set into a checklist.
  - Rolling best-10 average turns noisy single sends into a stable grade
    level; the pyramid shows a demo graph while there are too few logs.
- **Strengths / complaints**: concept praised; complaints about slow
  loading, lag and an unresponsive map scroll; a 2026 CZ store review
  reports videos not loading.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Climbing log entry: grade (text in its own scale) + ordinal index, style (`flash`, `onsight`, `redpoint`, `repeat`, `attempt`), tries, optional zone/high point, optional gym, wall and colour | Strength | M | wanted by Kuba; needs a spec decision (D-number); storage change needs schema bump + migration test (rule 9) |
| Session view: number of tops, best-N average grade, flash rate, with the number of logs shown (TopLogger's "based on N logs" pattern) | Strength | S (after log) | fits as stated definitions (evidence `unknown`, they are conventions) |
| "Average grade of best 10 sends in the last 60 days" as the climbing progress line | Strength | S (after log) | fits as a stated convention |
| Grade pyramid chart: sends per grade, stacked by flash / redpoint, repeats on or off | Strength | S (after log) | fits |
| Import a TopLogger logbook | Strength | M | blocked: no export exists; revisit if a GDPR export or a Strava export file shows usable fields. Must be a file import (D2), never an API or scrape |
| Import Strava's account export (activities file) to bring in TopLogger-synced climbing sessions with date and duration | Strength / Recovery | M | needs owner decision: a local file, no Strava account link; check fields on a real export first |
| Pull the gym's route set from TopLogger | Strength | L | conflicts: online dependency and an unpublished interface; Kuba uses TopLogger for this anyway |
| Gym ranking, kudos, feed | Cross-cutting | — | conflicts: social/accounts out of scope (D2); personal bests only |

- **Sources**:
  - https://apps.apple.com/cz/app/toplogger/id1289479862?l=en-GB (read 2026-12-18)
  - https://app.toplogger.nu (web app shell and its public English interface text, read 2026-12-18)
  - https://apps.apple.com/au/app/toplogger/id1289479862 (via search summary)
  - https://app.toplogger.nu/en-us/bossche-boulders/gym/rankings (via search summary)
  - https://alternativeto.net/software/toplogger/about
  - https://www.guideflow.com/blog/climbing-gym-software
  - https://climbingbusinessjournal.com/apps-for-routesetting-management-in-2022

### Boulderama

- **What it is** (corrected 2026-12-18): **Boulderama is a Czech spray-wall
  app, not a gym.** boulderama.cz is the product site of *Boulderama – Spray
  Wall Manager* by the Czech developer Pavel Kratochvíl: iOS (iOS 15.6+,
  also iPad and Apple-silicon Macs) and Android. Free for climbers, no ads;
  gyms pay to put their walls in (one-off "premium" setup from 2,500 CZK
  for a wall with up to 500 holds to 6,000 CZK for 2,000 holds, or a
  self-managed subscription of 250 CZK/month for the first wall and
  150 CZK/month per extra wall). First release early 2025; version 4.2
  (November 2026); 2 ratings (5.0) and rank 170 in Sports on the CZ store.
  Interface in English, site in English and Czech. The earlier guess (a
  gym in Klagenfurt, Austria) is withdrawn. Which Czech gyms use it is not
  listed on the site.
- **Use case & user**: climbers training on a spray wall (a steep wall
  densely covered in holds, at a gym or at home) who want to set, share and
  repeat problems on it; gym owners who want their spray or training wall
  in an app. It does the job Kilter / Moon / Stōkt-type board apps do, for
  any wall.
- **Core features** (site and store listing):
  - Create a problem by marking holds on a photo of the wall: either tap
    precise hold outlines prepared by Boulderama (premium setup) or draw
    circles on photos the gym uploads itself (subscription). Multi-angle
    walls supported.
  - Discover problems: filter by grade, style and popularity; persistent
    filters; hide problems nobody has climbed; exclude ones you have done;
    collections; "boulder generation" (automatic problem creation).
  - Log ascents and attempts; private attempts and notes; an optional grade
    opinion with each ascent; a statistics page in the profile.
  - Leaderboards (weekly, monthly, all-time, with points), likes,
    comments with mentions, follows, notifications for a followed problem;
    competition mode.
  - Gym side: wall management, route setting, usage insights (popular
    problems, ascent counts).
- **Grading**: grades are attached to problems and climbers can vote on
  them; the site does not say which scale (Font is usual for spray walls,
  not confirmed). No colour circuits (problems are hold sets, not taped
  colours).
- **Data export**: none mentioned on the site or in the release notes.
- **UI & interaction**: dark theme with a red accent; three-step flow shown
  on the site (filter by grade → browse and pick → open details and climb);
  hold marking by tap or draw. Release notes credit feature requests to
  named users, which suggests a small, responsive developer.
- **Strengths / complaints**: too few reviews to judge; frequent releases
  (about monthly in 2026).
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Optional `venue` / `wall` on climbing sessions (free text with a recent list: gym, spray wall, board, outdoor) | Cross-cutting | S | fits |
| Spray-wall and board sessions logged like gym climbs (grade, style, tries) with the wall as context, so board grades are not mixed with gym circuits in charts | Strength | S (inside the climbing log) | fits once the climbing log exists |
| Separate "board / spray wall" grade line from the gym line (different grading cultures) | Strength | S | fits as a convention |
| Set and share problems on a wall photo | Strength | L | conflicts: needs image hold-marking and sharing (social, backend); Boulderama does it |
| Leaderboards and points | Cross-cutting | — | conflicts: social features out of scope |

- **Sources**:
  - https://boulderama.cz (page and its public script text, read 2026-12-18)
  - https://apps.apple.com/cz/app/boulderama-spray-wall-manager/id6741384631 (read 2026-12-18)

## Running app (out of category)

### Perform (running, discontinued)

- **What it is**: per Kuba (2026-12-18), a running app that changed the
  tempo of the music to match the runner's steps per minute; it is no
  longer in the App Store. We could not identify the exact product: searches
  for a discontinued "Perform" running or tempo app found nothing, only live
  apps in the same category (TrailMix, PaceDJ, CadenceSync, Runifier,
  BeatSteps) and Spotify's retired Running mode, which detected cadence from
  the phone's sensors and picked music to match. Description below is for
  the category. The earlier HRV-score guess is withdrawn.
- **Use case & user**: runners who want their stride and the beat locked
  together, either to hold a target cadence or simply to make easy runs
  feel smoother.
- **Core features (category)**: cadence measured from the phone or watch
  motion sensors; songs sped up or slowed down without changing pitch (or
  chosen by BPM) to match the cadence or a target; target-cadence and
  interval modes; works with the user's own music library.
- **UI & interaction (category)**: a big live cadence number and the
  current BPM, one control for the target, otherwise eyes-free audio.
- **Strengths / complaints**: not findable for Perform itself.
- **Ideas for us**: little, as music and cadence are outside our pillars.

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Log runs as training sessions with duration × session RPE (sRPE load), like any other session | Strength / Recovery | S | fits now (type `other`, or `run` when the 1.1 cardio module adds types) |
| Running workouts (duration, distance, HR) from the 1.1 Apple Health XML import, deduplicated against manual entries | Cardio | S (inside the importer) | fits 1.1 items 1 and 9 |
| Cadence from steps during a run as a descriptive number | Cardio | M | needs owner decision; no evidence graded on cadence targets (`unknown`) |
| Music tempo matching | — | L | out of scope: audio playback and live sensors in a PWA |

- **Sources**:
  - https://community.spotify.com/t5/Content-Questions/Retirement-of-our-Running-Feature/td-p/4383603 (via search summary)
  - https://apps.apple.com/us/app/trailmix/id647651691 (via search summary)
  - https://apps.apple.com/us/app/pacedj-bpm-running-music/id446225183 (via search summary)
  - https://apps.apple.com/app/cadencesync/id6747299816 (via search summary)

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
| Records | Longest hold at a load (or with least assistance); load at a hold time (hangboard: most added load for a 7–10 s hang). No e1RM for holds. For comparison, Hevy keeps a single "best time" record for duration exercises (verified on help.hevyapp.com, 2026-12-18); load-aware hold records would go further. |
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
  spec §3 or the 1.1 list. Kuba confirmed on 2026-12-18 that climbing is his
  preferred sport and that he wants climbing features, so this is no longer
  a question of whether but of when: it needs a new decision (D-number) and
  a place in the roadmap. Because TopLogger already handles the gym's route
  set, the module can stay small: session-level climbing log, grades in own
  scale + ordinal index, pyramid and best-N line, hangboard and other holds
  via timed sets, and climbing load next to strength and sleep.

## Ideas ranked

| # | Idea | Rationale |
| --- | --- | --- |
| 1 | Timed sets: `Exercise.metric`, `durationSec`, hold timer, hold records | Biggest gap vs. every bodyweight app; also unlocks hangboard (core climbing training) and mobility logging; fits the strength pillar with a schema bump |
| 2 | Session RPE at workout finish + `climbing` training type | Small change; makes sRPE load complete for strength and climbing sessions; evidence base already in scope (Foster 2001) |
| 3 | Climbing log module: grade in own scale + ordinal index, style (flash / onsight / redpoint / repeat), tries, venue or wall; grade pyramid; best-10-in-60-days line with log count | Kuba's preferred sport and an explicit wish; covers what TopLogger and Boulderama do not (climbing next to strength, sleep and energy); needs a D-number and roadmap slot |
| 4 | Progression chains with "easier / harder variation" swap | Honest progress view for bodyweight skills where e1RM does not apply; fixes the "levels too steep" complaint by letting the user step between rungs |
| 5 | Per-set-RIR-driven next-session suggestion (1.1 planning) | Finer than even Freeletics' per-exercise rating; uses data we already collect; labelled heuristic `low` |
| 6 | Timers based on absolute start time + auto-advance for timed items | Top complaint in Thenx reviews; cheap because the rest timer already works this way |
| 7 | Apple Health XML import maps Climbing and Running workouts (from Redpoint / Watch) | Gets climbing and run duration and HR with no third-party integration; already planned (1.1 item 1) |
| 8 | Climbing data import from a file, once one exists (TopLogger GDPR export or Strava account export) | Saves re-typing Kuba's history; blocked until a real file shows usable fields; never via API or scraping |
| 9 | Level / baseline test (max reps or max hold) to seed routine targets | Simple onboarding for bodyweight routines; convention, labelled |
| 10 | Equipment profile and exercise equipment tags; return-after-break prefill note | Cheap filter for home or travel training; addresses the long-break complaint without claiming a detraining rate |

## Open questions for Kuba

Answered on 2026-12-18 (spec D28, D29): timed holds go into the logger
(M3e); weighted pull-ups and dips use the trend weight as body weight
(quality `estimated`); climbing is Kuba's main sport and gets its own
module (M3f), with TopLogger used separately.

1. **Grades**: which grade scale do your gyms use (Font, V, French, UIAA,
   colour circuits)? Do you also climb outdoors or on boards (Kilter, Moon,
   a spray wall)? This decides the scales the climbing log must support.
2. **Climbing log depth** (climbing features approved 2026-12-18, D29): is a per-session entry enough to start (duration,
   RPE, number of tops, hardest send, venue), or do you want every problem
   (grade, style, tries) from day one?
3. **TopLogger history**: TopLogger has no export button. Do you want us to
   pursue (a) a GDPR data-access request to TopLogger, or (b) connecting
   TopLogger to Strava and later importing Strava's account export? Both
   need one real file to check before an adapter is planned. Or is your
   history not worth importing?
4. **Boulderama**: do you climb on a spray wall that uses Boulderama, and at
   which gym? Its 4.0 release notes credit two filter features to a user
   named Kuba: was that you? If you are in touch with the developer, an
   ascent export would make an import possible.
5. **Calisthenics skills**: are you training any skill progressions
   (handstand, levers, planche, muscle-up)? If yes, which, so the seeded
   progression chains match what you do.
6. **Running**: do you run? If yes, is a session entry (duration, RPE) enough
   until the 1.1 cardio module?
