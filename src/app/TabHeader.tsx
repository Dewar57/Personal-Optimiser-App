import { useState } from 'react';
import { FoodActions } from '../components/food/FoodActions.tsx';
import { DateInput } from '../components/DateField.tsx';
import { headerDayText } from '../components/dateText.ts';
import { Icon } from '../components/icons.tsx';
import { useSharedDay } from './day.ts';
import { ModeSheet } from './ModeSheet.tsx';
import { SyncLine } from './SyncLine.tsx';
import { TAB_LABELS, type Tab } from './useHashRoute.ts';

/** The day of Today and Food. A tap on it opens the date picker of the phone. */
function DayTitle({ today }: { today: string }) {
  const { date, pick } = useSharedDay(today);
  return (
    <div className="day-title">
      <div className="day-picker">
        <h2>{headerDayText(date, today)}</h2>
        <Icon name="down" size={16} />
        <DateInput label="Date" value={date} max={today} onChange={pick} />
      </div>
      {date !== today && (
        <button
          type="button"
          onClick={() => {
            pick(today);
          }}
        >
          Today
        </button>
      )}
    </div>
  );
}

/** The top of a tab: its title, or the day when `today` is given; the sync line; on Today the look and the way to Settings, on Food the library and what else the day can do. */
export function TabHeader({ tab, today }: { tab: Tab; today: string | null }) {
  const [choosesMode, setChoosesMode] = useState(false);
  return (
    <header className="tab-header">
      <div>
        {today === null ? <h2>{TAB_LABELS[tab]}</h2> : <DayTitle today={today} />}
        <SyncLine />
      </div>
      {tab === 'today' && (
        <div className="tab-actions">
          <button
            type="button"
            className="icon-button"
            aria-label="Light, dark or red"
            onClick={() => {
              setChoosesMode(true);
            }}
          >
            <Icon name="theme" />
          </button>
          <a className="icon-button" href="#/settings" aria-label="Settings">
            <Icon name="sliders" />
          </a>
        </div>
      )}
      {tab === 'food' && <FoodActions />}
      {choosesMode && (
        <ModeSheet
          onClose={() => {
            setChoosesMode(false);
          }}
        />
      )}
    </header>
  );
}
