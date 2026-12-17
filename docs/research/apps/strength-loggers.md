# Strength-training logger apps (research part A1)

Scope: twelve strength-logging products from Kuba's *Performance Tracker* list
(Hevy, Strong, Boostcamp, Liftoff, Rep Up, SmartGym, JeFit, Gym Rat, Caliber,
Motra, LifeApp and the open-source Hevy Dashboard). Our app already has a
Hevy-like logger (M3c: routines, supersets, prefill, rest timer, records, e1RM
range chart, weekly hard sets, Hevy CSV import), so this file looks at what
these apps do **beyond** that: progress analytics, muscle maps, programme and
progression logic, calculators, watch apps, record celebration, how e1RM is
shown, deloads, exercise media and onboarding. Products are described in our
own words (D25); vendor claims are marked as such; nothing here is evidence
for a physiological rule (D26).

Date: 2026-12-17. Sources: web search (app-store listings, vendor help and
feature pages, review sites, news) + raw.githubusercontent.com (Hevy Dashboard
source). The app sites themselves (hevyapp.com, help.hevyapp.com, jefit.com,
caliberstrong.com, gymrat-app.com, reddit) were not reachable from the
container, so their content is known only through search-result summaries.
Reddit complaint threads could not be read directly; user sentiment is
therefore thinner than hoped and comes mostly from store reviews.

## Key takeaways for our app

1. **Calculators are the cheapest big win.** A plate calculator (plates per
   side from bar weight and the gym's plate set) and a warm-up set generator
   (percent ramp to the first working set, rounded to loadable weights) exist
   in Hevy and Strong (Strong puts them behind Pro, Boostcamp limits free use).
   Both are pure functions, fit `src/engines/strength/`, and save time
   between sets.
2. **Exercise detail as a metric switcher.** Hevy lists records under the
   chart (heaviest load, e1RM, best set volume, session volume, total reps);
   tapping one re-plots the chart. We have the e1RM chart with a range band;
   adding metric chips and a "best load per rep count" table reuses existing
   engine output.
3. **Use our own weight trend for bodyweight lifts.** Hevy needs a manually
   entered bodyweight and silently drops volume without it; Hevy Dashboard
   pulls imported body measurements into bodyweight-exercise load. We already
   log morning weight and compute a trend, so pull-ups and dips can get a load
   and an e1RM, labelled `estimated`. Our M3c demo lists this as not done.
4. **A body map of weekly hard sets, not "recovery".** Hevy shades trained
   muscles for the last 7 days; JeFit's map also shows a per-muscle recovery
   percentage and time. The shading is useful; the recovery percentage
   conflicts with AGENTS rule 6. Honest variant: shade by hard sets this week
   (direct 1, indirect 0.5) with the number on tap.
5. **Progression for 1.1 has a clear, simple reference.** Hevy Trainer
   (Pro, 2026) uses rep-range (double) progression and a scheduled deload
   every 6 weeks at −40 % load; Boostcamp uses %1RM sets computed from entered
   maxes and rounded to plate steps, with repeating or periodised weeks;
   SmartGym lets users stop the trainer from swapping exercises. These all map
   onto D14's 1.1 plan; deloads must stay labelled low-evidence heuristics.
6. **Separate "record" from "PR" to avoid noise.** Hevy shows a live banner
   and a medal only for headline PRs (heaviest, e1RM, best volume) and keeps
   "best load for N reps" as quieter set records. Our M3c logger flags every
   beaten record the same way.
7. **Scores and ranks are the industry norm and conflict with rule 6.**
   Caliber Strength Score (100–600 tiers), Liftoff ranks (Wood→Olympian, 1–1000
   per set), Boostcamp Strength Score and JeFit NSPI (0–100) are all opaque
   composite scores; Liftoff's main complaint is that users cannot see the
   formula. Honest variant: e1RM change versus the user's own 8-week baseline,
   optionally e1RM ÷ trend bodyweight with the formula shown.
8. **"Offline, minimal, no social" is a real niche.** Gym Rat (Czech, iPhone)
   sells exactly that; LifeApp and the r/Hevy thread show people who use Hevy
   only as a logger and ignore the feed. This supports our local-first stance.
9. **Watch apps are a gap we cannot close as a PWA.** Strong, Hevy, SmartGym
   and Motra all lean on Apple Watch (logging, heart rate, auto rep counting).
   A PWA cannot run on watchOS; anything here needs a native wrapper and is
   out of scope (wearable APIs). Hevy's best-known timer complaint (no sound
   when the app is in the background) also applies to us on iOS.
10. **Data portability builds trust.** Hevy's free CSV export spawned several
    third-party dashboards (Hevy Dashboard, LiftShift, Hevy-Progress). Our
    full JSON/CSV export (D4) already covers this; a monthly summary screen like
    Hevy Dashboard's is a small extra.

## Feature presence at a glance

