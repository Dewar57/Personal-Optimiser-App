import type { FoodDayView } from '../../adapters/food/day-view.ts';
import { LOW_DAY_KCAL } from '../../engines/nutrition/foodIntake.ts';
import type { FoodDay } from '../../storage/schema/food.ts';
import { fmtInt } from '../energy/format.ts';

type Mark = FoodDay['status'] | null;

interface Props {
  view: FoodDayView;
  onMark: (status: Mark) => Promise<void>;
}

const LOW_DAY = `Under ${String(LOW_DAY_KCAL)} kcal`;

function statusText({ count, intakeKcal, isToday, totals }: FoodDayView): string {
  switch (count) {
    case 'counts':
      return 'Counts for TDEE';
    case 'fromTomorrow':
      return 'Counts for TDEE from tomorrow';
    case 'incomplete':
      return 'Incomplete day: its intake is left out of the TDEE';
    case 'dayLog':
      return `${totals.entryCount === 0 ? 'No food' : LOW_DAY} logged. The ${fmtInt(intakeKcal.value ?? 0)} kcal in the day log count for TDEE`;
    case 'lowDay':
      // Every morning is a low day, so today says only what happens by itself.
      return isToday
        ? `Counts for TDEE from tomorrow, unless it stays under ${String(LOW_DAY_KCAL)} kcal`
        : `${LOW_DAY} logged: counts for TDEE only if marked complete`;
    case 'nothing':
      return isToday ? 'No food logged yet' : 'No food logged: no intake for TDEE on this day';
  }
}

/** The one mark that makes sense from here, if any (plan §4). */
function action({ count, isToday }: FoodDayView): { label: string; mark: Mark } | null {
  switch (count) {
    case 'counts':
      // Today counts only because it was marked complete, so the way back is to remove the mark.
      return isToday ? { label: 'Not complete yet', mark: null } : { label: 'Mark incomplete', mark: 'incomplete' };
    case 'fromTomorrow':
    case 'incomplete':
    case 'lowDay':
      return { label: 'Mark complete', mark: 'complete' };
    case 'dayLog':
    case 'nothing':
      return null;
  }
}

/** Whether the day counts for the TDEE, in plain words, with one tap to change it (plan §4). */
export function DayStatus({ view, onMark }: Props) {
  const next = action(view);
  return (
    <div role="group" aria-label="Day status" className="day-status">
      <p className="day-status-line">
        <span role="status">{statusText(view)}</span>
        {next && (
          <button type="button" onClick={() => void onMark(next.mark)}>
            {next.label}
          </button>
        )}
      </p>
      {view.count === 'lowDay' && !view.isToday && (
        <p className="detail">
          The {LOW_DAY_KCAL} kcal are a convention of this app: a sign that a day was not logged to the end, not advice on how much to eat.
        </p>
      )}
    </div>
  );
}
