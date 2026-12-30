import { useState } from 'react';
import { navigate } from '../../app/useHashRoute.ts';
import { EVIDENCE, sourcesText, type EvidenceRule } from '../../evidence/rules.ts';
import { useSupplements } from '../../hooks/useStore.ts';
import type { PoeDb } from '../../storage/db.ts';
import { createSupplementRepo } from '../../storage/repos/supplementRepo.ts';
import type { Supplement } from '../../storage/schema/supplement.ts';
import { Card, RowList } from '../Card.tsx';
import { EvidenceMark } from '../EvidenceMark.tsx';
import { PageHeader } from '../PageHeader.tsx';
import { row } from './format.ts';
import { supplementSummary } from './supplementEditorModel.ts';

/** The two fixed notes (M3g plan §4.3), sentence by sentence, each with its level. */
const NOTES: readonly { title: string; rules: readonly EvidenceRule[] }[] = [
  { title: 'Creatine and body weight', rules: ['creatineWeight', 'creatineWeightOnePerson'] },
  { title: 'L-theanine with caffeine', rules: ['theanineBloodPressure', 'theanineSleep', 'theanineUnknown'] },
];

/** Always the same, whatever is in the library: the app does not guess from a name what a supplement is. */
function Notes() {
  return (
    <Card label="Notes">
      <details>
        <summary>Notes on creatine and L-theanine</summary>
        <p className="detail">Always the same, whatever is in your library. Facts from studies, not advice.</p>
        {NOTES.map(({ title, rules }) => (
          <section key={title} aria-label={title}>
            <h4 style={{ margin: '0.75rem 0 0' }}>{title}</h4>
            {rules.map((rule) => (
              <p key={rule}>
                {EVIDENCE[rule].sentence}. <EvidenceMark level={EVIDENCE[rule].level} items={[{ reason: `Sources: ${sourcesText(rule)}.` }]} />
              </p>
            ))}
          </section>
        ))}
      </details>
    </Card>
  );
}

function SupplementRow({ supplement: s, onArchive }: { supplement: Supplement; onArchive: () => void }) {
  const action = s.archived ? 'Unarchive' : 'Archive';
  return (
    <li className="row">
      <span className="row-main">
        <a className="row-link" href={`#/food/supplement/${s.id}`}>
          {s.name}
        </a>
        <span className="detail">{supplementSummary(s)}</span>
      </span>
      <button type="button" aria-label={`${action} ${s.name}`} onClick={onArchive}>
        {action}
      </button>
    </li>
  );
}

/** `#/food/supplements`: the supplements that can be logged (M3g plan §1). */
export function SupplementLibrary({ db, back }: { db: PoeDb; back: { href: string; label: string } }) {
  const library = useSupplements(db);
  const [showArchived, setShowArchived] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (library.status === 'error') return <p role="alert">Could not read the database.</p>;
  if (library.status === 'loading') return <p>Loading…</p>;

  const all = library.value;
  const shown = all.filter((s) => showArchived || !s.archived);
  const setArchived = async (s: Supplement) => {
    try {
      await createSupplementRepo(db).setArchived(s.id, !s.archived);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };
  return (
    <>
      <PageHeader title="Supplements" back={back} />
      <p style={row}>
        <button
          type="button"
          onClick={() => {
            navigate('#/food/supplement/new');
          }}
        >
          New supplement
        </button>
        <label style={{ display: 'inline-flex', alignItems: 'center', minHeight: '44px', gap: '0.25rem' }}>
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => {
              setShowArchived(e.target.checked);
            }}
          />
          Show archived
        </label>
      </p>
      {error !== null && <p role="alert">{error}</p>}
      <Card label="Library">
        {shown.length > 0 ? (
          <RowList label="Supplements">
            {shown.map((s) => (
              <SupplementRow key={s.id} supplement={s} onArchive={() => void setArchived(s)} />
            ))}
          </RowList>
        ) : (
          <p className="muted">{all.length === 0 ? 'No supplements yet.' : 'All supplements are archived.'}</p>
        )}
        <p className="detail">Log one dose once: as a food or as a supplement, never as both. Otherwise its caffeine counts twice.</p>
      </Card>
      <Notes />
    </>
  );
}
