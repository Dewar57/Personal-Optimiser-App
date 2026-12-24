# Review 4: openhealth, FreeReps and the sleep part of Train Libre

Date: 2026-12-24. Plan: `docs/plans/2026-12-23-repo-search.md`, *Review
sessions*, session 4. Questions A4, D1 and D2. Research only: no app code, no
register entry, no health data.

| Project | Version read | Licence | What we may take |
| --- | --- | --- | --- |
| [openhealth](https://github.com/jonnonz1/openhealth) | `2feafd2`, 2026-07-10 | [MIT][o-lic] | Ideas; code only with the notice |
| [FreeReps](https://github.com/meltforce/freereps) | `1216eec`, 2026-12-22 (server 2.4.6, iOS app 2.4.1) | [MIT][f-lic] | Same |
| [Train Libre](https://github.com/rfivesix/train-libre), sleep only | `876cb77`, 2026-12-21 | [GPL-3.0][t-lic] | Ideas only |

**How sure this is.**

- **Read in the code:** everything about the three projects, unless marked
  *(docs)*. None of their code was run.
- **Measured:** the speed and memory of a streaming import, with my own
  throwaway script and made-up data.
- **From the web:** how Apple writes times into the export, and its known errors.
  Goldin's article and Apple's zone page were read. Zenobase, both Apple forum
  threads and the browser support were seen in search results only.
- *Not checked* at the end lists the gaps. The most important one: **nothing
  here was tested on Kuba's own Apple export.**

## Summary

1. **Apple's export gives every record the time offset of the day of the
   export.** An export made in winter shows all summer times one hour early, and
   nights abroad in Czech time. Our plan does not mention this. It would shift
   about half of the nights and move data near midnight to the wrong day.
2. **We need no new library for the big export.** A file of 1 GB was read in
   the browser in 8 seconds with parts that browsers already have.
3. **FreeReps had our exact case, AutoSleep and Apple Watch together, and got it
   wrong several times.** Its list of mistakes is the best thing in this session:
   it can become our test list.
4. **The 78 split nights stay unusable from the CSV alone.** The file lacks the
   times of the other parts. Apple Health may have them, because AutoSleep
   saves its history there. Then most of the 78 could be repaired.
5. **None of the three handles a nap or a split night fully right,** and none
   keeps the time zone of a night. Our rule in `h-1` (leave split nights out of
   the body clock) is stricter than theirs, and right.
6. **The inbox plan holds.** It needs two more rules: an older message never
   replaces a newer one, and an unfinished day is not a result.

### The three ideas that would help most

| # | Idea | Why it helps |
| --- | --- | --- |
| 1 | **Read Apple's times as moments, then convert them to the zone where Kuba was** | Without it, months of nights are wrong by an hour and nobody would notice. The body-clock estimate (M4) depends on them |
| 2 | **Keep the parts of a night** (start and end of each), under one record per night and source | Solves split nights and naps in one step. The time asleep, bedtime and wake follow from the parts. It is cheap now, before Dexie v14, and expensive later |
| 3 | **Choose one source first, then calculate**, and turn FreeReps's mistakes into our tests | Prevents nights of 14 hours, steps counted twice and naps that join two nights |

### Decided by Kuba, 2026-12-24

The M3g and M3h plans take these in step 8 of the search plan.

| Decision | Goes into |
| --- | --- |
| A night keeps the start and end of its parts, naps included, when they are known. Clock times carry their offset | M3g, commit 13, before Dexie v14 |
| A split night stays out of the body-clock estimate, also when the times of its parts are known | M3h and M4, `h-1` |
| Steps and distance: per hour the source with more, then add the hours. A convention, checked against the Health app on about ten days first | M3h, `h-10` |
| The Apple export is read by our own small reader, without a library | M3h |

### Where our current plan is wrong or too complicated

| Where | Problem | Proposed change |
| --- | --- | --- |
| M3h item 2, `h-10` | Nothing about Apple's offset. "Use the time zone for durations" (`h-1`) is not enough, because durations stay right and only the clock times are wrong | A rule and a test: moment first, then the zone of that day |
| M3g §2, `SleepNight` | `sessions` says *that* a night was split, not *when*. The local time without an offset is ambiguous in the repeated hour in October | Optional `parts`, and times with their offset (*D2*) |
| `body-and-logging.md` A4, "one id per night leaves no place for a nap" | True for the current draft | With `parts` a nap has a place, and the id can stay |
| M3g §6.3, spike checks C1 to C4 | The triggers that work for FreeReps are missing | Add "an alarm is stopped" and "an app is closed" |
| M3h item 2 and `autosleep.md` §7, "parser dependency, if any" | Open question that made M3h look bigger | Answered: none needed |
| `h-1`, "78 split nights" | AutoSleep also counts a daytime nap as a second session. The CSV cannot tell a broken night from a normal night plus a nap | Call them "nights with several parts" |
| `h-10`, merge rule for steps | No rule yet, and the two usual ones are both weak | See D1: compare per hour, then check against the Health app |

Nothing in the order of M3h has to change: the AutoSleep CSV first, then the
Apple export.

## openhealth

A small web page and command-line tool. It turns Apple's export into seven
text files to give to a chatbot.

### What it does well, and why it works

- **It never holds the whole file.** The zip is unpacked piece by piece, each
  piece goes through an XML reader, and only sums are kept
  ([zip][o-zip], [parser][o-parser]). This works because most records are heart
  rate, and one sum per day replaces thousands of them.
- **It runs beside the page, not in it** (a web worker), with progress and a
  cancel button ([worker][o-worker]). The page stays usable.
- **A list of wanted record types** comes first; the rest is dropped at once
  ([constants][o-const]).
- **It cleans the source names.** Apple writes "Apple Watch" with a special
  space. Without cleaning, the same watch looks like two sources.
- **It fixed a real sleep bug:** a short piece from a "better" source used to win
  over a full night from another. Now the source that covers most of the night
  wins ([rule][o-pick]).
- **Made-up test file** with every special case in one place ([fixture][o-fix]).
  We do the same (D22).

### What it does badly, or against our rules

- **It reads the clock time as written,** offset included, and ignores Apple's
  note about the zone ([dates][o-date]). With point 1 above, that is wrong for
  half of the year.
- **It cuts nights at 06:00.** Pieces that start before 06:00 go to the evening
  before, later ones to a new night ([rule][o-night]). The watch writes a night
  in many short pieces. So for a night until 07:30, the pieces that start after
  06:00 land on the *next* night. Its test ends at 05:30 and does not see it.
- **No bedtime and no wake time are kept.** Only minutes.
- **Naps are added to the coming night** (same rule).
- **Time in bed can appear as sleep.** If the winning source has only "in bed",
  the weekly average uses that number as sleep ([averages][o-agg]). This breaks
  rule 3. The table of single nights does say "in-bed only".
- **Two time systems in one report:** days by the written time, workouts by UTC
  ([averages][o-agg]).
- **It stops at Apple's own mistakes.** Users reported that iOS 16 wrote
  `startDate` twice in some records ([Apple forum][w-dup]). The XML library
  treats a repeated name as an error (read in its code, `saxes` 6.0.0), and
  openhealth ends the import on any error.
- **It expects the name `export.xml`** ([zip][o-zip]). Phones in other languages
  can use another name; a Norwegian one wrote `eksport.xml` (search result, not
  opened).
- **Weights lose their time:** two equal values on one day become one.

### Data model

| What | How it is kept |
| --- | --- |
| Day | Count, sum, lowest and highest per record type ([types][o-types]) |
| Night | Date of the evening, minutes in bed, asleep, awake and per stage, one source. No times |
| Workout | Type, start, end, distance, heart rate, source |

## FreeReps

A server at home that collects Apple Health, Oura, Withings, Hevy and others in
one database, with a web page and its own iPhone app.

### What it does well, and why it works

- **One source per night, chosen before anything is added up.** The order is a
  setting; without one, the source with most sleep wins. Time in bed comes from
  the same source ([night builder][f-build]).
- **Overlapping pieces count once** ([night builder][f-build]). So sleep can
  never be longer than the time it covers.
- **A gap in the night is not time in bed.** Same reason.
- **A night is calculated again when more of it arrives,** and an old wrong
  version is removed ([storage][f-sleep]).
- **All sources are kept; the choice is made when reading.** Changing the order
  needs no new import ([decision][f-dec-read]).
- **It writes down its mistakes,** with cause and lesson ([incidents][f-inc]).
- **It alarms on silence, not only on errors.** A sender that stopped sends no
  error either ([watcher][f-alert]).
- **It says clearly when the phone is locked,** and does nothing then
  ([Shortcuts action][f-intent]).

### What it does badly, or against our rules

- **A nap can still move the wake time.** Pieces less than 6 hours apart count
  as one night ([gap][f-build]). Up at 07:00 and a nap at 12:30 gives a wake
  time after the nap. An evening nap makes bedtime too early. Its test uses a nap
  7 hours after waking and does not see it.
- **One zone for all nights,** a setting on the server. Travel is not handled.
- **Workouts are matched in fixed 5-minute boxes** ([workouts][f-wo]). Starts at
  10:04 and 10:06 fall into two boxes and count twice; two different ones in one
  box lose one. Our `h-9` (overlapping time) is better.
- **Heavy for us:** a server with PostgreSQL and TimescaleDB, next to our
  PocketBase.
- Oura's scores are stored (rule 6).

### The mistakes that are worth most to us

From its [incident log][f-inc] and the [release notes][f-rel] 2.4.1 to 2.4.6
*(docs; the current sleep code matches the fixes)*:

| What went wrong | Why | Our test |
| --- | --- | --- |
| Sleep longer than time in bed | AutoSleep and Apple Watch added together | Two sources, one night |
| Two nights became one | A nap at noon closed the 12-hour gap | Night, nap, night |
| Sleep was 0 | AutoSleep writes "asleep" without a stage | Night without stages |
| A night stayed short | It arrived in pieces, and the first piece was kept | Same night sent twice, longer the second time |
| A night on two dates | The first piece ended before midnight | Piece ending at 23:50 |
| Night under the wrong day | Date taken in UTC | Wake at 00:30 and at 06:00, both seasons |
| Steps doubled | One source writes a day, another writes hours | Mixed lengths, one day |
| Hours stayed too low | The running hour was saved and never replaced | Import in the middle of a day |
| Every night twice | The same nights came through two ways under one name | CSV, inbox and export for one night |
| 46 days without data, nobody noticed | The chart looked like "not measured lately" | "Last received" line |

### Data model

| What | How it is stored | File |
| --- | --- | --- |
| Piece of sleep | Start and end as moments, stage, source | [first migration][f-mig1] |
| Night | One per date: minutes, start, end, and whether it was calculated or delivered whole | [migration 46][f-mig46] |
| Order of sources | Per user and per kind of data | [priority][f-prio] |
| Import log | Per sender: time, received, stored | [watcher][f-alert] |

## Train Libre, sleep part

An offline app for Android and iPhone. Its energy and page design are for
session 5.

### What it does well, and why it works

- **The longest part leads.** Parts at most 90 minutes apart join it; everything
  else that day is a nap ([rule][t-main]). Simple, and it fits what people mean
  by "the night".
- **Overlaps are resolved in one place,** by cutting the time at every start and
  end and keeping the most detailed stage for each slice ([repair][t-repair]).
- **Gaps stay gaps.** The time between parts is not turned into sleep.
- **Missing stays missing.** No "awake" record does not mean "never awake"
  ([document][t-doc]).
- **It looks back 72 hours** at every import, so late or corrected nights still
  come in ([sync][t-sync]).
- **Honest text about its limits,** also about time zones ([document][t-doc]).

### What it does badly, or against our rules

- **It calculates no sleep regularity index.** Our first check said so, and that
  was wrong. The function exists, but only tests use it ([function][t-sri]). The
  app uses the spread of mid-sleep instead, and its document says that this is
  not the index.
- **Its version of the index runs from 0 to 100** (share of matching minutes).
  As far as I know, the published one runs from −100 to 100. To be checked when
  Phillips 2017 is read.
- **On a split night, mid-sleep comes from the longest part only**
  ([pipeline][t-pipe]). That is the same trap as AutoSleep's bedtime (`h-1`).
- **Sources are mixed.** Nights from two apps are cut into one timeline, instead
  of choosing one app.
- **The zone is never stored.** The field exists and is always empty
  ([pipeline][t-pipe]). Clock times follow the zone the phone has *today*.
- **A part that ends before midnight goes to the day before.** Asleep 21:30 to
  23:40, then 00:30 to 07:00: the first part is lost for that night.
- **The gap between parts counts as time in bed,** so efficiency looks worse.
  FreeReps does the opposite.
- **A sleep score** with own weights and a limit of 8 hours (rule 6).

### Data model

Four levels: the raw record, the cleaned session, its stages, and the result per
night with a version number. The version is like our `algorithmVersion`: when it
changes, all nights are calculated again ([pipeline][t-pipe]). We need only two
levels, night and parts, because we do not store stages.

## Formulas and constants (leads only)

All are the projects' own choices, without a study.

| What | Value | Where | For us |
| --- | --- | --- | --- |
| Border between two nights | 06:00 | [openhealth][o-night] | Skip |
| Border between two nights | 6 hours without sleep | [FreeReps][f-build] | Skip, moves the wake time |
| Parts of one night | At most 90 min apart | [Train Libre][t-main] | A convention if we take it, see D2 |
| Nap or main sleep | 3 hours | [Train Libre][t-pipe] | Not needed: the longest part leads |
| Average bedtime | Mean on a 24-hour circle | [FreeReps][f-sum], [Train Libre][t-reg] | **Adapt.** Normal maths; 23:00 and 01:00 give 00:00 |
| Regularity | Spread of mid-sleep over 15 days, at least 5 nights | [Train Libre][t-pipe] | Lead for M5, needs a study |
| Look back for late data | 72 hours; 7 days plus the last 24 hours | [Train Libre][t-sync], [FreeReps][f-dec-anchor] | See A4 |
| "Nothing came" alarm | 48 hours for Oura | [FreeReps][f-alert] | Lead for M3p, a convention |

## Answers

### A4 Receiving data: what is new since review 1

`body-and-logging.md` has the main answer and four rules that Kuba accepted.
All four are confirmed here. New points:

**Which triggers work.** Apple Health cannot be read while the iPhone is locked.
FreeReps gave up on syncing by itself for that reason. Its guide names the
triggers that work *(docs)*: **an alarm is stopped, a workout on the watch ends,
an app is closed.** A fixed time usually finds the phone locked
([guide][f-app]). For our spike: add "alarm is stopped" and "app is closed" to
part C.

**A trap in iOS 27** *(docs)*: the permission to read has a second step, "past
30 days" or "all data". With 30 days, older data is simply missing, without an
error ([guide][f-app]). Whether Shortcuts asks the same way is not known. Write
it down in the spike.

**Two more rules for commits 13 and 14:**

5. **An older message never replaces a newer one.** Messages are read in the
   order in which the server received them. If the night was already updated by a
   later message, the older one is dropped.
6. **An unfinished period is not a result.** A night sent at 04:00, before Kuba
   slept again, must be replaceable by the longer one. Rule 2 already allows it;
   it needs a test. For daily sums, today is never stored as a full day.

**The CSV can repair the inbox.** AutoSleep's action may offer only the last
night. Then a missed morning would be lost. But an AutoSleep CSV uses the same
id (`<date>-autosleep`). Importing a new CSV now and then fills such holes and
adds the values that the inbox does not have. The rule "not known never erases a
value" makes this safe in both directions. No extra feature is needed.

**Fallback if the spike fails.** The [FreeReps app][f-store] is free, open and
needs no paid export app. It sends only to a server that speaks its own
language, so our Pi would have to imitate that or run FreeReps too. It also needs
iOS 27. Keep it as a reserve, beside *Health Auto Export*.

### D1 Large exports in the browser, and duplicates

**Size and memory.** I measured it with my own script and a made-up export:

| | Result |
| --- | --- |
| File | 1 GB of XML, 2.3 million records, 61 MB as zip |
| Time | 8.4 seconds, Chromium on a cloud computer |
| Memory of the page | 81 MB before, 347 MB at the highest |
| Libraries | None: the browser's own unzip (`DecompressionStream`), and about 60 lines of code |

A real file is less regular, and an older notebook is slower. But the way works.
openhealth's own documents say 50 MB of memory for 6 million records; that number
comes from its older Python version *(docs)*.

**How our reader should work:**

1. Read the list of contents at the *end* of the zip first. It gives the place
   of each file, so the routes and ECGs are never unpacked.
2. Take the largest `.xml` in it, not a fixed name.
3. Read only `Record`, `Workout` and their notes. Skip the header, which some iOS
   versions wrote with errors ([Apple forum][w-dtd]).
4. If `startDate` appears twice in one record, the second one is the end
   ([Apple forum][w-dup]).
5. Keep daily sums. Keep single values only for the rare types: HRV, resting
   heart rate, weight, sleep, daylight, workouts.
6. **Leave out the day of the export**, because it is not finished.
7. Files over 4 GB use a variant of the zip format. Say so clearly instead of
   failing strangely.

**The time offset.** Two sources agree: Apple formats every time with the offset
that the phone has at the moment of the export
([Goldin 2020][w-gold], with the same walk exported in two seasons;
[Zenobase][w-zeno]). No Apple page was found for it.
So:

- The *moment* in the file is right. The written *clock time* is only right for
  the season and place of the export.
- We convert each moment to the zone of that day: Europe/Prague, and another zone
  where Kuba travelled. The spec already has dated locations (§3).
- Apple has a field for the zone of a record and recommends it for sleep
  ([Apple][w-tz]). Use it when it is there.
- The key against duplicates uses the moment, never the written text. Otherwise
  the same export in summer and winter would count everything twice.

**Duplicates between iPhone, watch and apps:**

| Data | openhealth | FreeReps | Train Libre | Proposal for us |
| --- | --- | --- | --- | --- |
| Steps, distance | Source with the higher day total | Apple's own merged hours, then one source per day | Source with the higher day total | **Per hour the higher source, then add the hours** |
| Active energy | All sources added: counts twice | As steps | — | Not needed (never feeds TDEE) |
| Sleep | Source that covers most | Fixed order, else most sleep | Mixed | Fixed order: AutoSleep, then Apple Watch, never "in bed" of the iPhone |
| Heart rate | All averaged | One source per 5 minutes | — | Watch only |
| Weight | Same day and value | Source order | Apple's id | Same time and source (`h-10`) |
| Workouts | None | 5-minute boxes | — | Overlapping time (`h-9`) |

**Why steps per hour.** Take a morning with only the phone and an afternoon with
only the watch. "Highest day" loses one half. Adding both counts the shared
time twice. Per hour, both mistakes get small. Train Libre has this variant in
its code but does not use it ([steps][t-steps]). Apple merges by itself when an app asks for
the sum, says FreeReps ([decision][f-dec-anchor]), but the exported file holds
the separate records. So `h-10` needs its check: about ten days against the
Health app, with days when the watch was charging. It is a convention.

### D2 Split nights, naps, clock changes, time zones

| Case | openhealth | FreeReps | Train Libre | Ours today |
| --- | --- | --- | --- | --- |
| Split night | Minutes added, except across 06:00 | Joined below 6 h | Joined up to 90 min | No sleep import yet. Plan: count kept, times left out of the body clock |
| Nap | Added to the coming night | Added to that date's sleep; can move wake | Kept apart | Not planned |
| Night belongs to | Evening | Day it ends | Day it ends | Day it ends (D34) |
| Clock change | Durations right, clock times by export season | Durations right | Durations right | Plan: durations with the zone, test both changes |
| Travel | Wrong | One zone | Zone of today | Zone per night (planned) |

*Ours* was checked in the code: `src/storage/schema/dayLog.ts` has an old field
for one onset and one wake, without a source, and nothing fills it any more.
There is no `sleepNights` table, no inbox and no code for Apple's export yet.
`src/engines/calendar.ts` counts days safely, and `localDate` and `localTime` in
`src/components/log/parseNumber.ts` convert a moment to a zone. They are the
right base, but sit in the interface folder and must move for the import.

**What the 78 nights are.** In all of them, the time from bedtime to wake is
shorter than the time in bed (`screens/autosleep-3.md`). So AutoSleep adds up all
parts, but names the times of one. A part can also be a nap in the afternoon.

**Proposal for `SleepNight`,** before Dexie v14:

```text
bedtime, wake   local time with its offset, 2026-10-25T02:30+01:00
sessions        number, or not known
parts           optional list of { start, end }, same format
receivedAt      from review 1
```

- **The offset** makes the repeated hour in October clear, and needs no second
  field. The CSV has no offset, so the importer works it out from the zone. In
  the repeated hour it uses the duration in the file to choose.
- **Parts come from Apple Health,** if AutoSleep's intervals are in the export
  under its name. From the CSV and the inbox, parts stay empty.
- **The id stays** `<date>-<source>`. A nap is a part, not a night of its own.
- **What is a nap is calculated, never stored.** The longest part leads, and near
  parts join it. How near is a convention; 90 minutes is a lead. So the rule can
  change later without a new import.
- **Part of the night before midnight:** a part belongs to the same record as the
  next one if they join. Otherwise it belongs to the day it ends.

**What each number may use:**

| Number | Night with one part | Several parts, times known | Several parts, times not known |
| --- | --- | --- | --- |
| Time asleep | Yes | Yes, with "of it nap 0:40" | Yes, "may include naps" |
| Bedtime and wake in the chart | Yes | Main sleep | Shown, marked |
| Body clock, chronotype | Yes | **No**, until a study supports it | No |
| Regularity | Yes | Main sleep, or the parts for an index by the minute | No |

**Averages of clock times** use the circle, not the plain mean.

## How it compares with our app

- **Better in our plan:** quality and source per night, the zone per night, a
  sender that can only add, unknown stays unknown, no score.
- **Better in theirs:** they have met real data. Every row in the table of
  mistakes came from use, not from thinking.
- **We need less.** No raw store, no stages, no server database, no anchors. One
  record per night and daily sums are enough.

## Ideas

*Study* means: needs a primary study or the label "convention" before use
(step 7). Pure data and interface ideas do not.

| # | Idea | Verdict | Reason | Milestone | Study | Source |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Moment first, then the zone of that day | Our own, from this review | Apple's offset is the one of the export day | M3h, import | No | [Goldin][w-gold] |
| 2 | Parts of a night in one record | **Adapt** | Split nights and naps in one step | M3g commit 13 | No | [Train Libre][t-main] |
| 3 | Clock times stored with their offset | Our own, from this review | The hour that happens twice | M3g commit 13 | No | — |
| 4 | One source first, then calculate | **Adopt** | The cause of most of FreeReps's mistakes | M3g, M3h | No | [builder][f-build] |
| 5 | FreeReps's mistakes as our test list | **Adopt** | Real cases for free | M3g commit 14, M3h | No | [incidents][f-inc] |
| 6 | Read the export in a worker, with progress and cancel | **Adopt** | The page stays usable | M3h | No | [worker][o-worker] |
| 7 | Own small reader, no library | Our own, measured | Rule 10 does not come up; also survives Apple's errors | M3h | No | — |
| 8 | Largest XML file instead of a fixed name | Our own, from this review | Names depend on the language | M3h | No | [zip][o-zip] |
| 9 | Clean source names | **Adopt** | The special space | M3h | No | [parser][o-parser] |
| 10 | Longest part leads, near parts join | **Adapt** | Better than a fixed hour. The limit is a guess | M3h | Convention | [rule][t-main] |
| 11 | 6-hour rule between nights | **Skip** | A nap moves the wake time | — | — | [gap][f-build] |
| 12 | Cut at 06:00 | **Skip** | Breaks normal nights | — | — | [rule][o-night] |
| 13 | Steps per hour from the higher source | **Adapt** | Fewer mistakes than per day. Check against the Health app | M3h, `h-10` | Convention | [steps][t-steps] |
| 14 | Older message never replaces a newer one | Our own, from this review | Late phone, two devices | M3g commit 14 | No | — |
| 15 | Do not store the running day | **Adapt** | FreeReps kept half-finished values for weeks | M3h, later inbox kinds | No | [incidents][f-inc] |
| 16 | Triggers "alarm stopped" and "app closed" | **Adopt** | Work with an unlocked phone | Spike, now | No | [guide][f-app] |
| 17 | New CSV import repairs missed mornings | Our own, from this review | Same id, nothing to build | M3h | No | — |
| 18 | Alarm on silence | **Adapt** | A sender that stopped sends no error | M3p | Convention for the hours | [watcher][f-alert] |
| 19 | Average clock times on a circle | **Adopt** | Plain means fail at midnight | M3h, `h-6` | No | [summary][f-sum] |
| 20 | Spread of mid-sleep as regularity | Wait | Our evidence track planned the published index | M5 | **Yes** | [pipeline][t-pipe] |
| 21 | FreeReps app as the sender | Reserve | Only if the spike fails | — | No | [guide][f-app] |
| 22 | Mix stages of several apps | **Skip** | Invents a night nobody measured | — | — | [repair][t-repair] |
| 23 | Sleep score, limits, colours | **Skip** | Rule 6 | — | — | [document][t-doc] |
| 24 | Show "in bed" as sleep if nothing else is there | **Skip** | Rule 3 | — | — | [averages][o-agg] |

**Order I propose:** 16 now, because the spike is open. 2, 3 and 14 before M3g
commits 13 and 14. The rest goes into the plan of M3h.

## Not checked

- **Kuba's own Apple export.** Not here, and it must not come into the repo. Open
  until M3h: does it hold AutoSleep's intervals for the split nights, does it
  carry the zone note, and is the offset really the same everywhere? A small
  counting script in M3h can answer it on his notebook and print only counts.
- **Whether the offset behaviour is the same in today's iOS.** The detailed
  source is from 2020.
- **Safari and Firefox.** The test ran only in Chromium. The unzip function is
  listed for both since 2023 ([web.dev][w-zip]).
- **User complaints in the issues.** This session may open only our own
  repository on GitHub. FreeReps's release notes name some issues; those stand in
  for them.
- **How the three look in use.** Nothing was run.
- **What Shortcuts asks for in iOS 27,** and whether *Find Health Samples* merges
  iPhone and watch steps.

<!-- Links: fixed commits -->

[o-lic]: https://github.com/jonnonz1/openhealth/blob/2feafd2b8c7fe56c0681f6810fffb982a05249a4/LICENSE
[o-zip]: https://github.com/jonnonz1/openhealth/blob/2feafd2b8c7fe56c0681f6810fffb982a05249a4/packages/core/src/zip.ts
[o-parser]: https://github.com/jonnonz1/openhealth/blob/2feafd2b8c7fe56c0681f6810fffb982a05249a4/packages/core/src/parser.ts
[o-night]: https://github.com/jonnonz1/openhealth/blob/2feafd2b8c7fe56c0681f6810fffb982a05249a4/packages/core/src/parser.ts#L67
[o-date]: https://github.com/jonnonz1/openhealth/blob/2feafd2b8c7fe56c0681f6810fffb982a05249a4/packages/core/src/parser.ts#L87
[o-pick]: https://github.com/jonnonz1/openhealth/blob/2feafd2b8c7fe56c0681f6810fffb982a05249a4/packages/core/src/parser.ts#L201
[o-agg]: https://github.com/jonnonz1/openhealth/blob/2feafd2b8c7fe56c0681f6810fffb982a05249a4/packages/core/src/aggregator.ts
[o-types]: https://github.com/jonnonz1/openhealth/blob/2feafd2b8c7fe56c0681f6810fffb982a05249a4/packages/core/src/types.ts
[o-const]: https://github.com/jonnonz1/openhealth/blob/2feafd2b8c7fe56c0681f6810fffb982a05249a4/packages/core/src/constants.ts
[o-worker]: https://github.com/jonnonz1/openhealth/blob/2feafd2b8c7fe56c0681f6810fffb982a05249a4/packages/web/src/worker/process.worker.ts
[o-fix]: https://github.com/jonnonz1/openhealth/blob/2feafd2b8c7fe56c0681f6810fffb982a05249a4/fixtures/tiny.xml
[f-lic]: https://github.com/meltforce/freereps/blob/1216eecc01f08e130194356a25cb977c4d970197/LICENSE
[f-build]: https://github.com/meltforce/freereps/blob/1216eecc01f08e130194356a25cb977c4d970197/server/internal/storage/sleep_sessions_build.go
[f-sleep]: https://github.com/meltforce/freereps/blob/1216eecc01f08e130194356a25cb977c4d970197/server/internal/storage/sleep.go
[f-sum]: https://github.com/meltforce/freereps/blob/1216eecc01f08e130194356a25cb977c4d970197/server/internal/storage/sleep_summary.go
[f-wo]: https://github.com/meltforce/freereps/blob/1216eecc01f08e130194356a25cb977c4d970197/server/internal/storage/workouts.go#L311
[f-prio]: https://github.com/meltforce/freereps/blob/1216eecc01f08e130194356a25cb977c4d970197/server/internal/storage/source_priority.go
[f-alert]: https://github.com/meltforce/freereps/blob/1216eecc01f08e130194356a25cb977c4d970197/server/internal/alerts/watcher.go
[f-inc]: https://github.com/meltforce/freereps/blob/1216eecc01f08e130194356a25cb977c4d970197/archive/INCIDENTS.md
[f-dec-read]: https://github.com/meltforce/freereps/blob/1216eecc01f08e130194356a25cb977c4d970197/archive/DECISIONS.md#L1678
[f-dec-anchor]: https://github.com/meltforce/freereps/blob/1216eecc01f08e130194356a25cb977c4d970197/archive/DECISIONS.md#L613
[f-rel]: https://github.com/meltforce/freereps/tree/1216eecc01f08e130194356a25cb977c4d970197/.github/release-notes
[f-intent]: https://github.com/meltforce/freereps/blob/1216eecc01f08e130194356a25cb977c4d970197/app/Sources/FreeReps/Intents/SyncHealthDataIntent.swift
[f-app]: https://github.com/meltforce/freereps/blob/1216eecc01f08e130194356a25cb977c4d970197/app/README.md
[f-store]: https://apps.apple.com/us/app/freereps/id6760661354
[f-mig1]: https://github.com/meltforce/freereps/blob/1216eecc01f08e130194356a25cb977c4d970197/server/migrations/000001_init.up.sql
[f-mig46]: https://github.com/meltforce/freereps/blob/1216eecc01f08e130194356a25cb977c4d970197/server/migrations/000046_sleep_sessions_derived.up.sql
[t-lic]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/LICENSE
[t-main]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/sleep/domain/main_sleep_sessions.dart
[t-repair]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/sleep/data/processing/timeline_repair.dart
[t-pipe]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/sleep/data/processing/sleep_pipeline_service.dart
[t-sync]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/sleep/platform/sleep_sync_service.dart
[t-sri]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/sleep/domain/metrics/sleep_regularity_index.dart
[t-reg]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/sleep/domain/metrics/regularity_calculator.dart
[t-doc]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/documentation/features/sleep_scoring_engine.md
[t-steps]: https://github.com/rfivesix/train-libre/blob/876cb77be9034ff983fa52c8b22f3b734093f74a/lib/features/steps/data/sources/steps_local_data_source.dart
[w-gold]: https://www.r-bloggers.com/2020/02/apple-health-export-part-i/
[w-zeno]: https://blog.zenobase.com/post/100624681047
[w-tz]: https://developer.apple.com/documentation/healthkit/hkmetadatakeytimezone
[w-dup]: https://developer.apple.com/forums/thread/714063
[w-dtd]: https://discussions.apple.com/thread/254441038
[w-zip]: https://web.dev/blog/compressionstreams
