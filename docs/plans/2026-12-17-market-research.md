# Plan: market and literature research → roadmap

Status: done (2026-12-17); findings in `docs/research/`, proposed roadmap in `docs/roadmap.md`. Source: Kuba's list *Performance Tracker*
(about 35 apps, 13 MacroFactor links, 13 Stronger by Science links, a list of
about 135 journals that SBS monitors, and about 530 recent study links from the
SBS studies archive).

Goal: learn what comparable apps do (use case, features, UI, interaction),
what MacroFactor and Stronger by Science publish that bears on our engines,
and which recent studies are worth a proper evidence check. Output is a set
of markdown files under `docs/research/` and a proposed roadmap
`docs/roadmap.md`. Nothing here changes the spec: roadmap items that touch
locked decisions or *Out of scope for 1.0* are marked as needing an owner
decision.

## Rules for the research

- Product references inform features and UX only (D25): describe in our own
  words; no copied text, code, data, screenshots or branding.
- MacroFactor and SBS are secondary sources (D26): claims taken from them are
  `low` until traced to a primary study and verified per
  `docs/evidence/README.md`. The study list is a triage of *candidates*; no
  register entry is added without verifying the citation.
- Each app idea is tagged with the pillar it serves, a rough effort
  (S / M / L), and any conflict with the spec or AGENTS rules.
- Sites the container cannot reach (most app stores and app sites) are
  researched through web search; each file records which sources were used.

## Parts

| Part | Scope | Output |
| --- | --- | --- |
| A1 | Strength loggers: Hevy, Strong, Boostcamp, Liftoff, Rep Up, SmartGym, JeFit, Gym Rat, Caliber, Motra, LifeApp, Hevy Dashboard (open source) | `docs/research/apps/strength-loggers.md` |
| A2 | Bodyweight / coached programmes and climbing: Calisteniapp, Thenx, Fitify, Freeletics, Perform; Redpoint, TopLogger, Boulderama | `docs/research/apps/bodyweight-and-climbing.md` |
| A3 | Nutrition tracking and recipes: MyFitnessPal, Kalorické Tabulky, FÉR potravina, Eat This Much; Samsung Food, Supercook, Tasty, My Tefal | `docs/research/apps/nutrition-and-recipes.md` |
| A4 | Sleep, recovery and health dashboards: AutoSleep, AutoWake, Athlytic, Bevel, HeartWatch, Balance, BodyState, Livity, Don't Die | `docs/research/apps/recovery-sleep-health.md` |
| B | MacroFactor: product, workouts app, articles, calculators, case study, press, app insights, public roadmap | `docs/research/macrofactor.md` |
| C | Stronger by Science: articles, diet guide, strength guides, master lists, studies archive | `docs/research/stronger-by-science.md` |
| D | Literature: journal list as a monitoring source; triage of the ~530 study titles by topic and app relevance | `docs/research/literature/journals.md`, `docs/research/literature/study-triage.md` |
| E | Synthesis: cross-app feature matrix, UI patterns, ranked idea backlog, roadmap | `docs/research/README.md`, `docs/research/feature-matrix.md`, `docs/research/ui-patterns.md`, `docs/roadmap.md` |

Parts A–D run in parallel; E is written after them.

## Done when

- Every app and link in the source list is covered or listed as not found.
- `docs/roadmap.md` maps ideas onto the existing milestones (M3d onwards)
  and the 1.1+ list in spec §3, with open owner decisions listed.
