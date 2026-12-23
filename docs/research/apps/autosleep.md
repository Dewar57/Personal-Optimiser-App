# AutoSleep: features, method, literature, export (2026-12-21)

Kuba's request (2026-12-21): a thorough analysis of AutoSleep so the app can
use what AutoSleep does, with his AutoSleep CSV export as the input. This
note extends the AutoSleep section of `recovery-sleep-health.md` (A4,
2026-12-17); where the two differ, this note is newer.

Kuba's export (2022-01 to 2026-12, about 1,050 nights) was read to learn the
format. It is not in the repo and no personal values are quoted here (D22).

**Corrections, 2026-12-23** (`../screens/autosleep-3.md`, checked against Kuba's export):
bedtime and wake are `estimated`, not `measured` as in §3 (Kuba); on a split night they belong to
one session only; the clock part of `ISO8601` changed only on clock-change days; the history is
1,055 of 1,814 days with long gaps, not five full years.

## 1. Sources and limits

- **Read on 2026-12-21:** the AutoSleep help site
  (`autosleepapp.tantsissa.com`): the FAQ, the home page, and the
  pages *Readiness*, *Sleep stages*, *Export*, *Shortcuts* and *Sleep
  apnea*. Also the App Store listing (id 1164801111), with its release
  notes. `autosleep.tantsissa.com` returned HTTP 503 every time.
- **Not read:** the help pages for SpO2, respiration, Sleep Rating, Sleep
  Fuel, Sleep Consistency, Stress, Lights Off and Apple Sleep integration.
  The lower half of the FAQ was seen only as a summary.
- **No method is published.** AutoSleep describes what each number means
  in plain words but gives no formula or threshold. The deep-sleep rule
  ("heart rate at least 10 % below the daytime average") in the A4 note is
  second-hand and was not found on the help pages.
- **No validation of AutoSleep found.** No study tested AutoSleep against
  polysomnography (PSG); the help pages cite no studies. The studies below
  test Apple Watch's own sleep tracking, which AutoSleep can use (mode 2 in
  §2) but does not by default.
- Literature in §5 was found by search on 2026-12-21: titles and search
  summaries only. Nothing here sets an evidence level until it is verified
  and read per `docs/evidence/README.md` (D26).

## 2. What AutoSleep is

A one-time-purchase iPhone and Apple Watch app (Tantsissa, Australia; no
account, data stays on the device). Two tracking modes, switchable at any
time:

1. **AutoSleep mode** (its own): sleep detected from the watch's
   accelerometer and heart rate, classed into awake, light, "still" and
   deep with "standardised rules" (not published). Naps of 30 min or more
   count as sleep.
2. **Apple Sleep mode:** uses Apple's sleep stages (core, deep, REM) from
   the Sleep app; AutoSleep's "quality" is hidden in this mode. If Apple's
   stages are missing, it falls back to its own tracking.

Its history is stored in Apple Health "so it can be shared with other
apps". Which HealthKit types it writes is not listed; per A4, other apps
then read AutoSleep's night rather than Apple's.

**Sleep day:** a "night hour" setting (default 21:00) attributes all sleep
after that hour to the next day. A night belongs to the day you wake up,
which matches our `DayLog.sleep` ("last night").

## 3. Metrics: what they are and what we do with them

