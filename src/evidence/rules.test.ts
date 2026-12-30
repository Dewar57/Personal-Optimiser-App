// The entries against docs/evidence/: levels, sources and dates cannot drift
// apart (x-15). A failure means: read the register, then change the entry, or
// ask Kuba which of the two is right.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  E1RM_LEG_PRESS_MODERATE_MAX_RTF,
  E1RM_MODERATE_MAX_RTF,
  E1RM_VALIDATION_EVIDENCE,
  e1rmEvidence,
} from '../engines/strength/e1rm.ts';
import * as tdee from '../engines/energy/tdee-regression-v2/config.ts';
import { FOOD_INTAKE_VERSION, LOW_DAY_KCAL } from '../engines/nutrition/foodIntake.ts';
import { ATWATER_KCAL_PER_G, CAFFEINE_REFERENCE_MG } from '../engines/nutrition/foodMath.ts';
import { MACRO_ENERGY_VERSION } from '../engines/nutrition/macroEnergy.ts';
import { NUTRITION_TARGETS_DEFAULT_CONFIG } from '../engines/nutrition/targets-v7.ts';
import type { EvidenceLevel } from '../types/quality.ts';
import { MEASURE_AGAIN_ABOVE_CM } from '../engines/body/measurements.ts';
import { TAPE_PLACES } from './tapePlaces.ts';
import { EVIDENCE, sourcesText, type EvidenceEntry, type EvidenceRule } from './rules.ts';

type Register = 'nutrition' | 'strength' | 'circadian';
const read = (name: string) => readFileSync(`docs/evidence/${name}.md`, 'utf8');
const SUMMARY = read('feature-summary');
const REGISTERS: Readonly<Record<Register, string>> = { nutrition: read('nutrition'), strength: read('strength'), circadian: read('circadian') };

interface Place {
  /** The line in feature-summary.md, and which of its levels: the words in brackets behind it. Null: it has none there. */
  summary: readonly [feature: string, part?: string] | null;
  /** The same in the summary table of the area register. */
  area: readonly [register: Register, feature: string, part?: string] | null;
  /** Sources of that line which the entry leaves out, with the reason. */
  leftOut?: Readonly<Record<string, string>>;
}

const EQUATION = 'the equation itself, published without validation data';
const E1RM_LEFT_OUT = {
  'lesuer-1997': 'about the deadlift: e1rmDeadlift',
  'epley-1985': EQUATION,
  'brzycki-1993': EQUATION,
  'marzagao-2026': 'a candidate for a later version',
};
const E1RM_LOW = 'beyond that, other lifts, own exercises';
const E1RM_AREA_LOW = 'beyond that, or other exercises';

const MACRO_ENERGY = `Food log: energy by macro \`${MACRO_ENERGY_VERSION}\``;

