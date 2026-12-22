import { useState, type ChangeEvent } from 'react';
import { decodeExport, parseNutriDatabaze, type NdbParseResult } from '../../adapters/food/nutriDatabaze.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { applyNdbImport, planNdbImport, type NdbImportPlan } from '../../storage/nutriDatabazeImport.ts';
import { createFoodRepo } from '../../storage/repos/foodRepo.ts';
import { fmtInt } from '../energy/format.ts';

type Parsed = Extract<NdbParseResult, { ok: true }>;

interface Loaded {
  fileName: string;
  parsed: Parsed;
  plan: NdbImportPlan;
}

const MAX_ISSUES_SHOWN = 50;

const count = (n: number, one: string, many: string): string => `${fmtInt(n)} ${n === 1 ? one : many}`;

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

  const issues = loaded?.parsed.issues ?? [];
  return (
    <section aria-label="NutriDatabáze import">
      <h2>Import NutriDatabáze export</h2>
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
          <h3>Preview: {loaded.fileName}</h3>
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
          {loaded.parsed.unreadableValues > 0 && (
            <p>
              {count(loaded.parsed.unreadableValues, 'value', 'values')} could not be read and will be saved as not known.
            </p>
          )}
          {issues.length > 0 && (
            <>
              <h4>Not imported ({fmtInt(issues.length)})</h4>
              <ul>
                {issues.slice(0, MAX_ISSUES_SHOWN).map((i, k) => (
                  <li key={k}>
                    Row {i.row}: {i.reason}
                  </li>
                ))}
              </ul>
              {issues.length > MAX_ISSUES_SHOWN && <p className="muted">…and {fmtInt(issues.length - MAX_ISSUES_SHOWN)} more.</p>}
            </>
          )}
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
    </section>
  );
}
