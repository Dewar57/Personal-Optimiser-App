import type { RangeKind } from '../types/quality.ts';

/** One short phrase per range kind, shown next to every range (review-fixes plan §5). */
export const RANGE_KIND_TEXT: Record<RangeKind, string> = {
  sensitivity: 'range from equation and assumption choices',
  target: 'recommended band, not an uncertainty',
  prediction: 'statistical prediction interval',
};