/** Where each rule stands in the registers. A new entry needs its line here. */
const PLACES: Readonly<Record<EvidenceRule, Place>> = {
  tdee: { summary: ['TDEE and forecasts', 'TDEE estimate'], area: ['nutrition', 'Adaptive TDEE estimate'] },
  // No line in the summary table: nutrition.md lists the constants under "Conventions: legacy energy constants" (tested below).
  trendSmoothing: { summary: ['Legacy energy constants', 'convention'], area: null },
  calorieFloor: { summary: ['Legacy energy constants', 'convention'], area: null },
  goalRates: { summary: ['Goal rates'], area: ['nutrition', 'Goal-rate presets'] },
  goalWeightChange: { summary: ['Weekly change of a goal'], area: ['nutrition', 'Weekly change of a goal'] },
  protein: { summary: ['Protein target'], area: ['nutrition', 'Protein target', 'range'] },
  proteinInCut: { summary: ['Protein in a cut'], area: ['nutrition', 'Protein in cut mode'] },
  fatMinimum: { summary: ['Fat floor', '0.8 g/kg minimum'], area: ['nutrition', 'Fat floor', '0.8 g/kg minimum'] },
  fatDayType: {
    summary: ['Fat floor', 'day-type values, convention'],
    area: ['nutrition', 'Fat floor', 'day-type values, convention'],
    leftOut: { 'whittaker-2021': 'about the minimum', 'wang-2005': 'about the minimum' },
  },
  carbs: {
    summary: ['Carbohydrate target', 'convention'],
    area: ['nutrition', 'Carbohydrate target', 'convention'],
    leftOut: { 'efsa-2010-fibre': 'named only to say that its range is not used' },
  },
  fibre: { summary: ['Fibre'], area: ['nutrition', 'Fibre'], leftOut: { 'efsa-2010-fibre': 'fibreReference' } },
  fibreReference: { summary: ['Fibre'], area: ['nutrition', 'Fibre'], leftOut: { 'reynolds-2019': 'fibre' } },
  macroEnergy: { summary: [MACRO_ENERGY, 'convention'], area: ['nutrition', MACRO_ENERGY, 'convention'] },
  water: {
    summary: ['Water', 'target'],
    area: ['nutrition', 'Hydration copy', 'per-kg target'],
    leftOut: { 'efsa-2010-water': 'waterReference' },
  },
  waterReference: {
    summary: ['Water', 'reference'],
    area: ['nutrition', 'Hydration copy', 'EFSA reference'],
    leftOut: { 'kraft-2010': 'water', 'judelson-2007': 'water' },
  },
  caffeineReference: {
    summary: ['Caffeine (D17)', 'references'],
    area: ['nutrition', 'Caffeine (D17)', '400 mg/day and 200 mg single-dose references'],
    leftOut: { 'guest-2021': 'about the performance dose' },
  },
  mateSpread: {
    summary: ['Yerba mate (D36, M3g)', 'even spread over the session, convention'],
    area: ['nutrition', 'Yerba mate (D36, M3g)', 'even spread over the session, convention'],
  },
  creatineWeight: {
    summary: ['Creatine and body water (M3g)'],
    area: ['nutrition', 'Creatine and body water (M3g)', 'weight rises; water rises in the first weeks'],
  },
  creatineWeightOnePerson: {
    summary: ['Creatine and body water (M3g)', 'size and timing for one person'],
    area: ['nutrition', 'Creatine and body water (M3g)', 'size and timing for one person'],
  },
  theanineBloodPressure: {
    summary: ['L-theanine with caffeine (D36, M3g)', 'blood pressure'],
    area: ['nutrition', 'Supplement ingredients (D36, amends D16)', 'blood pressure'],
    leftOut: { 'baba-2021': 'about sleep: theanineSleep' },
  },
  theanineSleep: {
    summary: ['L-theanine with caffeine (D36, M3g)', 'the sleep trial'],
    area: ['circadian', 'L-theanine with caffeine (D36)', 'the sleep trial'],
    leftOut: { 'haskell-2008': 'about blood pressure: theanineBloodPressure' },
  },
  theanineUnknown: {
    summary: ['L-theanine with caffeine (D36, M3g)', 'jitteriness, crash, any effect on caffeine clearance'],
    area: ['nutrition', 'Supplement ingredients (D36, amends D16)', 'jitteriness, crash, any effect on caffeine clearance'],
    leftOut: { 'baba-2021': 'about sleep: theanineSleep' },
  },
  tapePlace: {
    summary: ['Body measurements: how to (M3g)', 'convention'],
    area: ['nutrition', 'Body measurements: how to measure (M3g)', 'measuring protocol, convention'],
    leftOut: { 'agarwal-2009': 'tapeTiming', 'freitas-2017': 'tapeTiming', 'marchetti-2020': 'tapeTiming' },
  },
  tapeTiming: {
    summary: ['Body measurements: how to (M3g)', 'effect of eating and training'],
    area: ['nutrition', 'Body measurements: how to measure (M3g)', 'eating and training change the reading'],
    leftOut: { 'who-2011-waist': 'tapePlace', 'nhanes-anthropometry': 'tapePlace' },
  },
  tapeError: {
    summary: ['Body measurements: tape error (M3g)'],
    area: ['nutrition', 'Body measurements: tape error (M3g)', 'size of the error when a healthy adult self-measures'],
  },
  tapeFrequency: {
    summary: ['Body measurements: how often (M3g)', 'convention'],
    area: ['nutrition', 'Body measurements: how often (M3g)', 'convention'],
  },
  tapeMeasureAgain: {
    summary: ['Body measurements: "measure again?" (M3g)', 'convention'],
    area: ['nutrition', 'Body measurements: "measure again?" (M3g)', 'convention'],
  },
  volumeCounting: { summary: ['Weekly volume', 'counting, shape'], area: ['strength', 'Weekly volume per muscle'] },
  volumeReference: {
    summary: ['Weekly volume', '≥ 10/wk'],
    area: ['strength', 'Hypertrophy volume reference', '≥ 10/wk'],
    leftOut: { 'pelland-2026': 'about the shape', 'schoenfeld-2017-volume': 'about the shape' },
  },
  // feature-summary.md calls both "conventions" in the text of Weekly volume, without a level.
  hardSet: { summary: null, area: ['strength', 'Hard-set threshold'] },
  dropSets: { summary: null, area: ['strength', 'Drop sets in volume'] },
  rest: { summary: ['Rest timer'], area: ['strength', 'Rest between sets'] },
  progressFlag: {
    summary: ['Progress flag (`stall-v1`)'],
    area: ['strength', 'Progress flag (`stall-v1`)', 'heuristic; window and session count are conventions'],
  },
  e1rmValidated: {
    summary: ['Estimated 1RM', 'bench press ≤ 10 reps to failure, leg press ≤ 5'],
    area: ['strength', 'Estimated 1RM', 'bench press ≤ 10 reps to failure, leg press ≤ 5'],
    leftOut: E1RM_LEFT_OUT,
  },
  e1rmExtended: { summary: ['Estimated 1RM', E1RM_LOW], area: ['strength', 'Estimated 1RM', E1RM_AREA_LOW], leftOut: E1RM_LEFT_OUT },
  e1rmDeadlift: {
    summary: ['Estimated 1RM', E1RM_LOW],
    area: ['strength', 'Estimated 1RM', E1RM_AREA_LOW],
    leftOut: { 'reynolds-2006': 'did not test the deadlift', 'epley-1985': EQUATION, 'brzycki-1993': EQUATION, 'marzagao-2026': 'a candidate for a later version' },
  },
  e1rmManyReps: { summary: ['Estimated 1RM', E1RM_LOW], area: ['strength', 'Estimated 1RM', E1RM_AREA_LOW], leftOut: E1RM_LEFT_OUT },
  e1rmLegPressManyReps: { summary: ['Estimated 1RM', E1RM_LOW], area: ['strength', 'Estimated 1RM', E1RM_AREA_LOW], leftOut: E1RM_LEFT_OUT },
};

