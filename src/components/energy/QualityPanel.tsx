import type { EnergyView } from '../../adapters/energy-view.ts';
import {
  TDEE_MODERATE_MIN_LOGGED_INTAKES,
  TDEE_MODERATE_MIN_WEIGH_INS,
} from '../../engines/energy/tdee-regression-v2/config.ts';
import type { CoverageCounts } from '../../engines/quality/coverage.ts';
import { Card } from '../Card.tsx';
import { dayText } from '../dateText.ts';
import { shortageText } from './missingTdee.ts';

function breakdown(c: CoverageCounts): string {
  const parts = (['measured', 'estimated', 'assumed'] as const).filter((q) => c[q] > 0).map((q) => `${c[q]} ${q}`);
  return parts.length > 0 ? ` (${parts.join(', ')})` : '';
}

const logged = (c: CoverageCounts) => c.measured + c.estimated + c.assumed;

function tdeeReason(view: EnergyView): string {
  const { current, missing, series } = view;
  if (!current) return `No TDEE: it needs ${shortageText(missing)}.`;
  const { weighIns, loggedIntakes } = series.at(-1) ?? { weighIns: 0, loggedIntakes: 0 };
  return (
    `TDEE confidence ${current.confidence}: ${weighIns} weigh-ins and ${loggedIntakes} days with food ` +
    `(moderate from ${TDEE_MODERATE_MIN_WEIGH_INS} and ${TDEE_MODERATE_MIN_LOGGED_INTAKES}).`
  );
}

/** Data coverage over the days the TDEE looks at, and why the TDEE has the confidence it has, or what it lacks. */
export function QualityPanel({ view }: { view: EnergyView }) {
  const { coverage: c } = view;
  return (
    <Card title="Data quality">
      <p className="detail">
        Last {c.windowDays} days, {dayText(c.from)} to {dayText(c.to)}.
      </p>
      <ul className="points">
        <li>
          Weight logged on {logged(c.weightKg)} of {c.windowDays} days{breakdown(c.weightKg)}.
        </li>
        <li>
          Intake logged on {logged(c.intakeKcal)} of {c.windowDays} days{breakdown(c.intakeKcal)}.
        </li>
        <li>{tdeeReason(view)}</li>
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
    </Card>
  );
}
