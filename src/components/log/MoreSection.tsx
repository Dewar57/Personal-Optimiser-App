import { CAFFEINE_PRESETS, hasMore, type FieldErrors, type MoreForm, type SessionType } from './formModel.ts';

interface Props {
  more: MoreForm;
  onChange: (more: MoreForm) => void;
  errors: FieldErrors;
  /** Prefill for a new caffeine dose, HH:mm. */
  nowTime: string;
}

const SESSION_TYPES: SessionType[] = ['strength', 'cardio', 'mixed', 'other'];
const row = { display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap', margin: '0.25rem 0' } as const;

function ErrorText({ errors, prefix }: { errors: FieldErrors; prefix: string }) {
  const messages = Object.entries(errors).filter(([key]) => key === prefix || key.startsWith(`${prefix}.`));
  if (messages.length === 0) return null;
  return (
    <span role="alert" style={{ color: 'crimson', display: 'block' }}>
      {messages.map(([, m]) => m).join('; ')}
    </span>
  );
}

export function MoreSection({ more, onChange, errors, nowTime }: Props) {
  const set = (patch: Partial<MoreForm>) => {
    onChange({ ...more, ...patch });
  };
  const anyError = Object.keys(errors).some((k) => /^(sleep|training|caffeine|flags)/.test(k));

  return (
    <details open={hasMore(more) || anyError}>
      <summary>More: training, sleep, caffeine, flags</summary>

      <fieldset>
        <legend>Sleep (last night)</legend>
        <div style={row}>
          <label>
            Onset <input type="time" value={more.sleepOnset} onChange={(e) => { set({ sleepOnset: e.target.value }); }} />
          </label>
          <label>
            Wake <input type="time" value={more.sleepWake} onChange={(e) => { set({ sleepWake: e.target.value }); }} />
          </label>
          <label>
            Quality{' '}
            <select
              value={more.sleepQuality}
              onChange={(e) => {
                set({ sleepQuality: e.target.value as MoreForm['sleepQuality'] });
              }}
            >
              <option value="">–</option>
              {['1', '2', '3', '4', '5'].map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </select>
          </label>
        </div>
        <ErrorText errors={errors} prefix="sleep" />
      </fieldset>

      <fieldset>
        <legend>Training sessions</legend>
        {more.sessions.map((s, i) => (
          <div key={i} style={row}>
            <label>
              Minutes{' '}
              <input
                inputMode="numeric"
                size={4}
                value={s.durationMin}
                onChange={(e) => {
                  set({ sessions: more.sessions.map((x, j) => (j === i ? { ...x, durationMin: e.target.value } : x)) });
                }}
              />
            </label>
            <label>
              Type{' '}
              <select
                value={s.type}
                onChange={(e) => {
                  set({
                    sessions: more.sessions.map((x, j) => (j === i ? { ...x, type: e.target.value as SessionType } : x)),
                  });
                }}
              >
                {SESSION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label>
              RPE 1–10{' '}
              <input
                inputMode="decimal"
                size={3}
                value={s.rpe}
                onChange={(e) => {
                  set({ sessions: more.sessions.map((x, j) => (j === i ? { ...x, rpe: e.target.value } : x)) });
                }}
              />
            </label>
            <button type="button" aria-label={`Remove session ${i + 1}`} onClick={() => { set({ sessions: more.sessions.filter((_, j) => j !== i) }); }}>
              ×
            </button>
          </div>
        ))}
        <button type="button" onClick={() => { set({ sessions: [...more.sessions, { durationMin: '', type: 'strength', rpe: '' }] }); }}>
          + Session
        </button>
        <ErrorText errors={errors} prefix="training" />
      </fieldset>

      <fieldset>
        <legend>Caffeine</legend>
        {more.caffeine.map((c, i) => (
          <div key={i} style={row}>
            <label>
              Time{' '}
              <input
                type="time"
                value={c.time}
                onChange={(e) => {
                  set({ caffeine: more.caffeine.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)) });
                }}
              />
            </label>
            <label>
              mg{' '}
              <input
                inputMode="numeric"
                size={4}
                value={c.mg}
                onChange={(e) => {
                  set({ caffeine: more.caffeine.map((x, j) => (j === i ? { ...x, mg: e.target.value } : x)) });
                }}
              />
            </label>
            <button type="button" aria-label={`Remove dose ${i + 1}`} onClick={() => { set({ caffeine: more.caffeine.filter((_, j) => j !== i) }); }}>
              ×
            </button>
          </div>
        ))}
        <div style={row}>
          {CAFFEINE_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                set({ caffeine: [...more.caffeine, { time: nowTime, mg: String(p.mg) }] });
              }}
            >
              + {p.label} (≈{p.mg} mg)
            </button>
          ))}
          <button type="button" onClick={() => { set({ caffeine: [...more.caffeine, { time: nowTime, mg: '' }] }); }}>
            + Other
          </button>
        </div>
        <small>Preset amounts are typical values; caffeine content varies a lot. Edit the mg if you know better.</small>
        <ErrorText errors={errors} prefix="caffeine" />
      </fieldset>

      <fieldset>
        <legend>Flags</legend>
        <div style={row}>
          <label>
            <input type="checkbox" checked={more.sick} onChange={(e) => { set({ sick: e.target.checked }); }} /> Sick
          </label>
          <label>
            <input type="checkbox" checked={more.travel} onChange={(e) => { set({ travel: e.target.checked }); }} /> Travel
          </label>
          <label>
            Alcohol units{' '}
            <input inputMode="decimal" size={3} value={more.alcoholUnits} onChange={(e) => { set({ alcoholUnits: e.target.value }); }} />
          </label>
        </div>
        <ErrorText errors={errors} prefix="flags" />
      </fieldset>
    </details>
  );
}
