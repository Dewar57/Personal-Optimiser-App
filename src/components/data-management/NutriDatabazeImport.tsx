import { useState, type ChangeEvent } from 'react';
import { decodeExport, parseNutriDatabaze, type NdbIssue, type NdbParseResult } from '../../adapters/food/nutriDatabaze.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { applyNdbImport, planNdbImport, type NdbImportPlan } from '../../storage/nutriDatabazeImport.ts';
import { createFoodRepo } from '../../storage/repos/foodRepo.ts';
import { Card } from '../Card.tsx';
import { fmtInt } from '../energy/format.ts';

type Parsed = Extract<NdbParseResult, { ok: true }>;

interface Loaded {
  fileName: string;
  parsed: Parsed;
  plan: NdbImportPlan;
}

const MAX_ROWS_SHOWN = 50;

const count = (n: number, one: string, many: string): string => `${fmtInt(n)} ${n === 1 ? one : many}`;

function RowList({ title, rows }: { title: string; rows: readonly NdbIssue[] }) {
  if (rows.length === 0) return null;
  return (
    <>
      <h5>
        {title} ({fmtInt(rows.length)})
      </h5>
      <ul>
        {rows.slice(0, MAX_ROWS_SHOWN).map((r, k) => (
          <li key={k}>
            Row {r.row}: {r.reason}
          </li>
        ))}
      </ul>
      {rows.length > MAX_ROWS_SHOWN && <p className="muted">…and {fmtInt(rows.length - MAX_ROWS_SHOWN)} more.</p>}
    </>
  );
}

/**
 * NutriDatabáze import (M3d plan §5, Q8): the owner's own download, parsed →
 * previewed → imported. Nothing is written before Import.
 */
export function NutriDatabazeImport({ db = getDb() }: { db?: PoeDb }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [version, setVersion] = useState('');
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file === undefined) return;
    setMessage(null);
    setVersion('');
    const parsed = parseNutriDatabaze(decodeExport(new Uint8Array(await file.arrayBuffer())));
    if (!parsed.ok) {
      setLoaded(null);
      setMessage(parsed.reason);
      return;
    }
    // Which foods are new or kept does not depend on the version, typed later.
    setLoaded({ fileName: file.name, parsed, plan: planNdbImport(parsed.foods, '', await createFoodRepo(db).all()) });
  }

  async function runImport({ parsed }: Loaded) {
    setImporting(true);
    try {
      const done = await applyNdbImport(db, parsed.foods, version.trim());
      setLoaded(null);
      setMessage(
        [
          `Added ${count(done.added, 'food', 'foods')}, updated ${fmtInt(done.updated)}; ${fmtInt(done.unchanged)} already up to date.`,
          ...(done.recipes > 0 ? [`${count(done.recipes, 'recipe', 'recipes')} recomputed.`] : []),
          ...(done.updated > 0 ? ['Entries already logged stay as they are.'] : []),
          ...done.problems.map((p) => `Not updated: ${p}.`),
        ].join(' '),
      );
    } catch (e) {
      setMessage(`Nothing was imported: ${String(e)}`);
    } finally {
      setImporting(false);
    }
  }

  return (
    <Card label="NutriDatabáze import" title="NutriDatabáze foods">
      <p className="muted">
        Your own download from{' '}
        <a href="https://www.nutridatabaze.cz" target="_blank" rel="noreferrer">
          NutriDatabaze.cz
        </a>{' '}
        (free registration), as CSV or text. Its terms forbid passing the file on: the foods go only to this device and,
        through sync, to your own server. Import on one device; sync brings the foods to the others.
      </p>
      <label>
        NutriDatabáze file{' '}
        <input type="file" accept=".csv,.txt,.tsv,text/csv,text/plain,text/tab-separated-values" onChange={(e) => void onFile(e)} />
      </label>
      {message && <p role="status">{message}</p>}
      {loaded && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runImport(loaded);
          }}
        >
          <h4>Preview: {loaded.fileName}</h4>
          <p>
            {count(loaded.parsed.foods.length, 'food', 'foods')}: {fmtInt(loaded.plan.added.length)} new,{' '}
            {fmtInt(loaded.plan.updated.length + loaded.plan.unchanged)} already in the library.
          </p>
          {loaded.plan.updated.length + loaded.plan.unchanged > 0 && (
            <p className="muted">
              Foods already in the library take the values of this file and keep their name, servings and note. Recipes
              made with them are recomputed; entries already logged stay as they are.
            </p>
          )}
          {loaded.plan.kept.length > 0 && (
            <p>
              Not changed, because you changed their source to label or own estimate:{' '}
              {loaded.plan.kept.map((f) => f.name).join(', ')}.
            </p>
          )}
          {loaded.parsed.missingValues > 0 && (
            <p>
              {count(loaded.parsed.missingValues, 'value is', 'values are')} not in the database (a dash or an empty cell) and
              will be saved as not known.
            </p>
          )}
          {loaded.parsed.unreadableValues > 0 && (
            <p>
              {count(loaded.parsed.unreadableValues, 'value', 'values')} could not be read and will be saved as not known.
            </p>
          )}
          <RowList title="Imported with a change" rows={loaded.parsed.changes} />
          <RowList title="Not imported" rows={loaded.parsed.issues} />
          <p>
            <label>
              Database version{' '}
              <input
                required
                size={8}
                maxLength={32}
                autoComplete="off"
                value={version}
                onChange={(e) => {
                  setVersion(e.target.value);
                }}
              />
            </label>{' '}
            <span className="muted">as shown on the website, e.g. 11.26; each food cites it</span>
          </p>
          <p style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="submit" disabled={importing || version.trim() === '' || loaded.parsed.foods.length === 0}>
              Import {count(loaded.parsed.foods.length, 'food', 'foods')}
            </button>
            <button
              type="button"
              disabled={importing}
              onClick={() => {
                setLoaded(null);
                setMessage('Import cancelled. Nothing was written.');
              }}
            >
              Cancel
            </button>
          </p>
        </form>
      )}
    </Card>
  );
}
