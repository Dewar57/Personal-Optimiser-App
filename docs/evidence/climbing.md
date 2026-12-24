# Evidence register: climbing

Started 2026-12-24 with only what the evidence run needed (step 7 of
`docs/plans/2026-12-23-repo-search.md`, rows 3 and 4 and the grade-order
convention). **The full climbing pass (M3f) is still to do.** Levels follow
`README.md`.

## Summary: what the app does with it

| App feature | Rule | Level | Main sources |
| --- | --- | --- | --- |
| Climbing in the training load (M3f) | Session minutes × session RPE, like every session (`training-load-v1`, `strength.md`). The basis says that it was hardly tested for climbing | low | forrer-2024 |
| Another grade scale as a rough range (C8) | Only as a hint, after the logbook: a range that covers every table read, with its sources. Only Font with V, and UIAA with French; never boulder to rope. Hold lifted by Kuba, 2026-12-24 | low | draper-2015 |
| Order of grades inside one scale (C1) | A scale is an ordered list, used by the picker and the charts alike; one chart per scale; the place in the list is worked out, not stored. It says "harder than", never "how much harder" | convention | none |

## Sources

### forrer-2024
Forrer T, Modena R, Pellegrini B, et al. (among them Savoldelli A and
Fanchini M). Monitoring training load in climbing: a validation of the Session
RPE method. Conference paper, September 2024. ResearchGate publication
390413878. No DOI and no journal version found; the full author list and the
name of the conference are not known.
- Type: validation against heart-rate zones (Edwards), 15 high-level young
  Italian climbers (6 women, mean age 20) in speed, lead and boulder.
- Found: the authors call the method valid for sport climbing, "especially"
  for lead and training sessions. **The correlations were not visible**, so
  how much weaker it is for bouldering is not known.
- Limits: a conference abstract; high-level climbers, not recreational ones; heart
  rate is a doubtful reference for short, hard boulders (foster-2001 says the
  same of weight training, `strength.md`).
- Supports: counting climbing with the same formula, level shown.
- Level: low (single small study, abstract only, other population). Read:
  abstract, in part, from search results; the page itself did not open. A PubMed
  search on 2026-12-24 found no other validation of session RPE for climbing.

### draper-2015
Draper N, Giles D, Schöffl V, et al. Comparative grading scales, statistical
analyses, climber descriptors and ability grouping: International Rock Climbing
Research Association position statement. *Sports Technol.*
2015;8(3-4):88-94 (online 2016-01-08). doi:10.1080/19346182.2015.1107081.
Open copy: https://hal.science/hal-03545405 (uploaded 2022-01-27, which is why
some copies carry the year 2022; it is the same paper).
- Type: position statement of the climbing researchers' association. Its Table I
  sets the scales next to one number (1 to 32) for statistics. It was compiled
  from seven published tables and agreed by the members; no climbs were measured.
- Found, UIAA and French: 6a stands at VI+, 7a at VIII, 8a near X−, 9a between
  XI and XI+. That fits the four published tables in
  `docs/research/repos/climbing-grades.md` within about one step.
- Found, Font and V: 7A stands at V6 and 7B at V8, as elsewhere, but **6A stands
  at V2**, where the other tables say V3 or V3 to V4.
- Error: **none is stated.** The authors ask for some caution when converting,
  call the grading of a single route subjective, and say that the steps are
  probably an order, not equal distances.
- Boulder and route grades share its number (7A next to 7b+). We do not use that:
  boulder and rope stay apart (Kuba, 2026-12-24).
- Supports: a rough range that covers every table read, as a hint. Not one exact
  grade, not an average, not a chart across scales.
- Level: low (expert agreement on published tables, no measurement). Read: full
  text, the table as an image; check each value against it when the range is built.
