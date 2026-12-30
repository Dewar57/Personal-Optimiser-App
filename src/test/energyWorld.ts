// A simulated person whose true TDEE and true weight are known, so that a TDEE
// method can be scored against the truth (docs/plans/2026-12-28-tdee-fix.md §2, §5).
// Synthetic data only: every constant here is an assumption, none is Kuba's.
import { addDays } from '../engines/calendar.ts';

/** Day 1 is a Monday, so days 6 and 7 of each week are the weekend. */
export const WORLD_START_DATE = '2026-01-05';
export const START_TDEE_KCAL = 2700;
export const START_WEIGHT_KG = 82;
/** Energy per kg of body weight, the same value the engine uses. */
export const TRUE_KCAL_PER_KG = 7700;
export const INTAKE_SD_KCAL = 200;
export const WATER_NOISE_SD_KG = 0.5;
/** Correlation of the water noise from one day to the next, unless the scenario says otherwise. */
export const WATER_NOISE_CORRELATION = 0.6;

/**
 * What the food and drink logged before a late weigh-in misses, compared with
 * the extra weight on the scale. Sweat, breath and the toilet took weight away
 * again; something eaten or drunk was not logged.
 */
export const LATE_LOG_ERROR = {
  sweatAndBreathKg: 0.1,
  toilet: { chance: 0.5, kg: 0.25 },
  notLogged: { chance: 0.3, kg: 0.25 },
} as const;

export interface WorldDay {
  /** 1 is the first day. */
  day: number;
  date: string;
  trueTdeeKcal: number;
  /** Weight in the morning, before food and without the water noise. */
  trueWeightKg: number;
  eatenKcal: number;
  /** What the scale showed; null without a weigh-in. */
  weighInKg: number | null;
  /** The weigh-in came after food or drink. */
  late: boolean;
  /** Food and drink logged before a late weigh-in; 0 on other days. */
  loggedBeforeWeighInKg: number;
  /** Null when nothing was logged. */
  loggedIntakeKcal: number | null;
}

export interface Scenario {
  name: string;
  /** Days whose estimates are scored, both included. The world ends with `to`. */
  from: number;
  to: number;
  /** Planned intake minus the TDEE of day 1: the person does not notice a drift. */
  goalKcal: (day: number) => number;
  waterNoiseSdKg?: number;
  /** Correlation of that noise from one day to the next. */
  waterNoiseCorrelation?: number;
  /** True TDEE minus the TDEE of day 1. */
  tdeeShiftKcal?: (day: number) => number;
  /** SD of a random change of the true TDEE over a week, added up day by day. */
  tdeeWanderKcalPerWeek?: number;
  /** How much more is eaten on a weekend day than on a weekday, with the same mean. */
  weekendExtraKcal?: number;
  /** Share of weigh-ins, and of weekend intakes, that are not logged. */
  gaps?: { weighIns: number; weekendIntakes: number };
  /** Extra water that falls to zero on a straight line. */
  waterSpike?: { day: number; kg: number; days: number };
  late?: { extraKg: number; pattern: LatePattern };
}

/** Is the weigh-in of this day late? `chance` is random, between 0 and 1. */
export type LatePattern = (day: number, chance: number) => boolean;

export const isWeekend = (day: number): boolean => (day - 1) % 7 >= 5;

