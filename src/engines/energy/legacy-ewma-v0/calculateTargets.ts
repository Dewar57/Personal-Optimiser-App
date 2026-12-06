// Port of Trenda MathEngine.calculateTargets with the weekend shift removed
// (spec D19: shiftPercent is fixed at 0). Trenda's HTML warning string is
// replaced by a structured warning (A3); the UI words it.

export interface CalFloorWarning {
  code: 'cal-floor-applied';
  floorKcal: number;
}

export interface LegacyTargets {
  /** Daily kcal target, rounded. */
  targetKcal: number;
  warning: CalFloorWarning | null;
}

/**
 * Daily target = round(tdee + goalOffset), raised to the floor if below it.
 * Returns null when tdee is missing, 0 or NaN (legacy `if (!tdee)`).
 *
 * `calFloorKcal` must be an integer: with shift 0 that makes Trenda's other
 * guardrail branch ("shift reduced") unreachable, so one target covers the
 * whole week.
 */
export function calculateTargets(
  tdeeKcal: number | null,
  goalOffsetKcal: number,
  calFloorKcal: number,
): LegacyTargets | null {
  if (!Number.isInteger(calFloorKcal)) {
    throw new RangeError(`calFloorKcal must be an integer, got ${calFloorKcal}`);
  }
  if (!tdeeKcal) return null;

  const baseDailyTarget = tdeeKcal + goalOffsetKcal;
  if (baseDailyTarget < calFloorKcal) {
    return { targetKcal: calFloorKcal, warning: { code: 'cal-floor-applied', floorKcal: calFloorKcal } };
  }
  return { targetKcal: Math.round(baseDailyTarget), warning: null };
}
