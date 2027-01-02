# Stronger by Science (SBS): research notes, part C

Scope: what Stronger by Science is, how it can serve us as a secondary
source (D26), and what each of the 13 pages Kuba listed offers our engines and
UI: the training and diet guides, the three lift guides, the five
systematic-review master lists and the studies archive. For each page we
record the practical rules, whether our evidence registers already cover them,
the primary studies worth verifying next, and ideas for the app. Product
descriptions and rules are in our own words. Nothing here changes an evidence
level: claims that rest only on SBS are `low` until traced to a primary study
(`docs/evidence/README.md`).

Date: 2026-12-17; second review, 61 articles, 2027-01-01 (*Second review, result*), which also corrects some lines below.
Sources: strongerbyscience.com (13 pages, the WordPress post index with 642
posts, 18 articles checked for their primary references, program bundle
page), macrofactor.com (terms page, ownership only), PubMed E-utilities and
Crossref (citation lookups only, no reading). Journal list: supplied by Kuba
in `Performance_Tracker.md` (the SBS Google Sheets could not be opened from
here).

## Key takeaways for our app

1. **e1RM needs a better rep-to-%1RM source.** A 2024 meta-regression
   (Nuzzo et al., *Sports Med*) finds that reps at a given %1RM vary by
   exercise and between people, and are higher at moderate loads than the old
   charts say. This supports showing e1RM as a range per exercise. It is the
   best candidate for a later e1RM `algorithmVersion`.
2. **SBS's "assume, estimate, observe" model for energy intake is our TDEE
   design.** The diet guide treats equations only as a starting point and the
   weight trend plus logged intake as the real answer. A small badge showing
   which method currently drives TDEE would make that visible.
3. **1.1 planning has unverified gaps that SBS fills with leads.** Load vs
   rep progression (Plotkin 2022, Chaves 2024), deloads (Coleman 2024; Bell
   2023 Delphi), time off (Ogasawara 2013) and diet breaks (Poon 2025
   meta-analysis) are all located. None is read yet.
4. **Protein: SBS now argues for more than 1.6 g/kg.** Its 2024 review (July
   2025 update) puts the average point of maximal gains near 2.0 g/kg for men,
   with a "safe" target of about 2.35 g/kg (≈ 2.35–2.75 g/kg fat-free mass) and
   about 10–15 % lower for women. In a deficit it puts the point where
   fat-free mass stops being lost near 2.0 g/kg (Refalo 2025). Our default of
   1.6–2.0 g/kg sits at the lower edge. *2026-12-26:* the primaries (Tagawa 2020,
   Nunes 2022, Refalo 2025) are read in full and in `nutrition.md`. Refalo's
   crossing point is 1.9 g/kg, and the gain between 1.6 and 2.0 is small.
5. **Technique pages give a clear split: what is your choice vs what to
   keep.** Bar position, stance and grip are individual. Big knee cave and
   losing spine position are treated as things to avoid. This suits short
   exercise-library notes in our own words, with no injury-risk numbers (in
   line with `injury-recovery.md`).
6. **The master lists are an index, not evidence.** About 1,000 systematic
   reviews and meta-analyses are listed by title (2012–2026). Summaries stopped
   being written around 2021, and from then on most entries are titles only.
   Use them to find what to verify, never to grade.
7. **The SBS research-review format is a good model for our "why" panel:**
   key points first, then the findings, then what they mean in practice, then
   sources. Each recommendation gets this panel plus our evidence badge.
8. **Some SBS content conflicts with our rules and is not carried over.** That
   covers hormone-based body-fat advice, body-fat-threshold bulking cycles,
   squat:deadlift ratio diagnostics, readiness questionnaires turned into
   scores, and anything velocity-based that needs a sensor.

## 1. What SBS is and how we use it

### Stronger by Science (the site)
- **What it is**: an evidence-focused strength and nutrition publisher
  founded by Greg Nuckols, written by a team of coaches and researchers. It
  publishes free long-form guides and articles (642 posts as of today, of
  which 142 are podcast episodes and 112 "research spotlights") and a free
  21-week program bundle (spreadsheets). Paid products are MASS, a monthly
  research review, and coaching. The same company, Stronger By Science
  Technologies LLC, makes MacroFactor, and its terms page names that company
  as the provider.
- **Use case & user**: lifters and coaches who want training and diet
  guidance built on research. SBS summarises studies, runs its own
  meta-analyses and builds programs from them.
- **Core features**: definitive guides (training, diet, squat, bench,
  deadlift); research spotlights and MASS-style reviews; systematic-review
  master lists by topic; monthly journal-sweep spreadsheets (studies archive);
  free program templates; podcast.
- **UI & interaction**:
  - Guides are very long single pages with a table of contents, figures, a
    downloadable PDF or cheat sheet, and a reference list at the end.
  - Research reviews follow a fixed order: key points, purpose and
    hypotheses, subjects and methods, findings, interpretation, next steps,
    application and takeaways, references.
  - Master lists are plain titled lists with a year and authors. Older
    entries also carry a forest plot and a one-paragraph summary.
  - The articles archive is a card grid (title, teaser, author, date) with a
    "load more" button.
- **Strengths / weaknesses** (our assessment; no user reviews were searched,
  because it is a content site):
  - Strengths: it states uncertainty openly. The volume article, for example,
    says where the data run thin. It updates positions in public, as with
    protein in 2024 and 2025. Its references link to primary studies.
  - Weaknesses: several authors co-wrote primary studies already in our
    registers (Pelland, Robinson, Androulakis-Korakakis, Helms, Zourdos, Wolf,
    Trexler). Their summaries of their own work are therefore not independent.
    The diet guide steers readers to MacroFactor. The master lists stopped
    getting summaries around 2021. Older guides (2014–2018) contain claims the
    site's own later work revises.
- **How we use it (D26)**: as a lead finder only. Any rule we take from SBS
  is `low` until a primary study is located, verified (PubMed/Crossref) and
  read, then graded on that study. The SBS author's own interpretation, such
  as a reanalysis in a blog post, stays secondary.
- **Sources**: https://www.strongerbyscience.com/articles/ ,
  https://www.strongerbyscience.com/wp-json/wp/v2/posts (post index),
  https://www.strongerbyscience.com/programs/ , https://macrofactor.com/terms/

## 2. Per page

Status column legend: **in register** = rule and source already in
`strength.md` / `nutrition.md` / `circadian.md` / `injury-recovery.md`;
**partly** = rule present, the source SBS uses is not; **new** = not covered.

### 2.1 Articles archive (`/articles/`)
- **What it covers**: the full post list (2013–2026). The articles that map
  to our features are listed below, from the post index. They are leads to
  read for their primary references, not sources in themselves.

| Our feature | Relevant SBS articles (date) | Primary refs found inside | Status |
| --- | --- | --- | --- |
| Weekly volume | More Training, More Gaining (2025-06; = `nuckols-2025`) | pelland-2026 | in register; FAQ sections now read (see 2.4) |
| RIR / effort | Best RPE for strength (2025-02); Predicting RIR accurately (2024-05) | robinson-2024; a follow-up 4-group trial (SportRxiv preprint 343) | partly |
| e1RM | Reps at specific 1RM percentages (2023-11) | Nuzzo 2024 meta-regression; Hoeger 1987/1990 charts | new |
| Progression | When to use specific progressive overload strategies (2024-04) | Chaves 2024; Plotkin 2022 | new |
| Deloads / time off | Deload video page (2024-05); Time off and plateaus (2025-08) | Coleman 2024; Bell 2023 Delphi; Bell 2022 coach survey; Ogasawara 2013 | new |
| Rest | Rest times for muscle growth (2024-04) | singer-2024 (preprint at the time); schoenfeld-2016-rest | in register |
| Warm-up | Heavier warm-ups (2024-08) | a small crossover trial (Brazil, 2024; not located) | new |
| Protein | Protein science updated (2024-12, updated 2025-07) | morton-2018; Tagawa 2020; Nunes 2022; Refalo 2025; Bandegan 2017 (IAAO) | partly |
| Energy deficit and gains | Gains in a deficit (2024-11) | Murphy & Koehler 2022 | new |
| Diet breaks | Do diet breaks help fat loss? (2024-05) | Poon 2025 meta-analysis | new |
| TDEE seed | Metabolic rate prediction equations (2023-03) | Rodriguez 2022; Tinsley 2019; Cunningham 1980 | partly (we use Mifflin, frankenfield-2005) |
| Sleep | Sleep regularity (2025-07); Sleep deprivation and workouts (2025-12) | Windred 2024 (*Sleep*) | partly (circadian: regularity descriptive) |
| Caffeine | Pros and cons of caffeine (2024-01) | many; not checked | in register (efsa-2015, gardiner-2023) |
| Autoregulation | The science of autoregulation (2017); Do people prefer being told what to do? (2022) | helms-2016/2017, zourdos-2016; Saw 2016; Schwartz 2021 | partly |
| Strength ≠ size | Strength data don't tell you much about hypertrophy (2024-12) | — | in register (as a rule: e1RM tracks strength, not size) |
| Effect sizes | Rough heuristics for interpreting effect sizes (2025-06) | — | new (UI idea only) |

- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Read the primary references behind the articles above and add them to the registers (list in §3) | Cross-cutting | M | fits |
| Translate effect sizes into plain % changes in "why" panels, with the conversion labelled as an approximation | Cross-cutting | S | fits |
| Never word strength gains as muscle gain ("e1RM +5 %" not "you grew") | Strength | S | fits (already the rule; add a copy lint) |

- **Sources**: https://www.strongerbyscience.com/articles/ and the articles
  under /volume/, /reps-percentage/, /progressive-overload-strategies/,
  /deloads-video/, /time-off-plateaus/, /rest-times-for-muscle-growth/,
  /heavier-warm-ups/, /protein-science/, /gains-deficit/,
  /do-diet-breaks-help-fat-loss/, /research-spotlight-metabolic-rate-prediction/,
  /sleep-regularity/, /best-rpe-for-gaining-strength/, /autoregulation/,
  /research-spotlight-autoregulation/, /taper-for-powerlifting/,
  /pros-cons-caffeine/.

