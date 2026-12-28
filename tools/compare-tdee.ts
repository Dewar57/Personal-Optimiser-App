// Prints the tables of docs/plans/2026-12-28-tdee-fix.md §2 and §10 as markdown:
// TDEE methods, windows, bands and trend weights scored on simulated people with a known truth.
// Not part of CI, which runs src/engines/energy/accuracy.test.ts instead.
//
// Usage (Node 22.18 or newer): node tools/compare-tdee.ts [part] [runs]
// Parts of §2: tdee, step, target, trend, late-maintain, late-cut.
// Parts of §10: windows, windows-early, windows-limits, windows-step, windows-target, band-21 to band-56, band-filling.
// Without a part it prints all of them, which takes some minutes. The parts can run at the same time.
import { calculateTargets } from '../src/engines/energy/legacy-ewma-v0/calculateTargets.ts';
import { LEGACY_DEFAULT_CONFIG } from '../src/engines/energy/legacy-ewma-v0/config.ts';
import { BANDS, scoreBands, type BandLevel, type BandName, type BandScores } from '../src/test/energyBand.ts';
import {
  LATE_TDEE_CANDIDATES,
  LATE_TREND_CANDIDATES,
  TDEE_CANDIDATES,
  TREND_CANDIDATES,
  WINDOW_CANDIDATES,
  WINDOWS,
} from '../src/test/energyCandidates.ts';
import {
  CORRELATION_SCENARIOS,
  deficitWhenEatingTheTarget,
  DRIFT_SCENARIOS,
  FAST_DRIFT_SCENARIOS,
  fourWeeksLater,
  GAP_SCENARIOS,
  LATE_EXTRA_KG,
  LATE_PATTERNS,
  NOISE_SCENARIOS,
  SCENARIOS,
  scoreMethods,
  trueTdee,
  trueWeight,
  withLateWeighIns,
  type Method,
  type Scenario,
  type Score,
  type WorldDay,
} from '../src/test/energyWorld.ts';

const [part = 'all', runsText = '600'] = process.argv.slice(2);
const RUNS = Number(runsText);
const wants = (name: string) => part === 'all' || part === name;

const fixed = (value: number, digits: number) => {
  const text = value.toFixed(digits);
  return Number(text) === 0 ? (0).toFixed(digits) : text.replace('-', '−');
};
const cell = (digits: number) => (s: Score) =>
  s.answered === 0
    ? 'no value'
    : `${fixed(s.bias, digits)} / ${fixed(s.meanAbsError, digits)}${s.answered < 0.995 ? ` (${fixed(s.answered * 100, 0)} % of days)` : ''}`;

function table(
  title: string,
  scenarios: readonly Scenario[],
  methods: Readonly<Record<string, Method>>,
  truth: (d: WorldDay) => number,
  digits: number,
  runs = RUNS,
) {
  const names = Object.keys(methods);
  console.log(`\n### ${title}\n\n| Scenario | ${names.join(' | ')} |\n| --- |${' --- |'.repeat(names.length)}`);
  for (const scenario of scenarios) {
    const scores = scoreMethods(scenario, methods, truth, runs);
    console.log(`| ${scenario.name} | ${names.map((n) => (scores[n] ? cell(digits)(scores[n]) : '')).join(' | ')} |`);
  }
}

const all = [...Object.values(SCENARIOS), ...Object.values(DRIFT_SCENARIOS), ...NOISE_SCENARIOS];
console.log(`${RUNS} runs per row, bias / mean absolute error`);

if (wants('tdee')) table('TDEE, kcal', all, TDEE_CANDIDATES, trueTdee, 0);

/** `step`, scored in each of the first `weeks` weeks after its change. */
const weeksAfter = (step: Scenario, weeks: number): Scenario[] =>
  Array.from({ length: weeks }, (_, week) => ({
    ...step,
    name: `Week ${week + 1} after the step`,
    from: step.from + week * 7,
    to: step.from + week * 7 + 6,
  }));
if (wants('step')) {
  const { step } = DRIFT_SCENARIOS;
  table(step.name, weeksAfter(step, 5), TDEE_CANDIDATES, trueTdee, 0);
}

const target = (tdeeKcal: number, goalOffsetKcal: number) =>
  calculateTargets(tdeeKcal, goalOffsetKcal, LEGACY_DEFAULT_CONFIG.calFloor)?.targetKcal ?? tdeeKcal + goalOffsetKcal;
if (wants('target')) {
  const weeks = Array.from({ length: 10 }, (_, i) => i + 1);
  const runs = Math.ceil((RUNS * 2) / 3);
  console.log(`\n### Eating exactly the target, goal −550: real deficit per week, kcal (${runs} runs)\n`);
  console.log(`| Method | ${weeks.join(' | ')} |\n| --- |${' --- |'.repeat(weeks.length)}`);
  for (const name of ['v0 today', '28 days, robust'] as const) {
    const deficits = deficitWhenEatingTheTarget(TDEE_CANDIDATES[name], -550, target, weeks.length, runs);
    console.log(`| ${name} | ${deficits.map((d) => fixed(d, 0)).join(' | ')} |`);
  }
}

if (wants('trend')) table('Trend weight against the true morning weight, kg', all, TREND_CANDIDATES, trueWeight, 2);

