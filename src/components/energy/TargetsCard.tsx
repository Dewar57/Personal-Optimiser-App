import type { LegacyTargets } from '../../engines/energy/legacy-ewma-v0/calculateTargets.ts';
import type { NutritionTargets } from '../../engines/nutrition/targets-v2.ts';
import type { Estimate } from '../../types/quality.ts';
import { fmtInt, fmtSigned, fmtTarget } from './format.ts';

interface Props {
  tdee: Estimate<number> | null;
  target: LegacyTargets | null;
  nutrition: NutritionTargets | null;
  goalOffsetKcal: number;
  todayIsTrainingDay: boolean | null;
}

function Row({ label, value, e }: { label: string; value: string; e: Estimate<number> }) {
  return (
    <tr>
      <th scope="row" style={{ whiteSpace: 'normal', textAlign: 'left', verticalAlign: 'top' }}>
        {label}
        <span className="muted" style={{ display: 'block', fontWeight: 'normal', fontSize: '0.85rem' }}>
          {e.basis}
        </span>
      </th>
      <td style={{ verticalAlign: 'top' }}>{value}</td>
      <td style={{ verticalAlign: 'top' }}>{e.evidence}</td>
      <td style={{ verticalAlign: 'top' }}>{e.confidence}</td>
    </tr>
  );
}

export function TargetsCard({ tdee, target, nutrition, goalOffsetKcal, todayIsTrainingDay }: Props) {
  if (!tdee || !target) {
    return (
      <section aria-labelledby="targets-h">
        <h3 id="targets-h">Today's targets</h3>
        <p>Targets appear once there is a TDEE estimate.</p>
      </section>
    );
  }
  return (
    <section aria-labelledby="targets-h">
      <h3 id="targets-h">Today's targets</h3>
      <p style={{ margin: '0.25rem 0' }}>
        <strong>{fmtInt(target.targetKcal)} kcal</strong>{' '}
        <span className="muted">
          from TDEE {fmtInt(tdee.value)} kcal (confidence {tdee.confidence}) and a goal offset of{' '}
          {fmtSigned(goalOffsetKcal)} kcal
        </span>
      </p>
      {target.warning && (
        <p role="note">
          Raised to the {fmtInt(target.warning.floorKcal)} kcal minimum: TDEE plus your goal offset falls below it.
        </p>
      )}
      {todayIsTrainingDay === null && (
        <p role="note" className="muted">
          Today is not marked as a training or rest day yet, so the rest-day fat minimum is used.
        </p>
      )}
      {nutrition && (
        <table style={{ width: '100%' }}>
          <thead>
            <tr>
              <th scope="col">Nutrient and basis</th>
              <th scope="col">Target</th>
              <th scope="col">Evidence</th>
              <th scope="col">Confidence</th>
            </tr>
          </thead>
          <tbody>
            <Row label="Protein" value={fmtTarget(nutrition.proteinG, 'g')} e={nutrition.proteinG} />
            <Row label="Fat" value={fmtTarget(nutrition.fatG, 'g')} e={nutrition.fatG} />
            <Row label="Carbohydrate" value={fmtTarget(nutrition.carbsG, 'g')} e={nutrition.carbsG} />
            <Row label="Fibre" value={fmtTarget(nutrition.fibreG, 'g')} e={nutrition.fibreG} />
            <Row label="Water" value={fmtTarget(nutrition.waterL, 'L', 1)} e={nutrition.waterL} />
          </tbody>
        </table>
      )}
      {nutrition && (
        <p className="muted" style={{ fontSize: '0.85rem' }}>
          Evidence rates the rule behind each target. Confidence rates the input it uses: the TDEE for calorie-based
          targets, your recent weigh-ins for weight-based ones.
        </p>
      )}
    </section>
  );
}
