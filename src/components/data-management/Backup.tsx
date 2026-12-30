import { useState, type ChangeEvent } from 'react';
import { csvFileName, exportCsv } from '../../adapters/csv-export.ts';
import { backupFileName, exportBackup, parseBackup, restoreBackup, restoreRefusal } from '../../storage/backup.ts';
import { useSyncView } from '../../hooks/useSync.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { createBodyMeasurementRepo } from '../../storage/repos/bodyMeasurementRepo.ts';
import { createDayLogRepo } from '../../storage/repos/dayLogRepo.ts';
import { createFoodDayRepo } from '../../storage/repos/foodDayRepo.ts';
import { createFoodEntryRepo } from '../../storage/repos/foodEntryRepo.ts';
import { createWorkoutRepo } from '../../storage/repos/workoutRepo.ts';
import type { Backup as BackupData } from '../../storage/schema/backup.ts';
import { Card } from '../Card.tsx';
import { deviceTimeZone, downloadText, writeLastBackupAt } from '../download.ts';
import { localTime } from './localTime.ts';
import { localDate } from '../parseNumber.ts';

interface Props {
  onChanged: () => void;
  db?: PoeDb;
  now?: () => Date;
  timeZone?: string;
}

export function Backup({ onChanged, db = getDb(), now: clock = () => new Date(), timeZone = deviceTimeZone() }: Props) {
  const [pending, setPending] = useState<{ fileName: string; backup: BackupData } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const view = useSyncView(db);
  const synced = view?.signedIn === true;

  async function onExportJson() {
    const now = clock();
    downloadText(backupFileName(now), await exportBackup(db, now), 'application/json');
    writeLastBackupAt(now);
    onChanged();
  }

  async function onExportCsv() {
    const today = localDate(clock(), timeZone);
    const [logs, entries, days, workoutDates, measurements] = await Promise.all([
      createDayLogRepo(db).all(),
      createFoodEntryRepo(db).all(),
      createFoodDayRepo(db).all(),
      createWorkoutRepo(db).dates(),
      createBodyMeasurementRepo(db).all(),
    ]);
    downloadText(csvFileName(today), exportCsv(logs, { entries, days }, workoutDates, measurements, today), 'text/csv');
    setMessage('CSV saved.');
  }

  async function onRestoreFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    setMessage(null);
    if (!file) return;
    try {
      const backup = parseBackup(await file.text());
      const refusal = await restoreRefusal(db, backup);
      if (refusal === null) setPending({ fileName: file.name, backup });
      else setMessage(refusal);
    } catch (error) {
      setMessage(`This backup cannot be restored: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async function onRestore() {
    if (!pending) return;
    try {
      await restoreBackup(db, pending.backup);
    } catch (error) {
      // Sync can have been set up in another tab since the file was picked.
      setMessage(error instanceof Error ? error.message : String(error));
      setPending(null);
      return;
    }
    const { dayLogs, workouts } = pending.backup.tables;
    setMessage(`Restored ${dayLogs.length} days and ${workouts.length} workouts from ${pending.fileName}.`);
    setPending(null);
    onChanged();
  }

  return (
    <Card title="Backup and export">
      <p>
        {synced ? 'Your data is in this browser and on your sync server.' : 'Your data exists only in this browser.'} Keep
        backups somewhere safe; never put them in the code repository.
      </p>
      {view?.madeUp === true && (
        <p>
          <strong>This browser holds made-up data.</strong> A backup made here is marked as made-up too. Restoring a real
          backup removes all of it.
        </p>
      )}
      <button type="button" onClick={() => void onExportJson()}>
        Download JSON backup
      </button>{' '}
      <button type="button" onClick={() => void onExportCsv()}>
        Download CSV
      </button>
      <h4>Restore</h4>
      <input
        type="file"
        accept=".json,application/json"
        onChange={(e) => void onRestoreFile(e)}
        aria-label="JSON backup file"
      />
      {pending && (
        <div>
          {pending.backup.madeUp && (
            <p>
              <strong>This file holds made-up data.</strong> Sync cannot be set up in this browser until a real backup
              replaces it.
            </p>
          )}
          <p>
            {pending.fileName}: {pending.backup.tables.dayLogs.length} days, {pending.backup.tables.workouts.length} workouts, made {localTime(Date.parse(pending.backup.exportedAt))}. Restoring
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
    </Card>
  );
}
