# Recovery, sleep and health dashboard apps (research part A4)

Scope: iPhone / Apple Watch apps that turn Apple Health data into sleep,
recovery and "readiness" views: AutoSleep and AutoWake, Athlytic, Bevel,
HeartWatch, Balance, BodyState, Livity and Don't Die. For each we describe
what its scores actually are (inputs, method where public, validation where
any exists) and propose the honest, baseline-relative variant that fits
AGENTS rule 6, D16 and D18. Focus areas: sleep visualisation, HRV / RHR
trends and baselines, how uncertainty is shown, morning summaries, widgets,
and which Apple Health data each app reads (input for the 1.1 Apple Health
XML import, spec §3 *Planned for 1.1+* items 1–2). Apple's own Vitals app is
added as a reference pattern because it is the closest existing example of
the honest variant.

Date: 2026-12-17

Sources: web search (App Store listings, press reviews, review aggregators)
+ eutils.ncbi.nlm.nih.gov (PubMed). App websites, help centres and Reddit
were not reachable from this environment; method descriptions below come
from search snippets of those pages and are marked as such. No app was
installed or used hands-on.

## Key takeaways for our app

1. **Every app in this group sells one composite number** (Recovery %,
   Readiness, Energy, Energy Bank, Don't Die Score). None publishes a
   validation of that number against an outcome. Under the hood the useful
   inputs are the same three: overnight HRV, overnight / resting heart rate
   and sleep duration, each compared with the person's own recent history.
   We can show exactly those, separately, relative to a personal baseline,
   and lose nothing but the false precision.
2. **Baseline windows vary: Athlytic and BodyState use 60 days, Apple Vitals
   needs 7 nights, our spec says 28 days.** The literature (Plews 2013,
   Buchheit 2014) favours a short rolling average (about 7 days) of the
   daily value compared against a longer personal normal range, judged
   against measurement error and the smallest change that matters. Proposal:
   7-day rolling mean vs 28-day baseline mean ± a "usual range" band.
3. **Apple Health HRV is SDNN, sampled a few times per night at irregular
   times**, not the RMSSD most of the training literature uses. Our data
   model field `hrvMs` should say which metric it holds (`hrvSdnnMs`), and
   the recovery view should show how many samples each night had.
4. **Apple Watch sleep stages are biased** (one PSG study: deep sleep
   underestimated by about 43 min, light overestimated by about 45 min;
   total sleep close to PSG). Show sleep duration and timing as the main
   output; keep stages behind an "estimated" label.
5. **Apple Vitals is the honest template**: per metric a typical range from
   your own nights, a calendar of nights marked high / typical / low, and a
   morning note only when two or more metrics are out of range at once,
   with possible causes (alcohol, illness, travel). We already log the
   `alcohol`, `sick` and `travel` flags, so we can do the same in-app.
6. **Sleep bank / sleep debt** (AutoSleep, Livity) is the most liked
   sleep feature in reviews. Our honest version: a 7-day ledger of nightly
   sleep minus a stated, assumed sleep need, next to the high-evidence
   7 h reference line (`watson-2015`). Van Dongen 2003 supports showing it:
   performance kept falling under chronic restriction while felt sleepiness
   levelled off.
7. **Most complaints are about trust, not features**: numbers that differ
   from Apple Health, scores that do not match how people feel, scores that
   only go down during the day, widgets that do not refresh, dense colour
   coding nobody can read (AutoSleep's clock face). Explicit data quality,
   a legend and "why this number" drill-downs address all of these.
8. **Import hygiene matters**: Athlytic needed a setting to ignore HRV taken
   during breathing (Mindfulness) sessions because it inflates the reading.
   Our importer should keep only HRV samples inside the sleep window for the
   overnight value and tag the rest.
9. **Out of reach for a PWA**: smart alarms, watch complications and iOS
   home-screen widgets (all need native code), real-time "energy" that
   drains through the day (needs live sensor data), social leaderboards
   (out of scope) and biological age (D18).

## What the scores in this group really are

| App | Headline score | Inputs (as described by the maker) | Method public? | Validation found |
| --- | --- | --- | --- | --- |
| AutoSleep | Sleep rings, sleep quality %, Readiness, Sleep Bank | Watch heart rate and movement, HRV, waking pulse, SpO2, temperature | No. A review reports deep sleep is defined as heart rate at least 10 % below daytime average (secondhand) | None |
| Athlytic | Recovery 0–100 %, Exertion 0–10 | Overnight HRV and overnight RHR vs rolling 60-day baseline (HRV weighted slightly more); Exertion from time above a personal HR threshold set from 30-day max HR and 60-day RHR | Partly (help-centre description, no formula) | None; user anecdotes that it trends with Whoop |
| Bevel | Recovery, Sleep, Strain, Stress 0–100, Energy Bank | HRV, RHR, sleep stages, workouts, heart rate | No | None |
| HeartWatch | No composite; context-split heart rate tiles | Heart rate split into daytime, sedentary, sleeping, waking and workout; HRV, SpO2, blood pressure, glucose from Health | Categories described, rules not | None |
| BodyState | Energy 1–100 | Sleep, "fatigue", HRV, RHR vs personal 60-day baseline; drains with activity and "sleep pressure" | No | None |
| Livity | Recovery, Strain, Stress 0–100, sleep debt | HRV, RHR vs personal baselines for HRV, RHR, respiratory rate, SpO2, temperature | No | None |
| Don't Die | Don't Die Score; biological-age leaderboard | Wearable sleep hours, steps, calories (2025 review) | No | None |
| Balance (meditation, best guess) | None | Questionnaire answers | n/a | Marketing claims a music track is "clinically proven" to increase deep sleep; not verified |

## Honest variants we would build instead

| Their pattern | Our variant | Rule it satisfies |
| --- | --- | --- |
| "Recovery 73 %" / "Readiness" / "Energy 64" | "Overnight HRV (SDNN) 7-day mean 14 % below your 28-day baseline; outside your usual range on 3 of the last 7 nights" and the same line for sleeping HR | AGENTS 2, 6 |
| Sleep score 0–100 | Sleep duration vs the 7 h reference line, onset and wake vs your usual times, awake minutes; stages shown as `estimated` | AGENTS 2, 3, 7 |
| Strain target for today | Training load (sRPE, already in 1.0) as 7-day sum vs your 28-day average; no target, no "optimal ratio" | spec §3 engines |
| Energy that drains through the day | Not built. If wanted later: a sleep-pressure curve from the circadian model, labelled as a model with low confidence | AGENTS 6 |
| Morning push "you are recovered" | Morning summary card on Today with the facts above, plus a note only when at least two metrics are outside the usual range | AGENTS 6, 7; notifications are out of scope in 1.0 |
| Biological age, Speed of Aging | Not built. Trends of the measured inputs only (RHR, VO2max in 1.1) | D18 |
| Habit journal "X lowers your recovery by 12 %" | Insight engine candidates with a false-discovery warning, then N-of-1 experiments (1.1 items 3 and 5) | spec §5.4 |

## Apple Health data these apps read (input for our XML import)

Type names below are HealthKit identifiers as they appear in `export.xml`
(`<Record type="...">`, sleep values in the `value` attribute). They are
from Apple's documentation and common parsers found via search; check them
against a real export on Kuba's device before writing the adapter (fixtures
must stay synthetic, D22).

| HealthKit type | Read by | Our use (1.1) | Notes |
| --- | --- | --- | --- |
| `HKCategoryTypeIdentifierSleepAnalysis` (values `InBed`, `AsleepUnspecified`, `AsleepCore`, `AsleepDeep`, `AsleepREM`, `Awake`; older exports use `Asleep`) | all | Sleep onset, wake, duration, awake minutes; feeds MCTQ / MSFsc, social jetlag, regularity, DLMO window | Several sources may write overlapping sleep (Apple, AutoSleep, other apps). Pick one source per night by `sourceName`, never sum them. Stages are `estimated`. |
| `HKQuantityTypeIdentifierHeartRateVariabilitySDNN` (ms) | Athlytic, Bevel, BodyState, Livity, AutoSleep, HeartWatch | Overnight HRV value per night | SDNN, not RMSSD. Few, irregular samples per night. Drop or tag samples during `HKCategoryTypeIdentifierMindfulSession`. |
| `HKQuantityTypeIdentifierRestingHeartRate` (count/min) | all | Daily RHR | Computed by Apple from the whole day; a sleeping-HR value (below) may be cleaner. |
| `HKQuantityTypeIdentifierHeartRate` | HeartWatch, AutoSleep, Athlytic | Sleeping HR (min or low percentile inside the sleep window), waking HR | Large; stream-parse. |
| `HKQuantityTypeIdentifierRespiratoryRate`, `HKQuantityTypeIdentifierOxygenSaturation`, `HKQuantityTypeIdentifierAppleSleepingWristTemperature` | Livity, AutoSleep, Bevel, Apple Vitals | Optional extra "usual range" rows | Wrist temperature is a deviation-style signal; show relative to own baseline only. |
| `HKWorkoutType` (`<Workout>` elements) + `HKQuantityTypeIdentifierActiveEnergyBurned` | Athlytic, Bevel | Training sessions (duration, type) for sRPE load; RPE still entered by hand | Dedupe against logger sessions by start time. |
| `HKQuantityTypeIdentifierBodyMass` | (Bevel, Don't Die) | Weight series for the energy engine | `measured` quality, source = device or app name. |
| `HKQuantityTypeIdentifierStepCount` | Don't Die, Bevel | Optional context only | Not used by any engine in 1.0. |
| `HKQuantityTypeIdentifierVO2Max`, `HKQuantityTypeIdentifierWalkingHeartRateAverage` | HeartWatch, Athlytic | Cardio module (1.1 item 9) | Apple's VO2max is an estimate; label it so. |
| `HKCategoryTypeIdentifierMindfulSession` | Athlytic | Exclusion window for HRV | See takeaway 8. |

Practical notes found while searching: a full export can be hundreds of MB,
and reading it whole needs several GB of RAM in one report, so the adapter
must stream (SAX-style) and filter by type. Some parsers cache parsed
records so the XML is not re-read; our equivalent is importing once into
Dexie with idempotent dedupe, as done for Hevy CSV (D23).

## Evidence notes (primary sources checked on PubMed)

These are candidates for `docs/evidence/` (a recovery register does not
exist yet). Levels are proposals under `docs/evidence/README.md`.

| id | Citation | What it found (our words) | Supports | Proposed level | Read |
| --- | --- | --- | --- | --- | --- |
| robbins-2024 | Robbins R, Weaver MD, Sullivan JP, et al. Accuracy of three commercial wearable devices for sleep tracking in healthy adults. *Sensors* 2024;24(20):6532. doi:10.3390/s24206532. PMID 39460013 | 35 healthy adults, one PSG night. All devices (Oura Gen3, Fitbit Sense 2, Apple Watch S8) detected sleep vs wake with sensitivity ≥ 95 % and matched PSG for sleep duration. Apple underestimated deep sleep by about 43 min and wake by about 7 min, and overestimated light sleep by about 45 min. First author consults for Oura. | Sleep duration from Apple Watch as `measured`-like input; stages as `estimated` with a stated bias | moderate (duration); low (stages, one night, small sample) | abstract |
| hernando-2018 | Hernando D, Roca S, Sancho J, Alesanco Á, Bailón R. Validation of the Apple Watch for heart rate variability measurements during relax and mental stress in healthy subjects. *Sensors* 2018;18(8):2619. doi:10.3390/s18082619. PMID 30103376 | 20 healthy adults at rest and under mild mental stress: Apple Watch RR intervals agreed very well with a Polar H7 chest strap; short gaps did not affect time-domain HRV (SDNN, RMSSD). | Watch HRV is usable at rest; it does not validate Apple's own overnight SDNN summaries | moderate (resting RR quality); low (overnight SDNN as used by apps) | abstract |
| plews-2013 | Plews DJ, Laursen PB, Stanley J, Kilding AE, Buchheit M. Training adaptation and heart rate variability in elite endurance athletes: opening the door to effective monitoring. *Sports Med* 2013;43(9):773-81. doi:10.1007/s40279-013-0071-8. PMID 23852425 | Review: HRV changes in both directions have been linked to poor adaptation in elite athletes; recommends averaging over days and reading each person's own pattern over time. | 7-day rolling mean vs personal baseline; copy must not say "lower = worse" | low (expert review, elite endurance population) | abstract |
| buchheit-2014 | Buchheit M. Monitoring training status with HR measures: do all roads lead to Rome? *Front Physiol* 2014;5:73. doi:10.3389/fphys.2014.00073. PMID 24578692 | Review: resting vagal HRV and submaximal exercise HR are the most useful HR markers; individual changes should be judged against measurement error and the smallest important change, in training context, and combined with logs and questionnaires. | Usual-range band; showing training load and subjective scales next to HRV | low (narrative review) | abstract |
| manresa-rocamora-2021 | Manresa-Rocamora A, Sarabia JM, Javaloyes A, Flatt AA, Moya-Ramón M. Heart rate variability-guided training for enhancing cardiac-vagal modulation, aerobic fitness, and endurance performance: a methodological systematic review with meta-analysis. *Int J Environ Res Public Health* 2021;18(19):10299. doi:10.3390/ijerph181910299. PMID 34639599 | HRV-guided endurance training improved vagal HRV more than fixed plans (SMD 0.50) but gains in VO2max and performance were small and not significant; best baseline method (fixed vs rolling) still unclear. | Saying plainly that adjusting training by HRV has at most a small benefit; no "train / rest" verdicts | moderate for endurance; low for resistance training (population mismatch) | abstract |
| van-dongen-2003 | Van Dongen HP, Maislin G, Mullington JM, Dinges DF. The cumulative cost of additional wakefulness. *Sleep* 2003;26(2):117-26. doi:10.1093/sleep/26.2.117. PMID 12683469 | 48 adults, 14 days at 4, 6 or 8 h in bed: deficits built up night after night at 4 and 6 h, while rated sleepiness rose at first and then barely changed. | A sleep-debt ledger; copy that feeling fine does not mean no deficit | moderate (controlled lab study, small n) | abstract |
| windred-2024 | Windred DP, Burns AC, Lane JM, et al. Sleep regularity is a stronger predictor of mortality risk than sleep duration. *Sleep* 2024;47(1):zsad253. doi:10.1093/sleep/zsad253. PMID 37738616 | UK Biobank, about 61 000 people with accelerometers: more regular sleep went with lower mortality, more strongly than duration did. | Sleep Regularity Index as a descriptive metric (adds to `phillips-2017` in `circadian.md`) | low (observational, older population) | abstract |

Not verified, so not cited as evidence: Apple's Vitals method for the
"typical range" (not published), the 0.5 × SD "smallest worthwhile change"
convention used in HRV coaching (treat as an app convention, `unknown`),
and any claim from the app makers about score accuracy.

---

### AutoSleep and AutoWake (Tantsissa)

- **What it is**: iPhone + Apple Watch sleep tracker by Tantsissa
  (Australia). One-time purchase (about USD 6–10 depending on store), no
  subscription. AutoWake was a separate haptic smart-alarm app; the
  developer withdrew it because it stopped working as designed on watchOS
  10, and its smart alarm now lives inside AutoSleep.
- **Use case & user**: people who want automatic sleep tracking from the
  watch without pressing anything, and a deep, number-rich view of each
  night. Popular with long-time Apple Watch users who dislike
  subscriptions.
- **Core features**:
  - Automatic sleep detection from the watch; can still estimate time in
    bed if the watch is not worn (phone-based).
  - Sleep rings for duration, "deep sleep", heart rate during sleep and
    quality; a sleep quality percentage.
  - Sleep Bank: a rolling week of sleep vs the user's goal, showing whether
    sleep is owed or banked.
  - Readiness from waking pulse and HRV.
  - "Tonight's Bedtime": the latest suggested bedtime based on habits and
    the bank.
  - Sleep consistency, overnight SpO2, temperature, naps.
  - Smart alarm on the watch that taps the wrist in a window before the set
    time (AutoWake used a tap every 5 min in a 15 or 30 min window).
  - Writes its sleep to Apple Health, so other apps may read AutoSleep's
    version of the night rather than Apple's.
- **UI & interaction**:
  - Main screen is a 24h clock face with coloured rings and blocks for each
    part of the night; a watch complication shows the rings.
  - Many tabs of detail (bank, readiness, trends, heart rate during sleep);
    manual editing of the detected night.
  - Onboarding asks a few questions that tune detection and the quality %.
- **Strengths / complaints**:
  - Strengths: detection rated near-perfect in Reddit summaries (ranked
    first among sleep apps in one aggregator of Reddit comments); no
    subscription; naps detected; sleep bank widely liked.
  - Complaints: MacStories found the colour-coded clock hard to read and
    asked for a simpler way to see and fix wrong blocks; reviewers report
    deep sleep and HRV inconsistent with Apple Health; readiness sometimes
    contradicts its own sub-metrics and stays fixed for the day; watch app
    shows zero until the phone app is opened.
  - Honesty note: "deep sleep" appears to be a heart-rate heuristic, not a
    sleep stage, and the quality % has no published definition.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Sleep ledger: last 7 nights of sleep minus a stated sleep need, as bars around zero with a running total ("−3 h 10 min vs assumed need of 7 h 30 min") | Circadian | S | fits; need value is an owner decision, labelled `assumed` |
| Sleep blocks from Apple Health drawn on the planned 24h timeline (M5) with a legend and tap-to-explain, instead of a dense ring clock | Circadian | M | fits |
| Source picker per night when several apps wrote sleep to Health (Apple vs AutoSleep) | Cross-cutting | S | fits (data quality, rule 3) |
| "Latest bedtime for a 7 h night before your usual wake time" as a plain calculation on Today | Circadian | S | fits; arithmetic, not a recommendation; evidence high for the 7 h line |
| Readiness from waking pulse + HRV | Recovery | – | conflicts (rule 6); use the baseline-relative lines instead |
| Smart alarm | Circadian | L | conflicts: needs a native watch app; out of scope for a PWA |

- **Sources**:
  - https://apps.apple.com/gb/app/id1164801111?l=en-gb
  - https://sites.google.com/tantsissa.com/autowake/watch-app
  - https://appadvice.com/app/autowake-smart-sleep-alarm/1279650551
  - https://thesweetsetup.com/apps/best-apple-watch-app-tracking-sleep/
  - https://discussions.apple.com/thread/254195954?page=2
  - https://www.macstories.net/reviews/autosleep-turns-the-apple-watch-into-an-automatic-sleep-tracker/
  - https://gummysearch.com/tools/best-products/sleep-tracking-app/
  - https://justuseapp.com/en/app/1164801111/autosleep-track-sleep-on-watch/reviews
  - https://liveworksleep.com/autosleep-app-review/

### Athlytic

- **What it is**: iPhone + Apple Watch app (also reads some third-party
  wearables such as Garmin and Ultrahuman via Health). Subscription with
  trial (exact price not verified). Marketed as turning the Apple Watch
  into a Whoop-style recovery tracker.
- **Use case & user**: people who train regularly and want a daily "how
  hard should I go" signal from a watch they already own.
- **Core features**:
  - Recovery 0–100 %: overnight HRV and overnight RHR, each compared with a
    rolling 60-day baseline; HRV weighted a little more. By default it is
    set at the start of the day and does not move with the day's activity
    (later RHR updates from Apple can still shift it). Option to use a
    morning breathing-session HRV reading instead of sleep HRV.
  - Setting to ignore HRV recorded during Mindfulness sessions, because
    slow breathing inflates it.
  - Exertion 0–10: accumulates time above a personal heart-rate threshold,
    set from 30-day max HR and 60-day RHR; a target exertion range for the
    day based on recovery.
  - Workout suggestions you can tweak (type, intensity, duration) with the
    projected exertion updating live against the target range.
  - Sleep views, energy (calories) log, journal, "Ask Athlytic" chat over
    your data, workout insights, weekly energy widget, watch complications.
- **UI & interaction**:
  - Whoop-like home: big recovery number with colour (green / yellow /
    red), exertion gauge, sleep summary; tap through to trend charts.
  - Complications praised as a quick morning glance.
- **Strengths / complaints**:
  - Strengths: users who ran it next to Whoop report similar trends; one
    of the few apps that documents its inputs and baseline window.
  - Complaints: score sometimes does not match how people feel; metrics
    "not always right"; no independent validation.
  - Honesty note: the 60-day baseline and the input list are useful and
    reusable; the percentage, colours and target range are product choices
    with no published evidence.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Recovery view: overnight HRV and sleeping HR, each as a 7-day rolling mean against a 28-day baseline band, with sample count per night | Recovery | M | fits (spec 1.1 item 2) |
| Freeze the morning snapshot: compute once from last night, show "computed 07:12 from 4 HRV samples" | Recovery | S | fits (rules 2, 3) |
| Exclude HRV samples taken during mindful sessions or outside the sleep window | Recovery | S | fits |
| Training load (sRPE) 7-day vs own 28-day average beside the HRV chart | Strength / Recovery | S | fits; no target range, no ratio claim |
| Exertion target and "what workout to do today" | Recovery | – | conflicts (rule 6 and 7; HRV-guided training benefit is small, `manresa-rocamora-2021`) |
| Chat over own data | Cross-cutting | L | needs owner decision (LLM = external service, conflicts with local-first unless on-device) |

- **Sources**:
  - https://athlyticapp.helpscoutdocs.com/article/20-understanding-recovery (via search snippet)
  - https://athlyticapp.helpscoutdocs.com/article/13-getting-started (via search snippet)
  - https://apps.apple.com/us/app/athlytic-ai-fitness-coach/id1543571755
  - https://www.techradar.com/computing/websites-apps/this-app-turns-my-apple-watch-into-a-whoop-band
  - https://appshunter.io/ios/app/1543571755/reviews
  - https://justuseapp.com/en/app/1543571755/athlytic-ai-fitness-coach/reviews

### Bevel

- **What it is**: iPhone app with a watch app; reads Apple Health and
  connects Garmin, Oura and Whoop. Core scores free; Bevel Pro
  subscription (about USD 6/month or 50/year in the US listing, higher in
  some stores). Currently in a patent and design lawsuit with Whoop.
- **Use case & user**: an all-in-one dashboard (recovery, sleep, strain,
  stress, nutrition, strength) for people who want Whoop-style coaching
  without new hardware.
- **Core features**:
  - Recovery, Sleep and Strain rings; a personal strain target based on
    recovery and sleep.
  - Energy Bank: one number combining recovery, sleep, strain and stress
    that rises with sleep and drains during the day (like Garmin's Body
    Battery); calendar shows each day's maximum and latest value.
  - Stress score 0–100 in near-real time.
  - Strength builder with 700+ exercises, synced watch / phone workouts and
    "muscular strain" feedback.
  - Nutrition score and food logging; journal of habits linked to recovery;
    AI coach that answers questions about your data.
  - Home and lock screen widgets; watch dashboard mirroring the phone.
- **UI & interaction**:
  - Home screen is three rings with insight cards below and a health
    monitor card; reviewers say it closely resembles Whoop.
  - Watch app with a scrollable dashboard and complications.
- **Strengths / complaints**:
  - Strengths: polished; users say the numbers feel closer to how they feel
    than other apps; strain suggestion helped some people avoid
    overtraining; generous free tier.
  - Complaints: journal is confusing to set up; scores disagree with Whoop
    and with Apple Fitness for the same person; guidance vague; widgets did
    not refresh reliably (since fixed).
  - Honesty note: no method or validation is published for any of its five
    scores; Energy Bank is a model output presented as a body state.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Journal-to-metric view: flags we already log (alcohol, late caffeine, late meal) shown next to the following night's HRV / sleeping HR, as candidates only | Cross-cutting | M | fits as 1.1 insight engine (item 5) with the false-discovery warning |
| One home screen with the three facts (sleep, HRV, RHR) as cards that each drill into a chart | Recovery | S | fits (M5 Today view) |
| Strength + recovery in one app | Strength / Recovery | – | already our plan (logger done in M3c) |
| Energy Bank, Stress score, strain target | Recovery | – | conflicts (rule 6) |
| AI coach | Cross-cutting | L | needs owner decision (see Athlytic) |

- **Sources**:
  - https://apps.apple.com/us/app/bevel-all-in-one-health-app/id6456176249
  - https://tech.yahoo.com/wearables/articles/bevel-sort-makes-apple-watch-230000160.html (Lifehacker review)
  - https://www.techradar.com/health-fitness/fitness-apps/i-tried-the-app-whoop-just-sued-and-itd-be-a-real-shame-if-it-lost-the-battle
  - https://www.bgr.com/2220892/how-to-convert-apple-watch-to-whoop-band-app-bevel/
  - https://lifestack.ai/blog/bevel-app-review
  - https://appshunter.io/ios/app/6456176249/reviews

### HeartWatch (Tantsissa)

- **What it is**: iPhone + Apple Watch heart-data app by the AutoSleep
  developer. One-time purchase (about USD 6–9), no analytics tracking per
  the developer. Often bought together with AutoSleep.
- **Use case & user**: people who want to understand their heart rate
  across the day rather than get a score.
- **Core features**:
  - Heart rate split by context: daytime, sedentary, sleeping, waking (just
    after getting up) and workouts, each with its own average and trend.
  - HRV, SpO2, blood pressure and glucose trends read from Health.
  - Background heart-rate alerts with context (e.g. high HR while still).
  - Watch workout app with zone pointer and zone alerts.
- **UI & interaction**:
  - Tile-based dashboard, one tile per context, colour-coded; watch
    complications; many settings.
- **Strengths / complaints**:
  - Strengths: rich, no-score view of raw heart data; long-standing app
    with a large rating base.
  - Complaints: "daily" and "sedentary" averages confuse people and differ
    from other data; zones use a fixed method (users ask for heart rate
    reserve); rings and stand-hour credit questioned.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Derive "sleeping HR" (low percentile inside the sleep window) and "waking HR" from raw HR samples in the import, alongside Apple's RHR | Recovery | M | fits; method stated as a convention |
| Context labels on HR data (sleep / rest / workout) so trends compare like with like | Recovery | M | fits |
| Heart-rate-reserve zones as an option for Zone 2 logging | Cardio | S | fits 1.1 item 9 |
| Background HR alerts | Recovery | – | conflicts: needs native code and notifications (out of scope) |

- **Sources**:
  - https://apps.apple.com/us/app/id1062745479
  - https://www.macstories.net/reviews/heartwatch-2-review/
  - https://justuseapp.com/en/app/1062745479/heartwatch-herzfrequenz/reviews
  - https://alternativeto.net/software/heartwatch/about

### Balance (identity uncertain)

- **Identification**: best guess, about 50 % confidence: *Balance:
  Meditation & Sleep* by Elevate Labs, the best-known iOS app with this
  exact name. Other candidates: *Balana: HRV & Mental Drain* (an HRV
  readiness app, would fit this group better) and *Balance by HomeCooks*
  (a UK nutrition logger). See open questions.
- **What it is** (Elevate Labs): iPhone meditation and sleep app;
  subscription around USD 50–70/year with a lifetime option, regional
  prices vary; some stores have offered a free first year.
- **Use case & user**: guided meditation and wind-down for beginners.
- **Core features**: onboarding questionnaire (goals, experience) builds a
  personalised daily plan; single sessions; sleep content including a
  piano track the maker calls clinically proven to increase deep sleep, and
  sleep affirmations.
- **UI & interaction**: questionnaire-first onboarding that feels like a
  conversation; a daily plan screen; calm, minimal visuals.
- **Strengths / complaints**: praised for personalisation and a gentle
  start; the deep-sleep claim is marketing and we found no primary study.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Conversational onboarding (one question per screen) for the MCTQ and profile inputs | Cross-cutting | S | fits |
| Wind-down cue on the timeline: start of the estimated DLMO window as "evening light matters from here" (copy from `circadian.md`) | Circadian | S | fits, evidence moderate / low as graded there |
| Meditation or sleep audio content | – | – | out of scope; product claims of this kind conflict with rule 7 |

- **Sources**:
  - https://apps.apple.com/us/app/-/id1361356590
  - https://techcrunch.com/?p=1877237
  - https://apps.apple.com/app/id6817781115 (Balana, alternative)
  - https://apps.apple.com/app/id6758914494 (Balance by HomeCooks, alternative)

### BodyState

- **Identification**: *BodyState* (also listed as *BodyState: Vitals
  Tracker*) by Nucleon AS (country not verified); high confidence (exact name, Apple
  Health dashboard). The developer name differs in one storefront.
- **What it is**: iPhone app (iOS 17+) with a watch view; free with in-app
  purchases.
- **Use case & user**: a single daily "energy" number from Apple Watch data,
  for people who liked Garmin's Body Battery.
- **Core features**:
  - Energy score 1–100 from sleep, "fatigue", HRV and RHR, against a
    personal 60-day baseline; drains through the day with activity and
    "sleep pressure".
  - One dashboard for energy, stress, sleep and training signals.
  - Watch view of the score; medical-advice disclaimer.
- **UI & interaction**: one big number with supporting cards; watch
  widget.
- **Strengths / complaints**:
  - Strengths: some users find it matches Body Battery and how they feel.
  - Complaints: score set in the morning then only falls, ignoring new HRV
    readings; watch widget does not refresh without a tap and disappeared
    in one release; users ask to calibrate it with how they feel.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Subjective check-in (e.g. 1–5 energy or KSS) shown next to HRV / RHR, never blended into them | Recovery | S | fits 1.1 item 6 |
| Personal-baseline framing everywhere ("vs your last 28 days") | Recovery | S | fits |
| Energy 1–100 that drains during the day | Recovery | – | conflicts (rule 6) |

- **Sources**:
  - https://apps.apple.com/us/app/bodystate/id6479940325
  - https://apps.apple.com/us/app/-/id6479940325

### Livity

- **Identification**: *Livity: Sleep & Health Tracker* by MB Marnar
  (country not verified); about 80 % confidence given the neighbouring apps in the
  list. Alternative: *Livity* by Gym & Fitness Sverige AB, a Swedish diet
  and exercise app (would belong to the nutrition group).
- **What it is**: iPhone + Apple Watch (iOS 17.6+, watchOS 10.6+); free
  with a PRO subscription (about USD 60/year in the US). Also imports
  Fitbit history (90 days). States that all calculations run on the phone
  and health data never leaves it.
- **Use case & user**: a Whoop-style recovery / sleep / strain dashboard
  with a privacy angle.
- **Core features**:
  - Recovery from HRV and RHR; personal baselines for HRV, RHR, respiratory
    rate, SpO2 and wrist temperature, with alerts when values leave the
    usual range.
  - Strain with a daily exertion target; stress 0–100.
  - Sleep stages, sleep debt, sleep consistency.
  - Water logging from app, widget or watch; HRV-through-the-day widget and
    complication with overnight readings marked.
- **UI & interaction**: clean card layout reviewers prefer to Apple Health
  and Garmin; home-screen widgets; fast water logging.
- **Strengths / complaints**:
  - Strengths: local processing; clearer presentation of Apple Watch data
    than the Health app.
  - Complaints: naps not handled; no sleep quality; widgets look dated.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| "Usual range" per vital, with an in-app banner when several leave it on the same night | Recovery | M | fits (in-app only; notifications out of scope) |
| HRV chart that marks which samples were overnight vs daytime | Recovery | S | fits |
| Naps as their own sleep episodes (count toward the 24h total, excluded from MSFsc) | Circadian | S | fits; MCTQ handling to confirm in M4 |
| Local-only processing as a visible promise in settings | Cross-cutting | S | fits (D2, D22) |
| Strain target, stress score | Recovery | – | conflicts (rule 6) |

- **Sources**:
  - https://apps.apple.com/us/app/id6498938838
  - https://mwm.ai/apps/livity-sleep-health-tracker/6498938838
  - https://apps.apple.com/lb/app/livity/id1548250500 (alternative)

### Don't Die (Bryan Johnson)

- **What it is**: free iPhone / Android app from Blueprint (Bryan Johnson),
  part of the "Don't Die" longevity movement. Related separate apps:
  Immortals (protocol builder), Biomarkers (paid testing).
- **Use case & user**: gamified longevity habits and community for
  followers of the Blueprint protocol.
- **Core features**:
  - Daily Don't Die Score calculated from a connected wearable; a 2025
    review describes it as built from sleep hours, steps and calories.
  - Compare scores with friends, family and Bryan Johnson; local community
    events; sharing of workouts and achievements.
  - "Me" tab with profile, score, biomarkers and fitness measurements.
  - Streaks with streak freezes and score boosts; a leaderboard on
    "biological age reduction" (biological minus calendar age).
- **UI & interaction**: social feed and leaderboard-first; the score is the
  hub. A reviewer reported missed step syncs.
- **Strengths / complaints**: strong motivation loop for its audience;
  score formula unpublished; biological-age claims around the brand have
  been disputed in the press.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| One "Me / measurements" page for occasional measured values (lab results, blood pressure, VO2max test) as dated time series with source and unit | Cross-cutting | M | needs owner decision (lab values are not in the 1.0 data model) |
| Logging consistency counter (days logged x/7) instead of streaks with freezes and boosts | Cross-cutting | S | fits (the weekly table already has logged days x/7) |
| Daily score, leaderboards, community | – | – | conflicts: rule 6 and social features are out of scope |
| Biological age / "speed of aging" | – | – | conflicts: D18 |

- **Sources**:
  - https://apps.apple.com/us/app/dont-die-bryan-johnson/id6479563760
  - https://dontdie.canny.io/changelog
  - https://www.dazeddigital.com/beauty/article/66522/1/dont-die-can-tech-bro-bryan-johnson-biohacking-religion-help-me-live-forever
  - https://www.precisionnutrition.com/biological-age-testing

### Reference pattern: Apple Vitals (not on the list)

- Built into watchOS. After 7 nights of wearing the watch to sleep, it
  forms a typical range for each overnight metric (heart rate, respiratory
  rate, wrist temperature, SpO2 where available, sleep duration; HRV on the
  newest models). A calendar marks each night as high, typical or low per
  metric. By default it notifies only when two or more metrics are outside
  the range, and suggests ordinary causes (alcohol, medication, altitude,
  illness). Apple states it is not a medical device and does not publish
  how the range is computed.
- Why it matters: it is a no-score, baseline-relative design from the
  platform owner. Our recovery view can copy the structure (not the visuals
  or text) and improve on it by publishing our method and versioning it.
- Sources: https://support.apple.com/120142 ;
  https://support.apple.com/en-gb/guide/watch/apd15aa7ed96

---

## Ideas ranked

1. **Recovery view as baseline-relative lines** (overnight HRV SDNN and
   sleeping HR: 7-day mean vs 28-day baseline band, nights-out-of-range
   count, sample count). It is the shared core of every app here without
   the composite score, and it is already 1.1 item 2.
2. **Apple Health XML importer for sleep, HRV, RHR, HR, workouts, weight**
   with streaming parse, one sleep source per night, mindful-session HRV
   excluded. Every other idea in this file depends on it (1.1 item 1).
3. **Morning summary card on Today** (M5): last night's sleep vs 7 h line,
   timing vs usual, HRV / sleeping HR vs baseline, caffeine residual at
   last bedtime; facts only, each with quality and confidence.
4. **Sleep ledger (sleep bank)**: the most liked feature in this group,
   cheap to build, supported by Van Dongen 2003; need value shown as
   `assumed`.
5. **"Usual range" calendar with a multi-metric note** (Apple Vitals /
   Livity pattern), using our existing `alcohol`, `sick`, `travel` flags as
   context.
6. **Sleep on the 24h timeline with stages behind an "estimated" toggle**;
   avoids AutoSleep's unreadable colour clock and states the known stage
   bias.
7. **Training load next to recovery lines** (sRPE 7-day vs 28-day average);
   lets Kuba see load and HRV together without a "train / rest" verdict.
8. **Derived sleeping HR and waking HR from raw HR** (HeartWatch idea):
   likely a cleaner signal than Apple's all-day RHR; method stated as a
   convention.
9. **Subjective check-in next to objective lines** (BodyState users asked
   for it; Buchheit 2014 recommends combining questionnaires with HR
   markers); fits 1.1 item 6.
10. **Habit flags vs next-night metrics as insight candidates** (Bevel /
    Athlytic journal), only inside the 1.1 insight engine with its
    false-discovery warning.

## Open questions for Kuba

1. **Balance**: which app did you mean? Our guess is *Balance: Meditation &
   Sleep* (Elevate Labs). If it was *Balana* (HRV readiness) or *Balance by
   HomeCooks* (UK nutrition logger), tell us and we will redo that section.
2. **Livity**: we assumed *Livity: Sleep & Health Tracker* (MB Marnar). Was
   it instead the Swedish diet and exercise app *Livity*?
3. **Which watch and which sleep source** do you use? Apple's own sleep
   tracking, AutoSleep, or both writing to Health? This decides the default
   source in the importer.
4. **Baseline window**: keep 28 days (spec) or move to 60 days like
   Athlytic and BodyState? Longer is steadier but slower to follow real
   changes such as a training block.
5. **Assumed sleep need** for the sleep ledger: use the 7 h reference line,
   your own mean (spec profile says about 7.5 h), or a value you set?
6. **Data model wording**: may we rename the manual `hrvMs` field to
   `hrvSdnnMs` (Apple's metric) before any real data is stored, so it is
   not mixed with RMSSD from other devices later? This is a storage change
   (rule 9) and would be done in its own plan.
7. **AI chat over your data** (Athlytic, Bevel): of interest at all? It
   would need either an on-device model or an external service, which
   conflicts with local-first (D2) unless you decide otherwise.
8. **Lab / biomarker measurements page** (Don't Die "Me" tab idea): wanted
   in a later version, or out of scope?
9. Network: the help centres of Athlytic and AutoSleep
   (`athlyticapp.helpscoutdocs.com`, `autosleep.tantsissa.com`) were not
   reachable here; method details above come from search snippets. Allow
   those hosts if you want them read in full.
