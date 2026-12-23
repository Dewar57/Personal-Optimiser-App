# Screens digest: summary

Date: 2026-12-23, part S19 of the digest plan. It replaces the first pass of 2026-12-22 (branch
`claude/screens-digest`, never merged), which was too shallow. Kuba's screenshots, photos of the watch,
data exports and own notes were read again in 20 parts, picture by picture. The files
stay on Kuba's computer. The notes describe in our own words (D25) and hold no personal health values (D22).

**Status: proposals,** except where a line says that Kuba decided. The ideas are in `docs/roadmap.md`
under the codes used here (`e-1`, `h-5` …). [ideas.md](ideas.md) lists every single idea with its place.

## Notes

| Note | Part | Feeds |
| --- | --- | --- |
| [hevy-1.md](hevy-1.md), [hevy-2.md](hevy-2.md) | S1, S2 | M3e, the Hevy import |
| [macrofactor-1.md](macrofactor-1.md), [-2](macrofactor-2.md), [-3](macrofactor-3.md), [-4](macrofactor-4.md) | S3–S6 | M5, M6, food follow-ups |
| [autosleep-1.md](autosleep-1.md), [-2](autosleep-2.md), [-3](autosleep-3.md) | S7–S9 | M3g, M3h, M4 |
| [heartwatch.md](heartwatch.md) | S10 | M3h, M5, recovery view |
| [apple-kondice.md](apple-kondice.md), [apple-zdravi.md](apple-zdravi.md) | S11 | M3h, M5, M3r |
| [kaloricke-tabulky.md](kaloricke-tabulky.md) | S12 | food follow-ups, M6 |
| [fer-potravina.md](fer-potravina.md), [nutridatabaze.md](nutridatabaze.md) | S13 | M3g (alcohol), food follow-ups |
| [samsung-food.md](samsung-food.md), [jime-zdrave.md](jime-zdrave.md) | S14 | 1.2 |
| [supercook.md](supercook.md), [tasty.md](tasty.md) | S15 | 1.2 |
| [redpoint.md](redpoint.md) | S16 | M3f |
| [ben-galper.md](ben-galper.md) | S17 | M3e, M3f |
| [watch.md](watch.md) | S18 | M3e |
| [../notes/kuba-notes.md](../notes/kuba-notes.md) | N1 | M3e, evidence track |
| [../notes/performance-tracker.md](../notes/performance-tracker.md) | N2 | all |

## What matters most

1. **AutoSleep's night is an estimate that depends on settings.** Mode and calibration change the length of
   the same night, and past nights change with the mode. Bedtime and wake are `estimated` (decided).
2. **The AutoSleep export has traps** that would spoil the body-clock estimate: 78 of 1,055 nights are split and
   show only one part's times, bedtime means two different things, and the daytime heart rate belongs to
   the day after (`h-1`).
3. **Routines cannot hold what Kuba writes in them.** No screen lets him type the pinned note, and
   a routine item has one set count, one rep range and one RIR (`e-1`, `e-9`, `e-11`).
4. **A finished workout forgets its routine and has no name.** Several planned ideas need both (`e-10`).
5. **The Hevy history mixes two ways of logging dumbbells,** so importing it as it is would create false records
   (`e-25`).
6. **Apps invent results when data stops:** flat trends, "balance" with no food, unlogged days as 0 kcal. Our own
   TDEE headline has a milder form of this: it shows no date (`n-1`, `n-2`).
7. **A plain 7-day mean is not a safe baseline.** One bad reading turned the same morning from "good" into
   "worse" in two apps by one maker (`t-2`, `a-1`).
8. **One page layout for every metric** is the best idea in MacroFactor and AutoSleep. Build it once (`h-5`).
9. **Logging several foods is slow in our app,** one round per food (`d-1`, `d-2`).
10. **The same workout will arrive twice** from Hevy and Apple Health (`h-9`).

## Ideas by milestone

| Milestone | New lines | Ideas in them | What |
| --- | ---: | ---: | --- |
| M3g | 5 | 8 | Shortcut formats, freshness of the inbox, supplement states, alcohol |
| M3h | 12 | 59 | import rules, one metric page, sleep charts, matching workouts |
| M3e, approved | 8 | 17 | set groups, alternatives, myo-reps, timed blocks, warm-up list, reps per side |
| M3e, proposed | 18 | 99 | notes, code fixes, set rows, rest bar, exercise menu, finish |
| M3f | 6 | 22 | scales per venue, session and climb form |
| M3r | 4 | 6 | session types, own routes, zones |
| M4 | 3 | 7 | preview of a setting, bedtime |
| M5 | 11 | 50 | Today cards, week grid, "more data needed", "how is this computed" |
| M6 | 11 | 35 | held TDEE, weekly check-in, stored targets, goals |
| Food follow-ups | 14 | 43 | several foods at once, totals, day view, portions |
| 1.1 | 6 | 18 | baselines, planning help |
| 1.2 | 9 | 64 | cook mode, week plan, shopping list |
| Export, native app | 2 | 2 | analysis export; climbing by Action button |

