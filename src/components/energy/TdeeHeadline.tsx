import { LEGACY_TDEE_LOOKBACK_RECORDS } from '../../engines/energy/legacy-ewma-v0/config.ts';
import type { Estimate } from '../../types/quality.ts';
import { fmtInt } from './format.ts';

const FIRST_TDEE_RECORD = LEGACY_TDEE_LOOKBACK_RECORDS + 1;

interface Props {
  tdee: Estimate<number> | null;
  records: number;
}

/** Current TDEE with its confidence, evidence and basis. legacy-ewma-v0 has no range, so no band (D-Q1). */
export function TdeeHeadline({ tdee, records }: Props) {
  if (!tdee) {
    return (
      <section aria-labelledby="tdee-h">
        <h3 id="tdee-h">Estimated TDEE</h3>
        <p>
          Not enough data yet: the first estimate needs {FIRST_TDEE_RECORD} weigh-in records; you have {records}.
        </p>
      </section>
    );
  }
  return (
    <section aria-labelledby="tdee-h">
      <h3 id="tdee-h">Estimated TDEE</h3>
      <p style={{ margin: '0.25rem 0' }}>
        <span style={{ fontSize: '2.5rem', fontWeight: 600 }}>{fmtInt(tdee.value)}</span> kcal/day{' '}
        <span>
          · confidence {tdee.confidence} · evidence {tdee.evidence}
        </span>
      </p>
      <p className="muted" style={{ margin: 0 }}>
        {tdee.basis}. No uncertainty range is computed by {tdee.algorithmVersion}; treat it as a point estimate.
      </p>
    </section>
  );
}
