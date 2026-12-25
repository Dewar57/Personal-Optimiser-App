# Review 11: climbing sessions (boardsesh, climbing_notebook)

Date: 2026-12-25. Plan: `docs/plans/2026-12-23-repo-search.md`, *Missed repository
reviews*, part 5, question F2. For M3f (`f-2`, `f-3`). Research only: no app code, no new
dependency, no evidence level changed (D26). Grades are settled in
[`climbing-grades.md`](climbing-grades.md) and are not repeated here.

| Project | Commit read | Licence | What we may take |
| --- | --- | --- | --- |
| [boardsesh](https://github.com/boardsesh/boardsesh) | `65901fc`, 2026-12-26 | [Apache 2.0][b-lic] for the code, not for its hosted service ([LEGAL.md][b-legal]) | Allowed with the notice. Ideas only are proposed |
| [climbing_notebook](https://github.com/diericx/climbing_notebook) | `a101c49`, 2026-12-13 | [Apache 2.0][n-lic] | The same |

**How sure this is.** Read in the code at those commits, unless it says *(docs)*. None of their code was run.
Their numbers are their own choices: leads, not evidence. Our app was checked in the code of this branch.
The gaps are under *Not checked*.

## First: does the planned model hold?

**Yes, in its core.** A session with climbs inside, style per climb, tries, and sent or not sent is right. Both projects
end up near it. **Four things in it are wrong or missing:**

| # | In the plan | Problem | Proposed change |
| --- | --- | --- | --- |
| 1 | "An optional project mark" on a climb (`f-3`) | A mark says *that* something is a project, not *which one*. Four evenings on the same boulder stay four loose climbs. In a gym most boulders have no name, so nobody can join them later | An optional **route** record that climbs point to (idea 1) |
| 2 | "Tries" (`f-3`) without a rule | boardsesh cannot say on which try a climb went, because a failed row and a sent row of one day can both carry the same tries ([code][b-ledger]) | One entry holds the goes **up to and including the send**. After a send, a new entry starts (idea 2) |
| 3 | Three facts "sent, first try, repeat" (`f-3`) | They can contradict each other (first try and repeat; first try and 5 tries), and a flash rate cannot be worked out: nobody knows how many climbs were new | Store **what came before**: new, tried or sent before, or not known. The app works out the flash (idea 3) |
| 4 | Climbing sessions (item 2) and sessions of other sports (item 5b) as two things | They share date, times, session RPE, note and load | **One kind of session record** for both. Climbing adds venue, shoes and climbs (idea 8) |

### What is lost for good if the first logged climb does not have it

| Fact | Why it cannot be repaired later |
| --- | --- |
| **Which route it was**, across sessions | Memory only. In a gym the route itself is gone after the next reset |
| **Climbs not sent, and the number of tries** | Nobody remembers them after a week. *Empty* must be possible and must mean "not counted" |
| **New, tried or sent before** | Needed for flash and flash rate. Before the first logged day only Kuba knows it |
| **The grade as text, with its scale and row** | Gyms change colours and grades (settled in `climbing-grades.md`) |
| **Discipline of each climb** (boulder, lead, top rope) | Decides the chart it belongs to |
| **Order of the climbs, and whether a time is real** | A time typed at home is a guess. A made-up time looks real for ever |
| **Session RPE, start and end, and whether they were confirmed** | Without them the session has no training load |
| **Venue, and the wall angle on a board** | On a board the angle makes it another climb |
| **Shoes** | Sessions per pair (roadmap item 12) |
| **Edge depth and grip type of a hang** | Two hangs with the same load on 20 mm and on 10 mm cannot be compared. **This one starts in M3e** |

**Can wait without loss:** charts, project page, range in another scale, link to the Apple Health workout, notes about a route.

### Should anything for climbing go into M3e's one storage step?

**Yes, four small things.** M3e itself does not have to be rebuilt.

| # | What | Why in M3e |
| --- | --- | --- |
| a | **Edge depth (mm) and grip type** on an exercise entry with holds, both optional | The roadmap sends hangboard work through M3e's holds (M3f item 5), but no line of M3e mentions them. Only `research/apps/bodyweight-and-climbing.md` does |
| b | **"Times confirmed"** next to the session RPE on a workout | *Finish* stores the moment of the tap as the end ([`Logger.tsx`](../../../src/components/train/Logger.tsx)). Tap it at home and one hour is added to the load. `e-35` stores when each set was ticked, so the app can offer the last set as the end |
| c | **The load function takes any session** (sport, start, end or minutes, RPE), not a `Workout`, and counts overlapping time once | Kuba may lift or hang inside a climbing visit. Two records over the same half hour would count it twice. The sum per sport (`t-10`) needs the sport anyway |
| d | **A program day without exercises**, such as "climbing" or "rest" | Kuba's cycle contains climbing days. Without them the counter of the next session (`e-36`) does not see them |

M3f itself only adds new tables, so it does not depend on `y-7` (reading old records). Item 4 above means that
`DayLog.training` stays unused. It cannot hold a climbing session: minutes and RPE are required there, and `climbing` is not
a type ([`dayLog.ts`](../../../src/storage/schema/dayLog.ts)).

## Summary

1. **boardsesh is the best climbing logbook seen so far.** Most of it serves LED boards, crews and strangers.
   What helps us is small: its definitions and the bugs that taught it.
2. **Its climbs come from a catalogue,** so "which climb" is always known. Ours are not. That is the one hard problem we
   have and it does not.
3. **It has no session RPE at all** ([docs][b-rpe]). climbing_notebook neither. Our load per session stays our own addition.
4. **climbing_notebook has the simplest useful project:** name, grade, and one note per session. No tries, no climbs besides
   projects.
5. **Sessions worked out from climbs are a trap.** boardsesh built this, removed it, and built it again with a long repair
   story. We should always have a real session.
6. **M3f has grown too big.** Like M3e and M3g it should be two parts, and the first one should come soon, because
   its facts cannot be typed in later.

### The three ideas that would help most

| # | Idea | Why it helps |
| --- | --- | --- |
| 1 | **A route that climbs point to** | Gives real projects: "sent on day 4 after 23 tries". Lost for ever if it is not there from the start |
| 3 | **"New, tried before, sent before"** instead of three loose facts | One tap. Flash, repeat and flash rate follow from it, and it cannot contradict itself |
| 19 | **M3f in two parts, the logbook first** | Every evening before the logbook exists is lost. Nothing in the logbook waits for the literature pass |

### Where our current plan is wrong or too complicated

| Where | Problem | Proposed change |
| --- | --- | --- |
| `f-3`, project mark; first try and repeat | See the first table | Ideas 1, 2, 3 |
| M3f items 2 and 5b | Two models for one thing | Idea 8 |
| M3f item 5, "hangboard via M3e's holds" | M3e does not store edge and grip | Idea 15, in M3e |
| D30, "literature pass before the plan" | Right for finger training, pain and tests. The logbook has no physiology in it, and the load is already in the registers (`low` for climbing) | The pass comes before part 2 |
| M3f, size L with 14 items and 9 lines | Too much for one milestone | Idea 19 |
| `f-2`, "a prefilled time counts as not confirmed" | Right, but a workout has the same problem | Idea 7, in M3e too |
| D30, spec §3: "grades with an ordinal index", "existing sRPE load" | Known since 2026-12-24 (`repo-merge.md`), the spec text still says it | Correct it in the M3f plan |

### Decided by Kuba, 2026-12-25

| Question | Answer |
| --- | --- |
| Which climb was it? | An optional **route record**; a project is a route with a mark (idea 1) |
| What does the form ask instead of "first try" and "repeat"? | **New, tried or sent before**, or not known; one entry holds the tries up to the send; empty tries mean "not counted" (ideas 2, 3, 4) |
| More optional facts per climb (idea 14) | **Top reached with rests**, and **felt easier or harder**. No on-sight |
| M3f | **Split, the logbook early:** part 1 right after M3e part 1 (idea 19) |
| Into M3e's storage step | **All four:** edge and grip, forgotten *Finish*, overlap counts once, program day without exercises (ideas 7, 15, 16, 17) |
| Guided blocks, "climb later", stars, session goal (ideas 21 to 24) | **No** |
| Sessions found by the app, own charts from formulas, numbers from the journal (ideas 20, 25, 26) | **No** |
| Where do you climb? | **Everywhere:** gym, LED board, spray wall, outdoors |
| *Kuba's own idea* | **The session starts with bouldering or rope, and indoors or outdoors; the form shows only the matching fields** (idea 30) |
| An evening with both | **One session,** one tap switches a single climb |
| Older logbook from a board app | **No import,** start fresh. Board climbs are logged by hand |
| Fields only outdoors | **Crag and sector, and conditions** (typed, no weather service). No partner, no number of pitches |

**Not asked, because they are details of the plan:** ideas 5, 6, 8 to 13 and 18. They stay proposals and can be changed in the M3f plan.

## What I read and what I did not

Kuba asked for this list before the start. **It was written down only after the reading.** boardsesh has thousands of files, so the choice
matters more than usual.

| Project | Section | Planned | Result |
| --- | --- | --- | --- |
| boardsesh | Tables for ticks (climbs), sessions, workouts, climb later, climb revisions, Health link | Code | Read |
| | Definitions of flash, send, attempt, tries; the log form; checks on input | Code, docs | Read. **The docs are partly behind the code** (example below) |
| | Sessions worked out from climbs (`session-inference`) | Code, docs | Read: the rule and its history. The database part only in part |
| | Ending a session, forgotten sessions, editing | Code | Read |
| | Logbook rows, one climb over many days, projects, weekly summary | Code | Read. Charts: the flash and redpoint bars read, the rest **only by name** |
| | Workout blocks (4x4, limit, on the minute) and rest timer | Docs, constants | The first parts and the default values. The code of the timer: not read |
| | Export to Apple Health and Strava | Code | What a session sends: read. The sending: not read |
| | Import of other logbooks | Docs | Only how dates and sessions are treated |
| | Spray walls: reset, archive | Docs | Only these parts of a file of 5 000 lines |
| | Data export for the user | Docs | Read |
| | Grade model, benchmarks, recommendations, popularity | No | First pages of two files. Grades are settled, and the rest needs thousands of climbers |
| | LED control, board drawing, hold detection, Garmin, watch, live crew sessions, feed, comments, comps, gyms, videos, login, offline outbox, worker jobs | No | Not read: boards, strangers (D2), or sync, settled in [`sync.md`](sync.md) |
| climbing_notebook | Whole data model and input checks | Code | Read |
| | Projects and their sessions: storage and pages | Code | Read |
| | Cycles, programs, slots, activation, calendar | Code | Read |
| | Exercise log and "completed" marks, numbers in the journal | Code | Read |
| | Migrations | Names, those on projects | Names; two read |
| | Widgets, own formulas | Model and checks only | Read there. The pages: not read |
| | Login, sharing, profile, images, deploy, memory work, tests | No | Not read |

## boardsesh

A phone and web app for LED boards (Kilter, Tension, MoonBoard) and spray walls, with a server.

### What it does well, and why it works

- **Three outcomes, one table.** Each row is a *flash*, a *send* or an *attempt* ([table][b-ticks]). Failed goes are full
  rows, so "tried but not sent" is a simple question ([projects][b-projects]).
- **A flash is guarded.** It needs exactly one try ([check][b-flashcheck]) **and** no earlier entry on this climb
  ([rule][b-derive]). When the history is not loaded, the app says *send*: a wrong *send* costs a label, a wrong
  *flash* invents one ([code][b-history]). The same thought as our rule 3.
- **One try today is not a flash.** A project that goes on the first go of the evening is a send with one try. An
  earlier version raised it to two behind the user's back ([comment][b-clamp]).
- **A climb over many days reads like a story:** "sent on day 14", "41 tries over 7 weeks" ([days][b-timeline],
  [text][b-projectlines]). Everything is worked out from the entries, nothing is stored.
- **One row per climb and day** in the logbook, with the best result and the tries added up ([code][b-group]). Four goes
  do not fill the page.
- **The time knows how exact it is:** picked by the user, or only the day is sure ([code][b-precision]).
- **A forgotten session ends at its last activity,** not when the server notices after 60 minutes ([limit][b-idle], [code][b-end]).
- **A Health workout is linked to its session,** so the same evening is not written twice ([table][b-health]).
- **Nothing is deleted at a reset.** Old climbs leave the list and stay in the logbook ([docs][b-reset]).
- **A record needs a new grade as the climber sees it,** not only a higher number inside ([code][b-newtop]).

### What it does badly, or against our rules

- **Sessions worked out from climbs.** Climbs less than eight hours apart become a session ([rule][b-gap]). The docs call the
  eight hours their own estimate. The first version was removed: each late entry could give a session a new identity, and its
  comments were lost. The second needs merging, splitting, locks and repairs, with two documents of about 1 000 lines
  ([docs][b-inferred]). The comment in its table still says four hours ([code][b-fourh]).
- **The length of such a session is first climb to last climb.** Warm-up and the goes before the first entry are missing,
  so it is always too short. For a load it would be wrong.
- **Tries start at 1** ([table][b-tries]). "Not counted" and "one try" look the same. Against rule 3.
- **A chart counts tries as sends.** In the flash and redpoint bars, a boulder sent on the eighth try adds 8 to the redpoint bar and a
  flash adds 1 ([code][b-bars]). Hard climbs look like many climbs.
- **A send without an own grade follows the crowd's grade later** *(docs: [intentional][b-consensus])*. So an old chart can
  change by itself. For us, the past does not change.
- **An import that knows only the day stores noon** ([code][b-noon]). A later feature then needed a special rule to
  spot the false noon ([code][b-later]). One made-up time, and every reader has to know about it.
- **No effort.** No RPE in the database, and the docs name it as open ([docs][b-rpe]).
- **The docs lag behind.** They say that an attempt never has a grade. The table says that it may ([docs][b-ticksdoc], [table][b-graded]).
  I followed the code.
- **Weight.** One log form has privacy, crew, wall location and videos in it. Not a model for one user.

### Data model and constants

| Part | Fields that matter | File |
| --- | --- | --- |
| Climb entry ("tick") | id, climb id, angle, mirrored, result, tries, own grade, stars, note, time, session, board, origin | [`ascents.ts`][b-ticks] |
| Session | name, goal, notes, start, end, time zone, origin (started or worked out), board | [`sessions.ts`][b-sessions] |
| Workout in a session | plan with blocks and climbs; which entry belongs to which place. Results are never stored | [`session-workouts.ts`][b-sw] |
| Climb later | climb, angle, saved at. A later send takes it off the list, deleting the send brings it back | [`climb-later.ts`][b-cl] |
| Edit history of a climb | what changed and when | [`climb-revisions.ts`][b-rev] |

| Constant (lead only) | Value | Source they name | File |
| --- | --- | --- | --- |
| Same session | gap up to 8 h | Own estimate *(docs)* | [types][b-gap] |
| Session ends by itself | after 60 min | None | [room-manager][b-idle] |
| 4x4 | 4 climbs, 4 goes each, 3 min between climbs, no rest inside | None | [types][b-4x4] |
| Limit bouldering | 3 climbs, 3 min rest, next one only after a send | None | [types][b-4x4] |
| On the minute | 10 climbs, one per minute | None | [types][b-4x4] |
| Not active any more | nothing in 28 days | None | [week summary][b-dormant] |

## climbing_notebook

A small web app by one climber for himself and some others: exercises, training cycles, projects, a journal.

### What it does well, and why it works

- **A project is a thing of its own:** name, scale, grade, link, picture, notes, and a list of sessions with date, note and
  *sent* ([model][n-project]). It is what a climber writes on paper, so it is quick to use.
- **"Sent" is worked out from the sessions** and not stored twice. Open projects come first ([page][n-list]).
- **The grade is checked against the list of its scale** ([check][n-check]).
- **Cycle, slot, program, start.** A cycle is one week, a slot repeats cycles for some weeks, a program is a row of slots, and
  starting it stores only the date ([models][n-program]). A plan can be used again without copying.
- **Climbing and strength in one week plan.** "Climbing" is just one type of exercise ([list][n-types]).
- **Injuries and trips as coloured date ranges** in the calendar ([model][n-event]). We have that as timeline notes (D35).

### What it does badly, or against our rules

- **No climbs besides projects.** No tries, no flash, no session with several climbs, no venue.
- **Not entered means 0.** Sets, reps, weight and minutes start at 0 ([model][n-exercise]). Against rule 3.
- **A migration invented grades.** Projects without a grade became `6A` ([migration][n-6a]). Nobody can tell them from real ones.
- **French grades are written like Font** ([list][n-french]), and the project page shows only the grade, not the scale ([page][n-page]).
  A `6A` route and a `6A` boulder look equal. Confirms our "store the scale, write French small".
- **Plan and log share one table.** "Done" is a list of dates on the planned exercise ([code][n-done]). A clean-up of old dates
  is written but its result is thrown away, so it does nothing.
- **Programs hang on weekdays and dates.** A missed week cannot be moved, only the start date. Editing a program also changes how past weeks
  look in the calendar, because they are drawn from today's program ([code][n-cal]). No end and no "stopped". Our program run
  (`e-35`, `e-36`) is better. Kuba dropped calendar plans already.
- **Numbers from text:** a line such as `weight: 71` in the journal becomes a value ([code][n-metric]). Typing errors become new metrics.

## Compared with our app today

| | Ours today | Planned (M3f) | The projects |
| --- | --- | --- | --- |
| Climbs | **Nothing.** The word *climb* appears in one test only | Climb with grade, style, tries, result | boardsesh: full. climbing_notebook: projects only |
| Session | `Workout` with date, zone, start, optional end ([`strength.ts`](../../../src/storage/schema/strength.ts)). `DayLog.training` exists but nothing writes it | Own climbing session | boardsesh: started by hand or worked out |
| Effort of a session | No field. The length is only calculated for the finish screen | Session RPE in M3e | None |
| Load | No code | `training-load-v1` in M3e | None |
| Same climb on another day | — | A mark | boardsesh: catalogue. climbing_notebook: project |
| Unknown number of tries | — | Not said | 1, or no field |
| Live entry | Workout draft on one device, saved as one record at *Finish* ([`draftRepo.ts`](../../../src/storage/repos/draftRepo.ts)) | The same would fit | Each climb is sent at once |
| Session over midnight | *Finish* adds a day when the end is before the start ([`loggerModel.ts`](../../../src/components/train/loggerModel.ts)) | The same rule | Full timestamps |

### Proposed model

One change to storage in M3f, with the scales and venues of `climbing-grades.md`.

| Record | Fields |
| --- | --- |
| **Session** (climbing and other sports) | id, sport, date, time zone, start, end, times confirmed or not, session RPE or empty, note, source. For climbing also: venue, default discipline, conditions (outdoors), shoes, **climbs** |
| **Climb** (inside the session, in order) | id, route or empty, discipline, scale, row and text of the grade, *between grades*, sent, *top reached with rests*, tries or empty, before (new / tried / sent / empty), felt easier or harder, time or empty, angle, tags, note |
| **Route** (optional) | id, venue, sector, name or a short description ("blue, left cave"), discipline, grade as of now, project yes or no, gone since |

- **The climbs live inside the session,** as sets live in a workout: saved, deleted, restored and synced as one piece. boardsesh keeps them apart,
  because many people write into one session. We do not have that. *This is a technical choice and loses nothing either way.*
- **The climb keeps its own copy of the grade.** If the gym regrades the route, old entries stay.
- **A route is never needed for logging.** "Same as last time" picks one, and a climb can be turned into a route later.

### Which fields appear when (Kuba's idea, 2026-12-25)

| Chosen | Shows |
| --- | --- |
| Bouldering | Tries, *before today*; no lead or top rope |
| Rope | Lead or top rope; *top reached with rests* |
| Indoors, normal wall | The gym's own scale (colours or grades); a short description of the route |
| LED board | Which board, its angle, name of the problem. The angle stays for the next climb |
| Spray wall | The angle if the wall moves, a name or description |
| Outdoors | Crag, sector, route name, conditions |

The first pair is the session's default, and one tap changes it for a single climb. Indoors or outdoors, and the kind of wall, follow
from the venue once it is known, so a known venue saves that question. On a board, the same problem at another angle has its
own grade, so the route page keeps the angles apart.

## Ideas

"Study": needs a primary study first. Nothing here is a health claim. "M3e" means its one storage step.

| # | Idea | Verdict | Reason | Milestone | Study | Source |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Route record** that climbs of several sessions point to; optional; a project is a route with a mark | **Adapt** | Otherwise projects are lost for good | M3f part 1 | No | [climbing_notebook][n-project], [boardsesh][b-projects] |
| 2 | **One entry = the goes up to the send.** A lap after it is a new entry | **Adopt** (ours) | Tries can be added up without counting twice; laps are not lost | M3f part 1, `f-3` | No | Learned from [this gap][b-ledger] |
| 3 | **Before: new, tried, sent, or not known.** The app works out flash, repeat and flash rate. With a route it proposes the answer | **Adapt** | No contradictions, honest flash rate | M3f part 1, `f-3` | No | [rule][b-derive], [caution][b-history] |
| 4 | **Tries empty = not counted.** Never 1 by itself | **Adopt** (ours) | Rule 3 | M3f part 1, `f-3` | No | Opposite of [boardsesh][b-tries] |
| 5 | **Time only when logged live.** Typed later: empty, the order stays | **Adapt** | A made-up time spreads into every reader | M3f part 1, `f-3` | No | [exactness][b-precision], [noon][b-noon] |
| 6 | **Every climb belongs to a session,** and the length never comes from the climbs | **Adopt** (ours) | Saves the largest source of trouble in boardsesh; the load needs the real length | M3f part 1, `f-2` | No | [docs][b-inferred] |
| 7 | **Forgotten *Finish*:** the app offers the last climb, or the last ticked set, as the end. Not confirmed until tapped | **Adapt** | Otherwise the way home counts as training | M3e and M3f part 1 | Convention | [code][b-end] |
| 8 | **One session record** for climbing and other sports | **Adopt** (ours) | One form, one load, one list; running (M3r) can use it too | M3f part 1, items 2 and 5b | No | — |
| 9 | **The grade on a climb never follows the route** | **Adopt** (ours) | The past does not change | M3f part 1 | No | Opposite of [boardsesh][b-consensus] |
| 10 | **Route page:** days, tries, "sent on day 4", notes per day | **Adapt** | The best page of both projects, without storage | M3f part 2 | No | [days][b-timeline], [text][b-projectlines] |
| 11 | **List "tried, not sent"** per venue; routes that are gone are hidden, never deleted | **Adapt** | "What do I try today?" in one look | M3f part 2 | No | [projects][b-projects], [reset][b-reset] |
| 12 | **The pyramid counts climbs, never tries,** and a repeat only with a switch | **Adopt** (ours) | boardsesh shows what goes wrong | M3f part 2, `f-4` | No | [code][b-bars] |
| 13 | **Time since the last go** on the live screen, no target | **Adapt** | Costs nothing, the times are there | M3f part 1 | No | [docs][b-rest] |
| 14 | **More optional facts per climb:** top reached with a rest or fall; no beta seen (on-sight); "felt easier or harder than the grade" | **Adapt**: the first and the third; no on-sight (Kuba) | Lost if not stored; each one makes the form longer | M3f part 1 | No | Own grade: [boardsesh][b-graded] |
| 15 | **Edge depth and grip type** of a hang | **Adopt** (ours) | Hangs cannot be compared without them | **M3e** | No | `apps/bodyweight-and-climbing.md` |
| 16 | **Load from any session, overlapping time once** | **Adopt** (ours) | Otherwise hangs during a climbing visit count twice | **M3e** | Convention | — |
| 17 | **Program day without exercises** (climbing, rest) | **Adapt** | Kuba's weeks have climbing in them | **M3e** | No | [climbing_notebook][n-types] |
| 18 | **Store the link to the Health workout** once it is matched | **Adapt** | Matching by time once is enough; the same evening never counts twice | M3h or M3f, whichever is later, `h-9` | No | [table][b-health] |
| 19 | **M3f in two parts.** 1: sessions, venues, scales, climbs, routes, plain logbook list. 2: views, rough range, pain log, tests, warm-up, after the literature pass | **Adopt** (ours) | Part 1 stops the loss, and waits for no study | M3f | No | — |
| 20 | Sessions worked out from the times of climbs | **Skip** | We always have a session. A later import brings its own | — | — | [rule][b-gap] |
| 21 | Guided blocks (4x4, limit bouldering, on the minute) with chosen climbs and timer | **Skip** | *My judgement:* choosing climbs needs a catalogue. The timer alone could come through the timed block (`e-6`) | — | Yes, for any promise | [docs][b-stages] |
| 22 | "Climb later" list | **Skip** | *My judgement:* a gym changes its routes; idea 11 covers what was tried | — | — | [docs][b-laterdoc] |
| 23 | Stars for a climb | **Skip** | *My judgement:* helps strangers choose; the note is enough | — | — | [table][b-ticks] |
| 24 | A goal typed for the session ("send a 7A") | **Skip** | *My judgement:* one more field at the start; the note can hold it | — | — | [table][b-sessions] |
| 25 | Own charts from typed formulas | **Skip** | *My judgement:* much work; the analysis export (D35) does it in a spreadsheet | — | — | [check][n-formula] |
| 26 | Numbers typed in a journal become metrics | **Skip** | Typing errors become data; body values have their own form in M3g | — | — | [code][n-metric] |
| 27 | Points per grade, one hardest-grade number over all boards | **Skip** | Rule 6; one chart per scale is decided | — | — | *names only* |
| 28 | Weeks in a row; plans on fixed dates; photos | **Skip** | Kuba dropped them already. Not asked again | — | — | — |
| 29 | Board catalogue, LED control, crew, feed, videos; import from Kilter, Tension or MoonBoard | **Skip** | Outside services and social features (D2). The import was asked: Kuba starts fresh | — | — | [import][b-import] *(docs)* |
| 30 | **Choose bouldering or rope, and indoors or outdoors, at the start; show only the matching fields** | **Adopt** (Kuba's idea) | One short form for four kinds of climbing | M3f part 1, `f-10` | No | — |

**For the evidence run:** nothing new. The load for climbing stays `low` (`docs/evidence/climbing.md`). Rests, blocks and gaps above have no source
and must not be used as advice.

## Not checked

- **User complaints.** Issues cannot be read from here. What went wrong comes from comments, docs and the changelog of boardsesh.
- **Neither app was used or run.** How fast logging is at the wall is not known.
- **boardsesh's charts and profile pages** beyond the ones named, and its offline part.
- **How the calendar of climbing_notebook looks after a program was edited.** Concluded from the code.
- **Kuba's gyms:** whether boulders have names or numbers there. It decides how a route is described (roadmap question 4).
- **Which LED boards Kuba uses,** and whether their grades are shown in Font or V.
- **What a TopLogger activity in Strava contains** (roadmap question 5). No file seen.
- **What the watch stores for a climbing workout.** The M3g spike checks it.
- **Pain during a session** (`b-31`) belongs to the pain log and was not compared; neither project has one.

<!-- Links: fixed commits -->

[b-lic]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/LICENSE
[b-legal]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/LEGAL.md#L65
[b-ticks]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/db/src/schema/app/ascents.ts#L78
[b-tries]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/db/src/schema/app/ascents.ts#L107
[b-graded]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/db/src/schema/app/ascents.ts#L117
[b-sessions]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/db/src/schema/app/sessions.ts#L43
[b-fourh]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/db/src/schema/app/sessions.ts#L26
[b-health]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/db/src/schema/app/sessions.ts#L155
[b-sw]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/db/src/schema/app/session-workouts.ts
[b-cl]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/db/src/schema/app/climb-later.ts
[b-rev]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/db/src/schema/app/climb-revisions.ts
[b-ledger]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/shared/profile-stats/src/climb-ledger.ts#L29
[b-timeline]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/shared/profile-stats/src/climb-timeline.ts#L108
[b-projectlines]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/mobile/src/components/play-drawer/logbook/project-lines.ts#L15
[b-projects]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/shared/profile-stats/src/projects.ts#L29
[b-group]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/shared/logbook/src/group-units.ts#L32
[b-derive]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/shared/play-view/src/quick-tick-state.ts#L19
[b-clamp]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/shared/play-view/src/quick-tick-state.ts#L31
[b-history]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/mobile/src/components/play-drawer/use-tick-saver.ts#L428
[b-flashcheck]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/backend/src/validation/schemas/ticks.ts#L128
[b-precision]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/mobile/src/components/logbook/climbed-at.ts#L55
[b-noon]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/db/src/moonboard/logbook.ts#L185
[b-later]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/backend/src/graphql/resolvers/climb-later/open-list.ts#L23
[b-gap]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/shared/session-inference/src/types.ts#L2
[b-inferred]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/docs/data/inferred-sessions.md
[b-idle]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/backend/src/services/room-manager/room-manager.ts#L69
[b-end]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/backend/src/services/room-manager/session-discovery.ts#L408
[b-bars]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/shared/profile-stats/src/chart-builders.ts#L263
[b-newtop]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/shared/profile-stats/src/week-summary.ts#L111
[b-dormant]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/shared/profile-stats/src/week-summary.ts#L79
[b-consensus]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/docs/data/ascents-and-attempts.md#difficulty-is-nullable--and-thats-intentional
[b-ticksdoc]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/docs/data/ascents-and-attempts.md#rules-for-future-code
[b-rpe]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/docs/integrations/partner-api.md?plain=1#L1314
[b-reset]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/docs/product/spray-walls.md#archive-and-reset
[b-rest]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/docs/product/rest-timer.md#personal-rests-and-manual-controls
[b-stages]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/docs/product/workout-stages.md#the-model
[b-4x4]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/packages/shared/playlist-generator/src/types.ts#L205
[b-laterdoc]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/docs/product/climb-later.md
[b-import]: https://github.com/boardsesh/boardsesh/blob/65901fc243a97b724ae6247665c7b6540659f723/docs/data/aurora-sync.md#json-export-import-alternative-to-api-sync
[n-lic]: https://github.com/diericx/climbing_notebook/blob/a101c49b46468e06253cb2f9a43f919e1a640af5/LICENSE
[n-project]: https://github.com/diericx/climbing_notebook/blob/a101c49b46468e06253cb2f9a43f919e1a640af5/prisma/schema.prisma#L15
[n-exercise]: https://github.com/diericx/climbing_notebook/blob/a101c49b46468e06253cb2f9a43f919e1a640af5/prisma/schema.prisma#L89
[n-program]: https://github.com/diericx/climbing_notebook/blob/a101c49b46468e06253cb2f9a43f919e1a640af5/prisma/schema.prisma#L172
[n-event]: https://github.com/diericx/climbing_notebook/blob/a101c49b46468e06253cb2f9a43f919e1a640af5/prisma/schema.prisma#L285
[n-list]: https://github.com/diericx/climbing_notebook/blob/a101c49b46468e06253cb2f9a43f919e1a640af5/src/routes/project/+page.svelte#L10
[n-page]: https://github.com/diericx/climbing_notebook/blob/a101c49b46468e06253cb2f9a43f919e1a640af5/src/routes/project/%5Bid%5D/+page.svelte
[n-check]: https://github.com/diericx/climbing_notebook/blob/a101c49b46468e06253cb2f9a43f919e1a640af5/src/lib/zodSchemas.ts#L175
[n-formula]: https://github.com/diericx/climbing_notebook/blob/a101c49b46468e06253cb2f9a43f919e1a640af5/src/lib/zodSchemas.ts#L43
[n-types]: https://github.com/diericx/climbing_notebook/blob/a101c49b46468e06253cb2f9a43f919e1a640af5/src/lib/utils.ts#L218
[n-french]: https://github.com/diericx/climbing_notebook/blob/a101c49b46468e06253cb2f9a43f919e1a640af5/src/lib/utils.ts#L57
[n-metric]: https://github.com/diericx/climbing_notebook/blob/a101c49b46468e06253cb2f9a43f919e1a640af5/src/lib/utils.ts#L258
[n-done]: https://github.com/diericx/climbing_notebook/blob/a101c49b46468e06253cb2f9a43f919e1a640af5/src/lib/server/repos/exerciseEventRepo.ts#L199
[n-cal]: https://github.com/diericx/climbing_notebook/blob/a101c49b46468e06253cb2f9a43f919e1a640af5/src/lib/components/Calendar.svelte#L131
[n-6a]: https://github.com/diericx/climbing_notebook/blob/a101c49b46468e06253cb2f9a43f919e1a640af5/prisma/migrations/20231003085226_project_use_single_grade_field/migration.sql#L12
