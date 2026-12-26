import { dayText } from './dateText.ts';

interface Props {
  /** ISO day. */
  value: string;
  /** The latest day that can be picked; without it any day. */
  max?: string;
  onChange: (date: string) => void;
  /** Name of the field; a `<label>` around it would also read out the day. */
  label: string;
}

/**
 * A date field that shows the day first (Kuba, 2026-12-25). The browser writes
 * a native date field in its own language, 12/26/2026 in an English one, and a
 * page cannot change that. So the native field is there for the picker and the
 * keyboard, but invisible, and our own text lies under it.
 */
export function DateField({ value, max, onChange, label }: Props) {
  return (
    <span className="date-field">
      <span aria-hidden="true">{dayText(value)}</span>
      <input
        type="date"
        aria-label={label}
        value={value}
        max={max}
        onClick={(e) => {
          // With a mouse only the native icon opens the calendar, and it is invisible. A tap opens it by itself.
          if (typeof window.matchMedia !== 'function' || !window.matchMedia('(pointer: fine)').matches) return;
          try {
            e.currentTarget.showPicker();
          } catch {
            // No picker here: the field still takes typed digits.
          }
        }}
        onChange={(e) => {
          if (e.target.value) onChange(e.target.value);
        }}
      />
    </span>
  );
}
