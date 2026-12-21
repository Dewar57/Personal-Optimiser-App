import { useState, type SyntheticEvent } from 'react';
import { mergedConfig } from '../../adapters/energy-view.ts';
import { approxWeeklyChangeKg, GOAL_PRESETS_KCAL } from '../../engines/energy/goal.ts';
import { LEGACY_DEFAULT_CONFIG } from '../../engines/energy/legacy-ewma-v0/config.ts';
import { useEnergySettings, useStrengthSettings } from '../../hooks/useStore.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { createSettingsRepo } from '../../storage/repos/settingsRepo.ts';
import type { EnergySettings } from '../../storage/schema/settings.ts';
import { fmtSigned } from '../energy/format.ts';
import { StrengthSettingsForm } from './StrengthSettingsForm.tsx';
import { buildSettings, CONFIG_FIELDS, fatKeysBelowMinimum, FAT_MINIMUM_G_PER_KG, formFromSettings, isCustom, resetOverrides, type SettingsForm } from './settingsForm.ts';

const fieldStyle = { display: 'block', margin: '0.5rem 0' } as const;

/** Preset label in kcal/day, the value the target uses (review-fixes plan §9 F1). */
function goalLabel(offsetKcal: number): string {
  if (offsetKcal === 0) return 'Maintain: 0 kcal/day';
  return `${offsetKcal < 0 ? 'Lose' : 'Gain'}: ${fmtSigned(offsetKcal)} kcal/day`;
}

/**
 * Secondary note for the chosen goal: the kg/week figure with its basis and evidence (and
 * confidence where it differs), never a bare number.
 */
function GoalWeightNote({ offsetKcal, energyDensity }: { offsetKcal: number; energyDensity: number }) {
  if (offsetKcal === 0) return null;
  const e = approxWeeklyChangeKg(offsetKcal, energyDensity);
  return (
    <p className="muted">
      ≈ {Math.abs(e.value).toFixed(2)} kg/week {e.value < 0 ? 'loss' : 'gain'} at {e.basis}. Evidence {e.evidence}
      {e.confidence === e.evidence ? '' : ` · confidence ${e.confidence}`}. The trend chart is the better guide.
    </p>
  );
}

interface EditorProps {
  settings: EnergySettings;
  onSave: (s: EnergySettings) => Promise<void>;
}

/**
 * Not keyed on the stored settings: a remount after saving would race with the next click.
 * Settings changed elsewhere (a backup restore on the Data tab) still load, because switching
 * tabs unmounts this screen.
 */
function Editor({ settings, onSave }: EditorProps) {
  const [message, setMessage] = useState<string | null>(null);
  const [form, setForm] = useState<SettingsForm>(() => formFromSettings(settings));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (patch: Partial<SettingsForm>) => {
    setForm((f) => ({ ...f, ...patch }));
    setMessage(null);
  };
  const setOverride = (key: keyof SettingsForm['overrides'], value: string) => {
    setForm((f) => ({ ...f, overrides: { ...f.overrides, [key]: value } }));
    setMessage(null);
  };

  const energyDensity = mergedConfig(settings).config.energyDensity;
  const goals: number[] = GOAL_PRESETS_KCAL.includes(form.goalOffsetKcal as (typeof GOAL_PRESETS_KCAL)[number])
    ? [...GOAL_PRESETS_KCAL]
    : [...GOAL_PRESETS_KCAL, form.goalOffsetKcal];
  const anyCustom = CONFIG_FIELDS.some((f) => isCustom(form, f.key));

  async function submit(e: SyntheticEvent) {
    e.preventDefault();
    const result = buildSettings(form, settings);
    if (!result.ok) {
      setErrors(result.errors);
      setMessage(null);
      return;
    }
    setErrors({});
    await onSave(result.settings);
    setMessage('Settings saved.');
  }

  const error = (field: string) =>
    errors[field] ? (
      <span role="alert" style={{ color: 'crimson', display: 'block' }}>
        {errors[field]}
      </span>
    ) : null;

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      <h3>Goal</h3>
      <label style={fieldStyle}>
        Daily target relative to TDEE{' '}
        <select
          value={form.goalOffsetKcal}
          onChange={(e) => {
            set({ goalOffsetKcal: Number(e.target.value) });
          }}
        >
          {goals.map((g) => (
            <option key={g} value={g}>
              {goalLabel(g)}
            </option>
          ))}
        </select>
      </label>
      <GoalWeightNote offsetKcal={form.goalOffsetKcal} energyDensity={energyDensity} />

      <h3>Protein</h3>
      <fieldset style={{ border: 'none', padding: 0 }}>
        <legend>Protein range (g per kg of trend weight)</legend>
        <label>
          From{' '}
          <input
            name="proteinLow"
            inputMode="decimal"
            size={5}
            value={form.proteinLow}
            onChange={(e) => {
              set({ proteinLow: e.target.value });
            }}
          />
        </label>{' '}
        <label>
          to{' '}
          <input
            name="proteinHigh"
            inputMode="decimal"
            size={5}
            value={form.proteinHigh}
            onChange={(e) => {
              set({ proteinHigh: e.target.value });
            }}
          />
        </label>
        {error('proteinGPerKgRange.0')}
        {error('proteinGPerKgRange.1')}
        {error('proteinGPerKgRange')}
        <p className="muted">Default 1.6–2.0 g/kg (spec D13; evidence: moderate). 1.6 g/kg is where the average benefit levelled off, imprecisely; the range allows for individual variation.</p>
      </fieldset>

      <details open={anyCustom}>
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
            setForm((f) => resetOverrides(f));
            setErrors({});
            setMessage('Advanced settings reset to defaults. Save to apply.');
          }}
        >
          Reset to defaults
        </button>
      </details>

      <p>
        <button type="submit">Save settings</button>
      </p>
      {message && <p role="status">{message}</p>}
    </form>
  );
}

export function SettingsScreen({ db = getDb() }: { db?: PoeDb }) {
  const settings = useEnergySettings(db);
  const strength = useStrengthSettings(db);
  if (settings.status === 'loading' || strength.status === 'loading') return <p>Loading…</p>;
  if (settings.status === 'error') return <p role="alert">Could not read the settings: {String(settings.error)}</p>;
  if (strength.status === 'error') return <p role="alert">Could not read the settings: {String(strength.error)}</p>;
  const repo = createSettingsRepo(db);
  return (
    <section>
      <h2>Settings</h2>
      <Editor
        settings={settings.value}
        onSave={(s) => repo.saveEnergy(s)}
      />
      <StrengthSettingsForm settings={strength.value} onSave={(s) => repo.saveStrength(s)} />
    </section>
  );
}
