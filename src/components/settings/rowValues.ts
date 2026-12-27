import { mergedConfig } from '../../adapters/energy-view.ts';
import { MODE_NAMES, SET_NAMES } from '../../app/appearanceText.ts';
import type { Appearance } from '../../app/appearance.ts';
import { utcDays } from '../../engines/calendar.ts';
import type { EnergySettings, StrengthSettings } from '../../storage/schema/settings.ts';
import { fmtClock } from '../train/restTimerModel.ts';

// What the rows of the Settings list show on the right.

/** "Automatic, Neon": the mode, and the set or own colours. */
export function appearanceValue({ mode, set, own }: Appearance): string {
  return `${MODE_NAMES[mode]}, ${own === null ? SET_NAMES[set] : 'own colours'}`;
}

/** "RIR, 2.5 kg, 2:00": effort input, load step, default rest. */
export function trainingValue(s: StrengthSettings): string {
  return `${s.effortInput.toUpperCase()}, ${String(s.loadStepKg)} kg, ${fmtClock(s.defaultRestSec)}`;
}

export function advancedValue(s: EnergySettings): string {
  return mergedConfig(s).customKeys.length === 0 ? 'defaults' : 'custom config';
}

/** When the last JSON backup was downloaded on this device; both are local days. */
export function backupValue(lastBackup: string | null, today: string): string {
  if (lastBackup === null) return 'none from this device';
  const days = utcDays(today) - utcDays(lastBackup);
  if (days <= 0) return 'today';
  return days === 1 ? 'yesterday' : `${String(days)} days ago`;
}
