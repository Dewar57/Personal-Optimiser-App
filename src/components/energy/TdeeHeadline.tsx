import { LEGACY_TDEE_LOOKBACK_RECORDS } from '../../engines/energy/legacy-ewma-v0/config.ts';
import type { Estimate } from '../../types/quality.ts';
import { Card } from '../Card.tsx';
import { EvidenceText } from '../EvidenceMark.tsx';
import { Info } from '../Info.tsx';
import { fmtInt } from './format.ts';
import { TDEE_EVIDENCE_REASON } from './ratedTargets.ts';

const FIRST_TDEE_RECORD = LEGACY_TDEE_LOOKBACK_RECORDS + 1;
const TITLE = 'Estimated TDEE';

interface Props {
  tdee: Estimate<number> | null;
  records: number;
}

/** Current TDEE with its confidence and evidence; its basis behind ⓘ. legacy-ewma-v0 has no range, so no band (D-Q1). */
export function TdeeHeadline({ tdee, records }: Props) {
  if (!tdee) {
    return (
      <Card title={TITLE}>
        <p>
          Not enough data yet: the first estimate needs {FIRST_TDEE_RECORD} weigh-in records; you have {records}.
        </p>
      </Card>
    );
  }
  return (
    <Card
      title={TITLE}
      action={
        <Info title={TITLE}>
          <p>The energy you use in a day (TDEE), worked out from what you ate and how your trend weight changed.</p>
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
