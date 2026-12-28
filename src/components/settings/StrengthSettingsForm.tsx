import { useState, type SyntheticEvent } from 'react';
import { EVIDENCE, sourcesText } from '../../evidence/rules.ts';
import { useAskBeforeOverwriting } from '../../hooks/useAskBeforeOverwriting.ts';
import { useLiveForm } from '../../hooks/useLiveForm.ts';
import type { EditBase } from '../../storage/changedMeanwhile.ts';
import { LOAD_STEPS_KG, StrengthSettingsSchema, type StrengthSettings } from '../../storage/schema/settings.ts';
import { toIssues } from '../../storage/validation.ts';
import { Card } from '../Card.tsx';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { parseDecimal } from '../parseNumber.ts';

const fieldStyle = { display: 'block', margin: '0.5rem 0' } as const;

interface Props {
  settings: StrengthSettings;
  onSave: (s: StrengthSettings, edit: EditBase<StrengthSettings>) => Promise<void>;
}

interface Form {
  effortInput: StrengthSettings['effortInput'];
  loadStepKg: StrengthSettings['loadStepKg'];
  /** As typed. */
  rest: string;
  hard: string;
}

const fill = (s: StrengthSettings): Form => ({
  effortInput: s.effortInput,
  loadStepKg: s.loadStepKg,
  rest: String(s.defaultRestSec),
  hard: String(s.hardSetMaxRir),
});

/** Strength settings (M3c): effort input, load step, default rest, hard-set threshold. */
export function StrengthSettingsForm({ settings, onSave }: Props) {
  const { form, opened, change, reset, saved } = useLiveForm(settings, fill);
  const { effortInput, loadStepKg, rest, hard } = form;
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const set = (patch: Partial<Form>) => {
    change((f) => ({ ...f, ...patch }));
    setMessage(null);
  };

  const { save, question } = useAskBeforeOverwriting<StrengthSettings, StrengthSettings>({
    write: onSave,
    onSaved: (s) => {
      saved(s, form);
      setMessage('Strength settings saved.');
    },
    onTakeOther: (other) => {
      if (other !== null) reset(other);
      setMessage('Nothing saved. The other version of the strength settings stays.');
    },
    onError: (err) => {
      setErrors([String(err)]);
    },
  });

  async function submit(e: SyntheticEvent) {
    e.preventDefault();
    const restSec = parseDecimal(rest);
    const hardRir = parseDecimal(hard);
    const result = StrengthSettingsSchema.safeParse({
      ...opened,
      effortInput,
      loadStepKg,
      defaultRestSec: typeof restSec === 'number' ? restSec : NaN,
      hardSetMaxRir: typeof hardRir === 'number' ? hardRir : NaN,
    });
    if (!result.success) {
      setErrors(toIssues(result.error).map((i) => `${i.path}: ${i.message}`));
      setMessage(null);
      return;
    }
    setErrors([]);
    await save(result.data, opened);
  }

  return (
    <form onSubmit={(e) => void submit(e)} aria-label="Strength settings" noValidate>
      <Card title="Strength">
        <label style={fieldStyle}>
          Effort input{' '}
          <select
            value={effortInput}
            onChange={(e) => {
              set({ effortInput: e.target.value as StrengthSettings['effortInput'] });
            }}
          >
            <option value="rir">RIR (reps in reserve)</option>
            <option value="rpe">RPE</option>
          </select>
        </label>
        <label style={fieldStyle}>
          Load step{' '}
          <select
            value={loadStepKg}
            onChange={(e) => {
              set({ loadStepKg: Number(e.target.value) as StrengthSettings['loadStepKg'] });
            }}
          >
            {LOAD_STEPS_KG.map((kg) => (
              <option key={kg} value={kg}>
                {kg} kg
              </option>
            ))}
          </select>{' '}
          <span className="muted">The ± buttons in the logger; tap the weight to type any value.</span>
        </label>
        <label style={fieldStyle}>
          Default rest (s){' '}
          <input
            inputMode="numeric"
            size={4}
            value={rest}
            onChange={(e) => {
              set({ rest: e.target.value });
            }}
          />{' '}
          <span className="muted">
            {`Default 120 s: ${EVIDENCE.rest.sentence} (${sourcesText('rest')}, ${EVIDENCE.rest.level}). Exercises and routine items can set their own.`}
          </span>
        </label>
        <label style={fieldStyle}>
          Hard set: RIR at most{' '}
          <input
            inputMode="decimal"
            size={3}
            value={hard}
            onChange={(e) => {
              set({ hard: e.target.value });
            }}
          />{' '}
          <span className="muted">Default 4. A convention for counting weekly volume, not a finding.</span>
        </label>
        {errors.length > 0 && (
          <ul role="alert">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        <p>
          <button type="submit">Save strength settings</button>
        </p>
        {message && <p role="status">{message}</p>}
        <ChangedDialog what="the strength settings" question={question} />
      </Card>
    </form>
  );
}
