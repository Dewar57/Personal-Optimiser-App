import { useState } from 'react';
import { sameRecord } from '../storage/sync/records.ts';

interface State<T, F> {
  /** The stored record as last handed in. */
  seen: T;
  /** The version the form was filled from: what an edit is based on. */
  opened: T;
  /** The form as it was filled. */
  clean: F;
  form: F;
}

export interface LiveForm<T, F> {
  form: F;
  /** The form as it was filled, before any change. */
  clean: F;
  /** The version the form was filled from. */
  opened: T;
  change: (update: (form: F) => F) => void;
  /** Fills the form from another version, whatever was typed. */
  reset: (opened: T) => void;
  /** The record changed here, not by another device: the next edit is based on it as changed. Typed text stays. */
  rebase: (update: (opened: T) => T) => void;
  /** After saving `submitted`: the next edit is based on `record`. Text typed since stays. */
  saved: (record: T, submitted: F) => void;
}

/**
 * The state of a form that stays open while its record can change (roadmap
 * `y-1`): the Log and the settings. An untouched form follows the stored
 * record. One with changes keeps them, and `opened` stays the version they
 * were made on, so that saving can tell that another one is stored now.
 */
export function useLiveForm<T, F>(stored: T, fill: (record: T) => F): LiveForm<T, F> {
  const filled = (record: T, seen: T): State<T, F> => {
    const form = fill(record);
    return { seen, opened: record, clean: form, form };
  };
  const [state, setState] = useState(() => filled(stored, stored));
  if (state.seen !== stored) {
    setState(sameRecord(state.form, state.clean) ? filled(stored, stored) : { ...state, seen: stored });
  }
  const { form, clean, opened } = state;
  return {
    form,
    clean,
    opened,
    change: (update) => {
      setState((s) => ({ ...s, form: update(s.form) }));
    },
    reset: (record) => {
      setState((s) => filled(record, s.seen));
    },
    rebase: (update) => {
      setState((s) => {
        const next = filled(update(s.opened), s.seen);
        return sameRecord(s.form, s.clean) ? next : { ...next, form: s.form };
      });
    },
    saved: (record, submitted) => {
      setState((s) => {
        const next = fill(record);
        return { ...s, opened: record, clean: next, form: s.form === submitted ? next : s.form };
      });
    },
  };
}
