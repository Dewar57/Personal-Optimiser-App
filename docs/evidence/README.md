# Evidence policy

Status: adopted as spec decision D26 (2026-12-13).

Every rule, constant or recommendation in the app that makes a claim about
physiology or training carries an **evidence level** (AGENTS rule 7). This
file says how that level is assigned. The source registers next to it
(`strength.md`, `nutrition.md`, `injury-recovery.md`, `circadian.md`, `climbing.md`) list the sources;
`feature-summary.md` gives one line per app feature.

## Two different things

- **Evidence level** (`high | moderate | low | unknown`): how well a rule is
  supported for people like the user in general. Set from the sources below.
- **Confidence of a personal estimate**: how sure the app is *for Kuba*,
  given his own data (record count, missing values, noise). Set by the
  engine.

A rule with high evidence can still give a low-confidence personal estimate
(for example, little data logged yet). Where the two differ, the UI shows
both.

## Levels

| Level | What it takes |
| --- | --- |
| `high` | A current position stand or consensus statement built on systematic reviews, or a meta-analysis of randomized trials with consistent, reasonably precise results, in a population that includes the user (healthy, resistance-trained adult). |
| `moderate` | A meta-analysis with large heterogeneity, or an exploratory meta-regression; several consistent randomized trials; a validation study of a method; or a `high` finding applied outside its population or to a narrower case (one exercise, one rep range). |
| `low` | A single small trial; observational or app-derived data; a preprint; mechanistic reasoning; expert or coaching heuristics that cannot be traced to primary data. |
| `unknown` | No usable evidence. Definitions and app conventions (what counts as a PR, how a week is counted) are labelled as conventions, not as evidence. |

Lower the level by one step for clear population mismatch (for example,
untrained novices only), imprecision, or indirect outcomes. Levels are never
raised above what the best source supports.

## Sources

- **Primary sources decide the level.** Books, Stronger by Science,
  MacroFactor articles, RP and similar sites are secondary: they are used to
  find primary studies and practical conventions. A claim that rests only on
  them is `low`; one they trace to a primary study is graded on that study.
- **Every citation is verified** against PubMed, Crossref or arXiv (title,
  authors, journal, year, DOI). The register records how far it was read:
  `abstract` or `full text`. No claim is taken from a summary of a summary.
  "By extracts" (since 2026-12-24) means that a page reader answered questions
  about the text and the text itself was not seen: check a number against the
  paper before it becomes a constant in code.
- **Books** live in the private library repo
  (`Dewar57/personal-optimiser-library`). This public repo cites them by
  author, year, title, edition and page, and never copies more than a
  sentence.
- **Product references** (MacroFactor, Hevy, RP Hypertrophy) inform features
  and UX only. No code, data, text or branding is copied (spec D25).

## Register format

Each source gets an id (`firstauthor-year`), the full citation with DOI or
PMID, its type and population, what it found (in our words), what it
supports in the app, the level that use gets, and the read depth.