| Feature | Hevy | Strong | Boostcamp | Liftoff | SmartGym | JeFit | Gym Rat | Caliber | Motra | Ours (M3c) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Previous-session values while logging | yes | yes | yes | yes | yes | yes | yes | yes | yes | yes (prefill) |
| e1RM chart | yes (formula not stated) | yes (Brzycki, Pro) | Pro | via rank | yes | yes | unclear | via score | unclear | yes, with range |
| Live PR banner | yes (opt-in) | records list | Pro records | rank-up | unclear | unclear | PR list | unclear | unclear | "record" tag |
| Muscle map | 7-day heatmap | no | Pro muscle tracker | onboarding only | no | BodyMap + recovery % | no | Strength Balance | "recovery %" | no (table) |
| Sets per muscle chart | yes (free 3 months) | no | Pro | unclear | no | yes | no | no | no | yes (8 weeks) |
| Warm-up calculator | yes | yes (Pro) | no | no | stretches | unclear | no | no | no | no |
| Plate calculator | yes | yes (Pro) | 10 free uses | no | unclear | unclear | no | no | no | no |
| Programme / progression engine | Trainer (Pro) | no | %1RM builder, auto (Pro) | no | Smart Trainer | AI overload (Elite) | plans (Premium) | human coach (paid) | AI weights | 1.1 |
| Composite score / rank | no | no | Strength Score | ranks | no | NSPI | no | Strength Score | no | no (rule 6) |
| Watch app | Apple + Wear OS | Apple | unclear | no | Apple, standalone | yes | no | unclear | Apple, auto reps | no (PWA) |
| Social / backend needed | feed, follows | no | community | leaderboards | Strava | community | no | coaching | account | none |
| CSV export | yes (free) | yes | unclear | unclear | unclear | unclear | unclear | unclear | unclear | JSON + CSV |

"unclear" means the sources found did not say.

## Apps

### Hevy

- **What it is**: iOS, Android, web, Apple Watch and Wear OS logger by Hevy
  Studios. Free tier with limits (help centre: 4 routines, 7 custom
  exercises, charts limited to 3 months); Pro at about USD 3/month, 24/year or
  75 lifetime (US store; prices differ by source). Pro adds Hevy Trainer
  (2026).
- **Use case & user**: gym lifters who already know what they want to do and
  need fast logging plus progress charts; social feed optional.
- **Core features**:
  - Logger with previous-set values, set types (warm-up, drop, failure),
    supersets, auto-starting rest timer, notes. A 2026 update (3.2.x) rebuilt
    notes so they can be pinned to an exercise, a routine or one workout.
  - Exercise detail: chart plus a records list (heaviest load, e1RM, best set
    volume, session volume, total reps); tap a record to re-plot it. A
    separate "set records" table holds the best load for each rep count.
    History tab lists every session of that exercise.
  - Statistics tab: a 7-day body heatmap (trained muscles shaded, blue in
    their marketing), sets per muscle group by week, month or year, and a
    period-comparison muscle distribution chart with workouts, duration,
    volume and sets.
  - Live PR notification (opt-in in Settings → Workouts): a banner when a
    ticked set beats a PR, then a medal on that set and in the saved workout.
    Set records do not trigger the banner.
  - Percentage warm-up calculator (method editable, plate rounding for
    barbell lifts); plate calculator.
  - Bodyweight handling: bodyweight, assisted and weighted-bodyweight types;
    library exercises add the user's entered bodyweight to volume, custom
    ones never do, and with no bodyweight entered there is no volume.
  - Hevy Trainer (Pro, February 2026): onboarding asks goal, experience,
    equipment, frequency, session length and muscle emphasis, then builds a
    programme with sets, rep ranges, rest and starting loads. Load goes up only
    when all sets reach the top of the rep range; a deload every 6 weeks drops
    suggested loads by 40 % with sets and reps unchanged. Hevy says the
    generator is an algorithm, not AI.
  - Apple Watch: routines synced to the watch, set logging, heart rate,
    complications; Wear OS can log sets but not create routines.
  - Free CSV export of workouts and measurements.
  - Social: follow, feed, likes, share cards; profile and workouts can be set
    private.
- **UI & interaction**:
  - Adding a set is one tap, editing load and reps about two (review site).
    Previous values sit next to each set.
  - 2026 redesign follows platform design languages (iOS Liquid Glass,
    Material 3 on Android) per their July 2026 community update.
  - Records are listed directly under the chart so the chart and its numbers
    share one screen.
  - Hevy publishes quarterly community updates and says many changes come from
    Reddit and in-app feedback.
- **Strengths / complaints**:
  - Praised: clean, minimal UI; generous free tier compared with Strong; good
    charts; Android and web parity; reviewers name it the benchmark for simple
    watch logging.
  - Complaints: the rest timer makes no sound when the user is in another app,
    and some report it muted or switching off; one rest length per exercise,
    no per-set presets (Strong has them); chart history and routine count
    paywalled; bodyweight volume confusing for custom exercises; some users
    feel limited when running structured programmes; Strong is often called
    faster for in-gym logging; Garmin integration missing.
  - Store reviewers who ignore the social side still use it happily as a
    logger, which matches the r/Hevy thread Kuba linked.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Exercise detail: metric chips (e1RM range, heaviest load, best set volume, session volume, total reps) on one chart, records listed under it | Strength | S | fits; e1RM keeps its band and confidence |
