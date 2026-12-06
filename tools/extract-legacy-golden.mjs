// Generates golden (characterization) fixtures from the legacy Trenda MathEngine.
//
// Usage: node tools/extract-legacy-golden.mjs <path/to/legacy/index.html> <out.json>
//
// The legacy engine is extracted verbatim from index.html and executed as-is,
// so the TypeScript port can be tested against its exact numerical behaviour
// before any algorithm changes are made (see docs/spec.md, Milestone 1).

import { readFileSync, writeFileSync } from 'node:fs';

const [, , htmlPath, outPath] = process.argv;
if (!htmlPath || !outPath) {
  console.error('Usage: node tools/extract-legacy-golden.mjs <index.html> <out.json>');
  process.exit(1);
}

const html = readFileSync(htmlPath, 'utf8').replace(/\r\n/g, '\n');

function sliceBetween(src, startMarker, endMarker) {
  const start = src.indexOf(startMarker);
  if (start < 0) throw new Error(`Marker not found: ${startMarker}`);
  const end = src.indexOf(endMarker, start);
  if (end < 0) throw new Error(`End marker not found after: ${startMarker}`);
  return src.slice(start, end + endMarker.length);
}

const configSrc = sliceBetween(html, 'const DEFAULT_CONFIG = {', '};');
const engineSrc = sliceBetween(html, 'const MathEngine = {', '\n        };');

// eslint-disable-next-line no-new-func
const { DEFAULT_CONFIG, MathEngine } = new Function(
  `${configSrc}\n${engineSrc}\nreturn { DEFAULT_CONFIG, MathEngine };`,
)();

