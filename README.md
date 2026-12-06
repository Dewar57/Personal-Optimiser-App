# Personal Optimization Engine

Single-user, local-first PWA: adaptive energy (TDEE), circadian timing, strength
training and nutrition, with evidence levels and honest uncertainty.

- `AGENTS.md`: rules for every coding agent (`CLAUDE.md` imports it)
- `docs/spec.md`: decisions, scope, data model, milestones. Read first.
- `docs/plans/`: one plan file per large change
- `reference/trenda/Trenda_final.html`: the recovered legacy Trenda build that generated the fixture (read-only)
- `tools/extract-legacy-golden.mjs`: runs the legacy `MathEngine` verbatim
- `fixtures/legacy-tdee-golden.json`: golden data from the legacy engine; the parity contract (synthetic only, never edit)

## First steps

1. Ask Claude Code to read `AGENTS.md` and `docs/spec.md`, then plan M0 and M1 in `docs/plans/` before writing code.
2. The M1 port must match `fixtures/legacy-tdee-golden.json` within 1e-6.
3. The Trenda build with `MathEngine` is in `reference/trenda/Trenda_final.html`; tests check that it still regenerates the fixture.

Health data lives only in the browser (IndexedDB). Never commit exports or backups.
