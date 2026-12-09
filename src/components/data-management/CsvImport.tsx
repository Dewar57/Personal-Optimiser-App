import { useState, type ChangeEvent } from 'react';
import { parseTrendaCsv, type TrendaCsvResult } from '../../adapters/trenda-csv/parse.ts';
import { getDb } from '../../storage/db.ts';
import { applyImport, planImport, type ImportMode, type ImportPlan } from '../../storage/importPlan.ts';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import { deviceTimeZone } from '../download.ts';

interface Preview {
  fileName: string;
  parsed: TrendaCsvResult;
  plan: ImportPlan;
}

const MODES: { mode: ImportMode; label: string }[] = [
  { mode: 'keep-existing', label: 'Keep my existing entries, add new days' },
  { mode: 'overwrite-conflicts', label: 'Overwrite conflicting days with the file' },
  { mode: 'replace-all', label: 'Replace all day logs with the file (as Trenda did)' },
];

const MAX_ISSUES_SHOWN = 50;

export function CsvImport({ onChanged }: { onChanged: () => void }) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [mode, setMode] = useState<ImportMode>('keep-existing');
  const [message, setMessage] = useState<string | null>(null);
  const timeZone = deviceTimeZone();

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    setMessage(null);
    if (!file) return;
    const parsed = parseTrendaCsv(await file.text(), { timeZone });
    const plan = planImport(await createDayLogRepo(getDb()).all(), parsed.rows);
    setPreview({ fileName: file.name, parsed, plan });
  }

  async function onImport() {
    if (!preview) return;
    try {
      const outcome = await applyImport(getDb(), preview.plan, mode);
      setMessage(`Imported: ${outcome.written} days written, ${outcome.removed} removed.`);
      setPreview(null);
      onChanged();
    } catch (error) {
      setMessage(`Nothing was imported: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  const errors = preview?.parsed.issues.filter((i) => i.severity === 'error').length ?? 0;

  return (
    <section>
      <h2>Import Trenda CSV</h2>
      <p>
        Columns <code>Date,Weight,Calories,Waist,Training</code>. Days are stored in time zone <code>{timeZone}</code>.
      </p>
      <input type="file" accept=".csv,text/csv" onChange={(e) => void onFile(e)} aria-label="Trenda CSV file" />
      {preview && (
        <div>
          <h3>Preview: {preview.fileName}</h3>
          <ul>
            <li>{preview.plan.add.length} new days</li>
            <li>{preview.plan.identical.length} days already identical</li>
            <li>{preview.plan.conflicts.length} days that differ from what is stored</li>
            <li>{errors} rows skipped because of errors</li>
          </ul>
          {preview.parsed.issues.length > 0 && (
            <details open={errors > 0}>
              <summary>Problems in the file ({preview.parsed.issues.length})</summary>
              <ul>
                {preview.parsed.issues.slice(0, MAX_ISSUES_SHOWN).map((i) => (
                  <li key={`${i.line}-${i.column ?? ''}-${i.reason}`}>
                    Line {i.line}
                    {i.column ? `, ${i.column}` : ''} ({i.severity}): {i.reason}
                  </li>
                ))}
              </ul>
              {preview.parsed.issues.length > MAX_ISSUES_SHOWN && <p>…and more.</p>}
            </details>
          )}
          {preview.plan.conflicts.length > 0 && (
            <details>
              <summary>Differing days</summary>
              <ul>
                {preview.plan.conflicts.map((c) => (
                  <li key={c.date}>
                    {c.date}: {c.diffs.map((d) => `${d.field} ${String(d.existing)} → ${String(d.incoming)}`).join('; ')}
                  </li>
                ))}
              </ul>
            </details>
          )}
          <fieldset>
            <legend>How to import</legend>
            {MODES.map(({ mode: m, label }) => (
              <label key={m} style={{ display: 'block' }}>
                <input
                  type="radio"
                  name="import-mode"
                  checked={mode === m}
                  onChange={() => {
                    setMode(m);
                  }}
                />{' '}
                {label}
              </label>
            ))}
          </fieldset>
          <button type="button" onClick={() => void onImport()} disabled={preview.plan.incoming.length === 0}>
            Import
          </button>{' '}
          <button
            type="button"
            onClick={() => {
              setPreview(null);
            }}
          >
            Cancel
          </button>
        </div>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
