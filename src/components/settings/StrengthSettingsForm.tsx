import { useState, type SyntheticEvent } from 'react';
import { LOAD_STEPS_KG, StrengthSettingsSchema, type StrengthSettings } from '../../storage/schema/settings.ts';
import { toIssues } from '../../storage/validation.ts';
import { parseDecimal } from '../log/parseNumber.ts';

const fieldStyle = { display: 'block', margin: '0.5rem 0' } as const;

interface Props {
  settings: StrengthSettings;
  onSave: (s: StrengthSettings) => Promise<void>;
}

/** Strength settings (M3c): effort input, load step, default rest, hard-set threshold. */
export function StrengthSettingsForm({ settings, onSave }: Props) {
  const [effortInput, setEffortInput] = useState(settings.effortInput);
  const [loadStepKg, setLoadStepKg] = useState(settings.loadStepKg);
  const [rest, setRest] = useState(String(settings.defaultRestSec));
  const [hard, setHard] = useState(String(settings.hardSetMaxRir));
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(e: SyntheticEvent) {
    e.preventDefault();
    const restSec = parseDecimal(rest);
    const hardRir = parseDecimal(hard);
    const result = StrengthSettingsSchema.safeParse({
      ...settings,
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
    await onSave(result.data);
    setMessage('Strength settings saved.');
  }

  return (
    <form onSubmit={(e) => void submit(e)} aria-label="Strength settings" noValidate>
      <h3>Strength</h3>
      <label style={fieldStyle}>
        Effort input{' '}
        <select
          value={effortInput}
          onChange={(e) => {
            setEffortInput(e.target.value as StrengthSettings['effortInput']);
            setMessage(null);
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
            setLoadStepKg(Number(e.target.value) as StrengthSettings['loadStepKg']);
            setMessage(null);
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
            setRest(e.target.value);
            setMessage(null);
          }}
        />{' '}
        <span className="muted">
          Default 120 s: rest over 60 s gave slightly more growth, with no clear difference beyond 90 s (singer-2024, low).
          Exercises and routine items can set their own.
        </span>
      </label>
      <label style={fieldStyle}>
        Hard set: RIR at most{' '}
        <input
          inputMode="decimal"
          size={3}
          value={hard}
          onChange={(e) => {
            setHard(e.target.value);
            setMessage(null);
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
    </form>
  );
}
