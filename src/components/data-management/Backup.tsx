import { useState, type ChangeEvent } from 'react';
import { exportTrendaCsv, trendaCsvFileName } from '../../adapters/trenda-csv/export.ts';
import { backupFileName, exportBackup, parseBackup, restoreBackup } from '../../storage/backup.ts';
import { useSyncView } from '../../hooks/useSync.ts';
import { getDb } from '../../storage/db.ts';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import type { Backup as BackupData } from '../../storage/schema/backup.ts';
import { downloadText, writeLastBackupAt } from '../download.ts';

export function Backup({ onChanged }: { onChanged: () => void }) {
  const [pending, setPending] = useState<{ fileName: string; backup: BackupData } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const synced = useSyncView()?.signedIn === true;

  async function onExportJson() {
    const now = new Date();
    downloadText(backupFileName(now), await exportBackup(getDb(), now), 'application/json');
    writeLastBackupAt(now);
    onChanged();
  }

  async function onExportCsv() {
    const { text, skippedDates } = exportTrendaCsv(await createDayLogRepo(getDb()).all());
    downloadText(trendaCsvFileName(new Date()), text, 'text/csv');
    setMessage(skippedDates.length ? `CSV saved; ${skippedDates.length} days without weight left out.` : 'CSV saved.');
  }

  async function onRestoreFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    setMessage(null);
    if (!file) return;
    try {
      setPending({ fileName: file.name, backup: parseBackup(await file.text()) });
    } catch (error) {
      setMessage(`This backup cannot be restored: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async function onRestore() {
    if (!pending) return;
    await restoreBackup(getDb(), pending.backup);
    const { dayLogs, workouts } = pending.backup.tables;
    setMessage(`Restored ${dayLogs.length} days and ${workouts.length} workouts from ${pending.fileName}.`);
    setPending(null);
    onChanged();
  }

  return (
    <section>
      <h2>Backup and export</h2>
      <p>
        {synced ? 'Your data is in this browser and on your sync server.' : 'Your data exists only in this browser.'} Keep
        backups somewhere safe; never put them in the code repository.
      </p>
      <button type="button" onClick={() => void onExportJson()}>
        Download JSON backup
      </button>{' '}
      <button type="button" onClick={() => void onExportCsv()}>
        Download CSV (Trenda format)
      </button>
      <h3>Restore</h3>
      <input
        type="file"
        accept=".json,application/json"
        onChange={(e) => void onRestoreFile(e)}
        aria-label="JSON backup file"
      />
      {pending && (
        <div>
          <p>
            {pending.fileName}: {pending.backup.tables.dayLogs.length} days, {pending.backup.tables.workouts.length} workouts, made {pending.backup.exportedAt}. Restoring
            replaces <strong>all</strong> current data
            {synced ? (
              <>
                {' '}
                <strong>on every synced device</strong> too, from their next sync
              </>
            ) : null}
            . Only USDA foods that the backup neither has nor lists as deleted stay.
          </p>
          <button type="button" onClick={() => void onRestore()}>
            Replace all data with this backup
          </button>{' '}
          <button
            type="button"
            onClick={() => {
              setPending(null);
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