/** mulberry32, as in tools/extract-legacy-golden.mjs. */
export function randomNumbers(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal numbers (Box–Muller). */
export function normalNumbers(seed: number): () => number {
  const random = randomNumbers(seed);
  return () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
}

/**
 * One simulated person. A weigh-in in the morning shows what was eaten up to
 * the day before. Each source of chance has its own numbers, so two scenarios
 * with the same `seed` differ only in what the scenario changes.
 *
 * `eat` may choose the intake of a day from the days so far; the last of them
 * is today, with its weigh-in and without food. Null keeps the plan.
 */
export function simulate(
  scenario: Scenario,
  seed: number,
  eat: (days: readonly WorldDay[]) => number | null = () => null,
): WorldDay[] {
  const stream = (n: number) => seed * 16 + n;
  const water = normalNumbers(stream(1));
  const intake = normalNumbers(stream(2));
  const wander = normalNumbers(stream(3));
  const weighInGap = randomNumbers(stream(4));
  const intakeGap = randomNumbers(stream(5));
  const lateChance = randomNumbers(stream(6));
  const toilet = randomNumbers(stream(7));
  const notLogged = randomNumbers(stream(8));

  const noiseSd = scenario.waterNoiseSdKg ?? WATER_NOISE_SD_KG;
  const correlation = scenario.waterNoiseCorrelation ?? WATER_NOISE_CORRELATION;
  const { gaps, late, waterSpike } = scenario;
  const weekendExtra = scenario.weekendExtraKcal ?? 0;
  const days: WorldDay[] = [];
  let trueWeightKg = START_WEIGHT_KG;
  let wandered = 0;
  let noiseKg = 0;

  for (let day = 1; day <= scenario.to; day++) {
    noiseKg =
      day === 1
        ? noiseSd * water()
        : correlation * noiseKg + noiseSd * Math.sqrt(1 - correlation ** 2) * water();
    if (day > 1) wandered += ((scenario.tdeeWanderKcalPerWeek ?? 0) / Math.sqrt(7)) * wander();
    const spikeAge = waterSpike ? day - waterSpike.day : -1;
    const spikeKg = waterSpike && spikeAge >= 0 ? Math.max(0, waterSpike.kg * (1 - spikeAge / waterSpike.days)) : 0;

    const isLate = late?.pattern(day, lateChance()) ?? false;
    const extraKg = isLate && late ? late.extraKg : 0;
    const logErrorKg =
      LATE_LOG_ERROR.sweatAndBreathKg +
      (toilet() < LATE_LOG_ERROR.toilet.chance ? LATE_LOG_ERROR.toilet.kg : 0) -
      (notLogged() < LATE_LOG_ERROR.notLogged.chance ? LATE_LOG_ERROR.notLogged.kg : 0);

    const weighInMissing = weighInGap() < (gaps?.weighIns ?? 0);
    const intakeMissing = intakeGap() < (gaps?.weekendIntakes ?? 0) && isWeekend(day);
    const trueTdeeKcal = START_TDEE_KCAL + (scenario.tdeeShiftKcal?.(day) ?? 0) + wandered;
    const plannedKcal =
      START_TDEE_KCAL +
      scenario.goalKcal(day) +
      weekendExtra * (isWeekend(day) ? 5 / 7 : -2 / 7) +
      INTAKE_SD_KCAL * intake();

    const today: WorldDay = {
      day,
      date: addDays(WORLD_START_DATE, day - 1),
      trueTdeeKcal,
      trueWeightKg,
      eatenKcal: 0,
      weighInKg: weighInMissing ? null : trueWeightKg + noiseKg + spikeKg + extraKg,
      late: isLate,
      loggedBeforeWeighInKg: isLate ? extraKg + logErrorKg : 0,
      loggedIntakeKcal: null,
    };
    days.push(today);
    today.eatenKcal = eat(days) ?? plannedKcal;
    if (!intakeMissing) today.loggedIntakeKcal = today.eatenKcal;
    trueWeightKg += (today.eatenKcal - trueTdeeKcal) / TRUE_KCAL_PER_KG;
  }
  return days;
}

/**
 * One value per day, each from the data up to that day; null where a method
 * does not answer. Days before `from` are not needed: they may be null.
 */
export type Method = (days: readonly WorldDay[], from?: number) => (number | null)[];

export interface Score {
  /** Mean of estimate minus truth. */
  bias: number;
  meanAbsError: number;
  /** 90 % of the errors are at most this far from the truth, either way. */
  absErrorP90: number;
  /** Share of the scored days with an estimate, 0 to 1. Without one, the errors are NaN. */
  answered: number;
}

export const trueTdee = (d: WorldDay): number => d.trueTdeeKcal;
export const trueWeight = (d: WorldDay): number => d.trueWeightKg;

const mean = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** Scores methods on the same `runs` simulated people. */
export function scoreMethods<K extends string>(
  scenario: Scenario,
  methods: Readonly<Record<K, Method>>,
  truth: (d: WorldDay) => number,
  runs: number,
): Record<K, Score> {
  const names = Object.keys(methods) as K[];
  const sums = names.map((name) => ({ name, method: methods[name], errors: [] as number[], days: 0 }));
  for (let seed = 1; seed <= runs; seed++) {
    const days = simulate(scenario, seed);
    for (const sum of sums) {
      const estimates = sum.method(days, scenario.from);
      for (const d of days) {
        if (d.day < scenario.from) continue;
        sum.days += 1;
        const estimate = estimates[d.day - 1] ?? null;
        if (estimate === null) continue;
        sum.errors.push(estimate - truth(d));
      }
    }
  }
  return Object.fromEntries(
    sums.map(({ name, errors, days }): [K, Score] => {
      const absErrors = Float64Array.from(errors, Math.abs).sort();
      return [
        name,
        {
          bias: mean(errors),
          meanAbsError: mean([...absErrors]),
          absErrorP90: absErrors[Math.ceil(absErrors.length * 0.9) - 1] ?? NaN,
          answered: errors.length / days,
        },
      ];
    }),
  ) as Record<K, Score>;
}

/**
 * Eats exactly the target of the app after `weeksBefore` weeks at maintenance: the estimate of that
 * morning (its own food is not logged yet) plus `goalOffsetKcal`. Returns the
 * mean real deficit of each of those weeks, which should equal the goal.
 */
export function deficitWhenEatingTheTarget(
  method: Method,
  goalOffsetKcal: number,
  toTargetKcal: (tdeeKcal: number, goalOffsetKcal: number) => number,
  weeks: number,
  runs: number,
  weeksBefore = 4,
): number[] {
  const before = weeksBefore * 7;
  const scenario: Scenario = {
    name: 'Eats exactly the target',
    from: before + 1,
    to: before + weeks * 7,
    goalKcal: () => 0,
  };
  const deficits = Array.from({ length: weeks }, () => 0);
  for (let seed = 1; seed <= runs; seed++) {
    const days = simulate(scenario, seed, (soFar) => {
      if (soFar.length <= before) return null;
      const tdee = method(soFar, soFar.length).at(-1) ?? null;
      return tdee === null ? null : toTargetKcal(tdee, goalOffsetKcal);
    });
    for (const d of days.slice(before)) {
      const week = Math.floor((d.day - before - 1) / 7);
      deficits[week] = (deficits[week] ?? 0) + (d.trueTdeeKcal - d.eatenKcal) / (7 * runs);
    }
  }
  return deficits;
}

const maintain = () => 0;
const cut550 = () => -550;

/** Goals held steady from day 1, scored once the 28-day window is full. */
const steady = { from: 29, to: 70 } as const;

/** The scenarios of §2 of the plan. */
export const SCENARIOS = {
  maintain: { name: 'Maintain', ...steady, goalKcal: maintain },
  cut550: { name: 'Cut 550', ...steady, goalKcal: cut550 },
  cut825: { name: 'Cut 825', ...steady, goalKcal: () => -825 },
  bulk275: { name: 'Bulk 275', ...steady, goalKcal: () => 275 },
  waterSpike: {
    name: '2 kg water spike on a cut, the 10 days from its start',
    from: 43,
    to: 52,
    goalKcal: cut550,
    waterSpike: { day: 43, kg: 2, days: 5 },
  },
  cutStarts: {
    name: 'Cut starts on day 36, days 43 to 63',
    from: 43,
    to: 63,
    goalKcal: (day: number) => (day >= 36 ? -550 : 0),
  },
  gaps: {
    name: 'Gaps on a cut: 20 % of weigh-ins, 20 % of weekend intakes',
    ...steady,
    goalKcal: cut550,
    weekendExtraKcal: 300,
    gaps: { weighIns: 0.2, weekendIntakes: 0.2 },
  },
  firstWeeks: { name: 'First weeks of a cut, days 15 to 28', from: 15, to: 28, goalKcal: cut550 },
} as const satisfies Record<string, Scenario>;

/** The day on which the TDEE of `DRIFT_SCENARIOS.step` changes. */
export const TDEE_STEP_DAY = 36;

/** A true TDEE that moves. */
export const DRIFT_SCENARIOS = {
  wander: { name: 'Maintain, TDEE wanders (60 kcal a week)', ...steady, goalKcal: maintain, tdeeWanderKcalPerWeek: 60 },
  wanderCut: { name: 'Cut 550, TDEE wanders (60 kcal a week)', ...steady, goalKcal: cut550, tdeeWanderKcalPerWeek: 60 },
  fallsOnCut: {
    name: 'Cut 550, TDEE falls by 20 kcal a week',
    ...steady,
    goalKcal: cut550,
    tdeeShiftKcal: (day: number) => (-20 * (day - 1)) / 7,
  },
  step: {
    name: `Maintain, TDEE rises by 250 kcal on day ${TDEE_STEP_DAY}`,
    from: TDEE_STEP_DAY,
    to: 70,
    goalKcal: maintain,
    tdeeShiftKcal: (day: number) => (day >= TDEE_STEP_DAY ? 250 : 0),
  },
} as const satisfies Record<string, Scenario>;

/** Less and more water noise than the 0.5 kg of the other scenarios. */
export const NOISE_SCENARIOS: readonly Scenario[] = [0.3, 0.7].flatMap((waterNoiseSdKg) => [
  { ...SCENARIOS.maintain, name: `Maintain, noise ${waterNoiseSdKg} kg`, waterNoiseSdKg },
  { ...SCENARIOS.cut550, name: `Cut 550, noise ${waterNoiseSdKg} kg`, waterNoiseSdKg },
]);

/** A TDEE that wanders faster than the 60 kcal a week of `DRIFT_SCENARIOS`: it speaks for a shorter window. */
export const FAST_DRIFT_SCENARIOS: readonly Scenario[] = [90, 120].map((tdeeWanderKcalPerWeek) => ({
  ...DRIFT_SCENARIOS.wanderCut,
  name: `Cut 550, TDEE wanders (${tdeeWanderKcalPerWeek} kcal a week)`,
  tdeeWanderKcalPerWeek,
}));

/** The gaps of `SCENARIOS.gaps` with less and with more water noise, and far more of them. */
export const GAP_SCENARIOS: readonly Scenario[] = [
  { ...SCENARIOS.gaps, name: 'Gaps on a cut, noise 0.3 kg', waterNoiseSdKg: 0.3 },
  { ...SCENARIOS.gaps, name: 'Gaps on a cut, noise 0.7 kg', waterNoiseSdKg: 0.7 },
  {
    ...SCENARIOS.gaps,
    name: 'Many gaps on a cut: half of the weigh-ins and weekend intakes',
    gaps: { weighIns: 0.5, weekendIntakes: 0.5 },
  },
];

/** Water noise that carries over to the next day less, and more, than the 0.6 of the other scenarios. */
export const CORRELATION_SCENARIOS: readonly Scenario[] = [0.3, 0.8].map((waterNoiseCorrelation) => ({
  ...SCENARIOS.cut550,
  name: `Cut 550, noise ${waterNoiseCorrelation} correlated`,
  waterNoiseCorrelation,
}));

/** Four weeks, so that a day keeps its weekday. */
const LATER_DAYS = 28;

/**
 * The same scenario four weeks later, so that a window of 56 days is full when
 * the scoring starts. In §2 it would hold fewer days than its name says.
 */
export function fourWeeksLater(scenario: Scenario): Scenario {
  const { from, to, goalKcal, tdeeShiftKcal, waterSpike } = scenario;
  return {
    ...scenario,
    from: from + LATER_DAYS,
    to: to + LATER_DAYS,
    goalKcal: (day) => goalKcal(day - LATER_DAYS),
    ...(tdeeShiftKcal && { tdeeShiftKcal: (day: number) => tdeeShiftKcal(day - LATER_DAYS) }),
    ...(waterSpike && { waterSpike: { ...waterSpike, day: waterSpike.day + LATER_DAYS } }),
  };
}

/** A coffee, and a breakfast with drinks. */
export const LATE_EXTRA_KG = [0.25, 1] as const;

/** Two weeks without late weigh-ins, then two weeks with only late ones: the 28-day window of day 56. */
const newHabit = { from: 43, to: 56, pattern: (day: number) => day >= 43 } as const;

/** When the late weigh-ins happen, and which days are scored. */
export const LATE_PATTERNS: readonly { name: string; from: number; to: number; pattern: LatePattern }[] = [
  { name: 'random days, 1 in 4', ...steady, pattern: (_day, chance) => chance < 0.25 },
  { name: 'weekends only', ...steady, pattern: isWeekend },
  { name: 'every day', ...steady, pattern: () => true },
  { name: 'new habit, its first two weeks', ...newHabit },
  { name: 'new habit, the last of these days', ...newHabit, from: 56 },
];

/** `base` with late weigh-ins. */
export function withLateWeighIns(base: Scenario, pattern: (typeof LATE_PATTERNS)[number], extraKg: number): Scenario {
  const { name, from, to } = pattern;
  return { ...base, name: `${extraKg} kg, ${name}`, from, to, late: { extraKg, pattern: pattern.pattern } };
}
