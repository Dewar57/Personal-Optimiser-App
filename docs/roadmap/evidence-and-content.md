# Evidence and content tracks (parallel)

Part of the [roadmap](../roadmap.md). Paths such as `research/…` are relative to `docs/`.

## Evidence track (parallel, no app code)

**Reading passes with a fixed place** (2026-12-26). Each is a docs-only session that ends with register entries, before the plan of its
milestone is written. The rest of the list below has no fixed place.

| Pass | Before | What it has to answer |
| --- | --- | --- |
| Protein and 1RM, both live | M3g commit 6 (step 4b) | Tagawa 2020, Nunes 2022, Refalo 2025: does the default of 1.6–2.0 g/kg stay (decision 14)? Full text of reynolds-2006: were Epley and Brzycki among the equations tested? |
| Climbing | M3f part 2 | `m3f-climbing.md` item 1, and *Climbing pass* below |
| Running | M3r | `m3r-running.md` item 1, `r-1`, `r-3`, `r-4` |
| Body clock | M4 | The DLMO offset and its uncertainty (spec §8), watson-2015, the half-life values of grzegorzewski-2021, light timing for time-zone changes |
| Dieting and hard training | M5 | Low energy availability in men who train, short sleep in a deficit (`b-40`), easy sessions and walks as recovery (`b-65`, `b-66`) |
| Energy | M6 | Diet breaks, a source that validates trend-based TDEE |
| Strength planning | 1.1 | The SBS leads for 1.1 below |

Verify per `docs/evidence/README.md` before any level changes:

- **Strength register:**
  - amdi, ferrari, kassiano, mohan (rest could go from low to moderate after a full-text read), vasconcelos, pang, mcmahon. LIT
  - SBS leads for 1.1 planning: Plotkin 2022, Chaves 2024 (progression), Coleman 2024, Bell 2023 (deloads), Zhang 2021, Hickmott 2022 (autoregulation), Nuzzo 2024 (e1RM). SBS
- **Nutrition register:**
  - zhang, verdi, siervo, almeida, lopez-gil. LIT
  - Protein update: Tagawa 2020, Nunes 2022, Refalo 2025. SBS now puts the point of maximal gains nearer 2.0 g/kg, the top of our default range. **[decision after reading]**
  - Diet breaks: Poon 2025. SBS
  - The 29 studies MacroFactor cites. MF
- **Gap review (D35):**
  - Low energy availability in men who train (triage rows 374 and 36, plus a
    search).
  - Test-retest reliability of finger-strength tests (with the climbing pass).
  - Light timing for time-zone changes.
- **Injury register:** afonso-2026 (stretching does not prevent injuries). LIT
- **Sources the code relies on that are unread or unverified** (review-fixes plan §9; no level changes until read):
  - epley-1985: the citation could not be verified. Used for the e1RM point value (a convention since `e1rm-v6`) and range.
  - brzycki-1993: citation verified, not read. Used for the e1RM range.
  - reynolds-2006: abstract only, so it is not known whether Epley and Brzycki were among the equations tested. Behind the `moderate` e1RM evidence for bench and leg press.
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

- **From Kuba's books** (`b-61`): the claims to check are listed in the private library repo, `notes/books/README.md`.
  First those that a chosen line waits for: short sleep in a deficit (`b-40`), soreness (`b-64`), pain limits (`b-32`),
  the knee-to-wall test (`b-34`), and easy sessions or walks as recovery (`b-65`, `b-66`).

## Content track (parallel)

- Short technique notes per main lift in our own words (what is individual vs what to avoid), with no injury-risk numbers. SBS **[decision]**
- Glossary of estimate terms.

- `b-60` One layout for technique notes: what is individual (stance, grip, depth) and what to check. *Not asked, from the books.*
