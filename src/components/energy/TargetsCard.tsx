import type { KcalTarget } from '../../adapters/energy-view.ts';
import type { TdeeShortage } from '../../engines/energy/tdee-regression-v2/estimateEnergy.ts';
import type { NutritionTargets } from '../../engines/nutrition/targets-v7.ts';
import type { Reading } from '../../types/quality.ts';
import { Card } from '../Card.tsx';
import { EvidenceMark, EvidenceText } from '../EvidenceMark.tsx';
import { Info } from '../Info.tsx';
import { RANGE_KIND_TEXT } from '../rangeKind.ts';
import { dayTypeNote } from './dayTypeNote.ts';
import { fmtInt, fmtTarget, showsRange } from './format.ts';
import { missingTargetsText } from './missingTdee.ts';
import { ratedTargets, type NamedTarget } from './ratedTargets.ts';

const TITLE = "Today's targets";

interface Props {
  /** What the TDEE lacks when there is no target. */
  missing: readonly TdeeShortage[];
  target: KcalTarget | null;
  nutrition: NutritionTargets | null;
  trainingDay: Reading<boolean>;
}

/** One target: its band or value, what the band is, its confidence, and the evidence mark, which also opens its basis. */
function TargetRow({ label, unit, digits = 0, rated }: { label: string; unit: string; digits?: number; rated: NamedTarget | undefined }) {
  if (rated === undefined) return null;
  const { target: e, reason } = rated;
  return (
    <li className="row" aria-label={label}>
      <span className="row-main">
        {label}{' '}
        <span className="detail">
          {e.rangeKind && showsRange(e, digits) && `${RANGE_KIND_TEXT[e.rangeKind]} · `}confidence {e.confidence}
        </span>
      </span>{' '}
      <strong className="number">{fmtTarget(e, unit, digits)}</strong> <EvidenceMark level={e.evidence} items={[{ name: label, reason }]} />
    </li>
  );
}

export function TargetsCard({ missing, target, nutrition, trainingDay }: Props) {
  const typeNote = dayTypeNote(trainingDay, true);
  if (!target) {
    return (
      <Card title={TITLE}>
        <p>{missingTargetsText(missing)}</p>
      </Card>
    );
  }
  const rated = ratedTargets(target.kcal, nutrition);
  return (
    <Card
      title={TITLE}
      action={
        <Info title={TITLE}>
          <p>Energy: {target.kcal.basis}.</p>
          <p>No uncertainty range is computed by {target.kcal.algorithmVersion}; treat it as a point estimate.</p>
          {nutrition && (
            <p>
              Evidence rates the rule behind each target. Confidence rates the input it uses: the TDEE for calorie-based
              targets, your recent weigh-ins for weight-based ones. A tap on the steps of a target shows its rule.
            </p>
          )}
        </Info>
      }
    >
      <p className="headline">
        <strong>{fmtInt(target.kcal.value)}</strong> kcal
      </p>
      <p className="detail">
        point estimate, no range · confidence {target.kcal.confidence} ·{' '}
        <EvidenceText of={[{ evidence: target.kcal.evidence, reason: rated.energy.reason }]} />
      </p>
      {target.warning && (
        <p role="note">
          Raised to the {fmtInt(target.warning.floorKcal)} kcal app floor (convention): TDEE plus your goal offset falls below it.
        </p>
      )}
      {typeNote !== null && (
        <p role="note" className="detail">
          {typeNote}
        </p>
      )}
      {nutrition && (
        <ul className="rows after" aria-label="Nutrients">
          <TargetRow label="Protein" unit="g" rated={rated.proteinG} />
          <TargetRow label="Fat" unit="g" rated={rated.fatG} />
          <TargetRow label="Carbohydrate" unit="g" rated={rated.carbsG} />
          <TargetRow label="Fibre" unit="g" rated={rated.fibreG} />
          <TargetRow label="Water" unit="L" digits={1} rated={rated.waterL} />
        </ul>
      )}
    </Card>
  );
}
