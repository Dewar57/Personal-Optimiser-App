import { useState } from 'react';
import { navigateReplacing, useHashSubPath } from '../../app/useHashRoute.ts';
import { buildFoodDayView } from '../../adapters/food/day-view.ts';
import { useDayLogs, useEnergySettings, useFoodLog, useFoodSettings } from '../../hooks/useStore.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { createFoodDayRepo } from '../../storage/repos/foodDayRepo.ts';
import { DateSwitcher } from '../DateSwitcher.tsx';
import { deviceTimeZone } from '../download.ts';
import { localDate, localTime } from '../log/parseNumber.ts';
import { DayStatus } from './DayStatus.tsx';
import { EditFoodEntry, NewFoodEntry } from './FoodAmount.tsx';
import { FoodTotals } from './FoodTotals.tsx';
import { MealList } from './MealList.tsx';

interface Props {
  db?: PoeDb;
  now?: Date;
  timeZone?: string;
  newId?: () => string;
}

const randomId = () => crypto.randomUUID();

/** The Food tab (M3d plan §1): the day view and the amount picker; the other views come with their commits. */
export function FoodScreen({ db = getDb(), now = new Date(), timeZone = deviceTimeZone(), newId = randomId }: Props) {
  const today = localDate(now, timeZone);
  const [view = '', id] = useHashSubPath().split('/');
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
  if (view === 'amount' && id !== undefined) {
    return (
      <section className="food">
        <h2>Food</h2>
        <NewFoodEntry
          key={id}
          foodId={id}
          date={date}
          timeZone={timeZone}
          time={date === today ? localTime(now, timeZone) : null}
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
      <DayStatus view={day} onMark={(status) => createFoodDayRepo(db).setStatus(date, status)} />
      <FoodTotals view={day} />
      <MealList meals={day.meals} />
    </section>
  );
}
