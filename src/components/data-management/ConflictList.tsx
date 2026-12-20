import { useState } from 'react';
import { useOpenConflicts } from '../../hooks/useSync.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import type { SyncConflict } from '../../storage/schema/sync.ts';
import { dismissConflict, keepVersion } from '../../storage/sync/resolve.ts';
import { conflictDiff, conflictExplanation, conflictTitle } from './conflictText.ts';
import { localTime } from './localTime.ts';

const cell = { padding: '0.15rem 0.5rem', textAlign: 'left', verticalAlign: 'top' } as const;

function ConflictItem({ db, conflict, onProblem }: { db: PoeDb; conflict: SyncConflict; onProblem: (message: string | null) => void }) {
  const title = conflictTitle(conflict);
  const inUse = (side: 'local' | 'remote') => (conflict.kept === side ? ' (in use)' : '');

  async function keep(side: 'local' | 'remote') {
    const result = await keepVersion(db, conflict.id, side);
    onProblem(result.ok ? null : `${title}: ${result.message}`);
  }

  return (
    <li>
      <p>
        <strong>{title}</strong>: {conflictExplanation(conflict)} <small>(found {localTime(conflict.detectedAt)})</small>
      </p>
      {conflict.reason === 'concurrentEdit' ? (
        <>
          <table aria-label={`${title}: the two versions`} style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={cell}>Field</th>
                <th style={cell}>This device{inUse('local')}</th>
                <th style={cell}>Other device{inUse('remote')}</th>
              </tr>
            </thead>
            <tbody>
              {conflictDiff(conflict.local, conflict.remote).map((d) => (
                <tr key={d.field}>
                  <td style={cell}>{d.field}</td>
                  <td style={cell}>{d.local}</td>
                  <td style={cell}>{d.remote}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" onClick={() => void keep('local')}>
            Keep this device&apos;s version
          </button>{' '}
          <button type="button" onClick={() => void keep('remote')}>
            Keep the other device&apos;s version
          </button>
        </>
      ) : (
        <button type="button" onClick={() => void dismissConflict(db, conflict.id)}>
          OK
        </button>
      )}
    </li>
  );
}

/**
 * Sync conflicts (M3s plan §4): the version sync did not use is kept here,
 * never dropped silently, until the owner chooses.
 */
export function ConflictList({ db = getDb() }: { db?: PoeDb }) {
  const conflicts = useOpenConflicts(db);
  const [problem, setProblem] = useState<string | null>(null);
  if (conflicts.status !== 'ready' || conflicts.value.length === 0) return null;
  return (
    <div>
      <h3>Conflicts</h3>
      <p>Nothing is lost: the version not in use stays here until you choose. Keeping it sends it to your other devices.</p>
      <ul>
        {conflicts.value.map((c) => (
          <ConflictItem key={c.id} db={db} conflict={c} onProblem={setProblem} />
        ))}
      </ul>
      {problem !== null && <p role="alert">{problem}</p>}
    </div>
  );
}
