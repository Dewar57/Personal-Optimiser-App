import type { LiveResult } from '../../hooks/useLiveQuery.ts';
import { useEnergySettings, useStrengthSettings } from '../../hooks/useStore.ts';
import { useSyncView } from '../../hooks/useSync.ts';
import type { PoeDb } from '../../storage/db.ts';
import { syncRowText } from '../../storage/sync/status.ts';
import { Card, Row, RowList } from '../Card.tsx';
import { versionText } from '../data-management/versionText.ts';
import { readLastBackupAt } from '../download.ts';
import { localDate } from '../log/parseNumber.ts';
import { PageHeader } from '../PageHeader.tsx';
import { advancedValue, backupValue, trainingValue } from './rowValues.ts';

/** Empty while loading, so that the rows do not jump. */
function shown<T>(result: LiveResult<T>, text: (value: T) => string): string {
  if (result.status === 'error') return 'could not be read';
  return result.status === 'ready' ? text(result.value) : '';
}

/** `#/settings`: every setting with its present value (design §4). */
export function SettingsList({ db, now, timeZone }: { db: PoeDb; now: Date; timeZone: string }) {
  const strength = useStrengthSettings(db);
  const energy = useEnergySettings(db);
  const sync = useSyncView(db);
  const lastBackup = readLastBackupAt();
  return (
    <section>
      <PageHeader title="Settings" />
      <Card label="App">
        <RowList>
          <Row title="Training" value={shown(strength, trainingValue)} href="#/settings/training" />
        </RowList>
      </Card>
      <Card label="Data">
        <RowList>
          <Row title="Sync" value={sync === null ? '' : syncRowText(sync)} href="#/settings/sync" />
          <Row
            title="Backup"
            value={backupValue(lastBackup === null ? null : localDate(lastBackup, timeZone), localDate(now, timeZone))}
            href="#/settings/backup"
          />
          <Row title="Import" value="Hevy, NutriDatabáze" href="#/settings/import" />
        </RowList>
      </Card>
      <Card label="More">
        <RowList>
          <Row title="Advanced" value={shown(energy, advancedValue)} href="#/settings/advanced" />
          {/* To compare devices (Kuba, 2026-12-25). */}
          <Row title="Version" value={versionText(import.meta.env.VITE_VERSION)} />
        </RowList>
      </Card>
    </section>
  );
}
