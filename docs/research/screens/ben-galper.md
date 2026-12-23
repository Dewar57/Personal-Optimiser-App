# Ben Galper: grip program and pull-up program (S17)

Source: 35 screenshots in `screenshots/BenGalperPrograms/` (IMG_4477–4513; the numbers 4499
and 4501 do not exist, but no program page is missing). Read 2026-12-23, each at full size.
Compared with the app repo at commit `677d400`.

These are two paid PDF programs, opened in a web viewer. This note keeps the structure and what
our app needs, not the day-by-day tables, because it will end in a public repo. Kuba has the
pictures and enters the programs as own routines.

Evidence: coaching practice, `low`. Neither program cites a study.

## 1. The two programs in short

| | Grip strength | Pull-up |
| --- | --- | --- |
| Length | 4 weeks, 4 days each (16 sessions) | 5 weeks, 3 days each (15 sessions) |
| Frequency | at least one rest day after each session; 2–3 days a week is allowed | at least one rest day between sessions |
| Equipment | gym only; thick-grip handles "if available"; mace or sledgehammer preferred for two exercises | bar, weight belt, cable, bench, dip bars; band or assisted machine as the easier way |
| Start | a max single on day 1 | two max singles on day 1 (scapular pull, pull-up) |
| End | nothing: no retest, no deload | nothing: no retest, no deload |
| Rest between sets | not given | 3–4 min on days 1 and 3, 2–3 min on day 2 |
| Working sets per week | 52 every week, plus drop sets: 11, 11, 16, 26 | 45, 51, 52, 53, 54 |

The set counts are mine, counting a drop set after every set where the page leaves it open (§5).

Four grip sessions with a rest day after each take **8 days**, so the program does not fit a
calendar week. The app has to think in "next session", not in weekdays.

## 2. Grip program: structure

**Day 1, heavy.** Rack pulls with a double overhand grip (no hook grip, no straps), short
movement of about 3 inches; plate pinch holds; high-rep wrist extension.
- Rack pulls: week 1 finds the max and works down from it. Then 80–90 % with fixed reps in
  week 2, the same loads to failure in week 3, three loads (75–95 %) to failure in week 4.
- Pinch holds: single holds to failure (weeks 1–2), then short repeated holds with 0–2 RIR
  (week 3), then repeated holds each to failure (week 4). Rule: beat the last time or weight.
- Wrist extension: 5 sets to failure at about 20 reps; one drop per set in week 3, two in week 4.

**Day 2, pinch and fingers.** Odd weeks: curls with a pinched steel plate, 5 sets in two rep
blocks, 2 RIR in week 1 and 0–1 in week 3. Even weeks: the same grip as static holds with
elbows at 90°. Then a finger curl running into a wrist curl, 5 sets to failure with drops: reps go
down each week (from 10–12 to 6–8), the drop gets smaller (from 10–15 % to 2–5 %) and becomes double.

**Day 3, wrist in all directions.** Wrist curl, pronation, supination (2 sets each + drop set),
then ulnar and radial curls (4 sets each), all 15–20 reps at 0 RIR. The same in all four weeks: no
progression is written.

**Day 4, hold time.** The same rack pull at 65–85 %, then an open-hand version (fingers only, no
thumb, no thick grip) at 50–70 %. Loads never change; the time does. Total hold time per
session, computed by me: rack pulls 180, 212, 204, 250 s; finger version 148, 180, 160, 196 s.
Week 3 has fewer reps with longer holds; week 4 brings the reps back.

## 3. Pull-up program: structure

**Day 1, heavy.** Weighted scapular pull (from a dead hang, shoulder blades only) with a 5 s hold,
80 % in week 2 rising 5 points a week to 95 %. Weighted pull-up singles from week 2, always 90 %, one
more set each week (5 to 8). Then sets that join slow lowerings with explosive pulls, written "1/4" = 1 lowering +
4 pulls; the load rises about 5 points a week and the top set passes 100 % in week 4 (105 %, then 110 %).

**Day 2, accessories.** Face pull, bench press, 1¼ dips, hammer curl, reverse curl, cable lat
pullover; 22 sets every week. Only two things change: bench goes from 45 to 65 % of the bench max,
and the dip's lowering phase from 2 to 6 s. The lowering time is written for every exercise but
the bench ("controlled").

**Day 3, volume.** Scapular pull with a 2 s hold (30 to 50 %), half levers to failure, pull-ups at
four falling loads, archer pull-ups to failure. Pull-up loads rise in weeks 1–3 up to a top of 85 %;
in weeks 4–5 the top stays and reps grow. Total pull-ups on that day: 48, 50, 50, 58, 72.
Archers get load from week 3 (10, 15, 20 %).

