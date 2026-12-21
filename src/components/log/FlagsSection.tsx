import type { FlagsForm } from './formModel.ts';

interface Props {
  flags: FlagsForm;
  onChange: (flags: FlagsForm) => void;
  error: string | undefined;
}

const row = { display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap', margin: '0.25rem 0' } as const;

export function FlagsSection({ flags, onChange, error }: Props) {
  const set = (patch: Partial<FlagsForm>) => {
    onChange({ ...flags, ...patch });
  };

  return (
    <fieldset>
      <legend>Flags</legend>
      <div style={row}>
        <label>
          <input type="checkbox" checked={flags.sick} onChange={(e) => { set({ sick: e.target.checked }); }} /> Sick
        </label>
        <label>
          <input type="checkbox" checked={flags.travel} onChange={(e) => { set({ travel: e.target.checked }); }} /> Travel
        </label>
        <label>
          Alcohol units{' '}
          <input inputMode="decimal" size={3} value={flags.alcoholUnits} onChange={(e) => { set({ alcoholUnits: e.target.value }); }} />
        </label>
      </div>
      {error && (
        <span role="alert" style={{ color: 'crimson', display: 'block' }}>
          {error}
        </span>
      )}
    </fieldset>
  );
}
