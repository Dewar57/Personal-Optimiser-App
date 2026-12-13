// Weekly summary for the Energy table (spec §3 UI, §9). Ports Trenda's
// renderWeeklyAverages with calendar weeks (Mon–Sun, D-Q4) and adherence over
// calendar days (spec §6.5). Arithmetic only; no formula of legacy-ewma-v0
// changes. `today` is an argument: engines never read the clock.
import type { Confidence, Estimate } from '../../types/quality.ts';
import { LEGACY_ALGORITHM_VERSION } from './legacy-ewma-v0/config.ts';

export interface WeeklyInputDay {
  date: string;
  /** Raw weigh-in, kg. */
  weightKg: number | null;
  /** Logged intake only, never an imputed value. */
  intakeKcal: number | null;
  isTrainingDay: boolean | null;
  tdee: Estimate<number> | null;
}

export interface WeekSummary {
  /** Monday, YYYY-MM-DD. */
  weekStart: string;
  /** Sunday, YYYY-MM-DD. */
  weekEnd: string;
  /** Calendar days of this week up to and including today (1–7). */
  daysElapsed: number;
  weightDays: number;
  intakeDays: number;
  avgWeightKg: number | null;
  /** Change of average weight vs. the last earlier week that had one. */
  weightChangeKg: number | null;
  avgIntakeKcal: number | null;
  avgIntakeTrainingKcal: number | null;
  avgIntakeRestKcal: number | null;
  avgTdee: Estimate<number> | null;
  /** Average logged intake − average TDEE, kcal/day. */
  balance: Estimate<number> | null;
}

const DAY_MS = 86_400_000;
const CONFIDENCE_ORDER: Confidence[] = ['unknown', 'low', 'moderate', 'high'];

function utcDays(date: string): number {
  return Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))) / DAY_MS;
}

function fromUtcDays(days: number): string {
  return new Date(days * DAY_MS).toISOString().slice(0, 10);
}

/** Monday of the calendar week containing `date`. */
export function weekStartOf(date: string): string {
  const days = utcDays(date);
  const weekday = (new Date(days * DAY_MS).getUTCDay() + 6) % 7; // Monday = 0
  return fromUtcDays(days - weekday);
}

const mean = (values: number[]): number | null =>
  values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;

function lowest(confidences: Confidence[]): Confidence {
  return confidences.reduce<Confidence>(
    (low, c) => (CONFIDENCE_ORDER.indexOf(c) < CONFIDENCE_ORDER.indexOf(low) ? c : low),
    'high',
  );
}

export function weeklySummary(days: readonly WeeklyInputDay[], today: string): WeekSummary[] {
  const past = days.filter((d) => d.date <= today);
  if (past.length === 0) return [];
  const byDate = new Map(past.map((d) => [d.date, d]));
  const firstWeek = utcDays(weekStartOf(past.reduce((min, d) => (d.date < min ? d.date : min), today)));
  const lastWeek = utcDays(weekStartOf(today));
  const todayDays = utcDays(today);

  const weeks: WeekSummary[] = [];
  let previousAvgWeight: number | null = null;
  for (let start = firstWeek; start <= lastWeek; start += 7) {
    const dates = Array.from({ length: 7 }, (_, i) => fromUtcDays(start + i));
    const inWeek = dates.flatMap((d) => byDate.get(d) ?? []);
    const weights = inWeek.flatMap((d) => (d.weightKg === null ? [] : [d.weightKg]));
    const intakes = inWeek.filter((d) => d.intakeKcal !== null);
    const intakeOf = (list: WeeklyInputDay[]) => list.flatMap((d) => (d.intakeKcal === null ? [] : [d.intakeKcal]));
    const tdees = inWeek.flatMap((d) => (d.tdee ? [d.tdee] : []));

    const avgWeightKg = mean(weights);
    const avgIntakeKcal = mean(intakeOf(intakes));
    const tdeeMean = mean(tdees.map((t) => t.value));
    const confidence = lowest(tdees.map((t) => t.confidence));

    const avgTdee: Estimate<number> | null =
      tdeeMean === null
        ? null
        : {
            value: tdeeMean,
            quality: 'estimated',
            confidence,
            algorithmVersion: LEGACY_ALGORITHM_VERSION,
            basis: `mean of ${tdees.length} daily TDEE estimates`,
          };
    const balance: Estimate<number> | null =
      avgTdee === null || avgIntakeKcal === null
        ? null
        : {
            value: avgIntakeKcal - avgTdee.value,
            quality: 'estimated',
            confidence,
            algorithmVersion: LEGACY_ALGORITHM_VERSION,
            basis: `average of ${intakes.length} logged intakes − mean of ${tdees.length} daily TDEE estimates`,
          };

    weeks.push({
      weekStart: dates[0] ?? '',
      weekEnd: dates[6] ?? '',
      daysElapsed: Math.min(7, todayDays - start + 1),
      weightDays: weights.length,
      intakeDays: intakes.length,
      avgWeightKg,
      weightChangeKg: avgWeightKg !== null && previousAvgWeight !== null ? avgWeightKg - previousAvgWeight : null,
      avgIntakeKcal,
      avgIntakeTrainingKcal: mean(intakeOf(intakes.filter((d) => d.isTrainingDay === true))),
      avgIntakeRestKcal: mean(intakeOf(intakes.filter((d) => d.isTrainingDay === false))),
      avgTdee,
      balance,
    });
    if (avgWeightKg !== null) previousAvgWeight = avgWeightKg;
  }
  return weeks;
}