### 2.2 The Complete Strength Training Guide (`/complete-strength-training-guide/`)
- **What it covers**: a stage model of lifting careers (new, intermediate,
  advanced). For new lifters it stresses habit, enjoyment, skill practice,
  awareness and work capacity. For intermediates it argues that muscle size
  is the main changeable driver of strength. For advanced lifters it covers
  competition-specific peaking. It closes on sleep and life stress as limits
  on recovery. Written by Nuckols, older (pre-2020) material.
- **Rules relevant to our engines**:

| Topic | SBS heuristic (our words) | Status in our registers |
| --- | --- | --- |
| Effort, new lifters | Stay about 3 or more reps from failure; end the set when form starts to change | partly: RIR logged, targets are coaching defaults (low) |
| Frequency, new lifters | Practise each lift 2–4×/week, many low-rep sets | in register: no frequency target (moderate); this is a skill-practice heuristic (low) |
| Load, new lifters | Roughly 60–80 % 1RM, or up to the heaviest weight that feels fully under control | new (heuristic, low) |
| Intermediate main lifts | Mostly 75–85 % 1RM, little below 70 or above 90 %, 1–2 RIR, low to moderate volume, more variations | partly: currier-2026 (≥ 80 % for strength, high) |
| Intermediate accessories | 6–15 reps, each muscle 2–3×/week, about 4–6 sets (40–70 reps) per session | partly: volume and frequency rules exist; per-session numbers are heuristics (low) |
| PR cadence | Plan PR attempts on 4-week blocks, moving to 8- and then 12-week cycles as progress slows | new (heuristic, low); useful for stall detection windows |
| Bulk and cut cycles | Gain about 0.5 lb/week to a body-fat ceiling, then cut | conflicts: we have no body-fat input; SBS's own in-house P-ratio analysis argues body fat does not impair muscle gain |
| Body fat and hormones | Higher body fat linked to lower testosterone via aromatase, so get lean first | **conflicts**: AGENTS rule 7 and `morton-2016-hormones` (no hormone claims) |
| Peaking | 3–4 week peak; heavy singles at 85–95 % in the last 4–6 weeks | out of scope (no competition use); taper review located (Travis 2020) |
| Sleep and stress | Poor sleep and chronic stress slow recovery and gains | partly (circadian register: sleep duration reference); Craven 2022 located |

- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Stall detection window that scales with training age (for example 4, 8 or 12 weeks without an e1RM PR), labelled a convention | Strength | S | fits (convention, `unknown` evidence) |
| Optional "training age" field in the profile (new / intermediate / advanced, self-chosen) used only to pick defaults (stall window, RIR default) | Strength | S | needs owner decision |
| "One cue at a time" field per exercise, shown in the logger (see 2.4) | Strength | S | fits |
| Do not port body-fat targets, hormone reasoning or bulk-to-X % rules | Nutrition | — | conflicts (rule 7) |

- **Sources**: https://www.strongerbyscience.com/complete-strength-training-guide/

### 2.3 The Definitive Diet Setup Guide (`/diet/`)
- **What it covers**: energy balance basics; setting intake by
  **assuming** (a flat kcal per kg), **estimating** (an RMR equation times an
  activity factor) or **observing** (logged intake against the weight trend);
  protein, fat, carbohydrate, alcohol, micronutrient, fibre and hydration
  targets; then adjusting as expenditure adapts. Written mainly by Trexler. It
  points to MacroFactor for the automated version.
- **Rules relevant to our engines**:

| Topic | SBS position (our words) | Status in our registers |
| --- | --- | --- |
| Method | Equations only seed the target; the weight trend and logged intake set it after that; don't react to day-to-day weight noise | in register: adaptive TDEE (moderate), Mifflin seed ± 10 % (`frankenfield-2005`) |
| RMR equation | Prefers Cunningham (fat-free-mass based) for muscular people and revised Harris–Benedict for non-lifters; MacroFactor activity factors | partly: we use Mifflin; Tinsley 2019 and Martinho 2022 (athlete RMR equations) are not registered |
| Deficit / surplus size | Conservative cut 10–20 % below TDEE, aggressive 30–40 %; surplus 10–20 % | partly: we set goals as %BW/week (low) |
| Rate presets | Loss above 1 %BW/week counts as aggressive; gain above 0.25 %BW/week counts as aggressive | **discrepancy**: our bulk preset runs 0.25–0.5 %/week (low); see open questions |
| Protein | Lifters 1.6–2.2 g/kg; more when lean and in a deficit; better to scale to fat-free mass (about 2–2.75 g/kg FFM) when body fat is unusual; full span 1.25–3.1 g/kg FFM | partly: 1.6–2.0 g/kg (moderate); cut-mode extension (low) |
| Fat target | 20–35 % of energy, or 0.7–1.5 g/kg when intake is very high or low | new (we only have a floor) |
| Fat floor | A minimum based on height: (height cm − 150) × 0.5 + 30 g/day, with 30 g for people under 150 cm; about 0.5 g/kg as a simpler rule of thumb | **alternative to ours**: we use 0.8 g/kg as a labelled constraint (low). SBS's floor is lower for most adults (≈ 45 g at 180 cm vs ≈ 64 g at 80 kg). No primary source given: low |
| Carbohydrate | At least 3–4 g/kg/day when high-intensity performance is a priority and kcal allow; otherwise free | new (we treat carbs as the remainder) |
| Fibre | About 28 g/day (women) and 36 g/day (men), or per 1000 kcal | in register (14 g/1000 kcal, EFSA 25 g) |
| Water | 3–4 L/day is enough for most; US totals 2.7 L (women) and 3.7 L (men); food gives 20–30 % | in register (EFSA 2.0/2.5 L, total water) |
| Alcohol | Calories with little else; fine in moderation | partly (alcohol flag; Lakićević 2019 SR not registered) |
| Time-restricted eating | Not better for fat loss than matched-calorie diets | in register (`lowe-2020`, low) |

- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| TDEE provenance badge: "seeded from equation (n days of data)" → "observed from 28 days of weight + intake", using our existing quality/confidence fields | Energy | S | fits (D6, rule 2) |
| Rate presets shown both as %BW/week and as kcal/day vs current TDEE, with the range | Energy | S | fits |
| Optional fat-free-mass scaling of protein once a body-composition input exists | Nutrition | M | needs owner decision (no BF% input in 1.0) |
| Height-based fat floor as an alternative constant, shipped only as a new `nutrition-targets` version side by side | Nutrition | S | needs owner decision (rule 4 versioning) |
| Carb floor note for hard training days, labelled low | Nutrition | S | needs owner decision |

- **Sources**: https://www.strongerbyscience.com/diet/ ,
  https://www.strongerbyscience.com/research-spotlight-metabolic-rate-prediction/

### 2.4 How to Squat (`/how-to-squat/`)
- **What it covers**: physics, anatomy, biomechanics; setup, descent,
  ascent; diagnosing weaknesses; bar position and equipment; a bullet-point
  cheat sheet; about 70 primary references, mostly biomechanics and EMG.
- **Rules relevant to our engines and library**:
  - **Individual choices**: bar position, hand and elbow position, head
    position, stance width, foot angle, how far the knees travel forward, hip
    movement, footwear (any firm sole) and belt use.
  - **To avoid**: knees caving in a lot, and losing spine position.
  - **Depth**: as deep as spine position allows for general training.
    In register: `bloomquist-2013` (deep > shallow for thigh growth), and
    `injury-recovery.md` "no depth warning".
  - **Variants**: low bar loads the hips more, high bar the quads more, front
    squat the upper back more. These are lead claims from EMG and kinetics
    (low).
  - **Video check**: film from the side at about knee-to-hip height. This is
    a coaching convention.
  - **Diagnostics** (new, low): a squat-to-deadlift gap above 15–20 % is
    read as weak bracing; squats that tip forward like a good morning are
    read as weak quads. **Conflicts**: these are numeric diagnoses with no
    cited basis (rules 6 and 7). Do not show them as diagnoses.

### 2.5 How to Bench (`/how-to-bench/`)
- **What it covers**: anatomy of the shoulder girdle; setup (shoulder
  blades, arch, feet, unrack); descent, pause, ascent; where lifters miss
  (bottom, midrange, lockout); grip width; elbow tuck; elbow, shoulder and
  wrist pain; about 95 references.
