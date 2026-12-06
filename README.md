# Personal Optimization Engine

Single-user, local-first PWA: adaptive energy (TDEE), circadian timing, strength
training and nutrition, with evidence levels and honest uncertainty.

- `AGENTS.md`: rules for every coding agent (`CLAUDE.md` imports it)
- `docs/spec.md`: decisions, scope, data model, milestones. Read first.
- `docs/plans/`: one plan file per large change
- `reference/trenda/`: optional; legacy Trenda `index.html` if recovered (read-only)
- `tools/extract-legacy-golden.mjs`: runs the legacy `MathEngine` verbatim
- `fixtures/legacy-tdee-golden.json`: golden data from the legacy engine; the parity contract (synthetic only, never edit)

## First steps

1. Ask Claude Code to read `AGENTS.md` and `docs/spec.md`, then plan M0 and M1 in `docs/plans/` before writing code.
2. The M1 port must match `fixtures/legacy-tdee-golden.json` within 1e-6.
3. Optional: if you find the Trenda build with `MathEngine`, put it in `reference/trenda/index.html` and rerun the generator to diff.

Health data lives only in the browser (IndexedDB). Never commit exports or backups.