**How to read it (IMG_4496)**, the best page for us:
- Reps are a target. If they do not come in one go, rest 20–30 s and finish them; if that
  fails too, go to the next set. So one "set" may be a rest-pause set.
- **AMRAP** means stop *before* a failed rep. **Failure** means nothing moves any more, partial reps
  included. **0 RIR** means the next rep would fail. These are three different efforts.
- The grip program defines failure differently: no further rep with *good form*.
- Exercise names are links to videos (bench has none). Warm up by raising the load slowly.

## 4. What the app needs

Checked in `src/storage/schema/strength.ts`, `routineForm.ts`, `volume.ts` and `e1rm.ts`.
The nine needs in the first table are already approved for M3e in the roadmap; the right column
adds what the pictures say about each.

| Need | Today | Verdict and detail |
| --- | --- | --- |
| Weeks × days, "next session" | flat routines | **Adopt.** Order of sessions, not weekdays (§1). Must work at 2, 3 or 4 sessions a week. |
| % of a tested max | none | **Adopt.** Store which exercise's max, its date and load. 100 % is not a limit (up to 110 %). The max may come from another exercise (§5). |
| Time on / time off per rep | none | **Adopt.** Two numbers per set line. "Off" is inside the set, not the rest timer. |
| Lowering time | none | **Adopt.** One number, s, optional. |
| Slow lowerings + pulls in one set | one rep count | **Adopt.** Two counts; logging must keep them apart. |
| Drop sets | set type `drop` exists when logging, a routine cannot plan them | **Adopt.** One *or two* drops per set; the drop as % **or** as kg **or** as one step of a stack; no rest before it. |
| Video link per exercise | none | **Adopt.** Kuba's own link, nothing copied. |
| Forearms in two muscles | one `forearms` | **Adopt**, but see the next table: turning and side bending fit neither half cleanly. |
| Timed holds | none | **Adopt.** Here "sets of several holds", so duration belongs to a rep, not only to a set. |

Not in the approved M3e lines (new, only proposed, or planned for later):

| Need | Why | Verdict |
| --- | --- | --- |
| **Several set lines per exercise** | A routine item is one block "sets × rep range". Rack pulls have up to 4 different blocks, pull-ups on day 3 always 4. This is the base for all the rest. | **Adopt**, first |
| **Rep target "to failure" / AMRAP** | `repsMin` and `repsMax` are required numbers. Eight exercises use such a target in some week (rack pull, pinch hold, wrist extension, finger-to-wrist curl drops, half lever, archer, bench, dip), so there is no number to type in. | **Adopt**: target kinds *number*, *range*, *AMRAP*, *failure* |
| RIR as a range (0–2) | `targetRir` is one number | **Adapt**: optional upper end |
| Load by feel ("a weight you can hold for more than 7 s", "about 20 reps") | no such target | **Adapt**: the note field is enough |
| Max test as a session step | "Max" is itself a prescription on day 1 | **Adopt**: a set marked as a test writes the max that later weeks use |
| Rounded loads | 65, 75, 85 % rarely hit real plates | **Adopt**, with the plate calculator; show target and rounded load |
| Equipment choices per exercise | almost every grip exercise names 2–5 alternatives; loads on a cable and a dumbbell are not comparable | **Adapt**: separate exercises, swap in the session, no shared records |
| Side by side limbs | pinch holds "both hands or one at a time" | **Adapt**: belongs to the proposed load convention per exercise |
| Finishing reps after 20–30 s | our set has one rep count | **Adapt**: a small "finished with a pause" mark; do not use such sets for e1RM |
| Changing one variable by week (time, sets, drops, load, reps) | — | **Adopt** as display: show what changed since last week ("+1 s per hold", "+1 set") |
| Progress rule "beat your last time or weight" | previous value per row is only proposed | **Adopt** for holds: previous time × load |
| No retest, no deload | — | **Adapt**: at the end offer a retest; never add a deload by ourselves |
| Motivation and disclaimer pages | — | **Skip** |

**Two engine traps.**
1. *e1RM.* Rack pulls are `external`, so `estimateE1rm` would take a set of 5 reps held 5 s each as a
   normal set of 5 and give a value that is too low. Sets with a hold, a long lowering time, joined
   lowerings or a pause must be left out of e1RM, with the reason shown. Lowerings, above all those
   over 100 %, must never become a record.
2. *Weekly sets.* Nearly every grip set trains the forearms, so the body map would show about 60–80
   forearm sets a week, with drop sets counted in full (`strength-volume-v1`). That is true to the
   rule but not comparable with the reference line of 10 sets. Say so on the screen; do not change the rule.