- **Rules relevant to our engines and library**:
  - **Grip**: most top benchers use the widest legal grip. Your strongest
    grip is usually the one you have trained most, so trial and error decides.
  - **Elbows**: about 45–60° between upper arm and torso, and touch the bar
    on the lower chest.
  - **Cues**: external cues (focus on the bar's motion) for performance,
    internal cues (feeling the muscle) possibly for growth. In register:
    `schoenfeld-2018-focus` (low).
  - **Pain**: if it is severe, lasts more than a couple of weeks or shows up
    outside the gym, see a physio. Otherwise cut bench volume by roughly
    30–50 % and adjust setup. Partly in register: `injury-recovery.md`
    "warning signs → clinician", "adjust load rather than rest" (low).
  - **Size and strength**: in top lifters, upper-body muscle thickness
    explains most of the differences in bench strength. Lead claim, low.

### 2.6 How to Deadlift (`/how-to-deadlift/`)
- **What it covers**: anatomy; six setup styles; bar position and balance;
  lats; lockout and lowering; diagnosing misses; FAQ on sumo vs conventional,
  shin angle, touch-and-go vs reset, spinal flexion, belts, straps, trap bar;
  about 100 references.
- **Rules relevant to our engines and library**:
  - **Stance**: sumo vs conventional cannot be predicted reliably from
    limb lengths. Try both.
  - **Belt**: optional. It usually raises performance and is unlikely to
    weaken the trunk. Lead claim (Lander studies are in the squat sources),
    low.
  - **Straps**: no evidence that they raise injury risk; useful when grip
    limits back training.
  - **Trap bar**: fine, possibly preferable, for non-powerlifters.
  - **Reset vs touch-and-go**: reset when heavy singles are still
    technically shaky; otherwise it is a matter of preference.
  - **Spinal flexion**: people and tissues vary and adapt. The page avoids
    alarmist claims, consistent with `injury-recovery.md` (no injury-risk
    numbers).

**Ideas from the three lift guides**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| Technique notes per lift in the exercise library: 3–5 lines in our own words, split into "your choice" and "keep", plus one filming tip. No injury-risk numbers | Strength | M | fits (rule: no copying; `injury-recovery.md` copy rules) |
| Set modifiers: belt, straps, paused, touch-and-go/reset, trap bar or straight bar. e1RM and PRs compare like with like, or show the modifier on the point | Strength | M | fits; needs Dexie bump + migration test (rule 9) |
| Optional "sticking point" tag on grindy or missed sets (bottom / mid / lockout), shown as counts over time, no diagnosis | Strength | S | fits (descriptive only) |
| Pain flag on an exercise → shows `injury-recovery.md` rules (clinician signs; reduce load rather than stop) | Recovery | M | needs owner decision (injury module is not in 1.0) |
| Squat:deadlift ratio shown only as a number, never as "weak bracing" | Strength | S | conflicts if shown as a diagnosis; fits as plain data |

- **Sources**: https://www.strongerbyscience.com/how-to-squat/ ,
  https://www.strongerbyscience.com/how-to-bench/ ,
  https://www.strongerbyscience.com/how-to-deadlift/

### 2.7 Volume article (read for the register's `nuckols-2025` entry)
Not on Kuba's list. It is read here because `strength.md` lists it as "to
read".
- **Upper limit**: about 25 fractional sets per muscle per week is the
  highest volume SBS will confidently recommend, because data are dense up
  to there and sparse beyond. Only about 5 studies go higher, the highest
  averaging about 45 sets/week. No plateau or downturn has been found yet.
  The same caution is in `pelland-2026`.
- **10–20 sets**: the familiar 10–20 sets/week range came from a loose
  reading of `schoenfeld-2017-volume`, not from evidence of a ceiling.
- **Idea**: shade the weekly-volume chart with a "data-dense" zone up to
  about 25 fractional sets and a "few studies" zone above it, with no
  target line. Strength, S, fits (moderate, via pelland-2026).

### 2.8 Master list landing page (`/master-list/`)
- **What it covers**: a primer on systematic reviews, meta-analyses and
  forest plots, then links to the five topic lists. A March 2021 note says
  summaries and figures may no longer keep up; titles and links continue.
  Started in 2018.
- **Idea**: a short "how to read the evidence badge" help page in our own
  words (levels, confidence vs evidence, what a range means). Cross-cutting,
  S, fits.
- **Source**: https://www.strongerbyscience.com/master-list/

### 2.9 Master list: strength (`/master-list/strength/`)
About 200 entries (2012–2026). Older entries have summaries. Entries that map
to our features:
- autoregulation vs fixed loading
- velocity loss and velocity-based training (needs a sensor, so out of 1.0
  scope)
- RIR scales
- load-velocity and two-point 1RM prediction (sensor, so out of scope)
- periodized vs non-periodized, and linear vs undulating
- rest intervals and between-set recovery
- split vs full body
- frequency
- failure vs non-failure
- minimum effective dose
- free weights vs machines
- exercise order
- unilateral vs bilateral
- stretching (acute and chronic)
- concurrent training
- diurnal variation
- acute sleep loss
- feedback during training

Mapped items are in §3.

### 2.10 Master list: muscle growth (`/master-list/muscle-growth/`)
About 80 entries. Entries that map:
- volume dose-response
- frequency
- load
- range of motion
- rep duration and tempo
- rest intervals
- periodization
- exercise variation
- single- vs multi-joint exercises
- autoregulation
- energy deficit and lean mass
- concurrent training
- detraining
- regional hypertrophy

Items in §3.

### 2.11 Master list: nutrition and supplementation (`/master-list/nutrition-supplementation/`)
About 430 entries, the largest list. Many entries cover clinical
populations or supplements outside our scope. Entries that map:
- protein dose-response, source and timing
- energy deficit thresholds
- intermittent vs continuous energy restriction, diet breaks
- time-restricted eating with resistance training
- meal frequency
- RMR prediction in athletes
- creatine (evidence tag only, D16)
- caffeine: performance, habituation, side effects, and caffeine and sleep
- fibre
- alcohol and recovery

Supplement and adaptogen entries are **not** to be used for recommendations
(D16, AGENTS rule 7).

### 2.12 Master list: miscellaneous (`/master-list/miscellaneous/`)
About 320 entries. Entries that map:
- accuracy of RIR prediction (`halperin-2022`, already registered)
- monitoring the training response (subjective vs objective)
- overtraining
- sleep and athletic performance, naps, evening exercise and sleep
- recovery modalities (cold water, foam rolling, massage guns)
- adaptive thermogenesis
- accuracy of dietary assessment
- weight-loss maintenance and adherence
- step count and mortality
- injury epidemiology in weight-training sports
- strength training for injury prevention
- training monitoring devices

### 2.13 Master list: in-house meta-analyses (`/master-list/in-house/`)
SBS's own analyses, published only on SBS, so secondary:
- **P-ratio**: higher body fat does not appear to impair muscle gain.
- **Periodization**: periodized training gives more strength than
  non-periodized, and undulating more than linear.
- **Sex differences**: relative strength gains are larger in women.

None changes an app rule. P-ratio argues against "cut before you bulk" copy,
which we don't have.

### 2.14 Studies archive (`/studies-archive/`) and journal list
- **What it covers**: a monthly sweep of a fixed journal list done for MASS,
  published as Google Sheets: a journal list, a multi-year archive and the
  current month (November 2026). The sheets were not reachable from this
  environment; Kuba's copy of the journal list (about 120 titles) was used.
- **Comparison with our registers**:
  - **Overlap**: most registered sources come from journals on the list
    (*J Strength Cond Res* 12, *Sports Med* 14, *JISSN* 7, *MSSE*,
    *J Sports Sci*, *BJSM*, *IJSNEM*, *Front Physiol*, *Scand J Med Sci
    Sports*, *PeerJ*, *Am J Clin Nutr*, *J Nutr*).
  - **Missing**: the list has **no chronobiology or sleep journals** (*Sleep*,
    *Sleep Med Rev*, *J Biol Rhythms*, *Chronobiol Int*, *J Clin Endocrinol
    Metab*) and no public-health nutrition sources (*EFSA Journal*,
    *Nutrients*). These supply our circadian and caffeine registers.
- **Ideas for us**:

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| `tools/evidence-watch` script: a monthly PubMed E-utilities query over about 20 core journals (strength + nutrition from the SBS list, plus the circadian journals above), filtered to systematic reviews, meta-analyses and RCTs and matched against our register ids; output a markdown to-review list. Runs on the developer machine, never in the app | Cross-cutting (process) | M | needs owner decision (process, not app; no runtime dependency) |
| Tier the journal list: tier 1 = journals already supplying registers; tier 2 = the rest; skip predatory or low-quality titles | Cross-cutting | S | fits |

- **Sources**: https://www.strongerbyscience.com/studies-archive/ ; journal
  list from Kuba's `Performance_Tracker.md`.

### 2.15 Program bundle (context for 1.1 templates)
Not on Kuba's list. Checked because the brief asks about templates.
- **Long programs**: four 21-week programs, each in three 7-week blocks
  where %1RM rises and reps fall. They differ in how load is
  autoregulated:
  - sets to an RIR target;
  - an RIR rating of the last set;
  - a last set to failure, where beating the rep target raises next week's
    load;
  - a hypertrophy version of the last-set-to-failure scheme.
- **Novice programs**: a linear-progression program with an RIR estimate on
  the last set, and a novice hypertrophy program with fixed sets and reps.
- **Program builder**: lets lifters mix progression schemes.
- **Schedule**: 2–6 training days a week.
- **Licence**: free, but the spreadsheets are SBS's work. We design our own
  rules and numbers, so nothing is copied (D25).

## 3. Master lists → primary studies worth verifying next

"Located" = the citation was found on PubMed or Crossref (title, first author,
journal, year, id) during this pass. Nothing was read. Every row is **not yet
verified** for the registers: register entries need full verification and a
recorded read depth.

### 3.1 Strength engine and logger (M3b/M3c)
| Feature | Study | Located | Expected use |
| --- | --- | --- | --- |
| e1RM | Nuzzo JL et al. Maximal number of repetitions at percentages of the 1RM: meta-regression and moderator analysis. *Sports Med* 2024 | PMID 37792272, doi:10.1007/s40279-023-01937-7 | reps-to-%1RM per exercise; e1RM range width; candidate e1RM v2 |
| e1RM (still open) | LeSuer 1997 (already listed in `strength.md`, unread) | Crossref | read |
| RIR | Bastos V et al. Feasibility and usefulness of RIR scales: scoping review. *Percept Mot Skills* 2024 | PMID 38563729 | RIR logging copy |
| RIR / failure fatigue | Vieira JG et al. Effects of resistance training to muscle failure on acute fatigue: SR/MA. *Sports Med* 2021 | doi:10.1007/s40279-021-01602-x | "failure costs more fatigue" copy (now only `refalo-2024`, low) |
| Failure | Vieira et al. 2021, failure vs not failure on strength, hypertrophy and power (SR/MA) | not yet verified | adds to davies-2016 / refalo-2023 |
| RPE for strength | Follow-up four-group trial by the Robinson/Pelland group (SportRxiv preprint 343) | not yet verified (preprint) | low; watch for publication |
| Rest (strength) | Grgic J et al. Rest interval duration and muscular strength: SR. *Sports Med* 2018 | PMID 28933024 | rest rule currently cites hypertrophy only |
| Rest (growth) | Grgic J et al. Short vs long inter-set rest and hypertrophy: SR. *Eur J Sport Sci* 2017 | PMID 28641044 | supports singer-2024 |
| Rest | Santana et al. Recovery between sets in strength training: SR/MA. *Rev Bras Med Esporte* 2024 | doi:10.1590/1517-8692202430012021_0037i | check quality first |
| Split vs full body | Ramos-Campo DJ et al. Split vs full-body RT: SR/MA. *J Strength Cond Res* 2024 | PMID 38595233 | routine builder: no split rule |
| Exercise variation | Kassiano W et al. Does varying resistance exercises promote superior hypertrophy and strength? SR. *J Strength Cond Res* 2022 | PMID 35438660 | template variation copy |
| Exercise order | Nunes et al. Exercise order and strength/hypertrophy: SR/MA, 2020 | not yet verified | "main lift first" default (currier-2026 agrees) |
| Single vs multi-joint | Rosa et al. Single- vs multi-joint exercise and limb hypertrophy, 2022 | not yet verified | volume counting for isolation work |
| Load | Lopez P et al. RT load effects on hypertrophy and strength: network MA. *MSSE* 2021 (cited in SBS overload article) | not yet verified | load-range rule (now schoenfeld-2017-load) |
| ROM | Pallarés 2021 (SR/MA); Kassiano 2023 (SR) | not yet verified | ROM rule (now wolf-2023) |
| Tempo | Hermes & Fry 2023, slow concentric and strength (MA) | not yet verified | tempo rule |
| Warm-up sets | Heavier warm-up crossover, Brazil 2024 | not located | ramp-set builder (low) |
| Stretching | Warneke & Lohmann 2024 (stretch-induced force deficit, multilevel MA); Warneke 2024 (chronic stretching) | not yet verified | warm-up cap (now kay-2012, chaabene-2019) |
| Free weights vs machines | Haugen 2023 (SR/MA); Heidel 2021 (SR/MA) | not yet verified | upgrade `hernandez-2023` (low) |

### 3.2 Strength planning (1.1)
| Feature | Study | Located | Expected use |
| --- | --- | --- | --- |
| Double progression | Plotkin D et al. Progressive overload without progressing load? *PeerJ* 2022 | PMID 36199287, doi:10.7717/peerj.14142 | first primary source for load vs rep progression |
| Double progression | Chaves TS et al. Effects of RT overload progression protocols on strength and muscle mass. *Int J Sports Med* 2024 | doi:10.1055/a-2256-5857 | as above (untrained, within-subject) |
| Deload | Coleman M et al. Gaining more from doing less? A one-week deload during supervised RT. *PeerJ* 2024 | PMID 38274324, doi:10.7717/peerj.16777 | deload suggestion evidence |
| Deload | Bell L et al. Integrating deloading into strength and physique programmes: international Delphi consensus. *Sports Med Open* 2023 | PMID 37730925, doi:10.1186/s40798-023-00633-0 | definition only (consensus, low) |
| Deload | Bell L et al. Coaches' perceptions and practices of deloading. *Front Sports Act Living* 2022 | doi:10.3389/fspor.2022.1073223 (from SBS link) | convention only |
| Time off | Ogasawara R et al. Intermittent (6 weeks on / 3 off) vs continuous training, 2013 | PMID 23053130 (from SBS link) | "returning after a break" copy |
| Autoregulation | Zhang X et al. Auto-regulation vs fixed loading for max strength in athletes: SR/MA. *Front Physiol* 2021 | PMID 33776802 | raise autoregulation above two small RCTs |
| Autoregulation | Hickmott LM et al. Load and volume autoregulation on strength and hypertrophy: SR/MA. *Sports Med Open* 2022 | PMID 35038063, doi:10.1186/s40798-021-00404-9 | same |
| Autoregulation | Larsen et al. Subjective and objective autoregulation methods: SR, 2021 | not yet verified | same |
| Autoregulation, preference | Schwartz H et al. Predetermined vs estimated-reps-to-failure prescriptions, affective responses. *PLoS One* 2021 | PMID 34407124 | offer fixed prescriptions as an option (low) |
| Periodization | Moesgaard L et al. Periodization in volume-equated programmes: SR/MA. *Sports Med* 2022 | PMID 35044672 | template copy: no "periodization is key" |
| Periodization | Williams 2017 (MA); Harries 2015 (linear vs undulating); Grgic 2017 (hypertrophy) | not yet verified | same |
| Taper | Travis SK et al. Tapering and peaking maximal strength for powerlifting: review. *Sports (Basel)* 2020 | PMID 32917000 | only if Kuba competes |

### 3.3 Energy and nutrition (M3d, M6, D13, D24)
| Feature | Study | Located | Expected use |
| --- | --- | --- | --- |
| Protein | Tagawa R et al. Dose-response of protein intake and muscle mass: SR/MA of RCTs. *Nutr Rev* (PubMed date 2020) | PMID 33300582, doi:10.1093/nutrit/nuaa104 | protein range upper end |
| Protein | Nunes EA et al. SR/MA of protein intake to support muscle mass and function in healthy adults. *J Cachexia Sarcopenia Muscle* 2022;13:795 | PMC8978023 (from SBS link) | same |
| Protein in a cut | Refalo MC et al. Dietary protein and fat-free mass in energy-restricted, resistance-trained individuals: updated SR with meta-regression. *Strength Cond J* 2025 | doi:10.1519/SSC.0000000000000888 | cut-mode protein (now low via helms-2014) |
| Protein (method) | Bandegan A et al. 2017 (IAAO in bodybuilders); Mazzulla 2020; Malowany 2019 | PMID 28179492 (Bandegan, from SBS link); others not yet verified | mechanistic, low |
| Deficit and gains | Murphy C, Koehler K. Energy deficiency impairs RT gains in lean mass but not strength: MA and meta-regression. *Scand J Med Sci Sports* 2022 | PMID 34623696, doi:10.1111/sms.14075 | cut-mode copy: strength may hold, size gain slows (mostly untrained women, so step the level down) |
| Diet breaks | Poon ET et al. Intermittent dieting with break periods on body composition and metabolic adaptation: SR/MA. *Nutr Rev* 2025 | PMID 38193357, doi:10.1093/nutrit/nuad168 | fills "Not yet settled: diet breaks"; still no rule (D13) |
| Metabolic adaptation | Nunes CL et al. Does adaptive thermogenesis occur after weight loss in adults? SR. *Br J Nutr* 2021 | doi:10.1017/S0007114521001094 | upgrade `trexler-2014` (low) copy |
| TDEE seed | Tinsley GM et al. RMR in muscular physique athletes: validity of existing methods and new equations. *Appl Physiol Nutr Metab* 2019 | PMID 30240568 | Mifflin vs Cunningham for muscular users |
| TDEE seed | Rodriguez C et al. Indirect calorimetry vs prediction equations for RMR changes during RT and overfeeding. *J Strength Cond Res* 2022 | PMID 34172636 | supports "observe" over equations |
| TDEE seed | Martinho et al. Predicting resting energy expenditure among athletes: SR, 2022 | not yet verified | same |
| Intake quality | McKenzie et al. Sex differences in the accuracy of dietary assessment methods for energy intake: SR/MA, 2021 | not yet verified | why logged intake stays `estimated` |
| TRE | Verdi 2026; Ali 2026 (TRE with RT, SR/MAs) | not yet verified | recheck "TRE not offered" (low) |
| Alcohol | Lakićević 2019, alcohol and recovery after resistance exercise: SR | not yet verified | alcohol flag context |
| Adherence | Lemstra 2015 (weight-loss adherence MA) | not yet verified | UX, not physiology |

### 3.4 Circadian, sleep and recovery (M4, M5, 1.1 recovery view)
| Feature | Study | Located | Expected use |
| --- | --- | --- | --- |
| Sleep regularity | Windred DP et al. Sleep regularity is a stronger predictor of mortality risk than sleep duration. *Sleep* 2024 | PMID 37738616, doi:10.1093/sleep/zsad253 | context only; mortality is a health claim, so keep the display descriptive |
| Sleep loss | Craven J et al. Effects of acute sleep loss on physical performance: SR/MA. *Sports Med* 2022 | PMID 35708888 | Today view: training note after short sleep (low–moderate) |
| Time of day | Knaier et al. Diurnal variation in max endurance and strength: SR/MA, 2021 | not yet verified | timeline: training-time context, no "optimal window" (rule 6) |
| Evening exercise | Stutz et al. Effects of evening exercise on sleep: SR/MA, 2018 | not yet verified | circadian top-3 actions |
| Naps | Boukhris 2023; Souabni 2021 | not yet verified | optional |
| Caffeine and sleep | AlSowayan 2026, acute caffeine and subsequent sleep or recovery: SR of RCTs | not yet verified | add to `gardiner-2023` |
| Caffeine habituation | Carvalho et al. 2022, habitual caffeine and its ergogenic effect: SR/MA | not yet verified | context for daily users |
| Monitoring | Saw AE et al. Subjective self-reported measures trump commonly used objective measures: SR. *BJSM* 2016 | PMID 26423706 | 1.1 recovery view: subjective scales vs baseline, no composite score |
| Foam rolling | Wiewelhove et al. 2019 (MA) | not yet verified | upgrade foam-rolling tip (now small trials) |
| Cold water | Several 2022–2023 MAs listed | not yet verified | already covered in `injury-recovery.md` |
| Concurrent training (1.1 cardio) | Schumann 2022 (updated SR/MA); Wilson 2012; Sabag 2018 (HIIT); Eddens 2018 (order) | not yet verified | Zone 2 module copy on interference |

## 4. App ideas (summary across pages)

| Idea | Pillar | Effort | Fit |
| --- | --- | --- | --- |
| e1RM v2 candidate from Nuzzo 2024 reps-%1RM data, run side by side with the current equations; wider range where reps > 10 or the exercise is unusual | Strength | M | fits after the study is read; new `algorithmVersion` (rule 4) |
| TDEE provenance badge ("assume / estimate / observe") | Energy | S | fits |
| "Why" panel template for every recommendation: key point, evidence level badge, 1–3 sources (id + one-line finding in our words), "what we don't know", last reviewed date | Cross-cutting | M | fits (rule 7; D26) |
| Evidence-level badges with a help page explaining levels vs personal confidence | Cross-cutting | S | fits |
| Technique notes per lift in the exercise library, own words, "your choice / keep / film tip" | Strength | M | fits |
| Per-exercise "current cue" shown in the logger | Strength | S | fits |
| Set modifiers (belt, straps, pause, reset/TnG, bar type) and like-for-like PRs | Strength | M | fits; Dexie bump (rule 9) |
| Sticking-point tag, descriptive counts only | Strength | S | fits |
| Volume chart shading: data-dense up to ~25 fractional sets, sparse above; no target line | Strength | S | fits |
| Stall window that scales with training age (4/8/12 weeks), labelled a convention | Strength | S | fits |
| RIR calibration: an optional AMRAP on the last set now and then, comparing the RIR the user predicted with the reps actually done; shows average bias (halperin-2022: people typically underpredict by about 1 rep) | Strength | M | fits (moderate for the bias concept; feature is a convention) |
| 1.1 templates: own designs for (a) double progression, (b) RIR-target sets, (c) AMRAP-last-set load adjustment, as pure engine functions with heuristic labels | Strength | L | fits 1.1 (low; D14) |
| Deload / maintenance-week suggestion only when stall + high RIR drift, phrased as optional | Strength | M | fits 1.1 if labelled low; no fixed "every N weeks" rule |
| Maintenance-phase option in cut mode (diet break), no metabolic promise | Nutrition | S | fits only as a user choice (D13 forbids it as a rule) |
| Height-based fat floor as an alternative constant | Nutrition | S | needs owner decision |
| Protein range review after Tagawa / Nunes / Refalo are read | Nutrition | S | needs owner decision |
| Carb note for performance days (3–4 g/kg) | Nutrition | S | needs owner decision (low) |
| Short-sleep training note on Today ("slept 5.2 h, 2.3 h below your 28-day mean") with evidence level | Circadian | S | fits (rule 6 style); needs Craven 2022 read |
| `tools/evidence-watch` monthly journal sweep | Cross-cutting | M | needs owner decision |
| Readiness score from questionnaires | Recovery | — | **conflicts** (rule 6); honest variant: each subjective rating vs own baseline, side by side |
| Velocity-based 1RM / VBT | Strength | — | **conflicts** for 1.0 (needs sensor; wearables are 1.1+ per D12) |

## 5. Gaps in our registers that SBS reveals

1. **Progression models (1.1)**: "double progression" has no primary source.
   Plotkin 2022 and Chaves 2024 are the first candidates.
2. **Deloads and time off**: still "Not yet settled". Candidates: Coleman
   2024 (RCT), Bell 2023 (Delphi, definition), Ogasawara 2013 (time off).
3. **Diet breaks**: Poon 2025 meta-analysis exists. Per SBS, it found equal
   fat loss and a small difference in RMR (about 50 kcal/day). It could move
   the open item from "no primary study" to graded, while D13 stays as it is.
4. **e1RM**: Nuzzo 2024 is a moderate-level candidate for the reps-%1RM
   relation; `lesuer-1997` is still unread.
5. **Protein** (*closed 2026-12-26, see `nutrition.md`*): neither Tagawa 2020 nor Nunes 2022 is registered, although
   both bear on the 1.6 g/kg break point. The cut-mode extension rests on
   small reviews; Refalo 2025 is a newer meta-regression in trained lifters.
6. **Rest for strength**: our rest rule cites hypertrophy studies only.
   Grgic 2018 covers strength.
7. **Autoregulation**: two small RCTs (low) while at least two meta-analyses
   exist (Zhang 2021, Hickmott 2022).
8. **Periodization claims for templates**: Moesgaard 2022, Williams 2017
   and Harries 2015 are not registered. `currier-2026` says periodization did
   not consistently change outcomes, so template copy should stay neutral.
9. **Split / variation / order**: Ramos-Campo 2024, Kassiano 2022 and Nunes
   2020 are not registered; they bear on routine-builder copy.
10. **Fatigue from failure**: Vieira 2021 meta-analysis would back "failure
    costs more fatigue" better than one small trial.
11. **Starting TDEE for muscular users**: no source compares Mifflin with
    fat-free-mass equations in lifters (Tinsley 2019, Martinho 2022).
12. **Metabolic adaptation and intake accuracy**: Nunes 2021 (BJN) and
    McKenzie 2021 would support copy that is now `low` or uncited.
13. **Energy deficit vs gains**: Murphy & Koehler 2022 is not registered;
    cut-mode copy needs it.
14. **Recovery view (1.1)**: no source yet for subjective monitoring. Saw
    2016 fits the rule-6 approach.
15. **Circadian × training**: diurnal strength variation (Knaier 2021),
    evening exercise and sleep (Stutz 2018) and acute sleep loss (Craven
    2022) are not in `circadian.md`. SBS's journal list also lacks sleep and
    chronobiology journals, so M4 needs its own watch list.
16. **Fat floor and carb floor**: no primary source on either side. Both stay
    `low` constraints; SBS's height formula is an expert heuristic only.
17. **Secondary entry `nuckols-2025`**: now partly read (FAQ on upper volume
    limits). Update its read depth when the register is next edited (not done
    here; this file is the only one changed).

## Conflicts and flags (do not carry over as written)

- Body-fat → hormone reasoning and "get lean before you build"
  (strength guide): AGENTS rule 7; contradicted by SBS's own P-ratio analysis.
- Bulk until a body-fat ceiling, then cut: no body-composition input in 1.0;
  heuristic only.
- Squat:deadlift ratio as a bracing diagnosis: a number without a cited basis
  (rules 6, 7).
- Readiness questionnaires combined into a score: rule 6. Use each scale
  against the user's own baseline.
- Sleep regularity → mortality: observational health claim. The circadian
  register already says descriptive only.
- Supplement and adaptogen meta-analyses in the nutrition list: D16, no
  recommendations.
- Menstrual-cycle meta-analyses: out of scope (cycle module).
- Velocity-based training and load-velocity 1RM: needs sensors (D12, 1.1+).
- Diet breaks as a scheduled rule: D13.
- Commercial tie: the diet guide points to MacroFactor (same company). Treat
  its energy advice as product-adjacent.

## Ideas ranked

1. **Register pass on the located 1.1 primaries** (Plotkin, Chaves, Coleman,
   Bell, Poon, Zhang, Hickmott): it unblocks D14 planning and two "not yet
   settled" items. S–M.
2. **e1RM v2 candidate from Nuzzo 2024**: it improves a core engine output
   and its range, side by side with the current equations (rules 2, 4). M.
3. **"Why" panel template + evidence badge help page**: one component
   carries rule 7 across all recommendations; the SBS review format shows a
   readable order. M.
4. **TDEE provenance badge (assume → estimate → observe)**: it makes the
   adaptive engine's confidence visible at almost no cost. S.
5. **Protein evidence update (Tagawa, Nunes, Refalo) and owner decision on
   the range**: it affects a daily target and the cut-mode copy. S.
6. **Set modifiers for like-for-like e1RM/PRs**: it removes a real source of
   noise (belt, straps, pauses) from strength trends. M.
7. **Technique notes and "current cue" in the exercise library**: high daily
   value in the gym, in our own words, no physiology claims. S–M.
8. **Volume chart with data-density shading**: honest, with no target line.
   S.
9. **RIR calibration check**: helps the user's RIR logs, which drive volume
   counting and e1RM. M.
10. **`tools/evidence-watch` monthly sweep** (SBS journal list + circadian
    journals): keeps the registers current without relying on SBS. M.

## Second review, planned

Decided by Kuba on 2026-12-31: after the second MacroFactor review and before the food storage step, a docs commit only, in a session of its own.

- **What there is:** 642 posts on 2026-12-31. Read so far are the 13 pages of 2026-12-17; 18 more articles were only checked for their studies.
- **Next, about 40 to 60 articles:** programming, hypertrophy and recovery (for 1.1); nutrition and body composition (for M6); squat, bench, deadlift and technique
  (for the technique notes); cardio.
- **Skipped:** podcasts, translations, steroid articles, most newsletters, and what the MacroFactor review already covered.
- **What they are for:** ideas, and the way to studies. A claim stays `low` until its study is read (D26). In our own words, no copied text.

**Kuba's answers of 2026-12-31:**

- All four topics: programming, hypertrophy and recovery (for 1.1); nutrition and body composition (for M6); squat, bench press, deadlift and technique; cardio.
- **Technique notes for squat, bench press and deadlift: yes.** In our own words: what is individual (stance, grip, depth) and what to check, no injury-risk numbers. This review only collects the material; writing the notes is a later step.

**The choice:** 61 articles, one more than planned, from the list of 642 posts (151 podcasts, 189 newsletters, about 240 articles, the rest translations and news). Chosen was what bears on a line of the roadmap or an open decision.
Ten of the 61 are newsletter or research-spotlight posts, taken because each covers one study or question that no long article covers. The names are the ends of the addresses on strongerbyscience.com.
**F** = read in full, **S** = read shortened.

| Topic | Articles | Why |
| --- | --- | --- |
| Progress and planning (11) | F: `adaptable-training-program`, `autoregulation`, `training-back-to-back`, `reps-sets`, `research-spotlight-modeling-strength`. S: `progressive-overload-strategies`, `weekly-load-progression`, `flexible-training`, `training-frequency`, `specificity`, `reps-percentage` | `a-6`, `a-8`, `b-48`, `e-36`, e1RM v2, decision 17 |
| Plateau, break, little time (6) | F: `strategies-returning-to-training`, `time-off-plateaus`. S: `detraining`, `training-for-time-poor`, `plateaus-training-intensity`, `supercompensation` | `b-50`, `b-52`, `b-53` |
| Growth, set types, recovery (9) | F: `doms`. S: `correlation-strength-hypertrophy`, `isometric-training`, `drop-sets`, `rom`, `high-versus-low-load`, `warm-up`, `grip`, `no-gym` | Holds (D29), `b-64`, `b-54`, decision 3 |
| Nutrition and body composition (10) | F: `calories-muscle-burn`, `calories-weight`, `nutrition-labels`, `research-spotlight-changes-in-body-composition`. S: `metabolic-adaptation`, `muscle-caloric-deficit`, `bulking`, `dietary-fat`, `stay-shredded`, `crash-dieting` | M6, decisions 13 and 15 |
| Squat (9) | F: `squat-stance-width`, `sitting-back-squat-much-ado-little`, `the-sticking-point-in-the-squat-what-causes-it-and-what-to-do-about-it`, `squats-adductors`, `fixing-the-good-morning-squat`, `research-spotlight-ankle-mobility`, `research-spotlight-heavy-squat`. S: `high-bar-and-low-bar-squatting-2-0`, `the-belt-bible` | Technique notes, decision 18, `e-31` |
| Deadlift (5) | F: `sumo-deadlifts-seem-easier`, `should-you-deadlift-conventional-or-sumo`, `everything-you-think-is-wrong-with-your-deadlift`. S: `trap-bar-deadlifts`, `lumbar-flexion` | Technique notes |
| Bench press (3) | F: `bench-press-bar-path`, `why-you-should-not-tuck-your-elbows-benching`, `research-spotlight-bench-grip-muscle` | Technique notes |
| Cardio (8) | F: `practical-considerations-for-combining-cardiovascular-training-and-lifting`, `research-spotlight-interference-effect`, `research-spotlight-runners`, `research-spotlight-cardio-bigger`. S: `concurrent-training`, `concurrent-training-part-2`, `lifting-replace-cardio`, `avoiding-cardio-could-be-holding-you-back` | M3r, M3f, training load |

**Considered, only listed, not read** (14): `core-training`, `neglected-movements-muscles`, `heuristics-effect-sizes`, `diet-tracking`, `energy-balance-calories`, `glycogen-depletion`, `p-ratios`, `goal-setting`, `body-fat-goals`, `effective-reps`,
`frequency-muscle`, `range-of-motion-specificity`, `periodization-data`, `strength-changes-hypertrophy`. They repeat a chosen article, or the first review or the MacroFactor reviews covered the subject.

## Second review, result (2027-01-01)

**In one paragraph.** Nothing found here overturns a rule of the app. The articles mostly say that the calm way is right: a load that stays the same is normal, a missed session moves back, a week off costs almost no strength, and one value of the scale says little.
Worth taking are a range of sets instead of one number (`e-51`, decided), a plain fact about how many reps usually drop from set to set (`a-12`), a rule by length of break for lighter starting loads (`b-52`), and the material for the technique notes.
For the fat floor there is now a reason per purpose, and our 0.8 g/kg is above all of them for an 80 kg example.

**Kuba's answers, 2027-01-01:**

- **The technique notes are written just before M3e part 2,** in a docs session of their own (Opus, medium), so that they fit the exercise page (`b-60`).
- **A range of sets, such as 2 to 4: yes,** optional, in the M3e storage step (`e-51`).

**How it was read**

| How | What |
| --- | --- |
| **In full** (29) | Marked F above |
| **Shortened** (32) | Marked S: headings, the first sentence of every paragraph plus one with numbers, advice or studies, and the conclusions mostly in full |
| **Only listed** (14) | See above |

- A detail that stands only in the middle of a shortened article can be missing here. Pictures, charts and videos were not looked at.
- The texts came from the site's public list of posts, a few slow requests. The site's `robots.txt` allows general use as a reference but not training, and it names several AI crawlers as unwanted, Claude's own among them. A single reading that Kuba asked for was taken as the former; for a third
  review, decide that again.
- Many articles, nearly all on technique, are from 2014 to 2019. Where an old and a new one differ, the new one counts here.

**Corrections to the first review**

- **Low bar and high bar (2.4).** It says that high bar loads the quads more. The article on the two bar positions (2015, updated) says the quads work about the same in both; low bar asks more of the hips and usually allows about 10 % more load, and the upper back limits high bar sooner.
- **Fat floor (2.3, gap 16).** "No primary source on either side" is no longer right for the reasons behind a minimum. The article of 2023 gives one per purpose, and its hormone part rests on whittaker-2021, which our register already has. The height formula itself is still without a study.
- **Bulk rate (2.3).** 0.25 % a week is not one line for everybody: later articles say about 0.1 % for experienced lifters, 0.25 % for beginners, and 0.1 to 0.25 % as moderate. All opinion. Decision 16 stays.
- **Tipping forward in the squat (2.4).** The reading as "weak quads" comes from a post of 2014. An article of 2015 says that nearly everyone has the same weakest point, whatever the muscles, and one of 2021 that ankle mobility explains much of the lean. One more reason not to show a diagnosis.
- **Technique notes (question 7)** and the fat-floor and belt lines in *Open questions* below are older than the answers in `roadmap/decisions.md`; the decisions file counts.

### Programming: what they say and what we have

| They say | Ours today or planned | Worth taking? |
| --- | --- | --- |
| **Plan a range of sets,** for example 2 to 4, and do the lower number on a bad day | One number | **Yes, decided**, `e-51` |
| A missed session moves back; sessions are not squeezed together. The most important one comes first in the week, and the last one may drop out | `e-36`, next session by order | Have it |
| Pick the hard or the easy session by how the day feels. Gains were similar, adherence perhaps better | `e-36` lets Kuba jump | Have it, by his own choice. Their 0 to 10 readiness rating is not taken (rule 6) |
| More load or more reps: about equal for size, load perhaps slightly better for strength | `b-48`; Chaves and Plotkin are leads | Confirms our plan |
| **Repeating the same load is a normal result.** Progress need not come every week | `a-8`, more weight only when all sets reach the top | **Yes**, a word for the copy of `a-8`: "same load again", never "failed" |
| Other rules: the last set to failure decides, or the average effort of all sets | `a-6`, `a-8` | Have it. Ours is stricter |
| **Reps drop from set to set.** In sets to failure at one load, set 2 has about 70 % of the reps of set 1, set 3 about 55 %, set 4 about 50 % | Nothing says what is normal | **Yes**, `a-12`. A rough average; rest and effort change it |
| Reps at a given share of the maximum differ by exercise and by person, more with light loads. An own table can come from own sets to failure | e1RM v2 (Nuzzo 2024), planned | Detail for e1RM v2: Kuba's own sets to failure per exercise |
| **Each further step takes about twice as long** as the one before, in about 15 000 gym members, and a similar curve in powerlifters | `stall-v1`, 4 weeks for everyone | Material for decision 17 and `b-50`, see below |
| Two sessions on following days do as well as spread ones when the weekly work is equal (three small studies) | No rest-day rule | Have it |
| Higher frequency gave about 20 % faster strength gains, in the upper body (own calculation, 2018) | No frequency target, `moderate` | No change. It is older than the sources in our register |
| Very specific training for a maximum runs dry after about 4 to 7 weeks | No peaking | No |

### Plateau, break and little time: what they say and what we have

| They say | Ours today or planned | Worth taking? |
| --- | --- | --- |
| A week off as a cure for a plateau: no study shows that it wins. Look at the other causes first | `b-50` asks first whether Kuba is tired | Confirms our plan. Coleman 2024 and Ogasawara 2013 stay leads |
| Another rep range is a fair thing to try. How somebody answered to one range did not predict the next block | `b-50` | **Yes**, as one option in `b-50`. No "responder" label |
| **Strength hardly falls in up to about 4 weeks off** in younger adults; endurance in sets falls sooner. Regaining takes about half the time of the break | `b-52`, lighter loads after about a month off | **Yes**, `b-52` by length: up to 4 weeks as before, longer means a lighter start. A convention |
| How to start again: one article says a third of the load with all sets, another about half of the sets with low effort | `b-52` | Both are opinion and they differ. Offer a lighter first week that Kuba can edit, and say that the number is a convention |
| A first small dose protects against most of the soreness of the next one | Not said | A reason to name in `b-52`, once read |
| Strength holds for about two months on half the sets, or on a few heavy singles; 2 to 3 sets per lift and week still build it | `b-53`; minimum dose in the register | Have it. Keep the main lift, cut accessories first |

### Growth, set types and recovery: what they say and what we have

| They say | Ours today or planned | Worth taking? |
| --- | --- | --- |
| A strong link between strength and size in one new study comes mostly from the way it was calculated | We never call strength gains muscle | Have it |
| **Holds can build size about as well as moving reps** (a few small studies), best in a stretched position. Counted best in total seconds held | D29: holds with the longest hold as record | **Yes**, details for M3e: total seconds per exercise next to the longest hold |
| Holds progress by a longer time first, then more load. Strength is gained mostly at the trained angle | `e-13`, time × load | Yes, the order time, then load, for `b-48`; a convention |
| Drop sets: same size in less time, strength probably better with normal sets | Count like working sets, a convention | Have it |
| Full or part of the range: strength grows where you train; for size, the long end matters | Register: full as default, partials `low` | Have it |
| Size is the same from about 30 % of the maximum up, close to failure; strength wants heavy | Register, same | Have it |
| Soreness starts after about 8 hours, peaks after 2 to 3 days and says nothing about growth | `b-64`, open which day | **Yes**, `b-64`: ask on the second morning. A change of nothing else |
| Warm up briefly and for the lift itself; no proof for activation drills | `b-14`, `b-24` | Have it |
| Grip: pinching, holding and crushing are different skills; after 60 s of rest the grip is still about 7 % weaker | `e-19`, `e-43`; each kind its own exercise | Have it. About lifters, not climbers |
| Training without a gym: ladders of variations; the upper body is easy to load, legs and lower back are hard | `b-54`, `a-5` | **Yes**, the order of some ladders, see decision 3 |

### Nutrition and body composition: what they say and what we have

| They say | Ours today or planned | Worth taking? |
| --- | --- | --- |
| **Day-to-day jumps are water.** In an example of 80 kg, up to 2 kg either way | Trend leads on Body; `n-15` | **Yes**, for the text of `n-15` |
| Around maintenance there is a span of intake in which the weight hardly moves (experience) | Open decision 13 | Material, see below |
| In a deficit the lean mass gain is smaller, strength not clearly so; at about 500 kcal a day it is gone on average. Losing up to 0.5 % a week is their advice for keeping the gains | Cut 0.5 to 1 %, default about 0.7 | No change. Words for `b-46`: a slow cut when strength matters. Murphy 2022 is registered |
| Recomposition works anywhere from a slow loss to a very slow gain, depending on fat and training years | `b-46` | Yes, as its explanation: nearly stable weight |
| Overeating makes some people move much more, others not | The TDEE follows the data | Have it: one more reason against a fixed formula |
| A hard cut did not bring more loss than a moderate one; 0.5 to 1 % a week | Register, same | Have it |
| After a cut go to maintenance at once | `b-47` | Confirms, as MacroFactor says |
| Energy use falls in a cut mostly because people move less | TDEE learns it | Have it |
| A kilogram of muscle burns about 13 kcal a day at rest | Not said | No. Too small to show |
| **Label errors shrink over time.** In their simulation, foods off by 10 to 20 % give a day off by 3 to 5 % on average and a month by about 1 %. An error that is always the same does no harm | `n-14`, food is `estimated` | **Yes**, a second sentence for `n-14` |
| Devices for body fat miss a change by more than 2 points for one person; scale and tape say more | Tape, no body fat % | Have it |
| 30 kcal per kg of lean mass is a rule of thumb for low energy, not a threshold | Reading pass before M5 | Lead for that pass |

### Cardio: what they say and what we have

| They say | Ours today or planned | Worth taking? |
| --- | --- | --- |
| **Cardio hardly costs strength or size** (43 studies). Only jumping and speed strength gain less | Nothing said. schumann-2022 is a lead | For M3r: no warning when both are logged |
| People who are already at their limit, sleep badly or diet hard have to be more careful | Training load, no risk | Have it. No rule from it |
| Both on one day: lift first, or a few hours apart, or other muscles | Nothing | `r-5`, one line of text, after the running pass |
| Easy cardio first: 2 × 20 to 30 minutes a week, then 10 minutes more a week when needed (opinion, 2015) | M3r, running pass | No number from it |
| High-rep squats and deadlifts do not replace the bike | – | No |
| Heavy lifting improved running economy a little in trained runners, after about 8 to 10 weeks; start with 1 session of 2 to 3 sets | M3r, item 1 | Lead for the running pass |
| Six weeks of cycling before a lifting block tended to help growth | – | One small study. No |

### The ideas, with a proposal

*Decided* = Kuba, 2027-01-01. The others are proposals and can be changed in the plan of their milestone.

| Code | Idea | Milestone | Size | Proposal |
| --- | --- | --- | --- | --- |
| `e-51` | A planned number of sets may be a range ("2–4"); the lower number is enough, the rest are optional sets | M3e part 1, storage step | S | **Take, decided** |
| `b-60` | Technique notes, from the material below | Content, before M3e part 2 | docs | **Take, decided** |
| `a-12` | An ⓘ that says how many reps usually drop from set to set | 1.1, with `a-6` | S | Take, after the study is read |
| `r-5` | One line on lifting and running on the same day | M3r | S | After the running pass |
| `a-8` | "Same load again" as a normal result | 1.1 | S | Take as detail |
| `b-50` | Another rep range as one of the options | 1.1 | S | Take as detail |
| `b-52` | Up to about 4 weeks off as before; after that a lighter first week he can edit | 1.1 | S | Take as detail |
| `b-54` | The ladders listed under decision 3 | 1.1 | S | Take as a start |
| `b-64` | Ask on the second morning | 1.1 | S | Take as detail; the scale stays open |
| – | Holds: total seconds per exercise; time first, then load | M3e, 1.1 | S | Take as detail of the D29 holds |
| `e-31` | The sticking-point tag only counts; for squats nearly everyone has the same spot | M3e | – | Keep, no conclusion from it |
| `b-55` | Belt and trap-bar handle height (low or high) as marks, compared like with like | 1.1 | S | Take as detail; the belt itself waits for decision 18 |
| `n-14`, `n-15`, `b-46` | The sentences named above | M6 | S | Take as detail |

### Material for the technique notes

What the articles say, in our own words, for the session that writes the notes. All of it is `low` until a study is read. No injury-risk numbers and no diagnosis of a "weak" muscle.
Each lift has two parts, as `b-60` wants: **what is individual** and **what to check**. Filming: from the side (stated for squat and bench press; for the deadlift our addition).

**Squat**

- *Individual:*
  - Stance: take the one that is comfortable and lets you go deepest. A narrow stance is not "for quads", nor a wide one "for hips".
  - Sitting back or down: similar work. Sitting down usually goes deeper, so it is the better start.
  - Bar: low allows more load and leans you forward more; high keeps you more upright. The quads work about the same.
  - Lean: depends on the ankles more than on the length of the legs. A raised heel, a slightly wider stance or knees out can help.
- *Check:*
  - The same depth in every set; otherwise the numbers cannot be compared.
  - Hips and shoulders rise together out of the bottom.
  - The hardest spot is just above parallel, for nearly everyone. There: bring the hips under the bar, push the back into the bar.
  - Full breath and braced trunk before going down; press up fast in every rep. The register's note on holding the breath goes with it.
- *What it trains:* thighs at the front, inner thighs and glutes; hardly the hamstrings. Our library has it that way (`src/storage/seed/exercises.ts`): quads and glutes direct, adductors indirect, no hamstrings. Whether adductors should count as direct is a question for `e-32`.

**Bench press**

- *Individual:*
  - Grip width: in the muscle measurements it made hardly a difference for chest, shoulders and triceps. Take the one that is strong and comfortable.
  - Where the bar touches: between just below the nipples and just below the breastbone.
  - How far the elbows are tucked follows from grip and touch point. No angle to aim for; the first review names 45 to 60° from the bench guide.
- *Check:*
  - The bar stays above the elbow, seen from the side. Elbows in front of the bar mean too much tuck.
  - From the chest the bar goes up **and back** towards the shoulders, not straight up. This comes from old film analysis of very good and average lifters, and the article is from 2016.
  - The same touch point in every set, so that the sets can be compared (our addition).
- *Not stated in these three:* arch, feet, shoulder blades. The first review (2.5) has a little on them.

**Deadlift**

- *Individual:*
  - Conventional or sumo: decided by the hips and by comfort, and not to be read from height or arm length. Train both for some months and keep the one that feels strongest at about 70 to 80 %.
  - On average both are equally strong. Sumo asks more of the quads, conventional somewhat more of the back.
  - Hip height follows from the build. Long legs with a short trunk look nearly stiff-legged, and that is fine.
  - Trap bar: a good choice without competition. Somewhat more load, easier to learn; high handles for stiff hips. Low and high handles are two different lifts for records.
- *Check:*
  - When the bar leaves the floor: bar below the shoulders, close to the leg, shins nearly upright.
  - The back keeps the shape it started with. "Neutral" is a zone, not a point. If the back rounds without intent, take less weight.
  - Sumo and conventional are compared only with themselves.

**All lifts, belt:** usually a little more load or reps, needs practice; tight, but a full breath must fit. Nothing suggests that it makes the trunk weak; long studies are missing. They advise against it with high blood pressure or a hernia, which belongs to the register's safety note, not to a tip.

### Material for the open decisions

- **3, calisthenics skills:** lever, planche and muscle-up are not stated. Usable are four ladders: push-up (raised hands → floor → rings → handstand push-up, first partial), pull-up (with help → free → with weight), squat on one leg (split squat → skater squat → pistol), Nordic curl (with band → free).
  Their order is a coach's experience.
- **13, band for "maintain":** no width stated. Two points speak for a band and against a narrow one: days differ by up to 2 kg from water alone in their 80 kg example, so only the trend can be compared with it; and a span of intake exists that does not move the weight. ±0.7 kg on the trend stays the starting point.
- **15, fat floor:** their estimates of the **lowest** useful amount, by purpose: against gallstones in a very fast loss 7 to 12 g a day, essential fatty acids 20 to 30 g, vitamins 20 to 30 g, sex hormones 40 to 60 g (at least 20 % of the energy). They are not targets, and they rest on little. For an invented 80 kg our 0.8 g/kg is 64 g,
  above all of them; below 75 kg it falls inside the last range. So there is room below our floor, but no need to use it. The hormone reason must not appear in the app (rule 7).
- **17, record noise band:** no number stated. But if progress slows as they say, a fixed window of 4 weeks will say "no new record lately" more and more often although nothing is wrong. So the window belongs to the same question as the band.
- **18, belt:** material above. Whether Kuba uses one stays open.
- **20, baseline of 28 or 60 days:** not stated.

### Studies, not yet verified

Titles and numbers from PubMed, looked up on 2026-12-31; nothing read. Left out: what this file, `macrofactor.md` or the register already has.

| For | Study | Id |
| --- | --- | --- |
| Break (`b-52`) | Bosquet 2013, stopping training, meta-analysis | PMID 23347054 |
| Break, soreness (`b-52`, `b-64`) | Nosaka 2001 and Huang 2019, a small first dose protects | PMID 11513318, 30778759 |
| Little time (`b-53`) | Tavares 2017, strength and size on fewer sessions | PMID 28316261 |
| Plateau (`b-50`) | Carneiro 2022, changing the load range | doi:10.1007/s11332-022-00907-2 |
| Own choice of session (`e-36`) | McNamara 2010; Colquhoun 2017 | PMID 20042923, 28129275 |
| Following days | Yang 2018; da Silva Carvalho 2018 | PMID 29967584, 27682004 |
| Reps from set to set (`a-12`) | Nuzzo 2024, repeated sets; PubMed calls it a secondary analysis. Check that it is the one the article means | PMID 38781472 |
| Pace of progress (decision 17) | Steele 2023 (online 2022), years of one set a week | PMID 35591809 |
| Strength and size | Marques 2025, with the doubt about its method | PMID 40680785 |
| Holds | Oranchuk 2019, review; Kubo 2006, knee angles; Varovic 2025, 23 trained people | PMID 30580468, 16643193, 40911904 |
| Drop sets | Sødal 2023 and Havers 2026, meta-analyses; Fink 2018 | PMID 37523092, 41920484, 28474868 |
| Range of motion | Bazyler 2014; Pedrosa 2022 | PMID 24662234, 33977835 |
| Blood flow restriction | Bjørnsen 2019 | PMID 30543499 |
| Grip | Shimose 2011, wrist extension and grip | PMID 20931218 |
| Squat | Escamilla 2001, stance; Swinton 2012, three styles; Glassbrook 2017 and 2019, bar position | PMID 11404665, 22505136, 28570490, 28195975 |
| Squat | Kubo 2019, depth and muscles; Fuglsang 2017, ankles; Bryanton 2012 and Larsen 2025 (online 2022), load | PMID 31230110, 28301442, 22797000, 35686617 |
| Bench press | Saeterbakken 2017 and 2021, grip width; Madsen 1984, bar path | PMID 28713459, 34198674, 6493018 |
| Deadlift | Escamilla 2000 and 2002, sumo; Swinton 2011 and Lake 2017, trap bar | PMID 10912892, 11932579, 21659894, 29910442 |
| Belt (decision 18) | Lander 1990 and 1992 | PMID 2304406, 1533266 |
| Cardio and lifting | Petré 2021; Murlasits 2018, order; Murach 2016 | PMID 33751469, 28783467, 26932769 |
| Cardio and lifting | Androulakis-Korakakis 2018, bike or barbell; Thomas 2022; Kazior 2016; Snijders 2017 | PMID 28431408, 35971745, 26885978, 27897408 |
| Running (M3r) | Eihara 2022, heavy lifting or jumping, 22 studies | PMID 36370207 |
| Energy (M6) | Levine 1999, overfeeding and movement; Vargas-Molina 2023, cut in two sizes; Ashtary-Larky 2020, slow or fast loss | PMID 9880251, 36802029, 32576318 |
| Body composition | Tinsley 2022, devices and change | PMID 34325758 |
| Fat floor (decision 15) | Festi 1998, gallstones; Aranceta 2012, review of recommendations | PMID 9665682, 22591906 |

### What we do not want, and why

- **A program from the app,** a peak for a maximum, or their templates: Kuba writes his programs (D25 as well).
- **A readiness number** that picks the session, and "high or low responder": scores by another name (rule 6), and the second did not hold in their own example.
- **A diagnosis from a missed squat** or from the ratio of two lifts.
- **Injury numbers,** such as the load ratio one article uses (register: technique and injury).
- **Soreness as a sign of a good workout.**
- **Body fat %,** and a cut or bulk steered by it.
- **The reason "for your hormones"** for the fat floor (rule 7).
- **Heart-rate and minute targets for cardio** from an opinion of 2015.
- **Buttons or extra taps for the range of sets:** the plan shows it, the workout stays as it is.

## The rest of the relevant articles, planned

Kuba asked on 2027-01-02 whether 61 articles are enough. **They are enough for the questions of the second review, but they are not all that is relevant.** From the titles, 137 more posts bear on the app;
many are one-study posts of a page or two. A few were already used in 2026-12 to find their studies, but not read as articles. The choice was made from titles only, so some may drop out when they are opened.

**Decided by Kuba on 2027-01-02:** all of them get read, each part **just before the milestone it serves**, with the reading pass of that milestone. So nothing waits for them, and the food storage step and the recipes need none of them.
The same rules as above hold: own words, `low` until the study is read, texts never in the repo. Ask Kuba about the site's `robots.txt` first (see *How it was read*).

| Topic | Before | Number | Articles |
| --- | --- | --- | --- |
| Sleep, body clock, caffeine | M4, with the reading pass *Body clock* | 16 | `sleep-deprivation-affect-workouts`, `breakfast`, `sleep-regularity`, `napping-improve-recovery`, `best-time-to-train`, `pros-cons-caffeine`, `research-spotlight-late-night-eating`, `research-spotlight-food-timing`, `research-spotlight-sleep-loss`, `research-spotlight-caffeine-habituation`, `research-spotlight-sleep-restriction-extension`, `research-spotlight-snooze`, `research-spotlight-caffeine-naps`, `research-spotlight-sleep-restriction`, `chrononutrition`, `caffeine` |
| Energy and body | M6, with the reading pass *Energy* | 23 | `is-body-recomposition-possible`, `is-fasted-training-bad`, `low-fat-diets-testosterone`, `waist-height-ratio`, `do-diet-breaks-help-fat-loss`, `research-spotlight-metabolic-rate-prediction`, `research-spotlight-lifting-weight-loss`, `research-spotlight-volume-muscle-dieting`, `research-spotlight-body-fat-hypertrophy`, `research-spotlight-energy-density`, `research-spotlight-heavier-high-rep`, `research-spotlight-expenditure-resistance`, `research-spotlight-meal-pattern`, `research-spotlight-energy-compensation`, `research-spotlight-wearables`, `research-spotlight-activity-levels`, `research-spotlight-metabolic-rate`, `energy-balance-calories`, `glycogen-depletion`, `p-ratios-rebuttal-2`, `p-ratios-rebuttal`, `p-ratios`, `research-spotlight-metabolic-adaptation` |
| Training | 1.1, with the pass *Strength planning* | 45 | `high-volume-vs-high-intensity`, `eccentric-overload-training`, `tempo-for-muscle`, `heavy-hypertrophy`, `compound-exercises-for-hypertrophy`, `exercise-selection`, `squat-depth-growth`, `cheat-reps-vs-strict`, `one-set-muscle`, `hiit-for-fat-loss`, `minimalist-training`, `pyramid-training`, `strength-changes-hypertrophy`, `good-muscle-building-exercise-tips`, `intensity-techniques`, `muscle-length-regional-hypertrophy`, `front-squats-new-study`, `new-study-muscle-memory`, `heavier-warm-ups`, `supersets-research`, `pre-exhausting`, `training-past-failure`, `reps-in-reserve`, `stretch-mediated-hypertrophy`, `rest-times-for-muscle-growth`, `minimum-effective-dose-strength`, `free-weights-vs-machines`, `research-spotlight-train-light`, `research-spotlight-interset-stretching-hypertrophy`, `regional-hypertrophy`, `research-spotlight-attentional-focus`, `research-spotlight-volume-returns`, `muscle-strength-gains`, `research-spotlight-mental-training`, `research-spotlight-squat-depth`, `effective-reps`, `frequency-muscle`, `muscle-damage`, `periodization-data`, `non-responders`, `size-vs-strength`, `tapering`, `can-we-predict-muscle-growth`, `important-muscular-symmetry-strength-sports`, `how-to-prevent-muscle-strains` |
| Lifts, exercises, muscles | The technique notes, before M3e part 2 | 17 | `exercise-selection-hamstrings`, `core-training`, `research-spotlight-lifting-rom`, `research-spotlight-triceps`, `neck-strength-training`, `neglected-movements-muscles`, `rowing`, `research-spotlight-foot-positioning`, `reverse-nordic-curls`, `range-of-motion-specificity`, `safety-bar-squats`, `biceps-tendinopathy`, `squatting-with-patellar-tendinopathy`, `lats-in-the-deadlift`, `lats-bench-press-much-ado-little`, `the-guide-to-straps`, `a-deadlift-pr-and-some-thoughts-on-overhead-pressing` |
| Food and supplements | `x-6` (supplements) and the vitamins page | 25 | `alcohol-lifters`, `seed-oils`, `ultra-processed-diet`, `should-you-avoid-artificial-sweeteners`, `side-effects-of-creatine`, `supplements-to-consider`, `creatine-for-brain-health`, `protein-timing-muscle-gain`, `is-coffee-actually-good-for-you`, `new-supplement`, `research-spotlight-food-quality`, `research-spotlight-replace-beta-alanine`, `research-spotlight-dehydration`, `research-spotlight-hard-food`, `research-spotlight-nitrate-power`, `research-spotlight-vitamin-d`, `research-spotlight-citrulline-malate`, `vitamin-d`, `research-spotlight-vitamin-d3`, `research-spotlight-sodium-bicarbonate`, `research-spotlight-vitamin-c`, `antioxidants`, `supplement-regulation`, `creatine`, `an-unbiased-look-at-artificial-sweeteners` |
| Health and habits | M5 | 11 | `weighted-vests`, `lift-for-health`, `ice-baths`, `exercise-longevity`, `research-spotlight-activity-guidelines`, `research-spotlight-fountain-of-youth`, `research-spotlight-psychology-exercise`, `research-spotlight-lifting-longevity`, `research-spotlight-walking`, `goal-setting`, `succeed-every-day-a-complete-guide-to-habit-forming` |

Still left out: podcasts, videos, translations, steroid articles, meet reports, articles for women only, MacroFactor's own, and opinion pieces on mindset.

## Open questions for Kuba

1. **Fat floor**: keep 0.8 g/kg as the constraint, or try SBS's
   height-based minimum (lower for most adults)? A change would ship as a new
   `nutrition-targets` version.
2. **Bulk rate preset**: our upper end is 0.5 %BW/week; SBS calls anything
   above 0.25 %/week aggressive. Keep, or narrow the default?
3. **Protein**: after the primaries are read, do you want the default range
   moved up (for example toward 2.0–2.2 g/kg) or kept at 1.6–2.0 g/kg?
4. **Equipment and competition**: do you train with a belt or straps, or
   compete in powerlifting? This decides whether set modifiers and taper
   content are worth building.
5. **1.1 templates**: fixed double progression only, or also RIR-target and
   AMRAP-last-set autoregulation?
6. **Journal list and archive**: the SBS journal list, archive and current
   month are Google Sheets that this environment could not open. Is your list
   the full one? Should a `tools/` evidence-watch script be planned?
7. **Technique notes**: OK to write short notes in our own words for the
   main lifts, drawing on the SBS lift guides and the registered studies?
   *Answered 2026-12-31: yes, see the second review.*
