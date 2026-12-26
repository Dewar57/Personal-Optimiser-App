import type { EnergyView } from '../../adapters/energy-view.ts';
import { LEGACY_MODERATE_CONFIDENCE_MIN_RECORDS } from '../../engines/energy/legacy-ewma-v0/estimateEnergy.ts';
import type { CoverageCounts } from '../../engines/quality/coverage.ts';
import { dayText } from '../dateText.ts';

function breakdown(c: CoverageCounts): string {
  const parts = (['measured', 'estimated', 'assumed'] as const).filter((q) => c[q] > 0).map((q) => `${c[q]} ${q}`);
  return parts.length > 0 ? ` (${parts.join(', ')})` : '';
}

const logged = (c: CoverageCounts) => c.measured + c.estimated + c.assumed;

function tdeeReason(view: EnergyView): string {
  const records = view.series.length;
  if (!view.current) return `no estimate yet (${records} weigh-in records)`;
  return view.current.confidence === 'low'
    ? `${view.current.confidence}: ${records} records, under the ${LEGACY_MODERATE_CONFIDENCE_MIN_RECORDS} needed for moderate`
    : `${view.current.confidence}: ${records} records (moderate from ${LEGACY_MODERATE_CONFIDENCE_MIN_RECORDS})`;
}

/** Data coverage over the last 28 calendar days, and why the TDEE has the confidence it has. */
export function QualityPanel({ view }: { view: EnergyView }) {
  const { coverage: c } = view;
  return (
    <section aria-labelledby="quality-h">
      <h3 id="quality-h">Data quality</h3>
      <p className="muted">
        Last {c.windowDays} days, {dayText(c.from)} to {dayText(c.to)}.
      </p>
      <ul>
        <li>
          Weight logged on {logged(c.weightKg)} of {c.windowDays} days{breakdown(c.weightKg)}.
        </li>
        <li>
          Intake logged on {logged(c.intakeKcal)} of {c.windowDays} days{breakdown(c.intakeKcal)};{' '}
          {view.imputedIntakeDaysInWindow} filled in by the engine.
        </li>
        <li>TDEE confidence {tdeeReason(view)}.</li>
        {view.skippedNoWeight.length > 0 && (
          <li>
            {view.skippedNoWeight.length} logged {view.skippedNoWeight.length === 1 ? 'day has' : 'days have'} no weight
            and {view.skippedNoWeight.length === 1 ? 'is' : 'are'} left out of the energy estimate.
          </li>
        )}
        <li>
          {view.customKeys.length === 0 ? (
            'Energy settings: defaults.'
          ) : (
            <>
              <strong>Custom energy settings</strong> ({view.customKeys.join(', ')}); estimates differ from the defaults.{' '}
              <a href="#/settings/advanced">Review in Settings → Advanced</a>
            </>
          )}
        </li>
      </ul>
    </section>
  );
}