const RULES = Object.keys(EVIDENCE) as EvidenceRule[];
const entry = (rule: EvidenceRule): EvidenceEntry => EVIDENCE[rule];
const isDefined = <T>(value: T | undefined): value is T => value !== undefined;

/** The cells of the one table line that starts with `feature`. */
function line(text: string, feature: string): string[] {
  const found = text
    .split('\n')
    .filter((l) => l.startsWith('|'))
    .map((l) => l.split(/(?<!\\)\|/).slice(1, -1).map((cell) => cell.trim()))
    .filter(([first]) => first === feature);
  if (found.length !== 1 || !found[0]) throw new Error(`${String(found.length)} lines for "${feature}"`);
  return found[0];
}

/** "high (≥ 10/wk); moderate (counting, shape)" → each level with the words in its brackets. "convention" is `unknown` (README.md). */
function levels(cell: string): { level: string; part: string | undefined }[] {
  return cell.split(/;\s*(?=(?:high|moderate|low|unknown|convention)\b)/).map((text) => {
    const m = /^(high|moderate|low|unknown|convention)(?: \((.*)\))?$/.exec(text.trim());
    if (!m?.[1]) throw new Error(`Cannot read the level "${text}"`);
    return { level: m[1] === 'convention' ? 'unknown' : m[1], part: m[2] };
  });
}