| Two record tiers: headline PR (banner at ✓, summary at finish) vs set record (quiet, in the table) | Strength | S | fits |
| Percentage warm-up generator with plate rounding, inserted as warm-up sets | Strength | S | fits; the ramp is a convention, evidence low (feature-summary has only static-hold guidance) |
| Plate calculator from bar weight and own plate inventory, shown on tap of the load | Strength | S | fits; pure engine |
| 7-day / this-week muscle map shaded by hard sets (direct 1, indirect 0.5), number on tap | Strength | M | fits; own SVG artwork, no copied figure; no recovery wording |
| Bodyweight lifts take the morning weight trend as load (`estimated`), so pull-ups get volume and e1RM | Strength + Energy | S–M | fits; closes an M3c "not done" item |
| Notes pinned to exercise, routine item or one workout | Strength | S | fits |
| Per-set rest presets (e.g. longer after the top set) | Strength | S | needs owner decision (D27 has routine item > exercise > default) |
| Rep-range progression suggestion for 1.1, "all sets at top of range → add one load step" | Strength | M | fits D14 1.1; label low |
| Scheduled deload every N weeks at −X % | Strength | M | needs owner decision; only as a labelled low-evidence heuristic (D14) |
| Social feed, follows, share cards | — | L | conflicts: social/backend out of scope (rule 8) |
| Watch app | — | L | conflicts: needs native app and wearable integration (out of scope) |

- **Sources**:
  - https://www.hevyapp.com/hevy-pricing-comparison/
  - https://aitoolsbakery.com/blog/hevy-review/
  - https://repreturn.com/hevy-app-review/
  - https://help.hevyapp.com/hc/en-us/articles/35702030346903-Hevy-Statistics-Explained-Track-Your-Training-Progress-and-Muscle-Growth
  - https://www.hevyapp.com/features/muscle-group-workout-chart/
  - https://help.hevyapp.com/hc/en-us/articles/35382889578135-Exercise-Performance-Tracking-in-Library-Weight-Bodyweight-Cardio-and-Duration-Based-Exercises
  - https://help.hevyapp.com/hc/en-us/articles/38279531346455-Set-Records-vs-Personal-Records
  - https://help.hevyapp.com/hc/en-us/articles/36012016405655-Hevy-Live-PR-Notifications-Get-Instant-Updates-on-Your-Best-Lifts
  - https://help.hevyapp.com/hc/en-us/articles/35650921359639-How-to-Use-the-Warm-Up-Calculator-for-Percentage-Based-Warm-Up-Sets
  - https://help.hevyapp.com/hc/en-us/articles/38387131819799-Weighted-Bodyweight-Exercises-Is-Bodyweight-Included-in-Volume
  - https://help.hevyapp.com/hc/en-us/articles/38385724273047-Hevy-Trainer-Explained-How-It-Builds-Your-Workout-Program
  - https://www.hevyapp.com/features/hevy-trainer/
  - https://www.hevyapp.com/community-updates/july-26/
  - https://www.hevyapp.com/community-updates/october-26/
  - https://www.apkmirror.com/apk/hevy-gym-workout-tracker/hevy-gym-log-workout-tracker
  - https://www.whistleout.com/CellPhones/Apps/hevy-app-review
  - https://dr-muscle.com/hevy-workout-app-review/
  - https://www.hevyapp.com/compare/strong/
  - https://help.hevyapp.com/hc/en-us/articles/35688036014231-Hevy-App-Social-Guide-Connect-Follow-and-Share-Your-Workouts
  - https://apps.apple.com/app/id1458862350
  - https://feedback.bevel.health/feature-requests/p/strength-trainer-ui
  - https://forums.garmin.com/apps-software/mobile-apps-web/f/garmin-connect-web/418320/strength-training-integration-with-hevy-app-improved-workout-tracking-experience/2020490
  - https://reddgrow.ai/directory/fitness-health/hevy

### Strong

- **What it is**: iOS (with Apple Watch) and Android logger, one of the oldest
  in the category. Free tier caps saved routines at 3; Strong PRO (monthly,
  yearly or lifetime, about USD 120 lifetime on the store) unlocks unlimited
  routines, all charts, body measurements, and the plate and warm-up
  calculators.
- **Use case & user**: lifters who want a private, fast, no-social log.
- **Core features**: logger with previous values; rest timer; e1RM (reviews
  say Brzycki) and volume charts; records timeline; warm-up calculator that
  proposes warm-up loads; plate calculator; workout notes and progress photos;
  metric and imperial; Apple Watch logging with live sync.
- **UI & interaction**: frequently called the most polished timer and
  in-workout UX; a Reddit user quoted in a review says Strong is "just faster"
  for logging sets. Rest timer can be preset per set (per Hevy's own
  comparison page).
- **Strengths / complaints**: praised for speed, polish and a mature watch
  app (some leave the phone at home). Complaints: watch–phone sync losing
  completed sets (fixes promised by the developer), the Android app trails
  iOS, and most analytics behind PRO.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Name the e1RM formula in the UI (we already state formula and rep range per spec) | Strength | S | fits; already required |
