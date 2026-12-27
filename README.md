# Personal Optimization Engine

On the phone the app is called **Baseline**.

Single-user, local-first PWA: adaptive energy (TDEE), circadian timing, strength
training and nutrition, with evidence levels and honest uncertainty.

- `AGENTS.md`: rules for every coding agent (`CLAUDE.md` imports it)
- `docs/spec.md`: decisions, scope, data model, milestones. Read first.
- `docs/roadmap.md`: where we are, next steps, order; details per milestone in `docs/roadmap/`
- `docs/plans/`: one plan file per large change
- `reference/trenda/Trenda_final.html`: the recovered legacy Trenda build that generated the fixture (read-only)
- `tools/extract-legacy-golden.mjs`: runs the legacy `MathEngine` verbatim
- `fixtures/legacy-tdee-golden.json`: golden data from the legacy engine; the parity contract (synthetic only, never edit)

## First steps

1. Ask Claude Code to read `AGENTS.md` and `docs/spec.md`, then plan M0 and M1 in `docs/plans/` before writing code.
2. The M1 port must match `fixtures/legacy-tdee-golden.json` within 1e-6.
3. The Trenda build with `MathEngine` is in `reference/trenda/Trenda_final.html`; tests check that it still regenerates the fixture.

## Where health data lives

- **On each device:** IndexedDB in the browser is the primary store on every
  device. The app works fully offline.
- **With sync on** (spec D28): records also go to Kuba's own PocketBase
  server on a Raspberry Pi, reachable only over Tailscale. Tailscale
  encrypts the traffic in transit, but sync is not end-to-end encrypted: the
  server stores the records in plain form.
- **Server backups** (`server/README.md` parts 7 and 8): the nightly copy to
  a cloud bucket is encrypted with restic on the Pi; the hourly copy to the
  notebook over Tailscale is the plain PocketBase backup.
- **The website** (GitHub Pages) holds code only, never health data.

Never commit exports or backups.
