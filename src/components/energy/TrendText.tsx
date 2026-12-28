import type { TrendWeight } from '../../adapters/today-view.ts';
import { EVIDENCE } from '../../evidence/rules.ts';
import { dayText } from '../dateText.ts';
import { EvidenceText } from '../EvidenceMark.tsx';
import { fmtSigned } from './format.ts';

/** The trend weight, with its day when that is not `date`. On Today and on Body. */
export function TrendHeadline({ trend, date }: { trend: TrendWeight; date: string }) {
  return (
    <p className="headline">
      <strong>{trend.kg.value.toFixed(1)}</strong> kg trend{trend.date !== date && `, ${dayText(trend.date)}`}
    </p>
  );
}

/** Its change over a week, how sure it is and how well founded. */
export function TrendNotes({ trend, after = null }: { trend: TrendWeight; after?: string | null }) {
  const { kg, change } = trend;
  return (
    <p className="detail">
      {change && `${fmtSigned(change.kg, 2)} kg vs. ${dayText(change.since)} · `}
      {after !== null && `${after} · `}
      confidence {kg.confidence} ·{' '}
      <EvidenceText of={[{ evidence: kg.evidence, reason: `${EVIDENCE.trendSmoothing.sentence}. Basis: ${kg.basis}.` }]} />
    </p>
  );
}
