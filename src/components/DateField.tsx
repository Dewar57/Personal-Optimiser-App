import { useState } from 'react';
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

/** The browser's date field, invisible, to lie over a text of ours: for its picker and the keyboard. */
export function DateInput({ value, max, onChange, label }: Props) {
  /** A year that is still being typed, such as 0202: no day to go to yet. */
  const [typing, setTyping] = useState<string | null>(null);
  return (
    <input
      type="date"
      aria-label={label}
      value={typing ?? value}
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
        const date = e.target.value;
        if (date === '') return;
        if (date < '1000') {
          setTyping(date);
          return;
        }
        setTyping(null);
        onChange(date);
      }}
      onBlur={() => {
        setTyping(null);
      }}
    />
  );
}

/**
 * A date field that shows the day first (Kuba, 2026-12-25). The browser writes
 * a native date field in its own language, 12/26/2026 in an English one, and a
 * page cannot change that. So the native field is there for the picker and the
 * keyboard, but invisible, and our own text lies under it.
 */
export function DateField(props: Props) {
  return (
    <span className="date-field">
      <span aria-hidden="true">{dayText(props.value)}</span>
      <DateInput {...props} />
    </span>
  );
}
