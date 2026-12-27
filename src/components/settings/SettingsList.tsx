import { useAppearance } from '../../app/appearance.ts';
import type { LiveResult } from '../../hooks/useLiveQuery.ts';
import { useEnergySettings, useStrengthSettings } from '../../hooks/useStore.ts';
import { useSyncView } from '../../hooks/useSync.ts';
import type { PoeDb } from '../../storage/db.ts';
import { syncRowText } from '../../storage/sync/status.ts';
import { Card, Row, RowList } from '../Card.tsx';
import { versionText } from '../data-management/versionText.ts';
import { readLastBackupAt } from '../download.ts';
import { localDate } from '../parseNumber.ts';
import { PageHeader } from '../PageHeader.tsx';
import { advancedValue, appearanceValue, backupValue, trainingValue } from './rowValues.ts';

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
  const { appearance } = useAppearance();
  const lastBackup = readLastBackupAt();
  return (
    <section>
      <PageHeader title="Settings" back={{ href: '#/today', label: 'Today' }} />
      <Card label="App">
        <RowList>
          <Row title="Appearance" icon="palette" value={appearanceValue(appearance)} href="#/settings/appearance" />
          <Row title="Training" icon="train" value={shown(strength, trainingValue)} href="#/settings/training" />
        </RowList>
      </Card>
      <Card label="Data">
        <RowList>
          <Row title="Sync" icon="sync" value={sync === null ? '' : syncRowText(sync)} href="#/settings/sync" />
          <Row
            title="Backup"
            icon="backup"
            value={backupValue(lastBackup === null ? null : localDate(lastBackup, timeZone), localDate(now, timeZone))}
            href="#/settings/backup"
          />
          <Row title="Import" icon="import" value="Hevy, NutriDatabáze" href="#/settings/import" />
        </RowList>
      </Card>
      <Card label="More">
        <RowList>
          <Row title="Advanced" icon="sliders" value={shown(energy, advancedValue)} href="#/settings/advanced" />
          {/* To compare devices (Kuba, 2026-12-25). */}
          <Row title="Version" icon="info" value={versionText(import.meta.env.VITE_VERSION)} />
        </RowList>
      </Card>
    </section>
  );
}
