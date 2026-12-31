# M6 — Energy v1

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

**Before it starts:** open decisions 12, 13 and 45.

**Moved forward, done 2026-12-28** (`plans/2026-12-28-tdee-fix.md`, spec D38): the simulated world with a known TDEE (part of item 1), logged
days only (item 2, without the hold), a robust regression over 42 calendar days without a range (items 3 and 5), and limits and
confidence from both counts and the age of the last entry (part of item 10). The engine is called `tdee-regression-v2`; where the text below says `ewma-v1`, it means
the next version. **Still here:** the range, the hold (`n-1`), the filter as a rival, the backtest on real data, and the weekly check-in.

The MF review maps their published method onto spec §6. Every formula change
is a new `algorithmVersion` with a changelog entry (rule 4), side by side
with v0 (rule 5).

1. **Backtest harness first** (`tools/`; built at the end of phase 2, before the rest of M6): 30-day weight-change prediction error and day-to-day stability of the estimate, on the golden fixtures and later on Kuba's export (kept out of the repo, D22). Constants are chosen on that frontier. **Extended 2026-12-24** (`research/repos/energy-and-body-clock.md`, review 5): add a simulated world with a known true maintenance and weight, scored week by week with named metrics (error half-life, settling week, overshoot, crossings of the truth, recovery weeks after a water spike, a refeed, an illness or a run of sparse logging), and — which no reviewed project does — a check that the truth falls inside the stated range as often as the range claims.
2. **Missing intake:** use logged days only; hold the estimate below 4 of 7 logged days; never start from a missing value (§6.1, §6.6).
3. **Calendar-day regression window (14–28 days) with a range** (§6.3, §6.5). **Kuba, 2026-12-24:** items 2, 3 and `n-1` are three descriptions of what one scalar filter does (review 5). Build both behind one interface — the regression with an explicit hold, and a filter whose observation is that regression — and let item 1's numbers choose. Whichever wins, a window refreshed more often than its own length makes consecutive estimates share their data: say so in the range or step the window by its length. *Changed 2026-12-24:* the harness also picks the window, 14, 21 or 28 days (`research/repo-merge.md`). *Changed 2026-12-28:* the window, up to 56 days, and a first test of the range move to commit 4 of the TDEE fix (`plans/2026-12-28-tdee-fix.md` §10). *Tested the same day:* 42 days (built in commit 5), and a range of 80 % from the scatter of the own weigh-ins plus an allowance for a TDEE that moves; it is built here. A further rival here: a daily filter that follows weight, water and TDEE apart (best case there: 68 kcal mean error against 132).
4. **Partial-logging flag:** a day under 50 % of the week's other logged days is offered to Kuba as "incomplete" and becomes missing if confirmed. *Since M3g commit 10 (2026-12-29):* until this is built, a day under 500 kcal counts only once it is marked complete (`food-intake-v3`); this item replaces that fixed limit.
5. **Robust weight update for water spikes** (§6.2).
6. **Symmetric energy density:** if 7700 kcal/kg is revisited, use the same value for gain and loss; it stays `assumed`.
7. **Goal ETA as a date range,** labelled `assumed`; weekly check-in **[decision: weekly vs daily target updates]**.
8. **Wearable workout calories** (later Apple Health) never feed TDEE as `measured`; smartwatch calories during lifting disagree with lab measurement (yun-2026). LIT
9. **Weigh-ins outside the morning routine** (Kuba, 2026-12-20): wake times vary (6:00 to 11:00), and some days only a later weigh-in is possible. The rule stays "morning, after toilet" (spec §3): a state, not a clock time. Until this is built, a day without a morning weigh-in is left empty rather than logged later. Proposal: an optional per-day mark "not a morning weigh-in" (a `Reading` source or a flag); the trend then skips or down-weights that weight. Weight would be the backtest harness's (item 1) test of the effect. A new `algorithmVersion` (rule 4). **[decision]** *Simulated 2026-12-28* (`plans/2026-12-28-tdee-fix.md` §2, *Late weigh-ins*): keep, skip, count less, or subtract the logged food and drink; numbers at decision 28. **Decided 2026-12-28:** the weight is skipped, its food still counts; the mark is built with M6.
10. **Data sufficiency for `ewma-v1`** (from the external review, 2026-12-20): show what the estimate rests on: days recorded, days with complete intake, imputed days, weight coverage. Confidence comes from those numbers, not from a record count alone. `legacy-ewma-v0` and its 28-record rule stay as they are (rule 5).

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `n-1` A held TDEE looks held: date of the last update, its own mark in the chart, a range that grows with the age of the data, the reason in words. Kuba decided on 2026-12-23 that this waits for M6. The backtest compares 3, 4 and 5 logged days of 7. *Proposed 2026-12-31 (MF):* the mark in the chart is another shape, not only another colour
- `n-2` Missing data never reads as "0 kcal", "balance" or "at target"; words follow the rounded number; incomplete days stay out or are marked
- `n-3` Trend over calendar days: gaps filled on a straight line, capped in length, marked, and kept out of confidence. Filling plus factor 0.1 per day reproduces MacroFactor's simple trend, a private test case for `ewma-v1`. If past values may move (decision 12), the TDEE of a day keeps the value it used
- `n-4` Weekly check-in (decision 11): short steps shown only when needed, then the new targets with one sentence and the reason per change, *accept* or *not this week*; a quiet badge when one is due. After a long gap the targets are held and it says what is missing. *Proposed 2026-12-31 (MF):* it also says when there was no weight for three days; the bench compares a target that follows the TDEE at once with one that follows in part
- `n-5` *Decided 2026-12-24:* only accepted weekly targets are stored, one record per week (`research/repo-merge.md`). Before: store the targets, TDEE, weight and goal that were used on a day (`TargetSnapshot`; storage change). Today a changed goal rewrites old days (decision 46). *Added 2026-12-28 (Kuba):* the record also keeps what the target was based on: `algorithmVersion`, the energy settings in use, the TDEE with its range, the goal, the trend weight, the number of logged days, and when it was accepted. A later weight correction or changed setting then does not leave a difference nobody can explain. No hashes and no daily snapshots
- `n-6` Body goals with a history (wanted by Kuba, 2026-12-23): target weight, start, rate in % of body weight, end date as a range; *closed* and *reached* are different; the effect on kcal is shown while choosing, next to own averages. Placement: decision 45. *Proposed 2026-12-31 (MF):* *Edit goal* and *New goal* are two different actions, and the last goal can be opened again
- `n-7` Weight changes over 7, 14, 30 and 90 days, a weekly rate over three weeks, steps per month towards the goal, a 30-day projection as a range; energy from the rate is `assumed`
- `n-8` A fixed TDEE for illness or travel, shown as `assumed`, and a start date that leaves old, poor data out
- `n-9` A starting target from Mifflin–St Jeor with ±10 %, labelled "from equation", until there is a TDEE. *Proposed 2026-12-31 (MF):* the band says what it means. By MacroFactor's numbers ±10 % of resting energy holds about two of three people, and the guess of daily activity comes on top; the reading pass *Energy* checks it
- `n-10` A comparison view of two algorithm versions, the new one marked experimental, instead of a choice
- `n-11` Suspicious days listed once a week for confirmation (item 4)
- `n-12` (Kuba, 2026-12-25) An option for who sets the targets: the app, the app and Kuba together, or Kuba alone. The weekly check-in (`n-4`) has to follow it; details in the M6 plan
- `n-13` (Kuba, 2026-12-25) Look at whether targets should differ on very hard days. Exercise never goes into the food log as negative kcal: the TDEE already contains the usual training (`research/repos/food-logging.md`, idea 28)
- `n-14` *Proposed 2026-12-31 (MF):* an ⓘ text at the TDEE: food that is never logged, such as oil in the pan, makes the TDEE read lower by about that much, and the targets still fit as long as the habit stays the same
- `n-15` *Proposed 2026-12-31 (MF), later:* an ⓘ text on why the weight jumps after a change of diet or goal (water, food in the gut). A study first; until then `low`. A lead since the third review: Wilson 2020 (PMID 28399015). Also: after a trip, wait 3 to 4 days before the first weight
- `n-16` (Kuba, 2026-12-31: decide in the M6 plan) **A planned higher day,** for example Saturday +600 kcal and the other six days −100, with the same total for the week. Off by default, next to `b-45`. Nothing is made up for afterwards. Evidence `low`: one trial of 36 people over 14 days, not read

**From Kuba's books (chosen by Kuba 2026-12-25; `b-` codes: `roadmap/later.md`, *From the books*):**

- `b-44` Before a target changes: is the goal moving, is strength moving, were enough days logged? The reason is stored with the change (widens `n-4`)
- `b-45` An option for about 20 % less carbohydrate on rest days, so the day's energy falls too; off by default, in a deficit or at maintenance only. A convention
- `b-46`, `b-47` Goal picker that explains recomposition and also shows a goal as % of maintenance; the way back to maintenance as a visible phase
- `b-68` A mode without a food log for busy weeks, with only the weight trend. The TDEE is held (`n-1`) and intake stays missing. *Proposed 2026-12-31 (MF):* the same mode serves for keeping the weight with little logging: weight once or twice a week, food on some days
