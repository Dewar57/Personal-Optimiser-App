import type { FoodDayView } from '../../adapters/food/day-view.ts';
import { LOW_DAY_KCAL } from '../../engines/nutrition/foodIntake.ts';
import type { FoodDay } from '../../storage/schema/food.ts';
import { Card } from '../Card.tsx';
import { fmtInt } from '../energy/format.ts';

/** Null: not marked, *Automatic*. */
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

const MARKS: readonly { mark: Mark; label: string }[] = [
  { mark: null, label: 'Automatic' },
  { mark: 'complete', label: 'Complete' },
  { mark: 'incomplete', label: 'Incomplete' },
];

/**
 * The last line of the day: what it does for the TDEE, in plain words, and how
 * it is marked (M3d plan §4; design step 2, §4). A day without food has only
 * the sentence, unless it has a mark, which can then be removed (Q11 there).
 */
export function DayStatus({ view, onMark }: Props) {
  return (
    <Card label="Day status">
      <p role="status">{statusText(view)}</p>
      {(view.totals.entryCount > 0 || view.mark !== null) && (
        <div className="chip-row day-mark" role="group" aria-label="Mark of the day">
          {MARKS.map(({ mark, label }) => (
            <button
              key={label}
              type="button"
              className="chip"
              aria-pressed={view.mark === mark}
              onClick={() => {
                // Nothing to store, and so nothing to sync.
                if (view.mark !== mark) void onMark(mark);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {view.count === 'lowDay' && !view.isToday && (
        <p className="detail">
          The {LOW_DAY_KCAL} kcal are a convention of this app: a sign that a day was not logged to the end, not advice on how much to eat.
        </p>
      )}
    </Card>
  );
}