| Calculators reachable from the load field in one tap | Strength | S | fits |
| Progress photos attached to a workout or a date | Cross-cutting | M | needs owner decision: photos in IndexedDB grow backups; no analysis of photos |
| Measure Strong's tap count as our speed benchmark (≤ 3 taps per set already matches) | Strength | S | fits |

- **Sources**:
  - https://apps.apple.com/app/strong/id464254577
  - https://apps.apple.com/gb/app/id464254577
  - https://www.sensai.fit/blog/strong-app-review-2026
  - https://repreturn.com/strong-app-vs-hevy/
  - https://lastlift.pages.dev/articles/hevy-vs-strong/
  - https://www.hevyapp.com/compare/strong/
  - https://www.corahealth.app/blog/best-workout-tracker-reddit

### Boostcamp

- **What it is**: iOS and Android app built around a large programme library
  (counts range from 130+ to 14,000+ by source, including user programmes).
  Free logging, programme library and custom builder; Pro (about USD 5–15 a
  month, sources disagree) adds coach-exclusive programmes, Auto Progression,
  muscle tracker, exercise analytics and per-exercise records and charts.
- **Use case & user**: intermediate lifters who want to run a known
  programme (powerlifting, hypertrophy, coach-written) without a spreadsheet.
- **Core features**:
  - Programme builder: up to 18 weeks, 7 days a week; intensity as RPE, RPE
    range or %1RM; "repeating weeks" (one weekly template) or "periodised
    weeks" (each week written separately).
  - Weights for % sets are computed from the maxes the user enters and
    rounded to a loadable step (the example rounds to 5 lb).
  - Auto Progression (Pro): updates targets between sessions from what was
    actually lifted; rep ranges for accessories, % for main lifts.
  - RPE/RIR stored per set with block averages; auto rest timer per exercise;
    weekly report; Strength Score; plate calculator (10 free uses);
    community feed added later.
- **UI & interaction**: programme pages show the week/day structure before
  starting; the logger then pre-fills the prescribed loads. Reviewers say it
  suits experienced lifters and that instructions are not always clear.
- **Strengths / complaints**: praised for free access to well-known
  programmes. Complaints (aggregator, unverified): bugs saving workouts,
  limited customisation for non-coaches, paywalled plate calculator.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Routine targets as %e1RM or RIR, computed from the current e1RM lower bound and rounded to the load step | Strength | M | fits D14 1.1; show that the target inherits e1RM uncertainty |
| Repeating vs periodised weeks in a 1.1 "block" (routine set with week index) | Strength | M | fits 1.1 planning; storage change needs a Dexie bump |
| Average logged RIR per exercise per block, next to the target | Strength | S | fits; descriptive |
| Programme marketplace and community | — | L | conflicts: social/backend; also copyright of coach programmes |

- **Sources**:
  - https://boostcamp.app/features
  - https://www.boostcamp.app/features/program-builder
  - https://www.boostcamp.app/features/rest-timer
  - https://www.boostcamp.app/features/rpe-logging
  - https://www.garagegymreviews.com/boostcamp-review
  - https://fortune.com/article/boostcamp-review/
  - https://androidexperto.com/apps/boostcamp/
  - https://appshunter.io/ios/app/1529354455
  - https://apps.apple.com/app/id1529354455

### Liftoff (Ranked Gym Workouts)

- **What it is**: iOS and Android tracker by Liftoff Labs (Montreal), about
  4.8 stars from 100k+ US ratings. Free logging with ranks, streaks and
  leaderboards; Pro (about USD 4–15 a month or 40–80 a year, no lifetime)
  adds advanced analysis, unlimited tracking and cosmetic items.
- **Use case & user**: younger, motivation-driven lifters who want a game:
  ranks per lift, streaks and competition with friends.
- **Core features**: every logged set is scored 1–1000 for the user's
  bodyweight and sex and placed in one of nine tiers (Wood, Bronze, Silver,
  Gold, Platinum, Diamond, Champion, Titan, Olympian; per a third-party
  review); per-muscle ranks; streaks; leaderboards; exercise tutorials with an
  animation that highlights the worked muscles; 400–600 exercises.
- **UI & interaction**: long onboarding quiz (experience, session length,
  weekly frequency, which muscles were trained, reminder time, notification
  permission) before a soft paywall with a 7-day trial and a visible
  billing timeline; rank badges on sets; streak widget.
- **Strengths / complaints**: users say ranks make training fun. Complaints:
  rank formula hidden and inconsistent between lifts (a deadlift rank three
  tiers away from a lat pulldown rank), weight favoured over reps, premium
  price, crashes after updates.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Per-lift "rank" | Strength | M | conflicts: score dressed up as physiology (rule 6), population norms of unknown source. Honest variant: e1RM change vs own 8-week baseline, with range |
| Muscle highlight on the exercise card (which muscles the exercise counts toward, direct vs indirect) | Strength | S | fits; reuses our muscle mapping |
| Streaks | Cross-cutting | S | needs owner decision: streaks reward frequency, not outcome; maybe "logged days x/7" (already in the energy weekly table) instead |
| Leaderboards | — | L | conflicts: social/backend |