**Exercises missing from the seed library:** rack pull (double overhand), the same with open hand,
plate pinch hold, pinched-plate curl and hold, wrist extension, finger-to-wrist curl, wrist curl,
pronation, supination, ulnar curl, radial curl, scapular pull, lowering + explosive pull-up,
half lever, archer pull-up, 1¼ dip, reverse curl, cable lat pullover.
Already there: pull-up, bench press, face pull, hammer curl.

**Muscle mapping, a proposal** (convention, not measured): wrist and finger curls → flexors; wrist
extension → extensors; reverse curl → extensors + biceps; pinch and rack-pull holds → flexors;
pronation → flexors; supination → extensors, biceps indirect; ulnar and radial curls → both, indirect.

## 5. What the pages do not say

1. **"% of max" on the pull-up: of the added weight, or of body weight plus added weight?** The page
   never says. An example with invented numbers (body 80 kg, best single +40 kg):

   | Prescription | body + added | added only |
   | --- | --- | --- |
   | 1 rep at 90 % | +28 kg | +36 kg |
   | 6 reps at 85 % | +22 kg, possible | +34 kg, far too heavy for 6 |
   | 12 reps at 45 % | needs 26 kg of help | +18 kg, very hard |
   | lowering at 110 % | +52 kg | +44 kg |

   *For added only:* help is mentioned only for people who could not add weight; archers go from
   "bodyweight" to 10, 15 and 20 % "of max", which makes sense only as added load; the exercise is
   called *weighted* also at 30 %. *For body + added:* the rep targets are reachable only this way,
   unless the 20–30 s pauses carry them. The roadmap already chose body + added ("system load"). That is a
   sound choice for the main sets, but it is **our reading, not the author's**, and it breaks for archers.
   The app should store the basis per line: `system` or `added`.
2. The open-hand rack pull (grip day 4) is never tested. Its % is probably of the normal rack-pull max.
3. Rack pulls use thick grips, the open-hand version does not. A max with and without them differs a lot,
   so the max must remember the handle.
4. Drop set after *every* set or only after the last: said clearly in some weeks ("with each set"),
   left open in others. I read it as every set.
5. Rest between sets in the grip program.
6. How to combine the two programs, or either one with climbing. Together they are up to 7 sessions a week
   for the same forearms and elbows.
7. In lowerings + explosive pulls, whether the pulls carry the same load as the lowerings. Nobody pulls
   110 % of a max for 3 reps, so probably not; the linked video should show it. Until then the two
   counts need their own loads.
8. In week 1 the "1/4" notation is not explained; in week 2 it is.

**Open questions for S19** (Kuba, 2026-12-23: leave the first one for S19):
- Does "% of max" on pull-ups include body weight (point 1)? Not decided; storing the basis per set line
  is only a proposal.
- Do the explosive pulls carry the same load as the lowerings (point 7)? The linked video may show it.

## 6. Claims, unchecked

| Claim | Evidence | Where to check |
| --- | --- | --- |
| Grip strength is a base for performance and prevents injury | `low` | climbing literature pass (M3f) |
| Pull-up strength carries over to climbing | `low` | climbing literature pass |
| 2–3 instead of 4 grip days still work, more slowly | `low` | training frequency |
| Lowerings above 100 % and explosive pulls help the max | `low` | eccentric overload |
| Up to 26 drop sets a week, nearly all at 0 RIR, for the forearms | `low` | elbow and forearm overuse; check before our app offers such a plan |
| Rushed warm-up gives a "flash pump" that spoils the session | `low` | climbing literature pass |

## 7. UI patterns

- One page per session with the same columns; an empty column is left out on days that do not need it.
  Good for the logger: show time fields only where the plan has them.
- Set lines grouped under one exercise name, each with its own load. This is the layout for §4, first row.
- "No rest" stands between the set and its drop. The link is visible at a glance.
- Weak points: nothing to write into, no own numbers (every % must be computed by hand), long texts repeated
  on each page, capitals everywhere. Our app can fill in the kilograms, and that is the real gain.

**Five best pictures:** `IMG_4496` (rules of reading), `IMG_4479` (four set lines, time on / off),
`IMG_4502` (lowerings + pulls explained), `IMG_4491` (double drops in kg), `IMG_4513` (four loads, archers in %).

## 8. Compared with the old note

Old note: `docs/research/coaching/ben-galper-programs.md` (2026-12-19) and its addition of 2026-12-22 on
branch `claude/screens-digest`. Both were opened only after §1–7 were written.