## Not taken, in every app

Scores, rings, gauges, badges and streaks; red for "over"; smooth curves and lines across gaps; AI photo logging;
goals far above the habit; workout calories in the energy target; social features; progress photos (Kuba,
2026-12-23).

## Decided by Kuba on 2026-12-23

- AutoSleep's bedtime and wake are `estimated`.
- M3e covers every type of workout in his old programs: `e-1` to `e-8` are approved.
- The date on the TDEE headline waits for M6 (`n-1`).
- Food: several foods logged together; totals for sugars, saturated fat and salt, then more nutrients;
  portions next to weighing; an optional "nothing eaten" mark.
- Goals with a history. No progress photos. No sandstone grades. Straps are used on some lifts.
- No Breathe session in the morning; HRV from sleep is enough.
- The r/Hevy post on LifeApp stays unread.

## Questions for Kuba

Numbers are those of *Open decisions* in the roadmap.

| No. | Question | Recommendation |
| --- | --- | --- |
| 4 | Which gym uses which grade scale, and in what order are its colours? | fill in when M3f is planned |
| 11 | Targets: weekly with your OK, or daily as now? | weekly |
| 12 | May past trend values shift when a new weigh-in arrives? | yes; the TDEE of a day keeps the value it used |
| 40 | M3e: is this order right (`e-9`, `e-10`, `e-1`, `e-11`, `e-13`), and do you want the "one set" view? | yes; leave the view for later |
| 41 | "% of max" on pull-ups: of the added weight, or of body weight plus added weight? | store the basis for each set line |
| 42 | Do the explosive pulls carry the same load as the lowerings? | look at the linked video; two loads until then |
| 43 | How does a myo-rep set count in weekly volume? | decide in the M3e plan |
| 44 | When should the food follow-ups be built? | a small group right after M3g, `d-1` to `d-5` first |
| 45 | Goals with a history: in M6 or earlier? | M6; keep noting goal changes by hand until then |
| 46 | Should past days keep the target they had then? | yes |
| 47 | A second MacroFactor export for the food-by-food log? | no |
| 48 | Will you test AutoSleep once: switch the mode, export one week again, compare? | yes, before M3h |
| 49 | Use *Lights Off* in the evening, to get the time to fall asleep? | no; one more daily tap |

## Compared once more with the old notes

All eight files on `claude/screens-digest` were read again next to the new notes. What was only there and still holds is
in the new notes, marked "from the old note". Left out, with the reason:

| Only in the old notes | Why it is left out |
| --- | --- |
| Hevy: the RPE panel opens by itself; the year of dots is a calendar | wrong (Kuba tested it; the dots are decoration) |
| Hevy: fewer sets in a week with bouldering, as a routine variant | misread: the note is about straps in a week without it. Text is enough |
| Hevy: filters for a list of programs | Kuba enters his own few programs |
| MacroFactor: a button that zooms the value axis | the pictures show only a taller chart |
| MacroFactor: unit chips and "/" on an own keypad | the system keypad and serving chips do it |
| MacroFactor: about 45 nutrients, skip | there are 57 cards, and Kuba asked for some of them (`d-5`, `d-11`) |
| MacroFactor export: import complete food days | only 12 of the 26 days are marked at all, so incomplete days would get in |
| MacroFactor export: import custom foods and recipes | most foods have no values, and recipes come twice |
| HeartWatch: choose the tiles shown | later (`t-1`) |
| Redpoint: eleven disciplines | there are ten |
| Ben Galper: bands make up the difference below body weight; AMRAP is 0–1 RIR; every exercise has a video | the pages do not say so |
| Watch: Kuba reads the exercise notes in the gym | nothing shows it |

The needs list in `../coaching/ben-galper-programs.md` stays, because the roadmap and the spec refer to it; it now points
to the corrections.

## Counts

- Notes: 24 (22 on screens and exports, 2 on Kuba's own notes).
- Ideas: 492. In 109 new roadmap lines: 430. Already covered: 33. Dropped: 28. Asked as a question: 1.
- Questions open: 13 (three of them were on the list before).