| AutoSleep metric | Its definition (help pages, paraphrased) | Method public? | Our use |
| --- | --- | --- | --- |
| Bedtime, wake time, in bed | Start and end of the detected night; in bed is the length | No | Import as sleep onset and wake, `measured`, source `autosleep`. Engine inputs for MCTQ chronotype, social jetlag, regularity and the DLMO window (M4) |
| Asleep, awake | Time asleep and time awake inside the night | No | Import. Duration against the 7 h line (`watson-2015`, high) |
| Fell asleep in (Lights Off) | Only filled if the Lights Off feature is used | No | Import when not zero; tells onset from lights-off |
| Sessions | Number of sleep blocks that night | No | Import; > 1 means a split night or a nap |
| Efficiency | Asleep ÷ in bed | Yes (ratio) | Compute ourselves from the imported times; no need to import |
| Quality (a duration) | Considers how long you slept, how restless you were and your sleeping heart rate | No | Not imported (Kuba, 2026-12-21): method not published, not validated |
| Deep (a duration) | Heart rate slows and muscles relax to where you barely move | No | Not imported, as quality. Stage durations from wrist devices agree poorly with PSG (§5) |
| Sleep BPM | Average heart rate during the night | Simple | Import. Sleeping HR is cleaner than daytime resting HR; recovery view (1.1) as a line against the own baseline |
| Day BPM | Average heart rate outside sleep | Simple | Import as context; needed for the nocturnal dip below |
| Waking BPM | Pulse right after waking, captured automatically | No (which minute?) | Import. AutoSleep's Readiness uses it with HRV |
| HRV | From Apple Watch or a Breathe session; the maximum value when a date has several | Partly | Import with a note: Apple's HRV is SDNN; a Breathe value is a different condition (A4 takeaway 8). The export has a second column `sleepHRV` that the export page does not describe; the two differ on most nights, so both are kept and only `sleepHRV` is used as the overnight value, after checking it against Apple Health samples |
| SpO2 avg, min, max | Blood oxygen measured during sleep (Series 6 or later) | No | Import; a "usual range" row as in Apple Vitals, own baseline only, no clinical reading |
| Respiration avg, min, max | Breaths per minute during sleep | No | As SpO2 |
| Apnea | Average breathing disturbances per hour, which AutoSleep calls an apnea-hypopnea index, with levels normal under 5, mild 5–15, moderate 15–30, severe over 30 | Partly | Import the number as Apple's "breathing disturbances". **No levels and no apnea wording in our app**: the 5/15/30 bands are clinical AHI bands for a sleep study, and Apple's feature is cleared to notify, not to diagnose (§5). If Apple notifies, that is shown as Apple's notification |
| 7-day averages (`…Avg7`) | Rolling means | Yes | Do not import; we compute our own windows |
| Readiness (1–5 stars) | HRV and waking pulse against 28-day baselines; Low to Optimal | No | Not imported (rule 6). Our variant: the 1.1 recovery view with the two lines against their baseline bands, no stars |
| Sleep bank | 7-day weighted balance of sleep against the goal: credit, debt, "recharge %" | No (weighting) | Our variant: the M5 sleep ledger, unweighted, against a stated need labelled `assumed` |
| Latest bedtime | Latest bedtime that keeps the bank in credit | No | Our variant: "latest bedtime for a 7 h night before your usual wake time", plain arithmetic (already in A4) |
| Sleep rings, Sleep Rating, Sleep Fuel | Composite scores from duration, quality, deep sleep and heart rate | No | Not imported, not rebuilt (rule 6) |
| Heart-rate dip (`bpm%` in Shortcuts) | Sleeping HR against the daytime non-active average; 75 % or more called a good dip | No | Optional fact: "sleeping HR 18 % below your daytime average". No "good" threshold until a source is read |
| Sleep Consistency | Not defined on the pages read | No | Our variant: the Sleep Regularity Index, a published, computable measure (§5) |
| Prior Day Stress (6.16) | "How stressful the day prior to your sleep was" | No | Not used |
| Tags and notes | Emoji tags and notes per night | — | Import tags as notes; our own flags (sick, travel, alcohol) cover the same need |
| Wrist temperature | From Apple Watch, during sleep | No | From Apple Health later, as a deviation from the own baseline |

## 4. Features and our variant

| AutoSleep feature | Our variant | Fit | Where |
| --- | --- | --- | --- |
| Automatic detection, no button | Sleep comes from AutoSleep or Apple via Apple Health; nothing typed (D33) | fits | M3g spike, history import (§7) |
| Morning summary | Today card: last night against the 7 h line, timing against usual, and later HRV and sleeping HR against baseline | fits | M5 |
| Sleep bank, latest bedtime | Ledger and arithmetic (§3) | fits | M5 |
| Readiness, rings, rating, fuel | Separate lines against baselines, no composite | conflicts with rule 6 as scores; the honest variant fits | 1.1 recovery view |
| Clock face with coloured rings | 24 h timeline with a legend and tap-to-explain (reviews found the clock hard to read) | fits | M5 |
| Sleep stages | Shown only behind an "estimated" label, never used by an engine | fits | M5, after import |
| Breathing disturbances, SpO2, respiration | "Usual range" rows; no diagnosis | fits | 1.1 recovery view |
| Smart alarm, complications, widgets, HomeKit | — | native only | not planned |
| Siri and Shortcuts dictionaries | Read by a Shortcut that sends last night to the Pi inbox (§7) | fits | M3g spike |
| Lights Off, tags | Our flags; Lights Off value imported when present | fits | import |
| CSV history export | Import adapter (§6) | fits | history import (§7) |

