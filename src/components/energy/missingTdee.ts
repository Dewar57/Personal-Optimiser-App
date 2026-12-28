import { TDEE_WINDOW_DAYS } from '../../engines/energy/tdee-regression-v1/config.ts';
import type { TdeeShortage } from '../../engines/energy/tdee-regression-v1/estimateEnergy.ts';

// What stands in place of a TDEE and of the targets that need one: what is
// missing, and no guessed number (docs/plans/2026-12-28-tdee-fix.md §8, Q6).

const WHAT: Readonly<Record<TdeeShortage['what'], string>> = {
  'weigh-ins': 'weigh-ins',
  'logged-intakes': 'days with food',
  'days-between-weigh-ins': 'days from the first to the last weigh-in',
};

/** "10 weigh-ins, you have 7; 10 days with food, you have 3". A past day has "you had". */
export function shortageText(missing: readonly TdeeShortage[], isToday = true): string {
  return missing.map(({ what, have, need }) => `${String(need)} ${WHAT[what]}, you ${isToday ? 'have' : 'had'} ${String(have)}`).join('; ');
}

export function missingTdeeText(missing: readonly TdeeShortage[], isToday = true): string {
  const window = isToday ? `the last ${String(TDEE_WINDOW_DAYS)} days` : `the ${String(TDEE_WINDOW_DAYS)} days up to this day`;
  return `The estimate looks at ${window} and needs ${shortageText(missing, isToday)}.`;
}

export function missingTargetsText(missing: readonly TdeeShortage[], isToday = true): string {
  return `No targets without a TDEE. ${missingTdeeText(missing, isToday)}`;
}
