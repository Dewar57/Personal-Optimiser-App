// Maps stored DayLogs to legacy-ewma-v0 engine input (spec D5: adapters, not
// engines, know about storage shapes). The app uses tdee-regression-v2 (D38);
// this stays for the golden parity of v0 (rule 5).
import type { LegacyLog } from '../engines/energy/legacy-ewma-v0/types.ts';
import type { Reading } from '../types/quality.ts';

/** What the energy view reads of a day: its stored values, with the intake and the day type chosen by their rules. */
export interface EnergyDay {
  date: string;
  weightKg: Reading<number>;
  waistCm?: Reading<number> | undefined;
  intakeKcal: Reading<number>;
  /** By `training-day-v1`. The TDEE does not use it. */
  trainingDay: Reading<boolean>;
}

export interface LegacyInput {
  logs: LegacyLog[];
  /** Days without a weight; Trenda required one per log, so they are left out. */
  skippedDates: string[];
}

/**
 * Note: a logged 0 kcal is passed as 0, which legacy-ewma-v0 treats as missing
 * (spec §6.7). That is the v0 behaviour being reproduced, not an adapter choice.
 */
export function toLegacyLogs(days: readonly EnergyDay[]): LegacyInput {
  const logs: LegacyLog[] = [];
  const skippedDates: string[] = [];
  for (const day of days) {
    if (day.weightKg.value === null) {
      skippedDates.push(day.date);
      continue;
    }
    logs.push({
      date: day.date,
      wt: day.weightKg.value,
      cal: day.intakeKcal.value,
      waist: day.waistCm?.value ?? null,
      training: day.trainingDay.value ?? false,
    });
  }
  return { logs, skippedDates };
}
