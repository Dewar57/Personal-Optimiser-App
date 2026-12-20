// Rows for the exercise detail chart and table, from engine output only.
import type { E1rmPoint } from '../../engines/strength/index.ts';
import type { Confidence, EvidenceLevel } from '../../types/quality.ts';

export interface E1rmRow {
  date: string;
  e1rmKg: number;
  /** [low, high] of the estimate's range. */
  bandKg: [number, number];
  confidence: Confidence;
  /** Evidence level of the equations for this exercise (validated or extended). */
  evidence: EvidenceLevel;
  isLowerBound: boolean;
  /** The set it came from, e.g. "100 kg × 5 @ RIR 2". */
  setText: string;
}

const r1 = (v: number): number => Math.round(v * 10) / 10;

export function e1rmRows(points: readonly E1rmPoint[]): E1rmRow[] {
  return points.map((p) => {
    const effort = p.set.effort === null ? 'no effort logged' : `${p.set.effort.kind.toUpperCase()} ${String(p.set.effort.value)}`;
    const range = p.estimate.range ?? [p.estimate.value, p.estimate.value];
    return {
      date: p.date,
      e1rmKg: r1(p.estimate.value),
      bandKg: [r1(range[0]), r1(range[1])],
      confidence: p.estimate.confidence,
      evidence: p.estimate.evidence,
      isLowerBound: p.isLowerBound,
      setText: `${String(p.set.loadKg)} kg × ${String(p.set.reps)} @ ${effort}`,
    };
  });
}

/** Y axis: from the lowest band edge to the highest, padded to 5 kg steps. */
export function e1rmDomain(rows: readonly E1rmRow[]): [number, number] {
  if (rows.length === 0) return [0, 100];
  const lo = Math.min(...rows.map((r) => r.bandKg[0]));
  const hi = Math.max(...rows.map((r) => r.bandKg[1]));
  return [Math.max(0, Math.floor(lo / 5) * 5 - 5), Math.ceil(hi / 5) * 5 + 5];
}
