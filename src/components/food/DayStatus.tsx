import type { FoodDayView } from '../../adapters/food/day-view.ts';
import type { FoodDay } from '../../storage/schema/food.ts';
import { fmtInt } from '../energy/format.ts';

type Mark = FoodDay['status'] | null;

interface Props {
  view: FoodDayView;
  onMark: (status: Mark) => Promise<void>;
}

function statusText({ count, intakeKcal, isToday }: FoodDayView): string {
  switch (count) {
    case 'counts':
      return 'Counts for TDEE';
    case 'fromTomorrow':
      return 'Counts for TDEE from tomorrow';
    case 'incomplete':
      return 'Incomplete day: its intake is left out of the TDEE';
    case 'dayLog':
      return `No food logged. The ${fmtInt(intakeKcal.value ?? 0)} kcal in the day log count for TDEE`;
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
      return { label: 'Mark complete', mark: 'complete' };
    case 'dayLog':
    case 'nothing':
      return null;
  }
}

/** Whether the day counts for the TDEE, in plain words, with one tap to change it (plan §4). */
export function DayStatus({ view, onMark }: Props) {
  const next = action(view);
  const usesIntake = view.count === 'counts' || view.count === 'fromTomorrow' || view.count === 'dayLog';
  return (
    <div role="group" aria-label="Day status">
      <p style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', margin: '0.5rem 0' }}>
        <span role="status">{statusText(view)}</span>
        {next && (
          <button type="button" onClick={() => void onMark(next.mark)}>
            {next.label}
          </button>
        )}
      </p>
      {usesIntake && !view.hasWeight && (
        <p className="muted" style={{ margin: '0.5rem 0' }}>
          No weight logged on this day. The TDEE estimate uses only days with a weight.
        </p>
      )}
    </div>
  );
}
