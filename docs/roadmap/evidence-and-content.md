# Evidence and content tracks (parallel)

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

## Evidence track (parallel, no app code)

**Reading passes with a fixed place** (2026-12-26). Each is a docs-only session that ends with register entries, before the plan of its
milestone is written. The rest of the list below has no fixed place.

| Pass | Before | What it has to answer |
| --- | --- | --- |
| Protein and 1RM, both live | *Done 2026-12-26* | The default of 1.6–2.0 g/kg stays, with a note for a cut (decision 14). Epley and Brzycki were both tested, at 5 reps only (decision 53) |
| Climbing | M3f part 2 | `m3f-climbing.md` item 1, and *Climbing pass* below |
| Running | M3r | `m3r-running.md` item 1, `r-1`, `r-3`, `r-4`, `r-5` |
| Body clock | M4 | The DLMO offset and its uncertainty (spec §8), watson-2015, the half-life values of grzegorzewski-2021, light timing for time-zone changes |
| Dieting and hard training | M5 | Low energy availability in men who train, short sleep in a deficit (`b-40`), easy sessions and walks as recovery (`b-65`, `b-66`) |
| Energy | M6 | Diet breaks, a source that validates trend-based TDEE; how wide the band of the starting value has to be, and Mifflin–St Jeor against Oxford/Henry (`n-9`; `research/macrofactor.md`, *Third review*) |
| Strength planning | 1.1 | The SBS leads for 1.1 below |

Verify per `docs/evidence/README.md` before any level changes:

- **Strength register:**
  - amdi, ferrari, kassiano, mohan (rest could go from low to moderate after a full-text read), vasconcelos, pang, mcmahon. LIT
  - SBS leads for 1.1 planning: Plotkin 2022, Chaves 2024 (progression), Coleman 2024, Bell 2023 (deloads), Zhang 2021, Hickmott 2022 (autoregulation), Nuzzo 2024 (e1RM). SBS
  - Second SBS review (2027-01-01): breaks, holds, drop sets, sets in a row, and the three lifts. List in `research/stronger-by-science.md`, *Studies, not yet verified*. Before the technique notes, first the squat, bench press and deadlift rows. SBS
- **Nutrition register:**
  - zhang, verdi, siervo, almeida, lopez-gil. LIT
  - Diet breaks: Poon 2025. SBS
  - The 29 studies MacroFactor cites. MF
  - Supplements: the studies in `research/macrofactor.md`, *Third review*, before `x-6`, and those in `research/websites-2027-01.md`; first those that Kuba logs, then in the order given there (full library, decision 61). MF
  - Before M4: Gardiner 2025 (PMID 39377163, caffeine dose and hours before bed) and Burke 2015 (PMID 26378246, caffeine and the body clock)
- **Gap review (D35):**
  - Low energy availability in men who train (triage rows 374 and 36, plus a
    search).
  - Test-retest reliability of finger-strength tests (with the climbing pass).
  - Light timing for time-zone changes.
- **Injury register:** afonso-2026 (stretching does not prevent injuries). LIT
- **Sources the code relies on that are unread or unverified** (review-fixes plan §9; no level changes until read):
  - epley-1985: the original was not found; the citation is known from the reference list of reynolds-2006. Used for the e1RM point value (a convention since `e1rm-v6`) and range.
  - brzycki-1993: citation verified, not read. Used for the e1RM range.
  - A source that validates trend-based TDEE estimation: none found. The TDEE evidence is `low` until one is read.
  - hall-chow-2013: a letter with no abstract. Nothing in the code relies on it directly; 7700 kcal/kg rests on hall-2011.
  - watson-2015: the one-page consensus statement itself is not read. For the M4 sleep reference line.
  - grzegorzewski-2021: the figures with the pooled half-life values are not read. For the M4 caffeine default (5 h, stays `unknown`).
  - nuckols-2025: title and summary only. Nothing in the code.
- **From Kuba's own notes** (`research/notes/kuba-notes.md` §7 and §8, 2026-12-23; abstracts
  read, nothing added to a register yet): deload trials (coleman-2024, pancar-2026), sets per
  session (remmert-2026), warm-up near the working load (ribeiro-2020, viveiros-2024),
  carbohydrate as the remainder (henselmans-2022, -2026), cardio next to lifting
  (schumann-2022, steele-2021, milanovic-2015), exercise order and split (nunes-2021,
  ramos-campo-2024), myo-reps (bradshaw-2026), protein (tagawa-2022).
- **Climbing pass, from Ben Galper's programs** (`research/screens/ben-galper.md` §6 and §8):
  carry-over of gym grip work, dose of static holds, overloaded lowerings with elbow and
  shoulder load, extensor work.
- **Monthly literature watch:** three saved PubMed queries (in `research/literature/journals.md`), run by hand or as a `tools/` script **[decision]**.

- **New ideas of 2026-12-27** (`x-3` to `x-14`): sauna, cold water, red light, grip and balance tests, sleep and colds, weather and water. First sources, read as
  abstracts only, are in `plans/2026-12-27-ui-audit.md` §8. One reading pass before the first of them is planned.
- **Guidelines** (2026-12-27, `x-16`, `d-16`): the table in `plans/2026-12-27-enough.md` §4, plus the EFSA references for the ten nutrients of `d-11`. Read in full: the EFSA
  opinions on fish and on vitamin C, WHO 2020 on activity, ding-2025, paluch-2022, laukkanen-2015, hemila-2013. Before `d-11` for the nutrients, before M5 for the rest.
- **From Kuba's books** (`b-61`): the claims to check are listed in the private library repo, `notes/books/README.md`.
  First those that a chosen line waits for: short sleep in a deficit (`b-40`), soreness (`b-64`), pain limits (`b-32`),
  the knee-to-wall test (`b-34`), and easy sessions or walks as recovery (`b-65`, `b-66`).

- **The rest of the relevant Stronger by Science articles** (Kuba, 2027-01-02): each part is read just before its milestone, with the pass of that milestone. List: `research/stronger-by-science.md`, *The rest of the relevant articles, planned*. SBS

## Content track (parallel)

- Short technique notes for squat, bench press and deadlift in our own words (what is individual, what to check), with no injury-risk numbers. SBS *Decided 2026-12-31: yes. 2027-01-01:* written in a docs session of its own just before M3e part 2
  (Opus, medium), in the layout of `b-60`. The material: `research/stronger-by-science.md`, *Material for the technique notes*
- Glossary of estimate terms.

- `b-60` One layout for technique notes: what is individual (stance, grip, depth) and what to check. *Not asked, from the books.*