- **Sources**:
  - https://apps.apple.com/us/app/liftoff-ranked-gym-workouts/id6448081563
  - https://www.sensai.fit/blog/liftoff-vs-lyfta-vs-hevy-2026
  - https://www.sensai.fit/blog/liftoff-review
  - https://screensdesign.com/apps/liftoff-ranked-gym-workouts/
  - https://screensdesign.com/showcase/liftoff-ranked-gym-workouts
  - https://adapty.io/paywall-library/liftoff/
  - https://justuseapp.com/en/app/6448081563/gymbros-workout-tracker/reviews
  - https://grand-screen.com/apps/liftoff-ranked-gym-workouts/reviews/

### Rep Up (identity uncertain)

- **What it is**: two candidates. (a) *Rep Up for Watch* (Apple Watch and
  iPhone): counts reps from wrist motion, taps the wrist at the goal rep or
  every five reps, detects when the set stops; 15 free workouts, paid extras.
  (b) *RepUp* on Google Play (`com.repup.app`): a small progression tracker
  with "smart targets" for progressive overload; no detail on how targets are
  set. Best guess: (a), because the list groups it with watch-centred apps
  (SmartGym, Motra); confidence low.
- **Use case & user**: (a) hands-free rep counting; (b) basic logging with
  next-session targets.
- **Core features / UI**: (a) haptic cue at the target rep, automatic set
  end; phone use needs an armband. (b) not documented.
- **Strengths / complaints**: no reviews found.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Motion-based rep counting | — | L | conflicts: needs a watch/sensor integration (out of scope 1.0) |
| "Next target" line under each set (b) | Strength | S | fits 1.1 progression; must show the rule used |

- **Sources**:
  - https://apps.apple.com/us/app/rep-up-for-watch/id1441746257
  - https://play.google.com/store/apps/details?id=com.repup.app

### SmartGym

- **What it is**: iOS and Apple Watch app (former Apple Watch app of the
  year); free with Premium/Premium+ subscriptions (about USD 10/month or
  60/year) and a one-time unlock option. Watch app runs standalone without
  iPhone or internet.
- **Use case & user**: Apple-ecosystem users who want a generated plan they
  can run from the wrist.
- **Core features**: Smart Trainer builds routines from equipment and goals,
  then adjusts weights, reps and exercises after each session from logged
  performance; option to stop it from replacing exercises; warm-up and
  cool-down stretch suggestions from the muscles in the routine; workout
  effort feeding Apple's training load; Apple Health, Strava sync; optional
  alternative iPhone logging interface; drafts saved.
- **UI & interaction**: prominent "smart action" button that does the next
  logical step; watch summary screen and Smart Stack widgets.
- **Strengths / complaints**: praised for the standalone watch app and for
  building own programmes with history. Complaints: weak flow from one
  exercise to the next on the watch, rest countdown sometimes skipped, no way
  to exclude exercises, iPhone and watch UI called lacking by some.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Any 1.1 progression engine keeps exercises fixed by default; swapping is a separate, explicit action | Strength | S | fits; same exercises are needed to measure progress |
| One "next step" button in the logger (tick set → start rest → jump to next exercise) | Strength | S | fits; check against the ≤ 3 taps rule |
| Warm-up mobility suggestion from routine muscles | Strength | S | needs owner decision; evidence for the content must be graded first |
| Standalone watch app | — | L | conflicts: native app (out of scope) |

- **Sources**:
  - https://apps.apple.com/app/id922744883
  - https://apps.apple.com/us/app/-/id922744883
  - https://smartgymapp.com/features
  - https://smartgymapp.com/reviews

### JeFit

- **What it is**: long-running iOS, Android and web app with a community;
  free tier, Premium (about USD 13/month or 70/year) and Elite for full AI
  features.
- **Use case & user**: lifters who want a big exercise library, ready plans
  and, lately, automatic weight/rep suggestions.
- **Core features**:
  - Library of 1,300–1,400+ exercises mapped to 10 muscle groups and 38
    muscles, filterable by body part, equipment and training type; HD demo
    videos playable from inside a workout.
  - Muscle recovery chart (Progress → Body): muscles shaded by how recently
    they were trained, each with a recovery rate and time, computed from logs
    only; free.
  - BodyMap: what a workout actually trained; basic on the workout summary,
    interactive with percentage breakdowns in Elite.
  - Progressive Overload System (staged rollout): suggests next load and reps
    from past logs.
  - NSPI: a weekly 0–100 score combining strength gains, volume, movement
    balance and consistency (Elite). Vendor claims it predicted tested 1RM
    within 3 %, with no published method.
- **UI & interaction**: dense, feature-heavy screens; slowed "calculating"
  animations annoyed at least one reviewer.
- **Strengths / complaints**: praised for library size and features.
  Complaints: learning curve, dated interface, the body map looked like a bug
  to one user, paywalled AI features.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Finer muscle mapping (more than our current groups) to drive the body map | Strength | M | needs owner decision: more muscles = more mapping work per exercise; storage change |
