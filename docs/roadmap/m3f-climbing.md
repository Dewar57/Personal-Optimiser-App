# M3f — Climbing (D30, approved 2026-12-18)

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

**From the design (2026-12-25):** the climbing page, the session and the sport filter on Train are design step 5. Route page, venues
and grade scales are not drawn yet.

**Before part 1:** open decisions 4 and 5. **Before part 2:** 33.

**Built in two parts (Kuba, 2026-12-25, `research/repos/climbing-sessions.md`).** *Part 1*, right after M3e part 1, because climbs that
are not logged are lost: sessions, venues, scales, climbs, routes, shoes and a simple list (items 2, 3, 3b, 5b, 12, `f-1` to `f-3`, `f-5`,
`f-7` to `f-12`). *Part 2*, after the literature pass (item 1): views, rough range, pain log, benchmark tests, warm-up list (items 4, 5, 10, 11,
`f-4`, `f-6`, `f-13`, `b-31` to `b-35`). Part 1 waits for no study. The M3f plan updates the spec (D30, §3), which still names an
ordinal index and an existing load.

Climbing is Kuba's main sport. Design inputs from
`research/apps/bodyweight-and-climbing.md` (TopLogger, Redpoint, Boulderama):

1. **Climbing literature pass first.** Finger strength and hangboard
   training, grip and pulling strength, common injuries (finger pulleys,
   shoulder), session load. None of the 497 SBS-archive studies is about
   climbing (`research/literature/study-triage.md`), so this is a new
   search; results go into a new register `docs/evidence/climbing.md`.
2. **Climbing session** as a training type with duration × session RPE
   (sRPE load, spec §3), so climbing counts in training load next to
   lifting. *Decided 2026-12-24:* the load is only in the spec so far;
   M3e builds it, M3f and M5 (`t-10`) use it (`research/repo-merge.md`).
3. **Logbook**: each climb with the grade in its own scale (Font, V, UIAA,
   French or the gym's colour circuit) plus an ordinal index for charts;
   style (boulder / lead / top rope); attempts; send or not; optional
   gym, wall angle and hold-type tags.
4. **Views**: grade pyramid, best sends over time (e.g. top 10 in the last
   60 days), sessions per week. One chart per scale; boulder and rope never
   mix. Another scale is shown only as a rough range with its sources, as a
   hint, never in a chart or record (Kuba, 2026-12-24,
   `research/repos/climbing-grades.md`). Charts are conventions, not physiology.
5. **Hangboard and finger training** via the M3e timed sets (hang time +
   added or assisting load), so they share the hold model.
3b. **Every venue** (D34, 2026-12-21): the logbook is kept everywhere,
   TopLogger gyms included (one complete history in the app), and also for
   other gyms, outdoor crags (crag, sector, route name, French or UIAA
   grade) and top rope, lead and boulder.
5b. **Activity sessions for other sports** (D33): swimming, running,
   cycling and others as a Train session (sport, start, duration, session
   RPE, optional distance), counted in sRPE load and the training-day
   derivation, built next to climbing sessions.
   *Rules added 2026-12-25* (Kuba; the defaults are conventions, not
   physiology):
   - **Sports** also include skiing, snowboarding, paragliding and yard work
     (such as splitting logs). A hike up to a launch is its own session.
   - **Active time** is an optional field next to the total time, for sports
     with long breaks (ski lifts). The load uses it when it is known, else the
     total time, and says which one it used.
   - **"Counts as training"** is a switch per session with a default per sport:
     on for skiing, snowboarding and log splitting, off for paragliding and
     light yard work. Only sessions with it on make the day a training day.
     This narrows D33, where every logged session does, so the M3f plan amends
     D33 and `training-day-v1` (rule 4). The load counts every session.
   - **Yard work** counts in the load, never as strength sets or e1RM. An
     optional "grip/forearms tired" tag on any session is shown next to the
     next climbing session, as a note and not as advice.
   - **Watch:** sessions are recorded in Apple's Workout app ("Other" where
     there is no type) and matched by M3h items 2 and 7. Watch calories are
     never added to the TDEE.
   - **To check:** whether the watch's 1–10 effort rating is in the Health
     export and can prefill the session RPE; the paragliding study
     (Wilkes 2017, about 1.7 MET in flight, 4 pilots; only the abstract seen)
     before any register entry cites it.
6. **TopLogger**: no sync; Kuba uses it on its own. TopLogger has no
   user export or public API (checked 2026-12-18). It does push sessions to
   Strava automatically, so history could come in through a Strava account
   export, or through a GDPR data request to TopLogger. Either needs one real
   file checked before an import adapter is planned. **[decision]**
7. **Spray wall**: Boulderama (boulderama.cz) is a Czech spray-wall app
   (holds marked on a wall photo, ascents and attempts logged). If Kuba
   climbs on a Boulderama wall, the logbook needs a "spray wall / board"
   venue type; no export is documented.
