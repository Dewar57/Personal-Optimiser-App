# Review 10: sync (wger with PowerSync, FoodYou 4, LiftLog, LiftTrace)

Date: 2026-12-25. Plan: `docs/plans/2026-12-23-repo-search.md`, *Missed repository
reviews*, part 4 (question G1). For D28 and every storage step after it. Research only: no app
code, no new dependency, no evidence level changed (D26). Other parts of wger are in
[`strength.md`](strength.md), [`food-logging.md`](food-logging.md) and
[`body-and-logging.md`](body-and-logging.md), of FoodYou in [`food-data.md`](food-data.md), of
LiftTrace in [`strength-2.md`](strength-2.md); they are not repeated here.

| Project | Commit read | Licence | What we may take |
| --- | --- | --- | --- |
| [wger](https://github.com/wger-project/wger), server | `d4ce46b`, 2026-12-22 | [AGPL-3.0][w-lic] | Ideas only |
| [wger phone app](https://github.com/wger-project/flutter) | `0c0ff53`, 2026-12-07 | [AGPL-3.0][wa-lic] | Ideas only |
| [wger web](https://github.com/wger-project/react) | `814c590`, 2026-12-22 | [AGPL-3.0][wr-lic] | Ideas only |
| wger [Docker](https://github.com/wger-project/docker) and [docs](https://github.com/wger-project/docs) | `91824a6`, 2026-11-27; `29d8b3d`, 2026-11-26 | AGPL-3.0 ([1][wd-lic], [2][wo-lic]) | Ideas only |
| [LiftLog](https://github.com/LiamMorrow/LiftLog) | `2689afe`, 2026-12-01 | [AGPL-3.0][l-lic] | Ideas only |
| [FoodYou](https://github.com/maksimowiczm/FoodYou) 4 (alpha) and 3 | `eda7f1e`, 2026-11-01; `00637df`, 2026-06-27 | GPL-3.0 ([4][y-lic], [3][y3-lic]) | Ideas only |
| [LiftTrace](https://github.com/TraceApps/lifttrace) | `641cfa0`, 2026-10-16 | [AGPL-3.0][t-lic] | Ideas only |

**How sure this is.** The projects are read in the code at those commits unless it says *(docs)*. None of
their code was run. Their constants are their own choices: leads, not evidence. **Our own sync was not only
read but tested:** a throwaway test file (not kept) ran two or three simulated devices against the fake server of
our own tests. A row marked *tested* was seen to happen there. LiftTrace was the optional one; it is in, because
it is the only project here that merges edits of two devices the way we do.

## First: can our sync lose or silently change data today?

**Yes, in a few situations. The core is sound:** two offline edits of the same record end in the conflict list,
deletions stay deleted, and an older app never damages a field it does not know. The gaps are around the core.

| # | What happens | Lost? | How likely | Checked |
| --- | --- | --- | --- | --- |
| 1 | **An open form overwrites a synced change.** A routine is open for editing on the notebook. The iPhone changes it, the notebook syncs (it does so when the app comes back into view). *Save* then writes the old form over the new version, and **no conflict is recorded anywhere** | **Yes, silently** | Realistic: a tab left open is enough | *Tested* for routines, workouts and settings. By reading also for exercises and food entries. **Foods and recipes are safe**, they check |
| 1a | The same, worse, for a finished workout. The form is filled **when the page is opened, not when *Edit* is tapped**. *Edit* and *Save* without any change put the old sets back, and an exercise added on the other device disappears | **Yes, silently** | Less often | *Tested* |
| 1b | The same with a deletion: a routine deleted elsewhere while it is open here comes back on *Save*, without a word | No, but wrong | Rare | *Tested* |
| 2 | **Text typed in the Log form disappears** when a sync brings a change of the same day. The form starts again from the stored day | Only what was typed | Rare; the day has few fields | *Tested* |
| 3 | **"Synced" although records are missing.** An older app skips what it cannot read and says so once. After the next sync the message is gone and the mark says *synced* | No, hidden until the update | **At every storage step** | *Tested* |
| 4 | **The server's clock is behind.** The Pi Zero has no clock battery and our service does not wait for the time. What is stored in those minutes gets an old time, and the other devices never ask for it. All show *synced* | **Missing on the other devices** until that record is edited again | Rare: a power cut, then a sync at once | *Tested* with a clock one hour behind |
| 5 | **The server was restored and nobody pressed "Send everything again".** All devices say *synced*, the server lacks records, and so does a new device | Missing on the server | Rare; the button exists, but nothing asks for it | *Tested* |
| 6 | **An older app edits a record whose newer version it had to skip.** Its older copy wins. The newer version goes to the conflict list of the updated device, but a third device never hears of it | Kept on one device only | Only with an app that is not updated | *Tested* |
| 7 | An edit waiting here whose newer server version cannot be read stays "1 pending" without a reason | No | Very rare | *Tested* |

**D28 says losers are "never dropped silently". Gap 1 breaks that promise.** It is also the cheapest to repair,
because foods already do it right ([`foodRepo.ts`](../../../src/storage/repos/foodRepo.ts), `basedOn`).

### Must something change before the next storage steps?

| Step | Does the design hold? | What has to come first |
| --- | --- | --- |
| **M3g part 1** (schema 12 and 13) | **Yes.** Only new tables and foods with fixed ids; no stored record changes. The plan already names the two places that must learn `drink-…` | Gap 3, or an iPad that is not updated says *synced* while goals, measurements and supplements are missing. And the new forms get the check of gap 1 from the start |
| **`d-5` with `d-6`** | **The fields yes, the filling of old entries no.** Filled inside the storage migration, every device fills for itself and sends nothing. The server and a new device keep the unfilled copy, with the same time stamp, so nobody notices. "Send everything again" does not help either: the server refuses the same stamp (*tested*) | Fill **after a sync**, the way recipes are recomputed today (idea 5). Do not fill in the migration |
| **M3e part 1** | **No, not as it is.** Set lines and the split of the forearms change the **shape** of routines, workouts and exercises. A record in the old shape that arrives later is refused, called "made by a newer app version?", and not asked for again (*tested*) | Bring an old record up to date **before** checking it (idea 6). Without that, a new phone would get **none** of the old records that were not edited since |

**Where do old-shape records come from after the update?** From a device that was not updated yet, and from the server
itself: our migrations change only the local database, so the server keeps every unedited record in its old shape.

### What happens on a device that still runs the older app?

| | Today | After ideas 2, 5 and 6 |
| --- | --- | --- |
| New tables and new fields | Skipped, never half-read. Kept on the server | The same |
| What it shows | Its older copy, or nothing. **"Synced"** | Its older copy, and a clear line "3 records need a newer app. Reload" until it is updated |
| Food entries after `d-5` / `d-6` | Every new entry has new fields, so **a whole day's food is missing** on that device | The same, but it says so |
| Its own new records | Accepted everywhere | The same, also when the shape has changed |
| It edits a record that it had skipped | Its copy wins, the richer one goes to one conflict list | The same. Filled values come back by themselves; other new fields need *Keep this one* |
| After its update | Pulls everything again and is complete | The same |

The app updates itself when it is opened online, so this phase is short. The plan of M3g already says it well: a
backup, then open the app once on every device (iPhone, iPad, notebook). It applies to every step below too.

## Summary

1. **Our design is right for one person with three devices.** Nothing here is a reason to change D28. LiftTrace moved
   from "the last one wins" to merging each set. Its sync files now have about 6 600 lines, ours about 1 800, and most
   sync entries in its changelog are repairs.
2. **No other project shows the user the losing version.** wger and LiftTrace let one side win silently. Our
   conflict list is better than what they have.
3. **wger is the best teacher for old and new versions living side by side:** a lowest allowed app version, and the
   rule that a migration must touch each row or the devices never learn of it.
4. **LiftLog is the best teacher for changing the shape of records:** a chain of small steps that is never edited, and
   a real old backup as a test.
5. **FoodYou 4 has no sync.** It stores events instead of records. For us that would only be more work.

### The three ideas that would help most

| # | Idea | Why it helps |
| --- | --- | --- |
| 1 | **Every form checks whether the record changed while it was open** (now, before M3g commit 6) | Closes the only way to lose stored data silently. Foods already notice it |
| 6 | **Old records are brought up to date before they are checked**, one chain of steps for the database, a backup and sync (before M3e part 1) | Without it, M3e part 1 would cut a new phone off from old workouts |
| 3 | **A weekly comparison with the server**: only ids and time stamps, then repair | One small check covers gaps 4 and 5 and any cause we have not thought of |

### Where our current plan is wrong or too complicated

| Where | Problem | Proposed change |
| --- | --- | --- |
| D28, "never dropped silently" | Not true while a form is open | Idea 1 |
| M3s plan, "skipped and reported" | Reported once, then *synced* | Idea 2 |
| Roadmap `d-5` / `d-6`, "old entries are filled" | It does not say where. In the migration would be the natural choice, and the wrong one | Say: after a sync, not in the migration (idea 5) |
| M3e, "one storage step" | Right, but not enough: sync must read the old shape too | Idea 6 as the first commit of M3e part 1 |
| `server/deploy/pocketbase.service` | Waits for the network, not for the time | Idea 4 |
| **Too complicated?** | **No.** Sync is small and does what it should | — |

### Decided by Kuba, 2026-12-25

| Decision | Goes into |
| --- | --- |
| A form asks at *Save* when the record changed meanwhile: save mine (the other version goes to the conflict list) or take the other one (idea 1) | `y-1`, before M3g commit 6 |
| "Needs a newer app" stays visible, with *Reload*, and the mark does not say *synced* (idea 2) | `y-2`, with `y-1` |
| The server waits for the right time (idea 4) | `y-3`, with `y-1` |
| Weekly comparison with the server, repairing both ways (idea 3) | `y-4`, after M3g part 1 |
| Open conflicts go into the JSON backup, version 5 (idea 8) | `y-5`, M3g commit 6 |
| Old food entries are filled after a sync, not in the migration (idea 5) | `y-6`, with `d-5` and `d-6` |
| Old records are brought up to date before they are checked, with the test on three ways (ideas 6 and 7) | `y-7`, first commit of M3e part 1 |
| Confirmed as skipped: ideas 11 to 15 and 17 | — |

**Not asked:** ideas 9 and 10, details of something already chosen (`x-2`, `y-7`); idea 16, decided in the M3s plan
(Q2) and only confirmed here; idea 18, which breaks D28.

## What I read and what I did not

The list was written before reading. The last column says where the reading ended differently.

| Project | Section | Planned | Result |
| --- | --- | --- | --- |
| wger server | PowerSync upload API, storage, publication, token (`core`, `utils`) | Code | Read |
| | Upload handlers of `manager`, `nutrition`, `measurements`, `gallery` | Code | Read |
| | Migrations made for sync: UUID keys, publication, backfill | Code | Read |
| | Tests of the above | Names, and the ones on conflicts | Names. **No test with two devices on one row found** |
| | `exercises`, `gym`, `mailer`, `weight`, `trophies`, `software`, web pages | No: no part in sync | Not read |
| wger phone app | Connector, schema, API client, watchdog, diagnostics (`lib/powersync`) | Code | Read |
| | Tables, converters; how logs and routines are written and deleted | Code | Read |
| | Session, version check, "unreachable" screen (`core`) | Code | Read; sign-in only where it wipes data |
| | Feature screens, health import, translations, themes | No; health import: `body-and-logging.md` | Not read |
| wger web (`react`) | Does it use PowerSync? | Search only | No use found: it talks to the server directly |
| wger Docker and docs | Sync rules, PowerSync settings, updates, backup, release | Config and docs | Read |
| FoodYou 4 | Is there sync at all? | Search of the whole code | **Not found.** "Synchronizer" there means that the diary follows an edited food |
| | Event store, base classes, deciders, projections | Code | Read for foods and diary; meal plan, account and recipes only by name |
| | Database, schema files, move from version 3 | Code | Read. Schema files: none are exported yet |
| | Deletion and the diary's copies | Rules only | Read; settled in `food-data.md` |
| | Screens, search, Swiss database, themes, language | No: no part in sync | Not read |
| FoodYou 3 | Room migrations, import and export | Code | The list and the four steps from 2025 on; **older steps and the CSV import only by name** |
| LiftLog app | Database, SQL, data and JS migrations | Code | Read |
| | Versioned models and their steps | Code | Builder, sessions, plans; the rest by name |
| | Backup, restore, remote backup | Code | Read |
| | Feed: outbox, inbox, repair | Delivery rules only | Read (partly *docs*) |
| | Workout screens, planner, health export, notifications | No: no part in sync | Not read |
| LiftLog server | Backup and inbox, limits, cleanup, migrations | Code | Read |
| | AI planner, purchases, links | No | Not read |
| LiftTrace | Offline edits, sync, pull, merge on phone and server, tombstones | Code | Merge and server: read. `sync.js` (2 801 lines): pull, workouts, queue, edit times; **moving rows to new ids only skimmed**. `offline-api.js`, `local-account.js`: only searched. `fold.js` is text search, not sync |
| | Database migrations; changelog on sync | Code, docs | Read |
| | Everything in `strength-2.md`; coaching, music, AI, federation | No | Not read |

## wger: PowerSync between a Django server and the phones

PowerSync is a separate service. It copies rows from the server's database to a SQLite file on the phone, and sends the
phone's changes to the server's own API.

**What it does well, and why**

- **Clear classes of errors.** Refused for good: the server answers 200 with an error text and the phone drops the
  change and tells the user. Temporary: 5xx, 408, 429, 401 and 403 are tried again ([server][w-view],
  [phone][wa-conn]). So one bad change cannot block all others.
- **Everything can be sent twice.** Creating something that exists, or changing something that is gone, counts as done
  ([`powersync.py`][w-ps]).
- **Old and new versions are planned for.** The server names the lowest app version it accepts, and the app the lowest
  server ([server][w-minapp], [app][wa-minsrv]). If the answer cannot be read, the user is let in ([rule][wa-gate]).
- **A migration must touch each row.** New columns otherwise stay empty on the phones "for good". The rule is written down
  for people and for coding agents ([release guide][wo-rel], [`AGENTS.md`][wa-agents], [example][w-touch]).
- **It says why it is stuck,** for example "connected, but no data" ([watchdog][wa-dog]).

**What it does badly, or against our rules**

- **The last change to arrive wins, column by column, without looking at the time** ([update][w-upd]). A phone that
  was offline for a week overwrites newer values. Nobody is told.
- **A change to a deleted row disappears.** It is only written to the server's log ([code][w-ack]). There are no deletion
  marks.
- **Deleting a routine once deleted the workouts done with it.** Repaired since, but the changelog says that history
  already lost cannot come back ([migration][w-hist], [changelog][w-hislog]). *Our workouts store everything they need.*
- **Heavy to run:** its own service, its own rules file, a limit of 1 000 "buckets" per user that
  wger had to raise to 10 000 ([config][wd-lim]). The docs warn that after a skipped
  step nothing warns you while the app misses data ([docs][wo-upd]). That is our gap 3 in other words.

| Rule | Value | Where |
| --- | --- | --- |
| Conflict | Per column, last to arrive | [`powersync.py`][w-upd] |
| Deletion | Row really deleted; a later change is ignored | [`powersync.py`][w-ps] |
| Not allowed from the phone | Create a routine, delete a profile, and similar | [handlers][w-hand] |
| Waiting time per request | 30 s | [connector][wa-conn30] |
| "Stuck" after | 2 min without a complete state | [watchdog][wa-dog] |
| Lowest versions | App 2.1.0, server 2.7 | [1][w-minapp], [2][wa-minsrv] |
| Old rows supported in the app after a migration | 3 months | [`AGENTS.md`][wa-agents] |
| New ids | Number to UUID, in three migrations | [first of them][w-uuid] |
| After restoring the server | Drop the replication slot, or sync breaks | [docs][wo-bak] |
| Signing out | Keeps the data by default. With the setting off it wipes, unsent changes too; no question found | [code][wa-out] |

## LiftLog: no sync, but the best way to change stored records

**There is no sync between two devices of one person** (searched, not found). There is a copy of the whole database sent to
a server, and an encrypted feed between friends.

**What it does well, and why**

- **Each record knows its version, and a chain of small steps brings it up to date when it is read**
  ([builder][l-mig]). Steps are only added, never edited, and a step has its own description of the shape, so
  a later change cannot alter an old step ([rules][l-migdoc]). The program does not compile if the chain does not end
  in today's shape.
- **"Newer than me" is a different error from "broken"** ([code][l-uns]). The user reads "update the app" only
  when that is true ([use][l-plan]).
- **The same steps serve the database and a backup.** Restoring opens the old file and runs the same steps on it
  ([restore][l-rest]).
- **A real old backup is a test.** It is read in two ways, updated in place and restored, and both must give the
  same workouts, records and history ([test][l-reg]).
- **A sent message is stored in the same step as the change it belongs to,** as our outbox is ([outbox][l-out]).

**What it does badly, or against our rules**

- **Restoring only adds and overwrites, it never deletes,** and says nothing about newer records that the backup replaces
  ([code][l-ups]).
- **Messages are given up:** after 30 days, when the server refuses them, and when they cannot be read
  ([outbox][l-out], *docs*: [feed][l-feed]). For a feed that is fine, for own data not.
- **The remote backup is only half a feature:** each copy is kept, no clean-up and no way to fetch it back found
  ([server][l-bak], [storage][l-sink]).

| Rule | Value | Where |
| --- | --- | --- |
| Versions so far | Workouts 7 | [steps][l-ses] |
| Remote backup | At start, only if the file's checksum changed | [code][l-rem] |
| Sending again | After 15 s, doubling to 1 h; given up after 30 days | [outbox][l-out] |
| Repeated messages | Ids remembered for 60 days *(docs)* | [feed][l-feed] |
| Order of a change | Update the type, then add a step | *(docs)* [rules][l-migdoc] |

## FoodYou: events in version 4, 32 schema versions before it

**There is no sync in version 4** (searched, not found). It stores what happened ("entry created", "amount changed") and
calculates today's state from it. That could be a base for sync one day; today it is not used for it.

**What it does well, and why**

- **Nothing is overwritten.** Each food or diary entry is a stream of events, and a deletion is one more event
  ([table][y-ent], [diary events][y-dev]).
- **What to do is separate from what happened,** in functions without side effects ([decider][y-dec]). Our engines
  follow the same idea.
- **Its import from version 3 reads a copy of the file, read-only, and only the exact schema it knows**
  ([check][y-imp]).

**What it does badly, or against our rules**

- **Events have no version.** They are stored under the name of the class in the code ([mapper][y-map]). Renaming a
  class would make old events unreadable, unless someone thinks of it. No step for that was found.
- **The order comes from the clock of the phone** ([query][y-dao]). A clock set back gives a wrong order.
- **Two databases can drift apart:** events in one, the lists for the screens in the other ([module][y-mod]). No
  function to rebuild the lists was found.
- **Importing twice doubles everything,** because each run gives new ids ([code][y-impid]). It is offered only at the first
  start.
- **Version 3** once deleted a kind of record too late, and the app crashed until a second migration
  ([repair][y3-fix]). A migration test with that record would have found it.

| Rule | Value | Where |
| --- | --- | --- |
| Conflict | Not found (one device) | — |
| Deletion | An event; the user chooses whether diary entries go too | [`food-data.md`](food-data.md) |
| Schema | Version 3: 32. Version 4: 1 for both databases | [3][y3-db], [4][y-edb] |

## LiftTrace: merging one workout from phone, watch and web

**What it does well, and why**

- **Each exercise and each set has its own id,** and the server merges them one by one. A set missing in what a device
  sends is kept. Only a set named as deleted goes ([merge][t-merge]). The reason is written there: an old copy
  once wiped a whole workout.
- **An edit says when it was made and which fields it changed** ([rule][t-newer]). Without that, "I saved a
  note" also meant "and I say again that set 3 is not done", and undid what the watch had ticked.
- **A deletion loses against a newer edit** ([code][t-del]). The device is told, and gets the row back.
- **Each sync also brings the full list of ids that the device may keep** ([`keep`][t-keep]). What is not on the list goes.
  This repairs old mistakes, whatever their cause. Only programs have it.
- **A screen is not refreshed over unsaved work,** and never with something older ([code][t-stale]).
- **After a failed storage change it asks for everything again** ([code][t-fail]).

**What it does badly, or against our rules**

- **The loser is gone.** No list, no message.
- **The time of an offline edit comes from the phone's clock,** corrected at the last sync ([code][t-clock]). If the clock
  is changed in between, the wrong edit can win. Our clock also follows the time stamps of the other devices.
- **If the database cannot be opened, it is deleted and made anew** ([code][t-wipe]), with everything
  not yet sent. For someone without a server that is all there is. *Our app never does this (searched).*
- **Very much code for it.** Ids given by the server mean that rows made offline must be renumbered later. We avoid that,
  because our ids are made on the device.
- **Many repairs:** days doubled, deleted workouts back, sets jumping back, a program that never reached a phone
  *(docs: [changelog][t-log], 1.2.0 to 1.4.0)*.

| Rule | Value | Where |
| --- | --- | --- |
| Conflict | Workout fields: newer edit of each field. Sets: the changed ones, else the later time | [1][t-newer], [2][t-merge] |
| Fields that go together | Program, day and week | [route][t-put] |
| Edit from the future | Accepted up to 5 s ahead, then counted as now | [code][t-newer] |
| Marks of deleted rows | Kept 365 days. Marks of sets: no limit found | [`db.js`][t-prune] |
| "Already created" keys | 30 days | [code][t-keys] |
| Refused change | Dropped, named to the user, everything pulled again | [`sync.js`][t-ref] |
| Storage change | A copy of the file first, on the phone | [code][t-bakfile] |

## Compared with our app today

Checked in `src/storage/sync/`, `src/storage/`, the forms in `src/components/`, and `server/`.

| Question | Ours | wger | LiftLog | LiftTrace |
| --- | --- | --- | --- | --- |
| What wins | The later edit of the whole record, by a clock that follows the other devices | Last to arrive, per column | — | Newer edit, per field and set |
| The loser | **Conflict list, can be brought back** | Gone | — | Gone |
| Edit meets deletion | Later one wins, the other goes to the list; what is in use is archived | Edit ignored | — | Newer edit wins |
| Deletion marks | Kept forever | None | None | 365 days |
| Lost on the way | Sent again, same ids, no doubles | The same | The same, 30 days | The same |
| Refused by the server | Stays queued, with the reason | Dropped, with a message | Dropped | Dropped, with a message |
| Open form and sync | **Only foods are protected** | Forms hold their own draft too | — | Protected |
| Older app | Skips the record, pulls again after the update; **says so once** | Blocked below a lowest version | "Needs newer app" | Old requests still understood |
| Old record after a change of shape | **Refused**; one exception, starter foods | Rows touched by the server | Chain of steps | Tolerant reading |
| Finds missing records | **No** | PowerSync's task; not checked | — | Programs only |
| Two devices tested | Yes, in every order | Not found | — | Merge function only |

## Not checked

- **The real devices:** nothing was tried on the iPhone, the Pi or in two browser tabs. The tests used our fake server.
  Whether the Pi really starts the server before its clock is right depends on Raspberry Pi OS.
- **What the app does to an open form when it updates itself** (`registerType: 'autoUpdate'`), and what happens if
  two tabs run different versions. Worth a look in the same small fix.
- **PowerSync itself:** its service and its library are not in wger's repositories. What it guarantees is from
  wger's comments and docs.
- **wger:** the deployed settings of the official server; gallery uploads; what a user sees after a refused change beyond the
  dialog.
- **LiftLog:** the steps of the feed models; how restore treats a plan edited since.
- **FoodYou:** the CSV import of version 3 and its migrations 1 to 22; the event streams of recipes, meal plans and accounts.
- **LiftTrace:** `offline-api.js`, `local-account.js`, renumbering of rows, the watch app, and the tests beyond their names.
- **Our side, by reading only:** the exercise form and the food entry form (same pattern as the tested ones), and the
  Dexie behaviour when an older app opens a newer database.

## Ideas

"Study" is always no: nothing here is physiology. S and M are the size of the change.

| # | Idea | Verdict | Reason | When | Study | Source |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Every form checks for a change made meanwhile.** Routines, workouts, exercises, settings, food entries. The workout form is filled when *Edit* is tapped. Text typed in the Log form stays | **Adopt** (ours, from foods) | Gaps 1, 1a, 1b, 2: the only silent loss of stored data | Small fix before M3g commit 6 (M) | No | Our `foodRepo.ts`; [LiftTrace][t-stale] |
| 2 | **"Needs a newer app" stays visible** while records are skipped: how many, and *Reload*. Never *synced* in that state. A change waiting for that reason says so (gap 7) | **Adapt** | Gap 3. A block below a lowest version, as in wger, is not needed: the app updates itself | Same fix (S) | No | [wger][wa-gate], [LiftLog][l-uns] |
| 3 | **Weekly comparison:** fetch only id and time stamp of all records, and repair both ways. After a restore the server is filled again without the button | **Adapt** | Gaps 4 and 5, and unknown causes | After M3g part 1 (M) | No | [LiftTrace][t-keep] |
| 4 | **The server waits for the right time** after a start | **Adopt** (ours) | Gap 4, at its root. Kuba installs the new service file once | With 1 and 2 (S) | No | `server/deploy/` |
| 5 | **Fill old food entries after a sync, not in the migration,** like recipes. A fill never counts as an edit and never makes a conflict | **Adapt** | Otherwise devices and server differ without notice. It also repairs entries that an older app saved without the new fields | `d-5` with `d-6` (M) | No | [wger][wo-rel]; our `recipes.ts` |
| 6 | **Bring an old record up to date before checking it.** One chain of steps for the database, a backup and sync; `schemaVersion` goes up when a shape changes, so "newer app" and "broken" are told apart | **Adapt** | Without it the forearm split and the set lines lock out old records | First commit of M3e part 1 (M) | No | [LiftLog][l-mig] |
| 7 | **One made-up old database as a test:** updated in place, restored from a backup, and received by sync must give the same records | **Adapt** | Would have found what ideas 5 and 6 repair | With 6, then each storage step (S) | No | [LiftLog][l-reg] |
| 8 | **Open conflicts go into the JSON backup** | **Adopt** (ours) | The losing version exists on one device only. If that one is wiped, it is gone | With backup 5, M3g commit 6 (S) | No | — |
| 9 | "Delete all data" says how many changes are not sent yet | **Adapt**, detail | Cheap once the question is built | `x-2` | No | [LiftTrace][t-log] |
| 10 | Never edit a finished migration step; describe the old shape in the step | **Adopt**, habit | We mostly do; it belongs in the M3e plan | With 6 | No | [LiftLog][l-migdoc] |
| 11 | Continue a running workout on another device | **Skip** | *My judgement:* you train with the phone. It needs merging set by set | — | — | [LiftTrace][t-merge] |
| 12 | Restore that only adds what is missing | **Skip** | *My judgement:* today's restore makes everything as in the backup, which is clear. A single deleted workout comes back with `e-30` | — | — | [LiftLog][l-rest] |
| 13 | Report with sync details to copy | **Skip** | *My judgement:* helps with bugs of strangers; you have me and the server | — | — | wger |
| 14 | Upload the whole database as a backup from the phone | **Skip** | The Pi already makes nightly copies in two places | — | — | [LiftLog][l-rem] |
| 15 | The server refuses an app that is too old | **Skip** | *My judgement:* it would also stop the records an old app writes correctly. Idea 2 is enough | — | — | [wger][w-minapp] |
| 16 | Merge field by field or set by set | **Skip** | Decided (M3s plan Q2; roadmap: "revisit if conflicts show up in daily use"). LiftTrace shows the price | — | — | [LiftTrace][t-newer] |
| 17 | PowerSync; storing events | **Skip** | A second service on a 512 MB Pi, or a rewrite of the storage, for problems we do not have | — | — | wger, FoodYou |
| 18 | Give up or drop unsent changes, delete old deletion marks, make a broken database anew | **Skip** | Loses data; against D28 | — | — | LiftLog, LiftTrace |

[w-lic]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/LICENSE.txt
[wa-lic]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/LICENSE
[wr-lic]: https://github.com/wger-project/react/blob/814c590380595b4f16a3658a9b780532342c1b9d/LICENSE
[wd-lic]: https://github.com/wger-project/docker/blob/91824a672fe721a88116c0ab96b230304b93dc57/LICENSE
[wo-lic]: https://github.com/wger-project/docs/blob/29d8b3da9bba69ff3cf16c86b7283fed7841ea2d/LICENSE
[l-lic]: https://github.com/LiamMorrow/LiftLog/blob/2689afed2de9b73d72cf5994431a64bd94d8c4b6/LICENSE
[y-lic]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/LICENSE
[y3-lic]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/LICENSE
[t-lic]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/LICENSE
[w-view]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/core/api/views.py#L431
[w-ps]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/utils/powersync.py#L143
[w-upd]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/utils/powersync.py#L172
[w-ack]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/utils/powersync.py#L252
[w-hand]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/manager/powersync.py
[w-minapp]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/version.py#L28
[w-touch]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/measurements/migrations/0006_health_sync.py#L12
[w-hist]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/manager/migrations/0030_preserve_workout_history.py
[w-hislog]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/CHANGELOG.md#L53
[w-uuid]: https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/manager/migrations/0024_log_and_session_uuid.py
[wa-conn]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/powersync/connector.dart#L377
[wa-conn30]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/powersync/connector.dart#L116
[wa-minsrv]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/core/consts.dart#L41
[wa-gate]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/core/network/server_gating.dart
[wa-agents]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/AGENTS.md#L81
[wa-dog]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/powersync/sync_watchdog.dart#L29
[wa-out]: https://github.com/wger-project/flutter/blob/0c0ff53de0c8ad03f8ed72a1bb325033779e7c4f/lib/core/network/auth_notifier.dart#L813
[wo-rel]: https://github.com/wger-project/docs/blob/29d8b3da9bba69ff3cf16c86b7283fed7841ea2d/docs/development/release.rst#L63
[wo-upd]: https://github.com/wger-project/docs/blob/29d8b3da9bba69ff3cf16c86b7283fed7841ea2d/docs/administration/updating.rst#L37
[wo-bak]: https://github.com/wger-project/docs/blob/29d8b3da9bba69ff3cf16c86b7283fed7841ea2d/docs/administration/backup.rst#L95
[l-mig]: https://github.com/LiamMorrow/LiftLog/blob/2689afed2de9b73d72cf5994431a64bd94d8c4b6/app/src/models/storage/versions/migrations/migrator.ts#L93
[l-uns]: https://github.com/LiamMorrow/LiftLog/blob/2689afed2de9b73d72cf5994431a64bd94d8c4b6/app/src/models/storage/versions/migrations/migrator.ts#L26
[l-plan]: https://github.com/LiamMorrow/LiftLog/blob/2689afed2de9b73d72cf5994431a64bd94d8c4b6/app/src/models/plan-file.ts#L48
[l-migdoc]: https://github.com/LiamMorrow/LiftLog/blob/2689afed2de9b73d72cf5994431a64bd94d8c4b6/docs/Migrations.md#L161
[l-rest]: https://github.com/LiamMorrow/LiftLog/blob/2689afed2de9b73d72cf5994431a64bd94d8c4b6/app/src/store/settings/import-backup-effects.ts#L101
[l-reg]: https://github.com/LiamMorrow/LiftLog/blob/2689afed2de9b73d72cf5994431a64bd94d8c4b6/app/src/db/storage-regression.spec.ts#L105
[l-out]: https://github.com/LiamMorrow/LiftLog/blob/2689afed2de9b73d72cf5994431a64bd94d8c4b6/app/src/store/feed/outbox-effects.ts#L10
[l-ups]: https://github.com/LiamMorrow/LiftLog/blob/2689afed2de9b73d72cf5994431a64bd94d8c4b6/app/src/store/settings/import-backup-effects.ts#L76
[l-feed]: https://github.com/LiamMorrow/LiftLog/blob/2689afed2de9b73d72cf5994431a64bd94d8c4b6/docs/FeedProcess.md#L248
[l-bak]: https://github.com/LiamMorrow/LiftLog/blob/2689afed2de9b73d72cf5994431a64bd94d8c4b6/backend/LiftLog.Api/Controllers/BackupController.cs
[l-sink]: https://github.com/LiamMorrow/LiftLog/blob/2689afed2de9b73d72cf5994431a64bd94d8c4b6/backend/LiftLog.Api/Service/Backup/FileStorageBackupSink.cs
[l-ses]: https://github.com/LiamMorrow/LiftLog/blob/2689afed2de9b73d72cf5994431a64bd94d8c4b6/app/src/models/storage/versions/migrations/session.ts#L71
[l-rem]: https://github.com/LiamMorrow/LiftLog/blob/2689afed2de9b73d72cf5994431a64bd94d8c4b6/app/src/store/settings/remote-backup-effects.ts#L64
[y-ent]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/app/infrastructure/room/DomainEventEntity.kt
[y-dev]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/core/src/commonMain/kotlin/com/maksimowiczm/foodyou/fooddiary/domain/FoodDiaryEntryEvent.kt
[y-dec]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/core/src/commonMain/kotlin/com/maksimowiczm/foodyou/common/Decider.kt
[y-imp]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/features/onboarding/dataimport/foodyou3/FoodYou3DatabaseExtensions.kt#L68
[y-map]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/app/infrastructure/room/DomainEventMapper.kt#L43
[y-dao]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/app/infrastructure/room/EventStoreDao.kt#L14
[y-mod]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/app/infrastructure/room/module.kt
[y-impid]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/features/onboarding/dataimport/foodyou3/ImportFoodYou3DatabaseUseCase.kt#L303
[y-edb]: https://github.com/maksimowiczm/FoodYou/blob/eda7f1e38908cfb63775c53576b2936563423fe4/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/app/infrastructure/room/EventStoreDatabase.kt#L17
[y3-fix]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/app/infrastructure/room/migration/DeleteUsedFoodEvent.kt
[y3-db]: https://github.com/maksimowiczm/FoodYou/blob/00637df98ef36b6503e796f7d5152275b201022b/app/src/commonMain/kotlin/com/maksimowiczm/foodyou/app/infrastructure/room/FoodYouDatabase.kt#L142
[t-merge]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/lib/workout-merge.js#L53
[t-newer]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/lib/newer-wins.js#L57
[t-del]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/lib/newer-wins.js#L105
[t-keep]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/routes/sync.js#L268
[t-stale]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/stores/workout.js#L207
[t-fail]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/lib/sync.js#L339
[t-wipe]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/lib/db-native.js#L77
[t-log]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/CHANGELOG.md#L44
[t-put]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/routes/workout.js#L258
[t-prune]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/db.js#L1158
[t-keys]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/server/lib/create-keys.js#L27
[t-ref]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/lib/sync.js#L2569
[t-bakfile]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/lib/db-native.js#L595
[wd-lim]: https://github.com/wger-project/docker/blob/91824a672fe721a88116c0ab96b230304b93dc57/services/config-powersync/powersync.yaml#L68
[t-clock]: https://github.com/TraceApps/lifttrace/blob/641cfa09e7f342095d1f34cd25426f73a53962a8/src/lib/sync.js#L1697