| Library filter chips: muscle, equipment, pattern | Strength | S | fits |
| Recovery percentage / time per muscle | Recovery | M | conflicts: rule 6 (no cited basis). Honest variant: "last trained 3 days ago, 6 hard sets" |
| NSPI-style composite weekly score | Cross-cutting | M | conflicts: rule 6; show its parts separately instead (e1RM trend, sets/week, sessions/week) |
| Exercise demo videos | Strength | L | needs owner decision: no copying (D25); text cues or outbound links only |

- **Sources**:
  - https://www.jefit.com/features/bodymap
  - https://www.jefit.com/features/muscle-recovery
  - https://www.jefit.com/features/exercise-library
  - https://www.jefit.com/blog/introducing-bodymap-a-smarter-way-to-visualize-your-training
  - https://www.jefit.com/post/127726529/here-we-go-another-crap-introduced-by-jefit-recently-so-called-body-map-how-is
  - https://www.jefit.com/blog/the-new-era-of-jefit-the-progressive-overload-system
  - https://jefit.com/blog/the-north-star-progress-index-nspi
  - https://www.jefit.com/blog/best-strength-training-apps-for-2026-7-options-tested-by-lifters
  - https://play.google.com/store/apps/details?id=je.fit

### Gym Rat (Czech)

- **What it is**: *GymRat App* for iPhone (iOS 17.6+) by SudeTech Studio
  s.r.o. (Czech company); legal links on the store page point to
  gymrat-app.com, which matches Kuba's link. Free with Premium (about USD 5 a
  month, 20 per three months, 35 a year). Store privacy label says no data
  collected. Too few ratings to show a score. Confidence it is the right app:
  high.
- **Use case & user**: lifters tired of cluttered, social-style fitness apps
  who want a quiet, offline log.
- **Core features**: log sets, reps and load; last session's values shown
  before each set; PRs, volume trends and weight history charts that show
  progress or stalls; works fully offline. Premium: unlimited custom
  exercises and templates, unlimited history, training plans, statistics.
- **UI & interaction**: positioned as minimalist and distraction-free; no
  further UI detail found (the website was not reachable).
- **Strengths / complaints**: none published yet.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Local, offline, no-account positioning and copy | Cross-cutting | S | fits; it is our design already (D2) |
| Czech localisation of exercise names later | Cross-cutting | M | needs owner decision (style rule: UI strings in English) |

- **Sources**:
  - https://apps.apple.com/app/id6755660742
  - https://chrome-stats.com/d/id6755660742

### Caliber

- **What it is**: iOS and Android strength app by Caliber (US). Free app
  with unlimited workouts, 600+ exercises with tutorials and curated plans;
  paid tiers are human coaching (group "Pro" around USD 19/month, one-to-one
  "Premium" far higher) with nutrition targets and form-video review.
- **Use case & user**: beginners and intermediates who want structure; the
  paid side is a coaching service delivered through the app.
- **Core features**: Strength Score from 100 to 600 in five levels up to
  "Elite", built from five muscle-group sub-scores (legs, chest, back,
  shoulders, arms) weighted by the body mass each represents, based on
  strength relative to body size, age and sex; Strength Balance shows how even
  the sub-scores are; both recomputed weekly (Sunday). Body-composition
  tracking; coach chat and plan changes in paid tiers.
- **UI & interaction**: weekly score card as the main progress view;
  tutorials per exercise.
- **Strengths / complaints**: a 2026 roundup named it the best weightlifting
  app for beginners for its free version and strength metrics; no built-in
  calorie counter; Trustpilot praise comes mostly from paying coaching
  clients.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Strength Score | Strength | M | conflicts: composite score with population norms (rule 6) |
| "Balance" view: e1RM or weekly hard sets per muscle group side by side, with push/pull and upper/lower ratios shown as plain numbers | Strength | S–M | fits if descriptive; no "ideal ratio" claim without a graded source |
| Weekly fixed-time recompute of summaries | Cross-cutting | S | fits; aligns with weekly tables |
| Human coaching, form review | — | L | conflicts: backend, accounts |

- **Sources**:
  - https://apps.apple.com/us/app/caliber/id1482405410
  - https://caliberstrong.freshdesk.com/support/solutions/articles/48001257574-strength-score-user-guide
  - https://www.garagegymreviews.com/caliber-app-review
  - https://www.garagegymreviews.com/equipment/caliber-strength-training
  - https://barbend.com/caliber-fitness-app-review/
  - https://www.fortune.com/article/best-weightlifting-apps/
  - https://uk.trustpilot.com/review/caliberstrong.com?page=2

### Motra (formerly Train Fitness)

- **What it is**: Apple Watch (Series 4+) and iPhone app that recognises
  exercises and counts sets and reps from wrist motion (470+ exercise types
  claimed), plus AI-generated workouts and "Smart Weights" suggestions.
  WHOOP announced on 2026-12-01 that it had bought Motra; the technology
  becomes WHOOP "MotionTrace" (February 2027). Motra stops selling and
  renewing subscriptions on 2027-01-01 and leaves the App Store on
  2027-03-31.
