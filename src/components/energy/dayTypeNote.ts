import type { Reading } from '../../types/quality.ts';

/**
 * Says when the type of the day behind the fat and carbohydrate targets is
 * assumed or not known (`training-day-v1`); null when it is logged or marked.
 */
export function dayTypeNote(trainingDay: Reading<boolean>, isToday: boolean): string | null {
  if (trainingDay.source === 'missing') {
    return isToday
      ? 'Not known yet if today is a training day: no workout is logged and the day is not marked, so the rest-day fat value is used.'
      : 'Not known if this was a training day: no workout had been logged by then and the day is not marked, so the rest-day fat value is used.';
  }
  if (trainingDay.quality !== 'assumed') return null;
  return 'Counted as a rest day (assumed): no workout is logged and the day is not marked.';
}

/** The same in short, for a card that has the reason behind its ⓘ (`d-34`). */
export function shortDayTypeNote(trainingDay: Reading<boolean>, isToday: boolean): string | null {
  if (trainingDay.source === 'missing') return `Training day not known${isToday ? ' yet' : ''}: fat as on a rest day.`;
  return trainingDay.quality === 'assumed' ? 'Counted as a rest day (assumed).' : null;
}
