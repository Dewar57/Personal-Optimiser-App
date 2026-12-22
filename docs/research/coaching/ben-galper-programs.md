# Ben Galper's programs: what the app needs to run them

Status: research note, 2026-12-19. Input to M3e (logger additions, D29) and
M3f (climbing, D30). Kuba decided on 2026-12-19: multi-week programs (need
10, option B) go in M3e, and `forearms` is split into flexors and extensors
(need 11); spec D29 amended. Evidence level of everything here: **low** (coaching
practice; the programs cite no studies; D26).

## Source and copyright

Kuba sent photos of two training programs by Ben Galper, a grip-strength
athlete he follows as a climber (35 pages, every page watermarked "Ben
Galper" and signed "created by Ben Galper"):

- **Ultimate Grip Strength Program**: 4 weeks × 4 training days, gym
  equipment only (barbell, plates, dumbbells, cables, fat grips, mace or
  sledgehammer).
- **Ultimate Pull-up Program**: 5 weeks × 3 training days (heavy,
  accessory, volume), pull-up bar, weight belt and standard gym equipment.

They are paid, copyrighted programs. The photos are **not** in the repo,
and this note does not reproduce the week-by-week prescriptions. It
describes their structure and the features the app needs to log and plan
them. Kuba can enter the programs as his own routines in his own database
(personal use); they are not seed data.

## Structure

### Grip program

- **Day types:** two heavy days (thick-bar double-overhand rack pulls from
  a short range of motion; finger-only pulls with an open grip; plate holds
  to failure; high-rep extensor curls) and two forearm days (plate curls
  and plate isometric holds, finger curl into wrist curl, wrist curls,
  pronation and supination, ulnar and radial deviation with a mace,
  sledgehammer or cable rope).
- **Load prescriptions:** percentages of a tested max (week 1 day 1 starts
  with a max single), RIR targets (0–2), rep ranges, "choose a weight you
  can hold for 7 s or more", "choose a weight for about 20 reps".
- **Time on / time off within a set:** each rep held for a set number of
  seconds with a set pause between reps; lighter sets get longer holds,
  and holds lengthen over the weeks.
- **Holds to failure** with the instruction to beat the previous time or
  weight.
- **Drop sets** with no rest and a drop given as a percentage (10–15 % in
  week 1 down to 2–5 % in week 4) or a fixed step (one stack plate, or
  2.5 kg / 5 lb).
- **Equipment alternatives** per exercise (cable with a D handle, barbell,
  dumbbell, kettlebell; mace preferred over cable rope).
- **Schedule:** at least one rest day after each training day; two or three
  days a week also works, with slower progress.

### Pull-up program

- **Day 1 (heavy, 3–4 min rest):** weighted scapular pulls with a hold at
  the top, weighted pull-up singles at a percentage of max, and weighted
  negatives combined with explosive pulls in one set ("2 eccentrics + 3
  pulls"), with eccentrics loaded above 100 % of the pull-up max.
- **Day 2 (accessory, 2–3 min rest):** face pulls, bench press at a
  percentage of the bench max for AMRAP sets, 1¼ dips with an eccentric
  that lengthens over the weeks (2 s to 6 s), hammer curls, reverse curls,
  cable lat pullovers at RIR 0 with slow eccentrics.
- **Day 3 (volume, 3–4 min rest):** scapular pulls, band-assisted half
  front levers to failure, a descending-percentage weighted pull-up
  ladder, and archer pull-ups (body weight, later with a little added load).
- **Max test** in week 1 day 1 (scap-pull max for a 3 s hold, weighted
  pull-up max single). Body weight counts as the max for someone who
  cannot add weight. When a percentage falls below body weight, bands or
  an assisted machine make up the difference.
- **Rules stated in the program:** reps are a target, and a 20–30 s pause
  inside a set is fine. AMRAP means stopping before a failed rep, while
  failure includes partial reps. Warm up gradually to the working weights.
  Every exercise links to a tutorial video.

## What the app needs

| # | Need | Seen in | Today | Proposal |
| --- | --- | --- | --- | --- |
| 1 | **Tested max per exercise** and **% of max** prescriptions in routines, load computed and rounded to the plate step | both | e1RM is estimated from sets (`e1rm-v1`); routines hold sets × reps × RIR only | Routine item gets an optional `percentOfMax`. A logged max single (or an explicit "max test" set) is the reference, falling back to the e1RM lower bound with that shown. Rounding via the plate calculator (D29). M3e. |
| 2 | **% of max on bodyweight lifts**, where the max includes body weight and anything below body weight means assistance | pull-up | D29: body weight from the trend weight counts as load; D27 logs added or assisting load | Compute on system load (trend weight + added − assisting). The logger then shows "add 7.5 kg" or "assist 15 kg" for the target. This depends on body weight as load (D29), so it lands in the same milestone. |
| 3 | **Holds** with a target time, holds to failure (time is the result), records for longest hold at a load and heaviest load for a time | grip | D29 timed sets approved | As planned in D29, plus a "beat last time" hint showing the previous best at that load. |
| 4 | **Time on / time off per rep** (reps × hold seconds with rest seconds between reps) | grip, pull-up (scap holds) | no | Set fields `holdSec` and `restBetweenRepsSec`, with a timer that signals on and off. The same model covers hangboard repeaters such as 7 s on / 3 s off (M3f). |
| 5 | **Eccentric tempo** per set (2–6 s) | pull-up | no | Optional `eccentricSec` on routine items and sets. A convention, not used in e1RM. |
| 6 | **Combined sets** (eccentric reps + concentric reps in one set, "2/3") | pull-up | no | v1: two numbers on the set (`eccentricReps`, `reps`). Supramaximal eccentric load is kept out of e1RM. |
| 7 | **Drop sets** with a % drop or a fixed step and no rest | grip | D27 has the drop set type | Routine item gets `dropPercent` or `dropStepKg`. No rest timer between a set and its drops. M3e. |
| 8 | **Rest by day type** (heavy 3–4 min, accessory 2–3 min) | pull-up | D27: rest per exercise and per routine item | Already covered by routine-item rest. No change. |
| 9 | **AMRAP vs failure** | pull-up | D27: failure = working set at RIR 0 | AMRAP = RIR 0–1 without a failed rep; failure = RIR 0, partials allowed. An optional `toFailure` flag tells them apart. |
| 10 | **Programs as blocks**: weeks × days, the prescription changing each week | both | routines are single sessions; spec 1.1 item 0/8 plans templates and progression | Option A: Kuba enters each week-day as a routine (16 + 15 = 31 routines; works today, clumsy). Option B: a `Program` object (weeks → days → routine items with week-specific % and reps) with "next session" on the Train tab. **[decision]** M3e or 1.1. |
| 11 | **Forearm detail** in the body map | grip | one `forearms` muscle group | Split into `forearmFlexors` and `forearmExtensors`, or keep one group and tag grip type? A `MuscleGroup` change needs a Dexie migration (rule 9). **[decision]** M3e. |
| 12 | **Grip and equipment variants** (thick bar, open grip, double overhand, D handle vs dumbbell) with their own maxes | grip | each variant can be its own exercise | Keep variants as separate exercises; a max belongs to one exercise. Optional `variantOf` link for grouping later. |
| 13 | **Tutorial link** per exercise | both | no | Optional `url` on the exercise (a link to the author's video, nothing copied). Small. |
| 14 | **Units**: the programs mix kg, lb and inches | both | kg only (D27) | Stay in kg; the drop step accepts 2.5 kg. No lb support planned. |

## Check against the pictures (2026-12-22)

All 35 pages were read again (18 grip, 17 pull-up; nothing is missing). The
description above is right. Five details were not in the needs table:

1. **More than one drop after a set** (need 7): in the last week some sets
   have two drops in a row, each to failure. A routine item needs a *number of
   drops*, not a yes or no.
2. **Whose max?** (need 1): finger pulls and archer pull-ups are given as a
   percentage, but the program never tests a max for them; it seems to mean the
   rack pull and the weighted pull-up. So `percentOfMax` needs an optional
   reference exercise. When Kuba enters the program, the app should ask and not
   guess.
3. **What changes from week to week** (need 10) is not only % and reps: also
   the number of sets (the heavy singles keep their % and gain a set each
   week), hold and pause seconds, the eccentric, and the drop size.
4. **RIR as a range** (0–1, 0–2). Routines hold one RIR value today. Kuba's own
   Hevy notes need the same ([screens/hevy.md](../screens/hevy.md)).
5. **Reps to failure with a fixed time on and off** (needs 3, 4 and 9 at once):
   the number of timed reps is the result.

## For the climbing literature pass (M3f, D30)

Questions these programs raise, to look up in primary research before any
recommendation copy:

- Does gym grip training (thick-bar holds, finger curls, wrist work)
  transfer to climbing performance, compared with hangboard training?
- Isometric hold training: duration, load and frequency for maximal finger
  and grip strength.
- Weighted pull-up and eccentric-overload training for climbers, including
  shoulder and elbow load.
- Forearm extensor and wrist training in injury prevention (elbow
  tendinopathy, wrist).

Until then, any routine built from these programs is labelled "coaching
practice (Ben Galper), evidence low".
