import { TDEE_WINDOW_DAYS } from '../../engines/energy/tdee-regression-v2/config.ts';
import type { TdeeShortage } from '../../engines/energy/tdee-regression-v2/estimateEnergy.ts';
import type { Estimate } from '../../types/quality.ts';
import { Card } from '../Card.tsx';
import { EvidenceText } from '../EvidenceMark.tsx';
import { Info } from '../Info.tsx';
import { fmtInt } from './format.ts';
import { missingTdeeText } from './missingTdee.ts';
import { TDEE_EVIDENCE_REASON } from './ratedTargets.ts';

const TITLE = 'Estimated TDEE';

interface Props {
  tdee: Estimate<number> | null;
  /** What the estimate lacks when there is none. */
  missing: readonly TdeeShortage[];
}

/** Current TDEE with its confidence and evidence; its basis behind ⓘ. The engine gives no range yet, so no band (M6). */
export function TdeeHeadline({ tdee, missing }: Props) {
  if (!tdee) {
    return (
      <Card title={TITLE}>
        <p>Not enough data. {missingTdeeText(missing)}</p>
      </Card>
    );
  }
  return (
    <Card
      title={TITLE}
      action={
        <Info title={TITLE}>
          <p>
            The energy you use in a day (TDEE), worked out from what you logged as eaten and how your weight changed over{' '}
            {TDEE_WINDOW_DAYS} days. A day without food or without a weigh-in is left out of its part; nothing is filled in.
          </p>
          <p>
            It follows a real change over about {TDEE_WINDOW_DAYS / 7} weeks. In the first week of a cut, water and glycogen leave
            quickly and look like fat loss, so it reads too high for a while.
          </p>
          <p>Basis: {tdee.basis}.</p>
          <p>No uncertainty range is computed by {tdee.algorithmVersion}; treat it as a point estimate.</p>
        </Info>
      }
    >
      <p className="headline">
        <strong>{fmtInt(tdee.value)}</strong> kcal/day
      </p>
      <p className="detail">
        point estimate, no range · confidence {tdee.confidence} ·{' '}
        <EvidenceText of={[{ evidence: tdee.evidence, reason: TDEE_EVIDENCE_REASON }]} />
      </p>
    </Card>
  );
}
