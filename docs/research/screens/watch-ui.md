# Apple Watch Ultra 2 — screen notes

Read 2026-12-22 from Kuba's own pictures (37 files, 2 of them duplicates; not in
the repo): Hevy's watch app (`snapshot`–`snapshot9`, `10`–`17`,
IMG_5130–5136) and AutoSleep's (IMG_5678–5689). Described in own words (D25).

**Scope:** we do not build a watch app now (roadmap, gap-ideas plan §N). This
note does two things: it lists what the *phone* logger can learn from a screen
that has room for only one thing, and it keeps the design input for a native
app if that ever starts (§N.3).

## What the phone logger can take

The roadmap's M3e table already has proposed rows from the same watch app (next
set in the rest bar, "2/4 sets", effort in words, unticked sets, routine update).
These pictures confirm them; new here are the one-set view and a few details:

| Watch screen | What it shows | Take for the phone | Where |
| --- | --- | --- | --- |
| One set (`snapshot9`, IMG_5135) | Exercise, "Set 1/4", weight and reps as two wheels, previous set right below, one large ✓, arrows to the set before and after | **Adopt as an optional "one set" view**: only the current set, large targets, for chalky hands. The list stays the default | M3e, proposed |
| Previous set next to the input | `Previous: load × reps` for **this set number**, not a list of the whole last session | **Adopt**, already proposed for M3e ("per-row previous value"). Today the Logger shows the last session as one line above the sets | M3e |
| Rest (`snapshot2`) | Time, −15 s and +15 s, what comes next, skip | Row already proposed; add **"next" across exercises**, not only the next set | M3e |
| Effort (`snapshot`) | Dial with a plain sentence for the value, *Skip* and *Done* with the same size | **Adopt the sentence** and the equal *Skip*, in RIR | M3e |
| Unfinished sets at the end (`14`) | Asks: throw them away, or go back and fix them | **Adopt the choice**, neutral wording. Today unticked sets are dropped without a word | M3e, already proposed |
| Routine changed (`15`) | Asks whether to save the changes to the routine | Already proposed; add: list what changed, and do not ask when only weights and reps differ | M3e |
| Exercise detail (`snapshot4`, `6`–`8`) | Picture, progress, pinned note, how to | Order to copy: **note first**, then progress; Kuba reads the note in the gym | M3e |
| Set types in colour (IMG_5135) | "W" for warm-up beside the set number | Already there (set type button) | done |

## What we can use on the watch without an app

- The Action button and a Shortcuts complication can start a quick log
  (gap-ideas plan §W.3). Three or four choices in one list is what the watch
  shows well: large rows, one line of text and one line of detail, as in
  AutoSleep's list (IMG_5678).
- Lights Off in AutoSleep's watch app (IMG_5679, 5681) gives the time to fall
  asleep and a true time in bed. If Kuba uses it, efficiency becomes meaningful
  (see [sleep-heart-apple.md](sleep-heart-apple.md) §2). It is one tap in the
  evening. Kuba's choice.

## If a native watch app starts one day

1. One job per screen, one main button at the bottom, the rest by scrolling or
   the Digital Crown.
2. Crown changes the selected wheel; the border shows which one is active.
3. Background tint tells the state from a distance: set, rest, effort, record.
   Always with a word as well, never colour alone.
4. Time and heart rate stay in the top corner.
5. Finish and discard at the end of the list, far from the ✓, discard in red and
   confirmed.

## Skip

- Record screens for total volume with confetti (`snapshot3`): it stops the
  rest timer from being seen, and volume records come by themselves.
- Smart alarm and wake by taps: native only.
- Rating and readiness on the wrist (rule 6).

## Best five screens

`snapshot9` (one set), `snapshot2` (rest with next set), `snapshot` (effort in
words), `14` (unfinished sets), IMG_5678 (large rows for a quick-log list).