// --- Deterministic synthetic data ------------------------------------------

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isoDate(start, offsetDays) {
  const d = new Date(`${start}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

/**
 * days: number of days
 * startWt: kg, kgPerWeek: true trend slope
 * cal: (dayIndex) => kcal | null
 * noiseKg: amplitude of daily water noise
 */
function makeLogs({ days, startWt, kgPerWeek, cal, noiseKg, seed, waistEvery = 0, startWaist = 85, extra = () => ({}) }) {
  const rnd = mulberry32(seed);
  const logs = [];
  for (let i = 0; i < days; i++) {
    const trueWt = startWt + (kgPerWeek / 7) * i;
    const wt = Math.round((trueWt + (rnd() - 0.5) * 2 * noiseKg) * 10) / 10;
    const entry = { date: isoDate('2026-01-05', i), wt, cal: cal(i), training: i % 7 === 0 || i % 7 === 2 || i % 7 === 4 };
    if (waistEvery && i % waistEvery === 0) entry.waist = Math.round((startWaist + (kgPerWeek / 7) * i * 0.8) * 10) / 10;
    Object.assign(entry, extra(i, entry));
    logs.push(entry);
  }
  return logs;
}

const scenarios = {
  maintenance_flat: makeLogs({
    days: 42, startWt: 80, kgPerWeek: 0, cal: () => 2500, noiseKg: 0.4, seed: 1, waistEvery: 7,
  }),
  deficit_half_kg_week: makeLogs({
    days: 56, startWt: 85, kgPerWeek: -0.5, cal: () => 2000, noiseKg: 0.5, seed: 2, waistEvery: 7,
  }),
  weekend_pattern: makeLogs({
    days: 42, startWt: 80, kgPerWeek: -0.2,
    cal: (i) => ((i % 7 === 5 || i % 7 === 6) ? 3100 : 2100),
    noiseKg: 0.4, seed: 3,
  }),
  // Missing calories on several consecutive days, including high-intake weekend days.
  // Exercises the median-of-7 imputation, including imputation from already-imputed values.
  missing_calorie_run: makeLogs({
    days: 42, startWt: 80, kgPerWeek: -0.3,
    cal: (i) => ((i >= 19 && i <= 24) ? null : ((i % 7 === 5 || i % 7 === 6) ? 3100 : 2100)),
    noiseKg: 0.4, seed: 4,
  }),
  // A single +1.6 kg spike (e.g. high-sodium dinner) on day 20.
  water_spike: makeLogs({
    days: 42, startWt: 80, kgPerWeek: -0.3, cal: () => 2200, noiseKg: 0.3, seed: 5,
    extra: (i, e) => (i === 20 ? { wt: Math.round((e.wt + 1.6) * 10) / 10 } : {}),
  }),
};

// Gaps in dates (missed weigh-ins) - remove some days entirely.
scenarios.date_gaps = makeLogs({
  days: 49, startWt: 82, kgPerWeek: -0.4, cal: () => 2100, noiseKg: 0.4, seed: 6,
}).filter((_, i) => ![10, 11, 12, 30].includes(i));

// --- Run legacy engine -----------------------------------------------------

const targetCases = [
  { tdee: 2600, goalOffset: -550, shiftPercent: 0, calFloor: 1500 },
  { tdee: 2600, goalOffset: -550, shiftPercent: 0.2, calFloor: 1500 },
  { tdee: 2000, goalOffset: -550, shiftPercent: 0.3, calFloor: 1500 },
  { tdee: 1900, goalOffset: -550, shiftPercent: 0, calFloor: 1500 },
  { tdee: 2800, goalOffset: 300, shiftPercent: 0.1, calFloor: 1500 },
];

const macroCases = [
  { weight: 80, targetCalories: 2100, isBulking: false, isTrainingDay: true, proteinMultiplier: 1.6 },
  { weight: 80, targetCalories: 2100, isBulking: false, isTrainingDay: false, proteinMultiplier: 1.6 },
  { weight: 80, targetCalories: 3000, isBulking: true, isTrainingDay: true, proteinMultiplier: 2.0 },
  { weight: 80, targetCalories: 3000, isBulking: true, isTrainingDay: false, proteinMultiplier: 2.0 },
  { weight: 95, targetCalories: 1500, isBulking: false, isTrainingDay: false, proteinMultiplier: 2.4 },
];

const round = (v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v);

const out = {
  meta: {
    source: 'Trenda legacy index.html MathEngine (executed verbatim)',
    algorithmVersion: 'legacy-ewma-v0',
    generatedAt: new Date().toISOString(),
    defaultConfig: DEFAULT_CONFIG,
    note: 'Numbers rounded to 6 decimals. Port must match within 1e-6 before any algorithm change.',
  },
  processEWMA: Object.fromEntries(
    Object.entries(scenarios).map(([name, logs]) => {
      const processed = MathEngine.processEWMA(logs, DEFAULT_CONFIG);
      return [name, {
        input: logs,
        output: processed.map((p) => ({
          date: p.date,
          effectiveCal: round(p.effectiveCal),
          trendWt: round(p.trendWt),
          trendCal: round(p.trendCal),
          trendWaist: round(p.trendWaist),
          tdee: round(p.tdee),
        })),
      }];
    }),
  ),
  calculateTargets: targetCases.map((c) => ({
    input: c,
    output: MathEngine.calculateTargets(c.tdee, c.goalOffset, c.shiftPercent, c.calFloor),
  })),
  calculateMacros: macroCases.map((c) => ({
    input: c,
    output: MathEngine.calculateMacros(c.weight, c.targetCalories, c.isBulking, c.isTrainingDay, c.proteinMultiplier, DEFAULT_CONFIG),
  })),
};

writeFileSync(outPath, JSON.stringify(out, null, 2));

// Short human summary
for (const [name, s] of Object.entries(out.processEWMA)) {
  const last = s.output[s.output.length - 1];
  const tdees = s.output.map((o) => o.tdee).filter((t) => t != null);
  console.log(
    `${name.padEnd(22)} days=${String(s.output.length).padStart(2)}  final TDEE=${Math.round(last.tdee)}  ` +
    `TDEE range over series=${Math.round(Math.min(...tdees))}..${Math.round(Math.max(...tdees))}`,
  );
}
console.log(`Wrote ${outPath}`);
