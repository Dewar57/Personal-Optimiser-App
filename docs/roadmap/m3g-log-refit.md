# M3g — Log refit (D33, decided 2026-12-21)

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

**Part 1 is finished (2026-12-30);** demo note `plans/2026-12-30-m3g-part-1-demo.md`. Part 2, the inbox (items 1 and 2), waits for the Shortcuts test.
Open lines for part 2: `g-1`, `g-2`, `g-5`; `g-13` waits for Kuba.

**Order since 2026-12-26** (Kuba): commits 3, 4, 5a, 6 and 6a, then design step 1 (`roadmap/design.md`), then the
screens (5, 7 to 11a, 16) straight in the new look. So the training day, supplements, weight and flags go to Today, the
measurements to Body and alcohol to Food, not to the old Log tab. The plan's §10 has the table.

`g-11` and `g-12` were called `g-8` and `g-9` until 2026-12-26; each code stood for two lines.

From Kuba's feedback after a few days of use; details and answers in
`docs/plans/2026-12-21-owner-feedback.md` (§9 decisions, §10 commits). Plan
with Kuba's answers: `docs/plans/2026-12-22-m3g.md`, amended 2026-12-24. **Part
1** is items 3 to 6 and 8 plus dated goals and the data state; **part 2** is items
1 and 2. In short:

1. Shortcuts spike on Kuba's iPhone: sleep (AutoSleep) posted to an inbox on
   the Pi. It also checks weight, Time in Daylight, workouts, and a quick log
   started from the watch (gap-ideas plan §W).
2. If it passes: the inbox import of sleep, and the watch quick logs for a
   drink and a supplement. Weight waits until Kuba has a scale that writes to
   Apple Health.
3. Training day derived from Train (`training-day-v1`), with a manual mark; a
   past day without either counts as rest, shown as assumed. Rules done
   2026-12-26 (commit 4); the reason and the mark on the screen 2026-12-27 (commit 5).
4. Body measurements: waist, chest, shoulders, and left and right upper arm
   (relaxed, and flexed: Kuba, 2026-12-25), forearm, thigh and calf, two readings each; how-to and frequency notes
   labelled as conventions. Done: the form 2026-12-28 (commit 7), the history 2026-12-29 (commit 8).
5. Alcohol from drinks in the food log, in grams, replacing units; generic
   drinks added to the library (drinks done 2026-12-29, commit 9; the alcohol
   and the caffeine of the day on Food the same day, commit 10).
6. Supplement log (D16: no efficacy claims), one tap a day. Done: the library 2026-12-29 (commit 11), the log 2026-12-30 (commit 11a).
7. Done early (2026-12-21): intake, sleep, caffeine and training sessions
   left the Log form, without a manual fallback.
8. Done 2026-12-26 (commit 3): Trenda import removed from the Data tab; the CSV
   export stays and takes its kcal from the food log.

The timeline notes (D35) moved to M3h (plan §5).