- **Use case & user**: Apple Watch owners who want logging without tapping.
- **Core features**: automatic rep and exercise detection; plans generated
  from goals and "recovery"; templates show a recovery percentage; streak
  widgets on the watch.
- **UI & interaction**: almost no manual entry during a set; the watch is
  the primary screen.
- **Strengths / complaints**: no independent reviews found; the app is being
  shut down.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Automatic rep counting | — | L | conflicts: wearable integration out of scope for 1.0; PWA cannot read watch motion |
| Recovery percentage on routines | Recovery | M | conflicts: rule 6; honest variant is the per-muscle "last trained / sets this week" line |
| Lesson: products tied to a vendor can disappear; keep exports first-class | Cross-cutting | S | fits (D4, D23) |

- **Sources**:
  - https://apps.apple.com/us/app/motra-formerly-train-fitness/id1548577496
  - https://techcrunch.com/2026/12/01/whoops-fitness-bands-can-now-detect-strength-exercises-automatically/
  - https://the5krunner.com/2026/10/29/whoop-motra-apple-watch/
  - https://athletechnews.com/whoop-acquires-motra-startup-that-uses-ai-to-automatically-track-strength-training/
  - https://insider.fitt.co/press-release/riven-turns-the-apple-watch-into-an-automatic-strength-tracker/

### LifeApp: Fitness & Planner (identity uncertain)

- **What it is**: best match is *LifeApp: Habit, Calendar, Todo* (App Store,
  iPhone/iPad, by an independent developer; Product Hunt launch January 2026;
  free, no ads, says it collects no data). A later update "revamped the
  design and workout tracking"; the store subtitle may have changed to the
  name Kuba saw. Confidence: medium. The r/Hevy thread could not be read; its
  title says the poster does not use Hevy's social side, and similar store
  reviews say the same.
- **Use case & user**: people who want training inside a daily planner:
  tasks, calendar (Apple, Google, Outlook), habits and workouts in one place.
- **Core features**: to-dos, calendar sync, habit tracking, workout logging
  with Apple Health sync.
- **UI & interaction**: single planner timeline where workouts sit next to
  meetings and habits. No detailed logging UI found.
- **Strengths / complaints**: only 7 store ratings (5.0); no complaints
  found.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Show planned and done workouts on the M5 24h timeline / Today view next to meals, caffeine and sleep | Cross-cutting | S–M | fits M5 |
| Calendar sync | — | L | conflicts: external accounts/APIs (out of scope) |

- **Sources**:
  - https://apps.apple.com/app/id1631700722
  - https://www.producthunt.com/products/lifeapp
  - https://apps.apple.com/app/id1458862350 (store reviews on Hevy's social side)

### Hevy Dashboard (open source)

- **What it is**: MIT-licensed Flutter app (Android APK and a self-hosted web
  build via Docker) by an independent developer, not affiliated with Hevy.
  It turns Hevy's free CSV exports into a statistics dashboard; no Hevy Pro or
  API needed. Version 1.4.0. Data stays on the device.
- **Use case & user**: Hevy free users who want the analytics Hevy keeps
  behind Pro.
- **Core features** (from the README and the English string file):
  - Import a workouts CSV via file picker or by sharing the file from Hevy;
    clear error messages for wrong file, empty file, non-Hevy file; asks
    before re-import.
  - Dashboard: workouts completed, distinct exercises, sets, total load
    lifted (tonnes), activity, performance for the last 30 days, top
    exercises.
  - Exercises: search; sort by sessions, sets, max load, total load or name;
    per-exercise charts of max load, reps, and load with reps.
  - Monthly statistics: sessions, total and average time, distinct exercises,
    exercises per session, average volume per session, month over month.
  - Measurements: imports Hevy's measurements CSV (weight, body fat, 13
    circumferences), latest values and progression charts; imported body
    weight is added to bodyweight-exercise load.
  - A local reminder three days after the last import ("did you work out?").
  - English and French; Material design.
- **UI & interaction**: empty states that explain the export steps inside
  Hevy; three tabs (dashboard, exercises, monthly); no e1RM and no muscle
  view.
- **Strengths / complaints**: no reviews found; the r/Hevy launch thread
  could not be read. Related projects: LiftShift (Hevy or Strong CSV) and
  Hevy-Progress (self-hosted).
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Monthly summary page: sessions, time, hard sets, distinct exercises, month over month | Strength | S | fits |
| Exercise list sortable by sessions, sets, best e1RM, last done | Strength | S | fits |
| Import empty state with step-by-step export instructions (we have the importer; check our copy) | Strength | S | fits |
| Import Hevy's measurements CSV into our weight/waist log (`measured`, source `hevy`) | Energy | S | needs owner decision: does Kuba have Hevy measurement history? |
| Accept a file shared to the PWA (Web Share Target) | Cross-cutting | M | needs owner decision: iOS support for share targets in PWAs is limited |