8. **What TopLogger already does** (flash, on-sight, red-point, tries,
   zones, top-N average, flash rate, grade pyramid, grade conversion) sets
   the bar for the logbook views; our addition is the link to training
   load, strength, sleep and energy.
9. **Reference athlete**: Kuba follows Ben Galper's grip-strength work and
   sent two of his programs (grip, pull-up) on 2026-12-19. They are paid
   programs, so only their structure is recorded
   (`research/coaching/ben-galper-programs.md`); Kuba enters them as his own
   routines. Coaching practice, evidence `low` (D26). The note lists the
   questions they raise for the literature pass (grip-training transfer,
   isometric holds, eccentric overload, forearm and elbow injury).

10. **Pain log** (D35, gap-ideas plan §3), after the literature pass adds the
    pulley and elbow sources; register warning-sign copy, no diagnosis and no
    return dates.
11. **Benchmark tests** (D35, §5): Kuba's own protocols with a retest
    interval, run as sessions; results against the first one and relative to
    trend body weight (`estimated`).
12. **Climbing shoes** (D35, §9): sessions per pair and a resole date.

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `f-1` Grade scales: a default per venue first (Kuba's gyms differ, colours or grades), then per discipline; own scales as an ordered list of labels with a colour and an optional Font range as a rough guide; sample grades under each scale name. Start with Font, V, UIAA, French and own; no Saxon. **Decided 2026-12-24** (`research/repos/climbing-grades.md`): a colour's range is what the gym says, or "not known", or Kuba's guess marked as one. *Proposed there:* a grade's place in its scale is worked out, never stored; a used label is hidden, not deleted; changed colours make a new scale
- `f-2` Session form, the same for new and edited: venue (last used first), start and end, default discipline, session RPE, note, shoes. The duration is the span of the session. A prefilled time counts as not confirmed until touched
- `f-3` *(Changed 2026-12-25: `f-7` replaces the project mark, `f-8` the three facts)* Climb form: two big buttons, *sent* and *not sent*, none preset; then the grade, opened at the last one used; the rest optional, also after the climb. Store three facts (sent, first try, repeat) plus tries, time, an optional project mark, and the scale and grade text with every climb. Boulder, lead and top rope per climb, room for more
- `f-4` Views: top sent, top attempted and top flash as three facts; sessions under month headings with a count
- `f-5` Anything detected or imported can be hidden or corrected
- `f-6` A short warm-up list at the start of a session, sharing e-7, behind a link. Its content waits for the literature pass

**From the climbing review (decided by Kuba 2026-12-25 unless a line says otherwise, `research/repos/climbing-sessions.md`):**

- `f-7` **Route record**, optional: venue, sector, name or short description, discipline, grade, project yes or no, gone since. Climbs of several sessions point to it. Never needed for logging; a climb can become a route later. *Proposed:* the climb keeps its own copy of the grade, so a new grade never changes the past
- `f-8` The form asks **what came before today: new, tried, sent, or not known**. The app works out flash, repeat and flash rate. One entry holds the tries up to and including the send; a lap after it is a new entry. Empty tries mean "not counted", never 1
- `f-9` *Proposed:* **one kind of session** for climbing and the other sports of item 5b, with session RPE and confirmed times; the climbs are stored inside it. Every climb belongs to a session, and the length never comes from the climbs
- `f-10` **Kuba's idea:** a session starts with *bouldering or rope* and *indoors or outdoors*, and the form shows only the matching fields. One tap switches a single climb; an evening with both is one session. Venues: gym, LED board (board and angle), spray wall, outdoors (crag, sector, conditions such as dry or damp, typed). No partner, no number of pitches
- `f-11` Climbs logged live get their time by themselves; typed later, the time stays empty and the order is kept *(proposed)*. A forgotten end: the app offers the last climb, not confirmed until tapped
- `f-12` Optional under "more": top reached with rests (rope), felt easier or harder than the grade. *Proposed:* time since the last try on the live screen, without a target
- `f-13` *Proposed, part 2:* a route page ("sent on day 4 after 23 tries"), a list "tried, not sent" per venue, gone routes hidden and never deleted; the pyramid counts climbs, never tries
- *Not wanted:* guided blocks, "climb later" list, stars, session goal, on-sight, sessions found from gaps, import from board apps

**From Kuba's books (chosen by Kuba 2026-12-25; `b-` codes: `roadmap/later.md`, *From the books*):**

- `b-31`, `b-32` Pain 0–10 during the session and about 24 h later, with optional trigger, side and the load where it starts; "worse, same or better than last time" next to the last load. Any limit is a labelled convention
- `b-34` Self-tests chosen by Kuba among the benchmark tests (knee-to-wall in cm, heel raises per side), with a retest date. Never a diagnosis
- `b-35` Passive, active and stronger active hang as separate exercises
