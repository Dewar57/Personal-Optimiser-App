import { addDays } from '../engines/calendar.ts';

interface Props {
  date: string;
  /** The latest day that can be picked. */
  today: string;
  onChange: (date: string) => void;
}

/** Previous day, date field, next day. Shared by the Log and Food tabs. */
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
      <input
        type="date"
        aria-label="Date"
        value={date}
        max={today}
        onChange={(e) => {
          if (e.target.value) onChange(e.target.value);
        }}
      />{' '}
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
