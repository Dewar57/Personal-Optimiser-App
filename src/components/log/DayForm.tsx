import { useState, type SyntheticEvent } from 'react';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import { buildDayLog, type CoreForm, type FieldErrors } from './formModel.ts';
import { MoreSection } from './MoreSection.tsx';

interface Props {
  initial: CoreForm;
  existing: DayLog | undefined;
  timeZone: string;
  onSave: (log: DayLog) => Promise<void>;
  onDelete: () => Promise<void>;
  /** Reported to the parent: saving reloads this form, so it cannot keep the message. */
  onMessage: (message: string | null) => void;
  /** Prefill for new caffeine doses, HH:mm. */
  nowTime: string;
}

const fieldStyle = { display: 'block', margin: '0.5rem 0' } as const;

export function DayForm({ initial, existing, timeZone, onSave, onDelete, onMessage, nowTime }: Props) {
  const [form, setForm] = useState<CoreForm>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [showWaist, setShowWaist] = useState(initial.waist !== '');

  const set = (patch: Partial<CoreForm>) => {
    setForm((f) => ({ ...f, ...patch }));
  };

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    const result = buildDayLog(form, existing, timeZone);
    if (!result.ok) {
      setErrors(result.errors);
      onMessage(null);
      return;
    }
    setErrors({});
    await onSave(result.log);
    onMessage([`Saved ${result.log.date}.`, ...result.warnings].join(' '));
  }

  async function remove() {
    if (!window.confirm(`Delete everything logged for ${form.date}?`)) return;
    await onDelete();
    onMessage(`Deleted ${form.date}.`);
  }

  const error = (field: string) =>
    errors[field] ? (
      <span role="alert" style={{ color: 'crimson', display: 'block' }}>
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
      <label style={fieldStyle}>
        Intake (kcal){' '}
        <input
          name="intake"
          inputMode="numeric"
          autoComplete="off"
          placeholder="leave empty if not logged"
          value={form.intake}
          onChange={(e) => {
            set({ intake: e.target.value });
          }}
        />
        {error('intake')}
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
            setShowWaist(true);
          }}
        >
          + Waist
        </button>
      )}
      <MoreSection
        more={form.more}
        onChange={(more) => {
          set({ more });
        }}
        errors={errors}
        nowTime={nowTime}
      />
      {error('date')}
      {error('form')}
      <p>
        <button type="submit">Save</button>{' '}
        {existing && (
          <button type="button" onClick={() => void remove()}>
            Delete day
          </button>
        )}
      </p>
    </form>
  );
}
