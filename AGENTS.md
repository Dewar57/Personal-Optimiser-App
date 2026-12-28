# AGENTS.md — Personal Optimization Engine

Single-user, local-first PWA that estimates energy expenditure (TDEE) and
circadian phase from daily logs and turns them into prioritized, honestly
qualified recommendations. Owner and only user: Kuba.

Full decisions, data model and milestones: `docs/spec.md`. Read it before any
non-trivial change. If a task conflicts with the spec, stop and say so instead
of improvising. Order and next steps: `docs/roadmap.md`; details of a
milestone: its file in `docs/roadmap/`.

## Stack

- Vite + React + TypeScript (strict), PWA
- Dexie.js (IndexedDB) as the primary store on every device; optional
  self-hosted sync to the owner's PocketBase server (D28); no third-party
  backend or cloud
- Zod for every persisted record and every import/export
- Vitest for tests; PapaParse for CSV
- `zxing-wasm` for barcodes: lazy-loaded, its wasm served from our own build
- Recharts for standard trend charts; hand-written SVG (or visx) for the 24h timeline

## Commands

```bash
npm run dev         # local dev server
npm run typecheck   # tsc --noEmit
npm run test        # vitest run
npm run lint
```

A task is done only when `typecheck`, `test` and `lint` all pass.

## Layout

```text
src/engines/     pure TS math (energy, circadian, caffeine, load, strength); no React,
                 no DOM, no Dexie, no Date.now()
src/storage/     Dexie schema, repositories, migrations, import/export
src/storage/sync/ change capture, sync client (plain fetch), conflicts (D28)
src/evidence/    rules.ts: one entry per rule (level, sources, date checked, sentence); engines and screens read levels there, a test compares it with docs/evidence/
src/adapters/    convert sources (manual form, CSV, Apple Health XML) to engine inputs
src/components/  React UI; renders engine output, never computes physiology
src/styles/      every colour by name (themes.css) and base styles; no raw colour elsewhere
src/types/       shared types, including Reading / Estimate
fixtures/        golden data; never edit by hand
server/          PocketBase migrations, hooks, deploy notes; not deployed by CI
tools/           one-off scripts (fixture generation etc.)
```

## Hard rules

1. **Engines are pure functions.** Inputs in, outputs out. Current time and
   config are passed as arguments. Every engine function has unit tests.
2. **No bare physiological numbers.** Anything estimated is an
   `Estimate<T>` carrying `quality`, `evidence` (level of the rule),
   `confidence` (of the personal estimate only), `algorithmVersion` and,
   where meaningful, a `range` with its `rangeKind`. The UI shows the
   range, what kind of range it is, and the confidence, and the evidence
   where it differs.
3. **Data quality is explicit.** Every input value carries
   `quality: 'measured' | 'estimated' | 'assumed'` and a `source`.
   Missing data stays `null` with `source: 'missing'`; it is never silently
   filled with a plausible number.
4. **Algorithm changes are versioned.** Changing a formula or constant that
   affects stored or displayed estimates requires a new `algorithmVersion`
   string and an entry in `docs/spec.md` → *Algorithm changelog*.
5. **Legacy parity first.** The TDEE port must reproduce
   `fixtures/legacy-tdee-golden.json` within 1e-6 under
   `algorithmVersion: 'legacy-ewma-v0'` before any improvement is made.
   Improvements ship as a new version, side by side.
6. **No scores dressed up as physiology.** No "recovery 73 %", no
   "optimal window" claims without a cited basis. Prefer statements relative
   to the user's own baseline ("HRV 14 % below 28-day baseline").
7. **Recommendation ≠ physiological law.** Recommendation copy states the
   evidence level (`high | moderate | low | unknown`). Do not reintroduce:
   "0.8 g/kg fat for testosterone", "diet break every 8–12 weeks" as a rule,
   7700 kcal/kg presented as anything but an approximation; supplement or
   adaptogen efficacy claims; "biological age" outputs. The minimum-fat
   constant (0.8 g/kg) is allowed as a nutritional constraint, labelled as such.
   A pattern in the user's own data is never presented as proof of an effect,
   and a lab's reference range is never presented as an optimal target.
8. **Scope.** Do not add anything listed under *Out of scope for 1.0* in
   `docs/spec.md` (wearable APIs, third-party backend or cloud, melatonin, supplement or
   nootropic recommendations, cycle module)
   without an explicit request.
9. **Storage changes** need a Dexie schema version bump and a migration test.
10. **Dependencies**: ask before adding any runtime dependency not in *Stack*.

## Style

- Identifiers and UI strings in English; units always explicit in names
  (`weightKg`, `intakeKcal`, `durationMin`).
- Dates as ISO `YYYY-MM-DD` strings for days; times as `HH:mm` local plus the
  day's IANA time zone. Never rely on the host time zone inside engines.
- Small commits, one concern each. Commit message: imperative, ≤ 72 chars.

## Working with multiple AI tools

- This file is the single source of truth for every coding agent.
  `CLAUDE.md` only imports it.
- Plans go into `docs/plans/<yyyy-mm-dd>-<topic>.md` before large changes.
- Reviews compare the diff against `docs/spec.md` and these rules, and list
  findings; the reviewer does not rewrite the code.
- Reviews also check every evidence level, confidence rule and constant in
  the diff against its register entry (`docs/evidence/feature-summary.md`
  and the area register it cites), and list mismatches as findings.
- `docs/research/` and `docs/evidence/` are reference material (about
  700 KB): read only the file the task or the plan names, never the whole
  folder.
- When asked to build commit N of a plan, build only that commit. When
  typecheck, test and lint pass, write the date (and the PR number once
  known) in the plan's commit table. If the commit finishes a milestone or
  changes what comes next, update *Where we are* and *Next steps* in
  `docs/roadmap.md`, and keep that page short (its last section says how).
- How Kuba runs sessions (models, effort, prompts): `docs/working-with-claude.md`.
  Agents do not need to read it to build a commit.
