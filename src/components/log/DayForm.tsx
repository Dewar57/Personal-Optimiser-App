import { useState, type SyntheticEvent } from 'react';
import { offerUndo } from '../../app/undo.ts';
import { useAskBeforeOverwriting } from '../../hooks/useAskBeforeOverwriting.ts';
import { useLiveForm } from '../../hooks/useLiveForm.ts';
import type { EditBase } from '../../storage/changedMeanwhile.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import type { Deleted } from '../../storage/undo.ts';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { dayText } from '../dateText.ts';
import { FlagsSection } from './FlagsSection.tsx';
import { buildDayLog, type CoreForm, type FieldErrors } from './formModel.ts';

interface Props {
  date: string;
  /** The form of a stored day, or of a new one (null). */
  fill: (log: DayLog | null) => CoreForm;
  /** The day as stored now; a sync can change it while the form is open. */
  stored: DayLog | null;
  timeZone: string;
  onSave: (log: DayLog, edit: EditBase<DayLog>) => Promise<void>;
  onDelete: () => Promise<Deleted | null>;
  onMessage: (message: string | null) => void;
}

const fieldStyle = { display: 'block', margin: '0.5rem 0' } as const;

/** One day of the log. What is typed survives a sync that changes the day (`y-1`). */
export function DayForm({ date, fill, stored, timeZone, onSave, onDelete, onMessage }: Props) {
  const { form, clean, opened, change, reset, saved } = useLiveForm(stored, fill);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [waistAsked, setWaistAsked] = useState(false);
  const showWaist = waistAsked || clean.waist !== '';

  const set = (patch: Partial<CoreForm>) => {
    change((f) => ({ ...f, ...patch }));
  };

  const { save, question } = useAskBeforeOverwriting<{ log: DayLog; warnings: string[] }, DayLog>({
    write: ({ log }, edit) => onSave(log, edit),
    onSaved: ({ log, warnings }) => {
      saved(log, form);
      onMessage([`Saved ${dayText(log.date)}.`, ...warnings].join(' '));
    },
    onTakeOther: (other) => {
      reset(other);
      onMessage(`Nothing saved. The other version of ${dayText(date)} stays.`);
    },
    onError: (error) => {
      setErrors({ form: String(error) });
    },
  });

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    const result = buildDayLog(form, opened ?? undefined, timeZone);
    if (!result.ok) {
      setErrors(result.errors);
      onMessage(null);
      return;
    }
    setErrors({});
    await save(result, opened);
  }

  async function remove() {
    const deleted = await onDelete();
    reset(null);
    onMessage(null);
    offerUndo(`the day ${dayText(date)}`, deleted);
  }

  const error = (field: string) =>
    errors[field] ? (
      <span role="alert" className="error">
        {errors[field]}
      </span>
    ) : null;

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      <label style={fieldStyle}>
        Weight (kg){' '}
        <input
          name="weight"
          inputMode="decimal"
          autoComplete="off"
          value={form.weight}
          onChange={(e) => {
            set({ weight: e.target.value });
          }}
        />
        {error('weight')}
      </label>
      <fieldset style={{ border: 'none', padding: 0, margin: '0.5rem 0' }}>
        <legend>Training day</legend>
        {([true, false] as const).map((value) => (
          <button
            key={String(value)}
            type="button"
            aria-pressed={form.isTrainingDay === value}
            onClick={() => {
              set({ isTrainingDay: form.isTrainingDay === value ? null : value });
            }}
            style={{ marginRight: '0.5rem', fontWeight: form.isTrainingDay === value ? 'bold' : 'normal' }}
          >
            {value ? 'Training' : 'Rest'}
          </button>
        ))}
        {form.isTrainingDay === null && <span> (not set)</span>}
      </fieldset>
      {showWaist ? (
        <label style={fieldStyle}>
          Waist (cm){' '}
          <input
            name="waist"
            inputMode="decimal"
            autoComplete="off"
            value={form.waist}
            onChange={(e) => {
              set({ waist: e.target.value });
            }}
          />
          {error('waist')}
        </label>
      ) : (
        <button
          type="button"
          onClick={() => {
            setWaistAsked(true);
          }}
        >
          + Waist
        </button>
      )}
      <FlagsSection
        flags={form.flags}
        onChange={(flags) => {
          set({ flags });
        }}
        error={errors['flags.alcoholUnits']}
      />
      {error('date')}
      {error('form')}
      <p>
        <button type="submit">Save</button>{' '}
        {stored && (
          <button type="button" onClick={() => void remove()}>
            Delete day
          </button>
        )}
      </p>
      <ChangedDialog what={`the day ${dayText(date)}`} question={question} />
    </form>
  );
}
