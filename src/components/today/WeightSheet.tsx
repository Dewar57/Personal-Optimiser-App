import { useState, type SyntheticEvent } from 'react';
import { useLiveForm } from '../../hooks/useLiveForm.ts';
import type { PoeDb } from '../../storage/db.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { MISSING } from '../../types/quality.ts';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { dayText } from '../dateText.ts';
import { Sheet } from '../Sheet.tsx';
import { buildWeightPatch, weightText } from './dayForm.ts';
import { useSaveDayValues, writeDayValues } from './useSaveDayValues.ts';

interface Props {
  db: PoeDb;
  date: string;
  timeZone: string;
  log: DayLog | null;
  onClose: () => void;
  onMessage: (message: string | null) => void;
}

/** The sheet that corrects or deletes the weight of a day. An untouched field follows the stored day; typed text stays (`y-1`). */
export function WeightSheet({ db, date, timeZone, log, onClose, onMessage }: Props) {
  const { form, opened, change } = useLiveForm(log, weightText);
  const [error, setError] = useState<string | null>(null);

  const day = { db, date, timeZone };
  const { save, question } = useSaveDayValues({
    ...day,
    onSaved: () => {
      onMessage(null);
      onClose();
    },
    onTakeOther: () => {
      onMessage(`Nothing saved. The other version of ${dayText(date)} stays.`);
      onClose();
    },
    onError: (e) => {
      setError(String(e));
    },
  });

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    const result = buildWeightPatch(form, opened);
    setError(result.ok ? null : result.error);
    if (result.ok) await save(result.patch, opened);
  }

  /** At once and whatever it is by now, as every delete. */
  async function remove() {
    try {
      await writeDayValues(day, { weightKg: MISSING });
      onClose();
    } catch (e) {
      setError(String(e));
    }
  }

  return (
    <>
      <Sheet title={`Weight, ${dayText(date)}`} onClose={onClose}>
        <form onSubmit={(e) => void submit(e)} noValidate>
          <div className="value-row">
            <label htmlFor="sheet-weight">Weight</label>
            <input
              id="sheet-weight"
              inputMode="decimal"
              autoComplete="off"
              value={form}
              onChange={(e) => {
                const text = e.target.value;
                change(() => text);
              }}
            />
            <span className="unit">kg</span>
          </div>
          {error !== null && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <p className="sheet-buttons">
            <button type="submit" className="primary">
              Save
            </button>
            <button type="button" onClick={() => void remove()}>
              Delete
            </button>
          </p>
        </form>
      </Sheet>
      {/* Beside the sheet, not in it: React hands the `close` of a dialog on to the one around it. */}
      <ChangedDialog what={`the day ${dayText(date)}`} question={question} />
    </>
  );
}