**From the old note, checked in the pictures and kept:**
- Reps to failure with fixed time on and off (IMG_4487, 4491): the number of timed reps is the result to log.
- The reference exercise of a % must be asked for when Kuba enters the program, not guessed (IMG_4482, 4507).
- What changes by week can be load, reps, sets, hold and pause seconds, lowering time or drop size.
- Time on / time off is the same model as hangboard repeaters, so build it once for M3e and M3f.
- Units are mixed (kg, lb, inches); we stay in kg.
- Variants with another handle are separate exercises with their own max; a `variantOf` link is optional.
- Without a program feature Kuba would need 16 + 15 = 31 routines.
- Questions for the climbing literature pass: does gym grip work carry over to climbing compared with a
  hangboard; dose of static holds; weighted pull-ups and overloaded lowerings, with shoulder and elbow load;
  extensor and wrist work against elbow tendon pain.

**Corrected against the old note:**
- It says that when a % falls below body weight, bands or a machine make up the difference. The pages do not say that.
  They offer help only to people who could not add weight in the max test (IMG_4497, 4500). This
  matters, because need 2 in the old note and the "system load" line in M3e rest on it (§5, point 1).
- It says every exercise has a video. Bench press has no link (IMG_4498).
- It gives AMRAP as 0–1 RIR. The page gives no number, only "stop before a failed rep" (IMG_4496).

**New here:** several set lines per exercise, the two readings of "% of max", the load of the explosive
pulls, the 8-day rhythm, the e1RM and weekly-set traps, the two definitions of failure, the missing
exercises and the muscle mapping.

**Our own evidence:** `docs/evidence/strength.md` has "no failure rule" (moderate): stopping short gives equal or
slightly better strength. Both programs use failure a lot, so the app runs them but does not recommend it.

## 9. All pictures

| Picture | What it shows |
| --- | --- |
| IMG_4477 | Grip: welcome, rest days, mindset, disclaimer |
| IMG_4478 | Grip: glossary of hand positions and training terms |
| IMG_4479 | Grip week 1 day 1: max test, rack pulls, pinch holds, wrist extension |
| IMG_4480 | Grip week 1 day 2: plate curls, finger-to-wrist curl with drop |
| IMG_4481 | Grip week 1 day 3: five wrist directions |
| IMG_4482 | Grip week 1 day 4: rack pulls and open-hand pulls by time |
| IMG_4483 | Grip week 2 day 1: two loads; "beat your last time or weight" appears |
| IMG_4484 | Grip week 2 day 2: static plate holds; "drop set with each set" |
| IMG_4485 | Grip week 2 day 3: same as week 1 |
| IMG_4486 | Grip week 2 day 4: every hold 1 s longer |
| IMG_4487 | Grip week 3 day 1: rack pulls to failure, repeated pinch holds, first drops on extension |
| IMG_4488 | Grip week 3 day 2: plate curls closer to failure, smaller drop |
| IMG_4489 | Grip week 3 day 3: same as week 1 |
| IMG_4490 | Grip week 3 day 4: fewer reps, longer holds |
| IMG_4491 | Grip week 4 day 1: three loads to failure, double drops |
| IMG_4492 | Grip week 4 day 2: longer static holds, double drops |
| IMG_4493 | Grip week 4 day 3: same as week 1 |
| IMG_4494 | Grip week 4 day 4: time off as long as time on |
| IMG_4495 | Pull-up: welcome, rest days, mindset, disclaimer |
| IMG_4496 | Pull-up: videos, warm-up, rest times, reps, RIR, AMRAP, failure |
| IMG_4497 | Pull-up week 1 day 1: two max tests, lowerings + explosive pulls |
| IMG_4498 | Pull-up week 1 day 2: six accessories with lowering times |
| IMG_4500 | Pull-up week 1 day 3: scapular pulls, half levers, four loads, archers |
| IMG_4502 | Pull-up week 2 day 1: singles start; the "1/4" notation explained |
| IMG_4503 | Pull-up week 2 day 2: bench and dip lowering go up |
| IMG_4504 | Pull-up week 2 day 3: all loads go up |
| IMG_4505 | Pull-up week 3 day 1: lowerings reach 100 % |
| IMG_4506 | Pull-up week 3 day 2: bench and dip lowering go up |
| IMG_4507 | Pull-up week 3 day 3: top load reached; archers get load |
| IMG_4508 | Pull-up week 4 day 1: lowerings at 105 % |
| IMG_4509 | Pull-up week 4 day 2: bench and dip lowering go up |
| IMG_4510 | Pull-up week 4 day 3: more reps at the same top load |
| IMG_4511 | Pull-up week 5 day 1: most singles, lowerings at 110 % |
| IMG_4512 | Pull-up week 5 day 2: bench and dip lowering at their highest |
| IMG_4513 | Pull-up week 5 day 3: most reps; the last session |