for (const [name, base] of [
  ['late-maintain', SCENARIOS.maintain],
  ['late-cut', SCENARIOS.cut550],
] as const) {
  if (!wants(name)) continue;
  const scenarios = [
    { ...base, name: 'No late weigh-in' },
    ...LATE_EXTRA_KG.flatMap((extraKg) => LATE_PATTERNS.map((p) => withLateWeighIns(base, p, extraKg))),
  ];
  table(`${base.name}, late weigh-ins: TDEE, kcal`, scenarios, LATE_TDEE_CANDIDATES, trueTdee, 0);
  table(`${base.name}, late weigh-ins: trend weight, kg`, scenarios, LATE_TREND_CANDIDATES, trueWeight, 2);
}

// §10: windows of 21 to 56 days. Scored four weeks later than in §2, so that each window is full.
const windowScenarios = [
  ...all.filter((s) => s !== SCENARIOS.firstWeeks),
  ...FAST_DRIFT_SCENARIOS,
  ...GAP_SCENARIOS,
  ...CORRELATION_SCENARIOS,
];
if (wants('windows')) {
  const scenarios = [...windowScenarios.map(fourWeeksLater), SCENARIOS.firstWeeks];
  table('Windows, scored four weeks later than in §2: TDEE, kcal', scenarios, WINDOW_CANDIDATES, trueTdee, 0);
}
if (wants('windows-early')) table('Windows, days of §2: TDEE, kcal', windowScenarios, WINDOW_CANDIDATES, trueTdee, 0);

if (wants('windows-step')) {
  const step = fourWeeksLater(DRIFT_SCENARIOS.step);
  table(`Windows: ${DRIFT_SCENARIOS.step.name}, four weeks later`, weeksAfter(step, 8), WINDOW_CANDIDATES, trueTdee, 0);
}

if (wants('windows-limits')) {
  const { maintain, cut550, cut825, bulk275, waterSpike } = SCENARIOS;
  const names = Object.keys(WINDOW_CANDIDATES);
  console.log(`\n### Windows: 90 % of the errors are within, kcal\n\n| Scenario | v0 | ${names.join(' | ')} |`);
  console.log(`| --- |${' --- |'.repeat(names.length + 1)}`);
  for (const scenario of [maintain, cut550, cut825, bulk275, waterSpike].map(fourWeeksLater)) {
    const methods: Record<string, Method> = { v0: TDEE_CANDIDATES['v0 today'], ...WINDOW_CANDIDATES };
    const scores = Object.values(scoreMethods(scenario, methods, trueTdee, RUNS));
    console.log(`| ${scenario.name} | ${scores.map((s) => fixed(s.absErrorP90, 0)).join(' | ')} |`);
  }
}

if (wants('windows-target')) {
  const weeks = Array.from({ length: 10 }, (_, i) => i + 1);
  const runs = Math.ceil(RUNS / 3);
  console.log(`\n### Windows: eating exactly the target after 8 weeks at maintenance, goal −550 (${runs} runs)\n`);
  console.log(`| Window | ${weeks.join(' | ')} |\n| --- |${' --- |'.repeat(weeks.length)}`);
  for (const [name, method] of Object.entries(WINDOW_CANDIDATES)) {
    const deficits = deficitWhenEatingTheTarget(method, -550, target, weeks.length, runs, 8);
    console.log(`| ${name} | ${deficits.map((d) => fixed(d, 0)).join(' | ')} |`);
  }
}

// §10: the band. Each cell: median half width in kcal, and how often it holds the true TDEE.
const bandNames = Object.keys(BANDS) as BandName[];
const bandRow = (name: string, { bands, neededKcal }: BandScores) => {
  const cells = ([80, 90] as BandLevel[]).flatMap((level) => [
    ...bandNames.map((band) => {
      const { halfWidthKcal, holds } = bands[band][level];
      return `±${fixed(halfWidthKcal, 0)}, ${fixed(holds * 100, 0)} %`;
    }),
    `±${fixed(neededKcal[level], 0)}`,
  ]);
  console.log(`| ${name} | ${cells.join(' | ')} |`);
};
const bandHead = (title: string, first: string) => {
  const columns = [80, 90].flatMap((level) => [...bandNames.map((n) => `${n}, ${level} %`), `needed for ${level} %`]);
  console.log(`\n### ${title}\n\n| ${first} | ${columns.join(' | ')} |\n| --- |${' --- |'.repeat(columns.length)}`);
};

for (const windowDays of WINDOWS) {
  if (!wants(`band-${windowDays}`)) continue;
  bandHead(`Band, window of ${windowDays} days, scored four weeks later than in §2`, 'Scenario');
  for (const s of [...windowScenarios.map(fourWeeksLater), SCENARIOS.firstWeeks]) bandRow(s.name, scoreBands(s, windowDays, RUNS));
}

if (wants('band-filling')) {
  for (const windowDays of [28, 35, 42]) {
    bandHead(`Band on a cut of 550 while the window of ${windowDays} days fills`, 'Days logged');
    for (const day of [14, 17, 21, 28, 35, 42]) {
      bandRow(`${day}`, scoreBands({ ...SCENARIOS.cut550, from: day, to: day }, windowDays, RUNS * 4));
    }
  }
}