The caffeine and alcohol fields per food are M3d commit 2a, while the food
tables are still empty.

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `g-1` AutoSleep's *Time Asleep* action gives `Start`, `Until` and `Sleep` as display text: no time zone, decimal comma, AM/PM. The Shortcut turns the times into ISO dates with the zone before sending; the parser takes comma and point and rejects what it does not know. The four sleep-bank values are not sent (rule 6). `SleepNight` needs a `sessions` field from the start, `null` when the source does not say
- `g-2` Show how fresh the inbox is: "last night received today at 07:10", or since when nothing came
- `g-3` *(part 1, commit 11a, done 2026-12-30)* Supplement log: *taken*, *skipped* and *not logged* are three different states
- `g-11` *(Kuba, 2026-12-25, D36; done 2026-12-29, part 1, commit 9)* Generic **caffeine** drinks beside the alcoholic ones: espresso, filter coffee, black tea, energy drink and cola from the EFSA serving figures, plus yerba mate by the gram of dry leaf (`caffeineMgPerG`; a filling is spread over the session when its length is entered). Green tea and matcha are not seeded, for want of a source. Register: `nutrition.md`, *Conventions: caffeine drinks* and *Conventions: yerba mate*
- `g-12` *(Kuba, 2026-12-25, D36, part 1, commit 11; the library with its doses done 2026-12-29, the log 2026-12-30, commit 11a)* A supplement may carry ingredient doses, L-theanine first, so single substances can replace a combined pill such as Madmonq. The dose and its time are logged and shown; nothing about it changes the caffeine curve or the bedtime copy (`circadian.md`). The copy carries its evidence level as the creatine note does
- `g-4` *(approved 2026-12-24, part 1, done 2026-12-29, commit 10a: a button per food, not automatic)* Alcohol: a field in quick add, and grams for the 12 imported NutriDatabáze alcoholic drinks, derived from the energy the macros do not explain (÷ 7 kcal/g). Derived, so `estimated` at most, and for drinks only
- `g-8` *(decided 2026-12-25, part 1, commit 11a, done 2026-12-30; `research/repos/supplements-and-caffeine.md`)* One dose is logged once, as a food **or** as a supplement, never both: a convention line in the register and one sentence in the supplement library, so the same caffeine cannot reach the M4 model twice. Train Libre links the two records and still has to warn in words
- `g-9` *(decided 2026-12-25, part 1, commit 11a, done 2026-12-30)* Say when the typed dose multiplies the usual dose ("2 × the label amount"), under the caffeine figure: the tablet-versus-serving mix-up
- `g-13` *(asked 2026-12-30, Kuba decides later)* Ready-made entries in the supplement library, or its name from a barcode. Kuba looked at three packages: vitamin C had no barcode, omega-3 (GymBeam) had one that is not in Open Food Facts, magnesium bisglycinate was there. So a scan helps only sometimes, and the doses are typed either way. Until then the library starts empty; never a list with doses (D16)
- `g-5` Watch quick-log menu: three or four large rows, each with one line of text and one of detail
- `g-7` **Split in two** (Kuba, 2026-12-24, `research/repo-merge.md`): first commits 3–11 with the dated goals and the data state; then the inbox, commits 12–15, after the spike. Commit 16 (tap budget, demo note) closed part 1 on 2026-12-30
- `g-6` *Changed 2026-12-24:* only the data state and the limits stay in M3g; the "how is this computed" sheet moves to M5 as a short text next to each engine, not the file from `docs/` (`research/repo-merge.md`). **Three shared pieces, built with the measurements page** (Kuba, 2026-12-24, from `research/repos/energy-and-body-clock.md`): a "how is this computed" sheet whose technical half loads the matching file in `docs/` so the maths on screen cannot drift from the register (`t-8`); the state of a metric's data as a type — loading, empty, not enough yet, error, ready — with one place that renders each (`t-3`); and every sufficiency threshold in one object that returns the reason, so no screen invents its own. The "not enough yet" text names what is missing and how many days are left, which Train Libre's does not

- `g-10` *(Kuba, 2026-12-25; done 2026-12-26 with design step 1, commit 3)* **Freshness line in place of pull-to-refresh.** A quiet "synced 2 min ago" line in the header of the main tabs, tappable to sync, with a spinner while it runs and the reason when the last sync failed. Pull-to-refresh was considered and dropped: sync already runs at start, on becoming visible, 5 s after a change, every 15 min and from "Sync now" (`storage/sync/scheduler.ts`), so the gesture would add no behaviour, and custom touch handling can fire by accident in the gym. The line is what M3p's failure notice reads from
- `g-14` (Kuba, 2027-01-02) **Ask about an odd weight.** A typed weight far from the last ones, such as 88 instead of 78 kg, is shown next to them and asked about once; *Keep it* saves it as typed. Protects the trend and the TDEE. The limit is a convention and is set when it is built, closer than Train Libre's 15 %, and wider after a long gap. No storage change; a small commit of its own, with part 2 or before. `research/apps-2027-01.md`
