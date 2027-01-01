# M3r — Running (D34, decided 2026-12-21)

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

Kuba's ideas (2026-12-21): a VO2max trainer, a running assistant that
suggests how to improve pace and distance, and running drills. Widens 1.1
item 9 (Zone 2 log, VO2max trend) into its own milestone after M3f.

1. **Running literature pass first**, into a new register
   `docs/evidence/running.md`: VO2max interval training, weekly distance and
   pace progression (the "10 % rule" needs checking, not assuming), injury
   risk, running economy and drills.
2. **Runs** from the Apple Health workouts of M3h (distance, duration,
   pace, heart rate; routes later), plus the M3f activity session for runs
   without a watch.
3. **Trends:** pace at a given heart rate, weekly distance, longest run,
   Apple's VO2max labelled as Apple's estimate.
4. **Suggestions** with their evidence level and the data they rest on, as
   rule 7 and the M5 recommendation fields ask; no "optimal" claims.
5. **Drills library** (content track): what each drill is for, in our own
   words, with its evidence level.
6. **Gear and tests** (D35): kilometres per pair of running shoes (any wear
   limit labelled a convention); a lab VO2max test next to Apple's estimate.

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `r-1` Interval session types as a starting list for the literature pass and the drills library; running cadence as a plain number if the export has it
- `r-2` Compare with own earlier runs on the same route, once routes are imported
- `r-3` Time in heart-rate zones. **Kuba, 2026-12-30:** Kuba types the zone limits in once: four limits, as on the heart rate card of Apple's Kondice (Fitness), with a *Valid from* date like the goal, so that an old run keeps the zones it was done with.
  The app works out the time in each zone from the single bpm readings of the run (`h-9` in [M3h](m3h-history-import.md)). Zones calculated from maximum and resting heart rate (heart rate reserve) are a second choice, only after the reading pass has given
  the method an evidence level. As far as we know, the Apple Health export has no zones and no limits; *to check* with a real export. The limits are health values, so they never stand in this repo
- `r-4` The literature pass looks again at the cardio and sprint studies excluded before running had a milestone
- `r-5` *Proposed 2027-01-01 (SBS):* one line of text on lifting and running on the same day (lift first, or some hours apart), after the reading pass. No warning for doing both. First studies: `research/stronger-by-science.md`, *Studies, not yet verified*
