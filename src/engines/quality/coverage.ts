// Data coverage per metric over a calendar window (spec §3 UI: data quality
// panel). Days with no log at all count as missing. `today` is an argument.
import type { DataQuality, Reading } from '../../types/quality.ts';

export interface CoverageDay {
  date: string;
  weightKg: Reading<number>;
  intakeKcal: Reading<number>;
}

export type CoverageCounts = Record<DataQuality | 'missing', number>;

export interface Coverage {
  from: string;
  to: string;
  windowDays: number;
  weightKg: CoverageCounts;
  intakeKcal: CoverageCounts;
}

const DAY_MS = 86_400_000;

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  return new Date(d.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

const zero = (): CoverageCounts => ({ measured: 0, estimated: 0, assumed: 0, missing: 0 });

function tally(counts: CoverageCounts, reading: Reading<number> | undefined): void {
  if (reading === undefined || reading.source === 'missing') counts.missing += 1;
  else counts[reading.quality] += 1;
}

export function coverage(days: readonly CoverageDay[], today: string, windowDays: number): Coverage {
  if (!Number.isInteger(windowDays) || windowDays < 1) throw new RangeError(`windowDays must be ≥ 1, got ${windowDays}`);
  const from = addDays(today, -(windowDays - 1));
  const byDate = new Map(days.map((d) => [d.date, d]));
  const result: Coverage = { from, to: today, windowDays, weightKg: zero(), intakeKcal: zero() };
  for (let i = 0; i < windowDays; i++) {
    const day = byDate.get(addDays(from, i));
    tally(result.weightKg, day?.weightKg);
    tally(result.intakeKcal, day?.intakeKcal);
  }
  return result;
}
