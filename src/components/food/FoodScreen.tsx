import { useState } from 'react';
import { buildFoodDayView } from '../../adapters/food/day-view.ts';
import { useDayLogs, useEnergySettings, useFoodLog, useFoodSettings } from '../../hooks/useStore.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { createFoodDayRepo } from '../../storage/repos/foodDayRepo.ts';
import { DateSwitcher } from '../DateSwitcher.tsx';
import { deviceTimeZone } from '../download.ts';
import { localDate } from '../log/parseNumber.ts';
import { DayStatus } from './DayStatus.tsx';
import { FoodTotals } from './FoodTotals.tsx';
import { MealList } from './MealList.tsx';

interface Props {
  db?: PoeDb;
  now?: Date;
  timeZone?: string;
}

/** The Food tab (M3d plan §1). It has the day view; the other views come with their commits. */
export function FoodScreen({ db = getDb(), now = new Date(), timeZone = deviceTimeZone() }: Props) {
  const today = localDate(now, timeZone);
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
  const view = buildFoodDayView({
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
        {view.isToday && 'Today'}
      </p>
      <DayStatus view={view} onMark={(status) => createFoodDayRepo(db).setStatus(date, status)} />
      <FoodTotals view={view} />
      <MealList meals={view.meals} />
    </section>
  );
}
