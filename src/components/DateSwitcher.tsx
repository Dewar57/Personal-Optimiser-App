import { addDays } from '../engines/calendar.ts';
import { DateField } from './DateField.tsx';

interface Props {
  date: string;
  /** The latest day that can be picked. */
  today: string;
  onChange: (date: string) => void;
}

/** Previous day, date field, next day: for *Copy from another day*. Today and Food have the week strip. */
export function DateSwitcher({ date, today, onChange }: Props) {
  return (
    <>
      <button
        type="button"
        aria-label="Previous day"
        onClick={() => {
          onChange(addDays(date, -1));
        }}
      >
        ‹
      </button>{' '}
      <DateField label="Date" value={date} max={today} onChange={onChange} />{' '}
      <button
        type="button"
        aria-label="Next day"
        disabled={date >= today}
        onClick={() => {
          onChange(addDays(date, 1));
        }}
      >
        ›
      </button>
    </>
  );
}
