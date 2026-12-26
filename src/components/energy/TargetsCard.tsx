import type { KcalTarget } from '../../adapters/energy-view.ts';
import type { NutritionTargets } from '../../engines/nutrition/targets-v7.ts';
import type { Estimate, Reading } from '../../types/quality.ts';
import { RANGE_KIND_TEXT } from '../rangeKind.ts';
import { dayTypeNote } from './dayTypeNote.ts';
import { fmtInt, fmtTarget, showsRange } from './format.ts';

interface Props {
  tdee: Estimate<number> | null;
  target: KcalTarget | null;
  nutrition: NutritionTargets | null;
  trainingDay: Reading<boolean>;
}

function Row({ label, unit, digits = 0, e }: { label: string; unit: string; digits?: number; e: Estimate<number> }) {
  return (
    <tr>
      <th scope="row" style={{ whiteSpace: 'normal', textAlign: 'left', verticalAlign: 'top' }}>
        {label}
        <span className="muted" style={{ display: 'block', fontWeight: 'normal', fontSize: '0.85rem' }}>
          {e.basis}
        </span>
      </th>
      <td style={{ verticalAlign: 'top' }}>
        {fmtTarget(e, unit, digits)}
        {e.rangeKind && showsRange(e, digits) && (
          <span className="muted" style={{ display: 'block', fontSize: '0.85rem', whiteSpace: 'normal' }}>
            {RANGE_KIND_TEXT[e.rangeKind]}
          </span>
        )}
      </td>
      <td style={{ verticalAlign: 'top' }}>{e.evidence}</td>
      <td style={{ verticalAlign: 'top' }}>{e.confidence}</td>
    </tr>
  );
}

export function TargetsCard({ tdee, target, nutrition, trainingDay }: Props) {
  const typeNote = dayTypeNote(trainingDay, true);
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
        <strong>{fmtInt(target.kcal.value)} kcal</strong>{' '}
        <span>
          · confidence {target.kcal.confidence} · evidence {target.kcal.evidence}
        </span>
      </p>
      <p className="muted" style={{ margin: '0.25rem 0' }}>
        {target.kcal.basis}. No uncertainty range is computed by {target.kcal.algorithmVersion}; treat it as a point
        estimate.
      </p>
      {target.warning && (
        <p role="note">
          Raised to the {fmtInt(target.warning.floorKcal)} kcal app floor (convention): TDEE plus your goal offset falls below it.
        </p>
      )}
      {typeNote !== null && (
        <p role="note" className="muted">
          {typeNote}
        </p>
      )}
      {nutrition && (
        <div style={{ overflowX: 'auto' }}>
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
              <Row label="Protein" unit="g" e={nutrition.proteinG} />
              <Row label="Fat" unit="g" e={nutrition.fatG} />
              <Row label="Carbohydrate" unit="g" e={nutrition.carbsG} />
              <Row label="Fibre" unit="g" e={nutrition.fibreG} />
              <Row label="Water" unit="L" digits={1} e={nutrition.waterL} />
            </tbody>
          </table>
        </div>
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
