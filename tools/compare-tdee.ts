// Prints the tables of docs/plans/2026-12-28-tdee-fix.md §2 as markdown:
// TDEE methods and trend weights scored on simulated people with a known truth.
// Not part of CI, which runs src/engines/energy/accuracy.test.ts instead.
//
// Usage (Node 22.18 or newer): node tools/compare-tdee.ts [tdee|step|target|trend|late-maintain|late-cut] [runs]
// Without a part it prints all of them. The parts can run at the same time.
import { calculateTargets } from '../src/engines/energy/legacy-ewma-v0/calculateTargets.ts';
import { LEGACY_DEFAULT_CONFIG } from '../src/engines/energy/legacy-ewma-v0/config.ts';
import {
  LATE_TDEE_CANDIDATES,
  LATE_TREND_CANDIDATES,
  TDEE_CANDIDATES,
  TREND_CANDIDATES,
} from '../src/test/energyCandidates.ts';
import {
  deficitWhenEatingTheTarget,
  DRIFT_SCENARIOS,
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

if (wants('step')) {
  const { step } = DRIFT_SCENARIOS;
  const weeksAfterStep = [0, 1, 2, 3, 4].map((week) => ({
    ...step,
    name: `Week ${week + 1} after the step`,
    from: step.from + week * 7,
    to: step.from + week * 7 + 6,
  }));
  table(step.name, weeksAfterStep, TDEE_CANDIDATES, trueTdee, 0);
}

if (wants('target')) {
  const target = (tdeeKcal: number, goalOffsetKcal: number) =>
    calculateTargets(tdeeKcal, goalOffsetKcal, LEGACY_DEFAULT_CONFIG.calFloor)?.targetKcal ?? tdeeKcal + goalOffsetKcal;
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