function levelOf(cell: string, part: string | undefined): string {
  const found = levels(cell).filter((l) => l.part === part);
  if (found.length !== 1 || !found[0]) throw new Error(`"${cell}" has no single level for "${part ?? 'the whole line'}"`);
  return found[0].level;
}

/** The text of a source, whose heading may name several. */
function section(text: string, id: string): string {
  const found = text.split(/^(?=##)/m).filter((s) => (/^### (.*)/.exec(s)?.[1] ?? '').split(', ').includes(id));
  if (found.length !== 1 || !found[0]) throw new Error(`${String(found.length)} sections for ${id}`);
  return found[0];
}

const registerOf = (id: string): string => {
  const found = Object.values(REGISTERS).filter((text) => new RegExp(`^### (.*, )?${id}(,|$)`, 'm').test(text));
  if (found.length !== 1 || !found[0]) throw new Error(`${id} stands in ${String(found.length)} registers`);
  return found[0];
};

/**
 * The last day the register names for a source: the day all citations were
 * verified, a later one the head gives for it ("(a-1 to c-3) on …", "(a-1,
 * b-2) on …", "a-1 was read in full on …"), or one in its own section.
 */
function checkedOn(id: string): string {
  const text = registerOf(id);
  const head = (text.split(/^## /m)[0] ?? '').replace(/\s+/g, ' ');
  const first = /[Cc]itations were verified on (\d{4}-\d\d-\d\d)/.exec(head)?.[1];
  if (first === undefined) throw new Error('The head of the register gives no date');
  const order = [...text.matchAll(/^### (.*)$/gm)].flatMap((m) => (m[1] ?? '').split(', '));
  const isNamed = (names: string) => {
    const [from, to] = names.split(' to ');
    if (from !== undefined && to !== undefined) {
      const [a, b, x] = [order.indexOf(from), order.indexOf(to), order.indexOf(id)];
      if (a < 0 || b < 0) throw new Error(`Unknown source in "${names}"`);
      return a <= x && x <= b;
    }
    return names.split(', ').includes(id);
  };
  const inHead = [...head.matchAll(/\(([^()]*)\) on (\d{4}-\d\d-\d\d)/g)].filter((m) => isNamed(m[1] ?? '')).map((m) => m[2]);
  const inFull = new RegExp(`${id} was read in full on (\\d{4}-\\d\\d-\\d\\d)`).exec(head)?.[1];
  const own = [...section(text, id).replace(/\s+/g, ' ').matchAll(/(?:read|checked|verified)\b[^.]*? on (\d{4}-\d\d-\d\d)/g)].map((m) => m[1]);
  return [first, ...inHead, inFull, ...own].filter(isDefined).sort().at(-1) ?? first;
}

describe('evidence entries against the registers', () => {
  it.each(RULES)('%s has the level of the registers', (rule) => {
    const { summary, area } = PLACES[rule];
    if (summary) expect(levelOf(line(SUMMARY, summary[0])[2] ?? '', summary[1]), 'feature-summary.md').toBe(entry(rule).level);
    if (area) expect(levelOf(line(REGISTERS[area[0]], area[1])[2] ?? '', area[2]), `${area[0]}.md`).toBe(entry(rule).level);
    expect(summary ?? area).not.toBeNull();
  });

  it.each(RULES)('%s names the sources of the register, or says why not', (rule) => {
    const { area, leftOut = {} } = PLACES[rule];
    const cell = area ? (line(REGISTERS[area[0]], area[1])[3] ?? '') : 'none';
    // "none for the frequency; … for the reasoning" names no source of the rule; "(waist only)" is a remark.
    const inRegister = /^none\b/.test(cell) ? [] : cell.replace(/ \([^()]*\)/g, '').split(', ');
    expect([...entry(rule).sources, ...Object.keys(leftOut)].sort()).toEqual([...inRegister].sort());
  });

  it.each(RULES)('%s was checked on the day the register gives', (rule) => {
    const { sources, checkedOn: date } = entry(rule);
    expect(date).toBe(sources.map(checkedOn).sort().at(-1) ?? null);
  });

  it('lists the constants without a line of their own as conventions', () => {
    for (const constant of ['`alpha` (trend-weight smoothing)', '`calFloor` (daily kcal floor)']) {
      expect(line(REGISTERS.nutrition, constant)[2]).toMatch(/^Trenda convention\./);
    }
  });

  it('reads levels and dates as they are written', () => {
    expect(levels('high (≥ 10/wk); moderate (counting, shape)')).toEqual([
      { level: 'high', part: '≥ 10/wk' },
      { level: 'moderate', part: 'counting, shape' },
    ]);
    expect(() => levels('strong')).toThrow();
    expect(checkedOn('morton-2018')).toBe('2026-12-16');
    expect(checkedOn('seale-1997')).toBe('2026-12-20');
    expect(checkedOn('trexler-2014')).toBe('2026-12-16');
  });
});

describe('evidence entries', () => {
  it.each(RULES)('%s names only its own sources and is ready to continue', (rule) => {
    const { sentence, sources } = entry(rule);
    for (const [id] of sentence.matchAll(/[a-z]+-\d{4}\b/g)) expect(sources).toContain(id);
    expect(sentence).toMatch(/\S/);
    expect(sentence).not.toMatch(/^\s|[\s.]$/);
  });

  it('keep the same numbers as the engines', () => {
    expect(EVIDENCE.e1rmManyReps.sentence).toContain(`no more than ${String(E1RM_MODERATE_MAX_RTF)} reps`);
    expect(EVIDENCE.e1rmLegPressManyReps.sentence).toContain(`Above ${String(E1RM_LEG_PRESS_MODERATE_MAX_RTF)} reps`);
    expect(EVIDENCE.protein.sentence).toContain(`${String(NUTRITION_TARGETS_DEFAULT_CONFIG.proteinGPerKgRange[0])} g/kg`);
    expect(EVIDENCE.fatMinimum.sentence).toContain(`${String(NUTRITION_TARGETS_DEFAULT_CONFIG.macros.minFatPerKg)} g/kg`);
    expect(EVIDENCE.caffeineReference.sentence).toContain(`up to ${String(CAFFEINE_REFERENCE_MG)} mg`);
    expect(line(REGISTERS.nutrition, 'Caffeine (D17)')[1]).toContain(`up to ${String(CAFFEINE_REFERENCE_MG)} mg/day`);
  });

  it('keep the factors of the energy by macro of the register', () => {
    const { proteinG, carbsG, fatG, fibreG, alcoholG } = ATWATER_KCAL_PER_G;
    expect(proteinG).toBe(carbsG);
    const text = (named: string) => `${String(proteinG)} kcal per g of protein and ${named}, ${String(fatG)} of fat`;
    expect(EVIDENCE.macroEnergy.sentence).toContain(`${text('carbohydrate')} and ${String(fibreG)} of fibre`);
    expect(line(REGISTERS.nutrition, MACRO_ENERGY)[1]).toContain(`${text('carbohydrate')}, ${String(fibreG)} of fibre`);
    expect(line(REGISTERS.nutrition, MACRO_ENERGY)[1]).toContain(`at ${String(alcoholG)} kcal per g`);
    expect(line(SUMMARY, MACRO_ENERGY)[1]).toContain(`${[proteinG, carbsG, fatG, fibreG].join('/')} kcal/g`);
  });

  it('keep the low day and the version of the food log of the register', () => {
    expect(line(REGISTERS.nutrition, 'Low day')[1]).toMatch(new RegExp(`^less than ${String(LOW_DAY_KCAL)} kcal`));
    expect(line(SUMMARY, `Food log: day rules \`${FOOD_INTAKE_VERSION}\` (M3d, M3g)`)[1]).toContain(`less than ${String(LOW_DAY_KCAL)} kcal`);
    expect(line(REGISTERS.nutrition, `Food log: day rules \`${FOOD_INTAKE_VERSION}\` (M3d, M3g)`)[1]).toContain(`less than ${String(LOW_DAY_KCAL)} kcal`);
  });

  it('keep the window, the limits and the confidence rule of the TDEE of the register', () => {
    const value = (constant: string) => line(REGISTERS.nutrition, constant)[1];
    expect(value('TDEE window')).toBe(`${String(tdee.TDEE_WINDOW_DAYS)} calendar days`);
    expect(value('TDEE limits')).toBe(
      `${String(tdee.TDEE_MIN_WEIGH_INS)} weigh-ins, ${String(tdee.TDEE_MIN_LOGGED_INTAKES)} logged intakes, ` +
        `${String(tdee.TDEE_MIN_SPAN_DAYS)} days between the first and the last weigh-in`,
    );
    expect(value('Age of the last entry')).toBe(
      `last weigh-in and last logged intake at most ${String(tdee.TDEE_MAX_AGE_DAYS)} days before the day of the estimate`,
    );
    expect(value('Moderate TDEE confidence')).toBe(
      `${String(tdee.TDEE_MODERATE_MIN_WEIGH_INS)} weigh-ins and ${String(tdee.TDEE_MODERATE_MIN_LOGGED_INTAKES)} logged intakes`,
    );
    expect(value('Weigh-ins far from the line')).toContain(`limit ${String(tdee.HUBER_LIMIT)} × scale, scale at least ${String(tdee.MIN_SCALE_KG)} kg`);
    expect(value('Trend weight')).toContain(`alpha ${String(tdee.TDEE_REGRESSION_DEFAULT_CONFIG.alpha)} per calendar day`);
  });

  it('keep the tape limits and frequencies of the register', () => {
    const { torso, limb } = MEASURE_AGAIN_ABOVE_CM;
    expect(EVIDENCE.tapeMeasureAgain.sentence).toContain(`more than ${torso.toFixed(1)} cm apart, or two of a limb more than ${limb.toFixed(1)} cm`);
    expect(line(REGISTERS.nutrition, '"Measure again?", waist, chest, shoulders')[1]).toBe(`difference above ${torso.toFixed(1)} cm`);
    expect(line(REGISTERS.nutrition, '"Measure again?", limbs')[1]).toBe(`difference above ${limb.toFixed(1)} cm`);
    expect(line(REGISTERS.nutrition, 'Frequency')[1]).toBe('waist 7 days; limbs, chest and shoulders 14 to 28 days');
    for (const [name, { often }] of Object.entries(TAPE_PLACES)) expect(often, name).toBe(name === 'waist' ? 'Once a week' : 'Every 2 to 4 weeks');
  });

  it('name a protocol for a place only where the register does', () => {
    const places = { waist: 'Waist', chest: 'Chest', shoulders: 'Shoulders', upperArm: 'Upper arm', upperArmFlexed: 'Upper arm, flexed', forearm: 'Forearm', thigh: 'Thigh', calf: 'Calf' };
    for (const [name, { source }] of Object.entries(TAPE_PLACES)) {
      const status = line(REGISTERS.nutrition, places[name as keyof typeof places])[2] ?? '';
      const protocol = /^App convention: no protocol was read/.test(status) ? null : /^WHO/.test(status) ? 'who-2011-waist' : 'nhanes-anthropometry';
      expect(source, name).toBe(protocol);
    }
  });

  it('give the 1RM estimate its levels by exercise and reps', () => {
    const cases: [keyof typeof E1RM_VALIDATION_EVIDENCE, number, EvidenceLevel][] = [
      ['validated', 10, 'moderate'],
      ['validated', 11, 'low'],
      ['validatedLegPress', 5, 'moderate'],
      ['validatedLegPress', 6, 'low'],
      ['extended', 5, 'low'],
    ];
    for (const [validation, reps, level] of cases) expect(e1rmEvidence(validation, reps)).toBe(level);
  });

  it('write several sources with commas', () => {
    expect(sourcesText('water')).toBe('kraft-2010, judelson-2007');
    expect(sourcesText('carbs')).toBe('');
  });
});
