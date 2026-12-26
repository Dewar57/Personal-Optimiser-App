import { useEffect, useState } from 'react';
import { getDb } from '../../storage/db.ts';
import { persistenceOnStart, type PersistenceStatus } from '../../storage/persist.ts';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import { readLastBackupAt } from '../download.ts';
import { Card } from '../Card.tsx';
import { dayText } from '../dateText.ts';

const BACKUP_REMINDER_DAYS = 7;
const MS_PER_DAY = 86_400_000;
const PERSISTENCE_TEXT: Record<PersistenceStatus, string> = {
  granted: 'Persistent: the browser will not clear this data on its own.',
  denied: 'Not persistent: the browser may clear this data. On iPhone, add the app to the home screen.',
  unsupported: 'Persistence unknown in this browser. Keep regular backups.',
};

interface Snapshot {
  count: number;
  first: string | null;
  last: string | null;
  persistence: PersistenceStatus;
  daysSinceBackup: number | null;
}

export function Status({ version }: { version: number }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);

  useEffect(() => {
    const request = { active: true };
    void (async () => {
      const logs = await createDayLogRepo(getDb()).all();
      const persistence = await persistenceOnStart();
      const lastBackupAt = readLastBackupAt();
      if (request.active) {
        setSnapshot({
          count: logs.length,
          first: logs[0]?.date ?? null,
          last: logs.at(-1)?.date ?? null,
          persistence,
          daysSinceBackup: lastBackupAt ? Math.floor((Date.now() - lastBackupAt.getTime()) / MS_PER_DAY) : null,
        });
      }
    })();
    return () => {
      request.active = false;
    };
  }, [version]);

  if (!snapshot) return <p>Loading…</p>;
  const { daysSinceBackup } = snapshot;
  return (
    <Card title="Status">
      <ul>
        <li>
          {snapshot.count} day logs{snapshot.first ? ` (${dayText(snapshot.first)} to ${dayText(snapshot.last ?? '')})` : ''}
        </li>
        <li>{PERSISTENCE_TEXT[snapshot.persistence]}</li>
        <li>
          {daysSinceBackup === null
            ? 'No backup downloaded from this browser yet.'
            : `Last backup ${daysSinceBackup} days ago.`}
          {snapshot.count > 0 && (daysSinceBackup === null || daysSinceBackup >= BACKUP_REMINDER_DAYS) && (
            <strong> Consider downloading a backup.</strong>
          )}
        </li>
      </ul>
    </Card>
  );
}
