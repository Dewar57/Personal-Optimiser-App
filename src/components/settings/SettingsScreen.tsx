import { useState, type SyntheticEvent } from 'react';
import { currentTrendWeight, mergedConfig } from '../../adapters/energy-view.ts';
import { LEGACY_DEFAULT_CONFIG } from '../../engines/energy/legacy-ewma-v0/config.ts';
import { useAskBeforeOverwriting } from '../../hooks/useAskBeforeOverwriting.ts';
import { useLiveForm } from '../../hooks/useLiveForm.ts';
import { useDayLogs, useEnergyGoals, useEnergySettings, useStrengthSettings } from '../../hooks/useStore.ts';
import type { EditBase } from '../../storage/changedMeanwhile.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { createEnergyGoalRepo } from '../../storage/repos/energyGoalRepo.ts';
import { createSettingsRepo } from '../../storage/repos/settingsRepo.ts';
import type { EnergySettings } from '../../storage/schema/settings.ts';
import { ChangedDialog } from '../ChangedDialog.tsx';
import { deviceTimeZone } from '../download.ts';
import { localDate } from '../log/parseNumber.ts';
import { GoalForm } from './GoalForm.tsx';
import { StrengthSettingsForm } from './StrengthSettingsForm.tsx';
import { buildSettings, CONFIG_FIELDS, fatKeysBelowMinimum, FAT_MINIMUM_G_PER_KG, formFromSettings, isCustom, resetOverrides, type SettingsForm } from './settingsForm.ts';

const fieldStyle = { display: 'block', margin: '0.5rem 0' } as const;

interface EditorProps {
  settings: EnergySettings;
  onSave: (s: EnergySettings, edit: EditBase<EnergySettings>) => Promise<void>;
}

/**
 * The engine constants. The goal is in `GoalForm`, with its own record and button.
 * Not keyed on the stored settings: a remount after saving would race with the next click.
 * Settings changed elsewhere load while the form is untouched; otherwise saving asks (`y-1`).
 */
function AdvancedForm({ settings, onSave }: EditorProps) {
  const [message, setMessage] = useState<string | null>(null);
  const { form, opened, change, reset, saved } = useLiveForm(settings, formFromSettings);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const setOverride = (key: keyof SettingsForm['overrides'], value: string) => {
    change((f) => ({ ...f, overrides: { ...f.overrides, [key]: value } }));
    setMessage(null);
  };

  const anyCustom = CONFIG_FIELDS.some((f) => isCustom(form, f.key));
  // Only at the start: it must not close, with its button, when the last custom value goes.
  const [startsOpen] = useState(anyCustom);

  const { save, question } = useAskBeforeOverwriting<EnergySettings, EnergySettings>({
    write: onSave,
    onSaved: (s) => {
      saved(s, form);
      setMessage('Advanced settings saved.');
    },
    onTakeOther: (other) => {
      if (other !== null) reset(other);
      setMessage('Nothing saved. The other version of the settings stays.');
    },
    onError: (err) => {
      setMessage(`Not saved: ${String(err)}`);
    },
  });

  async function submit(e: SyntheticEvent) {
    e.preventDefault();
    const result = buildSettings(form, opened);
    if (!result.ok) {
      setErrors(result.errors);
      setMessage(null);
      return;
    }
    setErrors({});
    await save(result.settings, opened);
  }

  const error = (field: string) =>
    errors[field] ? (
      <span role="alert" style={{ color: 'crimson', display: 'block' }}>
        {errors[field]}
      </span>
    ) : null;

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      <details open={startsOpen}>
        <summary>
          Advanced energy settings{anyCustom && <strong> · custom config</strong>}
        </summary>
        <p className="muted">
          Constants of the legacy-ewma-v0 engine. Changing them changes the estimates, not your physiology; every
          estimate made with them is labelled "custom config". Leave a field empty to use its default.
        </p>
        {CONFIG_FIELDS.map((f) => (
          <label key={f.key} style={fieldStyle}>
            {f.label}
            {f.unit && ` (${f.unit})`}{' '}
            <input
              name={f.key}
              inputMode="decimal"
              size={7}
              value={form.overrides[f.key]}
              onChange={(e) => {
                setOverride(f.key, e.target.value);
              }}
            />{' '}
            <span className="muted">
              default {LEGACY_DEFAULT_CONFIG[f.key]}
              {isCustom(form, f.key) && <strong> · custom</strong>}
            </span>
            <span className="muted" style={{ display: 'block', fontSize: '0.9rem' }}>
              {f.help}
            </span>
            {fatKeysBelowMinimum(form).includes(f.key) && (
              <span role="note" style={{ display: 'block', fontSize: '0.9rem' }}>
                Below the {FAT_MINIMUM_G_PER_KG} g/kg nutritional minimum. Nothing is changed; the value is used as
                entered.
              </span>
            )}
            {error(`legacyConfig.${f.key}`)}
          </label>
        ))}
        <button
          type="button"
          disabled={!anyCustom}
          onClick={() => {
            change(resetOverrides);
            setErrors({});
            setMessage('Advanced settings reset to defaults. Save to apply.');
          }}
        >
          Reset to defaults
        </button>
        <p>
          <button type="submit">Save advanced settings</button>
        </p>
        {message && <p role="status">{message}</p>}
      </details>
      <ChangedDialog what="the energy settings" question={question} />
    </form>
  );
}

interface Props {
  db?: PoeDb;
  now?: Date;
  timeZone?: string;
}

export function SettingsScreen({ db = getDb(), now = new Date(), timeZone = deviceTimeZone() }: Props) {
  const settings = useEnergySettings(db);
  const goals = useEnergyGoals(db);
  const strength = useStrengthSettings(db);
  const logs = useDayLogs(db);
  if (settings.status === 'error') return <p role="alert">Could not read the settings: {String(settings.error)}</p>;
  if (goals.status === 'error') return <p role="alert">Could not read the goals: {String(goals.error)}</p>;
  if (strength.status === 'error') return <p role="alert">Could not read the settings: {String(strength.error)}</p>;
  if (logs.status === 'error') return <p role="alert">Could not read the day logs: {String(logs.error)}</p>;
  if (logs.status === 'loading' || settings.status === 'loading' || goals.status === 'loading' || strength.status === 'loading') return <p>Loading…</p>;
  const repo = createSettingsRepo(db);
  const goalRepo = createEnergyGoalRepo(db);
  const today = localDate(now, timeZone);
  return (
    <section>
      <h2>Settings</h2>
      <GoalForm
        before={settings.value}
        changes={goals.value}
        today={today}
        energyDensity={mergedConfig(settings.value).config.energyDensity}
        weight={currentTrendWeight(logs.value, settings.value, today)}
        onSave={(goal, edit) => goalRepo.put(goal, edit)}
        onDelete={(date) => goalRepo.delete(date)}
      />
      <AdvancedForm settings={settings.value} onSave={(s, edit) => repo.saveEnergy(s, edit)} />
      <StrengthSettingsForm settings={strength.value} onSave={(s, edit) => repo.saveStrength(s, edit)} />
    </section>
  );
}
