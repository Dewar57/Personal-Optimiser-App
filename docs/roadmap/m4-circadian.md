# M4 — Circadian engine

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

**From the design (2026-12-25):** its cards (body clock, caffeine) stand on the Sleep tab (design step 6).

`c-8` was called `c-4` until 2026-12-26; the code stood for two lines.

As in the spec. Research inputs:

- No "best time to train" claim; morning vs evening training made no difference for body composition in xie-2026 (abstract read). Proposed new row in `circadian.md`. LIT
- Caffeine before evening exercise and sleep (al-sowayan-2026) to the D17 register entry. LIT
- Meal times come from timestamped food entries if M3d adopts them. MF
- The SBS journal list has no sleep or chronobiology journals; the monthly literature query B in `research/literature/journals.md` covers them. LIT
- Make sunrise and sunset nullable in the `solarTimes` type (polar day and night), even though they do not occur at Kuba's latitude, and test daylight-saving days (review-fixes plan §7).
- Trip mode, engine side (D35): a new location entry when the phone's time
  zone changes; light-timing suggestions only after the evidence track adds
  them.

**From the screens digest (2026-12-23, proposed unless a line says otherwise):**

- `c-8` *(D36)* The caffeine timeline names the source of every dose (drink, supplement, mate filling) with its quality, and draws a theanine dose as its own mark next to the curve, never inside it. A mate filling is spread evenly over the session when its length was logged (`overMin` of the dose, M3g commit 9), else it stands at the start; the chart says which; the measured shape is front-loaded
- `c-1` Preview a setting on Kuba's own last evening, for example caffeine left at a half-life of 3, 5 and 7 hours, with the one in use framed
- `c-2` The few inputs of the engine asked one per card
- `c-3` A bedtime from the usual wake time minus the chosen sleep need, both `assumed`, starting from real recent bedtimes; the latest bedtime for 7 hours; "in 7 h 20 min" under a chosen time

**From part 1 of the missed repository reviews (2026-12-25,
`research/repos/supplements-and-caffeine.md`; Kuba's decisions the same day):**

- `c-4` *(decided)* "Last coffee by" in four states — any time, by HH:mm, too late for another, already over — computed from the room left under the bedtime threshold **after** the caffeine already in the body. The naive version, which uses the whole threshold, makes the answer a constant (bedtime minus five hours on every day, dry or not). The threshold, the dose it assumes and the evidence level are named on screen, so it reads as arithmetic and not as a cutoff rule (register: ~100 mg near bedtime, `low`)
- `c-5` *(decided)* The bedtime threshold becomes a stored setting beside the caffeine half-life and the target bedtime, all three together in M4, not in M3g
- `c-6` **Before `residualCaffeine` is written:** our `caffeineDoses()` returns `{ time: 'HH:mm' | null }` with no date and no time zone (`src/engines/nutrition/foodMath.ts`), so it cannot look back across midnight and the bedtime residual would miss every evening dose. The dose type grows a date and a zone in M4. Since M3g commit 9 a dose can have a length (`overMin`), so a mate session can also run past midnight
- `c-7` *(deferred to the M4 plan, Kuba 2026-12-25)* The other structural points of that review: a bounded look-back (48 h), a plot window tied to the day on screen rather than to "now", the threshold crossing solved analytically instead of scanned, a curve sampled at each dose instant and the moment before it, and a bedtime before noon counted as the next calendar day
- Not adopted, with the reason: an absorption phase and a peak time (no source for the absorption half-life in any of the three projects), sleep-impact bands and a "sleep readiness" number (rule 6, and two of the three cuts have no source), caffeine guessed from a product name (rule 3), supplement dosing templates and catalogs (D16)
