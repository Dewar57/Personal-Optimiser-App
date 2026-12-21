import { useState } from 'react';
import { navigate, navigateReplacing, useHashSubPath } from '../../app/useHashRoute.ts';
import { buildFoodDayView } from '../../adapters/food/day-view.ts';
import { useDayLogs, useEnergySettings, useFoodLog, useFoodSettings } from '../../hooks/useStore.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { createFoodDayRepo } from '../../storage/repos/foodDayRepo.ts';
import { DateSwitcher } from '../DateSwitcher.tsx';
import { deviceTimeZone } from '../download.ts';
import { localDate, localTime } from '../log/parseNumber.ts';
import { AddFood } from './AddFood.tsx';
import { DayStatus } from './DayStatus.tsx';
import { EditFoodEntry, NewFoodEntry } from './FoodAmount.tsx';
import { FoodTotals } from './FoodTotals.tsx';
import { row } from './format.ts';
import { MealList } from './MealList.tsx';
import { NewQuickAdd } from './QuickAdd.tsx';

interface Props {
  db?: PoeDb;
  now?: Date;
  timeZone?: string;
  newId?: () => string;
}

const randomId = () => crypto.randomUUID();

/** The Food tab (M3d plan §1): the day view, the add screen, the amount picker and the quick add; the other views come with their commits. */
export function FoodScreen({ db = getDb(), now = new Date(), timeZone = deviceTimeZone(), newId = randomId }: Props) {
  const today = localDate(now, timeZone);
  const [view = '', id, mealId] = useHashSubPath().split('/');
  // Null follows the current day, also past midnight.
  const [picked, setPicked] = useState<string | null>(null);
  const logs = useDayLogs(db);
  const food = useFoodLog(db);
  const foodSettings = useFoodSettings(db);
  const energySettings = useEnergySettings(db);

  if ([logs, food, foodSettings, energySettings].some((r) => r.status === 'error')) {
    return <p role="alert">Could not read the database.</p>;
  }
  if (
    logs.status !== 'ready' ||
    food.status !== 'ready' ||
    foodSettings.status !== 'ready' ||
    energySettings.status !== 'ready'
  ) {
    return <p>Loading…</p>;
  }

  const date = picked ?? today;
  // Every sub-view ends on the day view, which still shows the day picked before.
  const shared = {
    db,
    entries: food.value.entries,
    settings: foodSettings.value,
    onDone: () => {
      navigateReplacing('#/food');
    },
  };
  const time = date === today ? localTime(now, timeZone) : null;
  /** A meal from the address: one picked on the add screen (Q40). */
  const mealFrom = (segment: string | undefined) => foodSettings.value.meals.find((m) => m.id === segment)?.id ?? null;
  if (view === 'add') {
    return (
      <section className="food">
        <h2>Food</h2>
        <AddFood
          db={db}
          entries={food.value.entries}
          settings={foodSettings.value}
          date={date}
          today={today}
          time={time}
          picked={mealFrom(id)}
        />
      </section>
    );
  }
  if (view === 'quick') {
    return (
      <section className="food">
        <h2>Food</h2>
        <NewQuickAdd
          db={db}
          settings={shared.settings}
          onDone={shared.onDone}
          date={date}
          timeZone={timeZone}
          time={time}
          meal={mealFrom(id)}
          newId={newId}
        />
      </section>
    );
  }
  if (view === 'amount' && id !== undefined) {
    return (
      <section className="food">
        <h2>Food</h2>
        <NewFoodEntry
          key={id}
          foodId={id}
          date={date}
          timeZone={timeZone}
          time={time}
          meal={mealFrom(mealId)}
          newId={newId}
          {...shared}
        />
      </section>
    );
  }
  if (view === 'entry' && id !== undefined) {
    return (
      <section className="food">
        <h2>Food</h2>
        <EditFoodEntry key={id} entryId={id} {...shared} />
      </section>
    );
  }

  const day = buildFoodDayView({
    date,
    today,
    logs: logs.value,
    food: food.value,
    foodSettings: foodSettings.value,
    energySettings: energySettings.value,
  });

  return (
    <section className="food">
      <h2>Food</h2>
      <p>
        <DateSwitcher
          date={date}
          today={today}
          onChange={(next) => {
            // A typed date can be past the field's `max`.
            setPicked(next < today ? next : null);
          }}
        />{' '}
        {day.isToday && 'Today'}
      </p>
      <p style={row}>
        <button
          type="button"
          onClick={() => {
            navigate('#/food/add');
          }}
        >
          Add
        </button>
        <button
          type="button"
          onClick={() => {
            navigate('#/food/quick');
          }}
        >
          Quick add
        </button>
      </p>
      <DayStatus view={day} onMark={(status) => createFoodDayRepo(db).setStatus(date, status)} />
      <FoodTotals view={day} />
      <MealList meals={day.meals} />
    </section>
  );
}