## 5. Literature (leads, not yet verified or read)

- **Apple Watch against PSG, sleep and wake:** in a six-device study of
  healthy adults (Sensors 2022, PMC9412437), Apple Watch S6 agreed with
  PSG on sleep or wake in about 88 % of epochs, and on stages in about
  53 % (kappa about 0.2). Good for timing and duration, weak for stages.
- **Apple Watch Series 8, stages:** in a 2025 SLEEP Advances comparison of
  six wrist devices against PSG (PMC12038347), four-stage agreement was
  the highest of the six, kappa about 0.53: moderate.
- **Apple's own white paper (2025):** sensitivity for sleep about 97 %,
  specificity for wake about 79 %, stage kappa about 0.68. Maker's data,
  not independent.
- **AutoSleep itself:** no validation found. Its own mode's stage
  durations ("deep", "quality") rest on unpublished rules: treat as
  `estimated` with confidence unknown.
- **HRV:** Apple Watch HRV agreed best with ECG at rest (Series 6 against a
  lab ECG, PMC12031371; an earlier 2018 study during relaxation and stress,
  PMC6111985). No study of Apple Watch overnight SDNN against ECG was found.
  A 2025 study of five other wearables over 536 nights found overnight HRV
  accuracy varies by device. SDNN from few, irregular samples is noisy:
  baseline-relative use only, as the recovery view plans.
- **Breathing disturbances:** Apple's sleep apnea notification got FDA
  510(k) clearance in September 2024. It looks for elevated values in at
  least half of ≥ 10 nights in 30 days, and is not meant to diagnose.
  Apple's support page says not everyone with sleep apnea gets a
  notification. Supports showing the number without clinical bands.
- **Sleep regularity:** Windred 2024 (Sleep, UK Biobank, about 61,000
  people): the Sleep Regularity Index predicted all-cause mortality better
  than duration; observational, so not a causal claim. The SRI itself is
  defined by Phillips 2017 (not yet looked up). Our register lists
  regularity as descriptive, `low` (`feature-summary.md`). Fits a plain
  "regularity" number against Kuba's own history, no health claim.
- **Sleep debt:** van Dongen 2003 (already cited in A4): performance kept
  falling under chronic restriction while felt sleepiness levelled off.
  Supports showing the ledger.
- **Duration:** `watson-2015`, the 7 h line, already in the register.

Next step for the evidence track: verify and read the first two Apple Watch
studies, Windred 2024 and Phillips 2017, and add rows to
`docs/evidence/circadian.md` before M4 and M5 use them.

## 6. The AutoSleep CSV export

Settings → History → export, any date range, one row per sleep day.
Observed in Kuba's file (2026-12-21):

| Column | Format | Note |
| --- | --- | --- |
| `ISO8601` | Timestamp, e.g. `…T20:59:59+01:00` | End of the sleep day. The clock part varies with daylight saving and time zone (19:59, 20:59, 21:59 were seen), so the day is taken from `waketime`'s date, not from this column |
| `fromDate`, `toDate` | Text, "Sunday 2 Jan 2022" | Evening and wake day; text in the phone's language, so not parsed |
| `bedtime`, `waketime` | `YYYY-MM-DD HH:mm:ss`, local time, no zone | The zone is the day's IANA zone (spec Style); travel nights need the zone from settings or Apple Health |
| `inBed`, `awake`, `fellAsleepIn`, `asleep`, `quality`, `deep` and their `Avg7` | Durations `HH:mm:ss` | Parsed as hours, minutes and seconds with no 24 h limit |
| `sessions` | Integer | |
| `efficiency`, `efficiencyAvg7` | Percent, one decimal | |
| `sleepBPM`, `dayBPM`, `wakingBPM` (+ `Avg7`) | Beats per minute, one decimal | `dayBPM` often empty |
| `hrv`, `sleepHRV` (+ `Avg7`) | ms, integer | Two HRV columns, see §3 |
| `SpO2Avg`, `SpO2Min`, `SpO2Max` | Percent | Empty before background SpO2 |
| `respAvg`, `respMin`, `respMax` | Breaths per minute | Often empty |
| `apnea` | Disturbances per hour, two decimals | Newer nights only |
| `tags` | Emoji | |
| `notes` | Text | |

