# Later, deferred, not planned

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

## Wanted, without a fixed place

| Order | What | Detail | Size |
| --- | --- | --- | --- |
| Spike | Local model (D35) | Food text to entries on Kuba's desktop, after M3d | S |
| — | Body measurements and goals | Tape measurements per site go into M3g (D33); goals with a direction and a start value and time to goal as a date range: placement open **[decision]** | M |
| — | Occasional measurements | Lab values (with time of day, fasted or not, lab, unit and its own range; HbA1c in mmol/mol: `b-38`), blood pressure, VO2max test (D35); own small commit group after M3h | M |
| — | Analysis export | One table per day with a data dictionary (D35); any time | S |
| — | Native iPhone and watch app | Deferred 2026-12-21: no paid Apple account, and a rebuild every 7 days is not workable; route kept in the gap-ideas plan §N | L–XL |

## Export and native app

From the screens digest (2026-12-23), proposed:

- `x-1` Analysis export: one tap for everything plus groups, one sentence on what is inside, no identity data
- `x-2` (Kuba, 2026-12-25) "Delete all data". It must offer an export first and, with sync on, say clearly whether it empties this device or all of them. *Detail:* and how many changes are not sent yet
- `w-1` Native app, if ever built: log a climb, grade and result with the Action button; one task per screen; height detection with the altimeter that can be hidden or corrected

## Deferred, no milestone

From the review-fixes plan §7; each comes back only when its condition is met:

- **Property-based tests:** would need a new dependency (fast-check), so Kuba approves it first (rule 10). Ask when an engine would clearly benefit.
- **Licence:** only needed if the code is meant for reuse by others.

## From the books (2026-12-23, chosen 2026-12-25)

The digest of Kuba's books proposed 64 lines, `b-1` to `b-64`, and nine questions. They stood only in his private library
repo (`notes/books/roadmap-proposal.md`, with the full text of each code) and were missing here until 2026-12-25.
Kuba chose in groups; the chosen lines are in the milestone files. The programs are paid and stay out of this repo.
`b-65` to `b-68` are ideas that the book notes had dropped or advised against, and Kuba brought in.

**Offered and not chosen; comes back only if Kuba asks:** a total to reach and back-off rules (`b-5`, `b-9`), targets from
an earlier set (`b-6`), full tempo (`b-11`), clock sets (`b-12`), a free-choice slot (`b-17`), a program that bends (`b-20`),
add-on sessions and the program view (`b-21`, `b-23`), bands as a level (`b-28`), effort help text (`b-29`), warning signs per
area (`b-33`), a meal or symptom note (`b-37`), a food-and-symptom test, a morning and evening checklist, energy moved
between days, neck and hips as tape sites, a program with fewer days, a depth mark, mood or hunger per meal, skinfold,
counting portions, a movement-pattern view.

Only if program sheets are ever imported: Excel turned rep ranges into dates in them (`b-63`).
The book notes also skipped 108 ideas themselves, with the reasons there. Kuba was asked about five of them (flexed arm and
glutes as tape sites, depth mark, mood or hunger per meal, skinfold, counting portions); the rest are unsafe or unsupported
advice, content we may not copy, or defaults that our registers contradict, and a few small tags.

## Not planned (conflicts or impossible)

- **Scores:** readiness, recovery, strain and energy scores; strength scores, ranks and population standards. Rule 6; the honest variants are listed in `research/ui-patterns.md`.
- **Biological age:** D18.
- **Supplement advice:** D16.
- **Social and third-party cloud:** social features, leaderboards, coaching, third-party accounts and cloud sync, AI photo logging, cloud AI chat (D2). Sync through Kuba's own server is planned (D28). A local model on Kuba's own desktop over Tailscale is not third-party cloud (D35; spike after M3d).
- **Cooker control:** the Tefal Cook4Me Connect talks only to Tefal's app over Bluetooth, and iOS web apps have no Web Bluetooth; recipes can carry manual-mode steps instead (`research/recipe-import.md`).
- **Native-only features:** a logging app on the watch, a rest timer that
  buzzes on time, Live Activities, widgets, background sync and direct
  HealthKit reads need a native iPhone app. That needs the paid Apple
  Developer Program or signing again every 7 days; deferred (2026-12-21),
  route kept in `docs/plans/2026-12-21-gap-ideas.md` §N. The watch is used
  through Apple's Workout app, Apple Health and Shortcuts instead (§W).
  Notifications do not need a native app: Home Screen web apps support Web
  Push since iOS 16.4 (M3p).
- **Gym route sync:** no public TopLogger API; Kuba uses TopLogger on its own (D30).