- **Sources**:
  - https://github.com/EidemE/hevy_dashboard_app
  - https://raw.githubusercontent.com/EidemE/hevy_dashboard_app/HEAD/README.md
  - https://raw.githubusercontent.com/EidemE/hevy_dashboard_app/HEAD/pubspec.yaml
  - https://raw.githubusercontent.com/EidemE/hevy_dashboard_app/HEAD/lib/main.dart
  - https://raw.githubusercontent.com/EidemE/hevy_dashboard_app/HEAD/lib/l10n/app_en.arb
  - https://github.com/Fitersed/LiftShift
  - https://ca.unraid.net/apps/hevy-progress-0r4yp4w1ebtmx0

## Cross-app notes

- **How e1RM is presented.** Hevy shows a single "one rep max" number and
  line (formula not published); Strong uses Brzycki per reviews; Liftoff,
  Caliber, Boostcamp and JeFit fold e1RM into ranks or scores. None of the
  apps found shows a range or says which sets were excluded. Our range band,
  hollow low-confidence points and "≥" lower bounds are a real differentiator;
  keep them when adding metric chips.
- **Deloads.** Only Hevy Trainer documents a rule (every 6 weeks, −40 %
  load, same sets and reps); Boostcamp's programmes include deload weeks
  written by coaches. No app cites evidence for the timing. For us: deloads
  stay a 1.1 suggestion labelled `low` (D14), triggered by a stall flag or by
  the user, not by a calendar rule presented as necessary.
- **Onboarding.** Range from none (Strong, Gym Rat) to long quizzes before a
  paywall (Liftoff). Hevy Trainer's six questions (goal, experience,
  equipment, frequency, session length, emphasis) are a reasonable minimum
  for any 1.1 programme generator. We have no paywall and one user, so
  onboarding should stay a short profile plus seed library.
- **Exercise media.** JeFit (HD videos), Caliber (tutorials), Liftoff
  (muscle-highlight animation) and Hevy (exercise preview videos mentioned as
  coming in its October 2026 community update; not confirmed shipped)
  all invest here. We cannot copy media (D25); options are short own-words
  cues, an outbound link field per exercise, or own simple muscle diagrams.
- **Needs social or backend (out of scope).** Hevy feed and follows, Hevy
  Coach, Liftoff leaderboards, Boostcamp community and programme sharing,
  Caliber coaching, JeFit community, SmartGym Strava sync, LifeApp calendar
  sync, all watch apps and Motra rep detection.

## Ideas ranked

1. **Plate calculator** (Strength, S): pure function, used every barbell set,
   paywalled elsewhere; needs only bar weight and plate inventory in settings.
2. **Warm-up set generator** (Strength, S): percent ramp to the first working
   set, rounded via the plate calculator, inserted as warm-up sets; labelled as
   a convention.
3. **Bodyweight lifts use the weight trend** (Strength + Energy, S–M): unique
   to an app that already logs weight; fixes Hevy's best-known volume confusion
   and our own M3c gap.
4. **Exercise detail metric chips + set-record table** (Strength, S): more
   insight from data we already compute; keeps the e1RM range.
5. **Weekly muscle map of hard sets** (Strength, M): the most-loved visual in
   Hevy and JeFit, done without recovery claims.
6. **PR vs set-record tiers with a banner at ✓ and a finish summary**
   (Strength, S): less noise, more reward for real PRs.
7. **Rep-range (double) progression suggestions, exercises fixed by default**
   (Strength, M, 1.1): Hevy Trainer and SmartGym show the simplest workable
   rule; evidence `low`.
8. **%e1RM / RIR routine targets rounded to loadable steps** (Strength, M,
   1.1): Boostcamp's builder in our terms, showing inherited uncertainty.
9. **Monthly summary page and sortable exercise list** (Strength, S): Hevy
   Dashboard shows this is what free users miss.
10. **Own-baseline strength trend instead of ranks/scores** (Strength, S):
    "bench e1RM +4 % (range +1 to +7 %) vs 8 weeks ago" answers the same
    question as Caliber/Liftoff scores without rule-6 conflict.

## Open questions for Kuba

1. **Rep Up**: the Apple Watch rep counter (*Rep Up for Watch*) or the
   Android *RepUp* progression tracker? Best guess the watch app (low
   confidence).
2. **LifeApp**: is it *LifeApp: Habit, Calendar, Todo* (planner with workout
   tracking)? Medium confidence; the r/Hevy thread was not readable.
3. **Plate inventory**: bar weight(s) and plates at your gym (is 1.25 kg the
   smallest, any 0.5 kg fractional plates?) for the plate calculator.
4. **Warm-ups**: do you want generated warm-up sets, and do you have a
   preferred ramp (for example 40/60/80 % of the first working set)?
5. **Apple Watch**: do you log or want to log from a watch? A PWA cannot; it
   would need a native app (currently out of scope).
6. **Ranks / strength standards**: any interest in comparing yourself with
   population standards, or is own-baseline progress enough? Standards would
   need a graded source and are close to rule 6.
7. **Hevy measurements**: do you have weight or circumference history in
   Hevy worth importing?
8. **Rest timer sound**: Hevy's top complaint is no alert when the app is in
   the background; our PWA has the same limit on iOS (no notifications in
   1.0). Acceptable, or a reason to revisit notifications?
9. **Exercise media**: text cues only, an outbound video link per exercise,
   or nothing?