Empty cells are missing values: `null` with `source: 'missing'`, never
filled (rule 3). A test fixture for the adapter must be synthetic (D22);
Kuba's file is never committed. The help page notes some locales write
semicolon-separated files; the parser should accept both.

## 7. AutoSleep CSV against the Apple Health export

They are not the same data:

- **The AutoSleep CSV** is a ready summary per night, including AutoSleep's
  own numbers (quality, deep, day BPM, waking BPM, sleep HRV) that are not
  in Apple Health as such. Small (Kuba's five years: under 300 KB).
- **Apple Health's export** (Health app → profile picture → Export All
  Health Data) is one `export.zip` with `export.xml`: every sample from
  every source, the sleep intervals that AutoSleep and Apple wrote, raw
  heart rate, HRV, SpO2, respiration, steps, walking and running distance,
  flights climbed, active energy, body mass, VO2max, workouts with their
  routes as GPX files, ECGs and more. No date range can be chosen; it is
  always the whole history. Reported sizes run from hundreds of MB to over
  1 GB for years of Apple Watch use.

**Yes, everything else can be exported** (steps, distance and so on), but
only all at once through the full export, or a bounded range at a time
through Shortcuts (*Find Health Samples*, one type per action).

### Getting the history in, then staying current

1. **Sleep history, now:** import the AutoSleep CSV once (an adapter like
   the Hevy one, idempotent by wake date and source).
2. **Everything else, once:** the full Apple Health export, read on the
   notebook or Mac, not the iPhone (a file of 1 GB is too big for a phone
   browser). The importer streams the XML and keeps **daily aggregates**,
   not raw samples: steps and distance per day, resting and walking HR per
   day, HRV per night, weight readings, VO2max readings, workouts (type,
   start, duration, distance, energy). That is a few thousand records,
   which sync carries to the phone (D28). Raw heart-rate samples are not
   stored.
3. **From then on, daily:** a Shortcut automation after waking reads last
   night's sleep (AutoSleep's Shortcuts dictionaries or Apple Health),
   yesterday's steps and distance, and today's weight, and posts them to
   the Pi inbox (owner-feedback plan §3). A daily payload is small.
4. **Overlap:** every import is idempotent per day, type and source, so
   running the full export again later (for example as a check) adds
   nothing twice. One source per night for sleep (A4): AutoSleep's night
   wins over Apple's when both exist, unless Kuba picks otherwise.

Technical notes for the plan: unzipping can use the browser's
`DecompressionStream` (deflate-raw) and the XML needs a streaming
(SAX-style) parser; whether that is hand-written or a new dependency is a
rule-10 question for that plan. A third-party app that posts Health data
to one's own server on a schedule exists (Health Auto Export lists REST
automations; not checked), as a fallback if Shortcuts proves unreliable;
it would run on Kuba's phone and send only to the Pi.

## 8. Decisions (Kuba, 2026-12-21, spec D34)

- History import comes **before M4**, as milestone M3h: the AutoSleep CSV
  first, then the Apple Health export (on the notebook, daily aggregates
  only).
- AutoSleep values kept: bedtime, wake, in bed, asleep, awake, fell asleep
  in, sessions; sleep, waking and day BPM; both HRV columns; SpO2,
  respiration and breathing disturbances; tags as notes. Not kept:
  AutoSleep's quality and deep, the 7-day averages, efficiency (computed).
