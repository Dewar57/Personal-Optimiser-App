import { useState, type SyntheticEvent } from 'react';
import { useLiveForm } from '../../hooks/useLiveForm.ts';
import type { PoeDb } from '../../storage/db.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { MISSING } from '../../types/quality.ts';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { dayText } from '../dateText.ts';
import { Sheet } from '../Sheet.tsx';
import { buildPatch, buildWeightPatch, formFromLog, type DayForm, type FieldErrors, type FieldName } from './dayForm.ts';
import { useSaveDayValues, writeDayValues } from './useSaveDayValues.ts';

const FIELDS: Record<FieldName, { label: string; unit: string }> = {
  weightKg: { label: 'Weight', unit: 'kg' },
  alcoholUnits: { label: 'Alcohol', unit: 'units' },
};

interface Props {
  db: PoeDb;
  date: string;
  timeZone: string;
  log: DayLog | null;
  /** `weight`: to correct or delete it. `units`: the alcohol units. */
  sheet: 'weight' | 'units';
  onClose: () => void;
  onMessage: (message: string | null) => void;
}

/** The sheet with one value of a day. An untouched field follows the stored day; typed text stays (`y-1`). */
export function DaySheet({ db, date, timeZone, log, sheet, onClose, onMessage }: Props) {
  const { form, clean, opened, change } = useLiveForm(log, formFromLog);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const name: FieldName = sheet === 'weight' ? 'weightKg' : 'alcoholUnits';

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
      setFailure(String(e));
    },
  });

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    const typed: Partial<DayForm> = form[name] === clean[name] ? {} : { [name]: form[name] };
    const result = sheet === 'weight' ? buildWeightPatch(form.weightKg, opened) : buildPatch(typed, opened);
    setErrors(result.ok ? {} : result.errors);
    if (result.ok) await save(result.patch, opened);
  }

  /** At once and whatever it is by now, as every delete. */
  async function removeWeight() {
    try {
      await writeDayValues(day, { weightKg: MISSING });
      onClose();
    } catch (e) {
      setFailure(String(e));
    }
  }

  return (
    <>
      <Sheet title={`${sheet === 'weight' ? 'Weight' : 'Alcohol units'}, ${dayText(date)}`} onClose={onClose}>
        <form onSubmit={(e) => void submit(e)} noValidate>
          <div className="value-row">
            <label htmlFor={`sheet-${name}`}>{FIELDS[name].label}</label>
            <input
              id={`sheet-${name}`}
              inputMode="decimal"
              autoComplete="off"
              value={form[name]}
              onChange={(e) => {
                const text = e.target.value;
                change((f) => ({ ...f, [name]: text }));
              }}
            />
            <span className="unit">{FIELDS[name].unit}</span>
          </div>
          {errors[name] !== undefined && (
            <p role="alert" className="error">
              {errors[name]}
            </p>
          )}
          {failure !== null && (
            <p role="alert" className="error">
              {failure}
            </p>
          )}
          {sheet === 'units' && <p className="detail">An empty field takes the value away.</p>}
          <p className="sheet-buttons">
            <button type="submit" className="primary">
              Save
            </button>
            {sheet === 'weight' && (
              <button type="button" onClick={() => void removeWeight()}>
                Delete
              </button>
            )}
          </p>
        </form>
      </Sheet>
      {/* Beside the sheet, not in it: React hands the `close` of a dialog on to the one around it. */}
      <ChangedDialog what={`the day ${dayText(date)}`} question={question} />
    </>
  );
}
