import { useState, type ReactNode } from 'react';
import { useEnergySettings, useStrengthSettings } from '../../hooks/useStore.ts';
import { getDb, type PoeDb } from '../../storage/db.ts';
import { createSettingsRepo } from '../../storage/repos/settingsRepo.ts';
import { Backup } from '../data-management/Backup.tsx';
import { HevyImport } from '../data-management/HevyImport.tsx';
import { NutriDatabazeImport } from '../data-management/NutriDatabazeImport.tsx';
import { Status } from '../data-management/Status.tsx';
import { SyncSection } from '../data-management/SyncSection.tsx';
import { deviceTimeZone } from '../download.ts';
import { PageHeader } from '../PageHeader.tsx';
import { AdvancedForm } from './AdvancedForm.tsx';
import { AppearancePage } from './AppearancePage.tsx';
import { SettingsList } from './SettingsList.tsx';
import { StrengthSettingsForm } from './StrengthSettingsForm.tsx';

function Training({ db }: { db: PoeDb }) {
  const settings = useStrengthSettings(db);
  if (settings.status === 'error') return <p role="alert">Could not read the settings: {String(settings.error)}</p>;
  if (settings.status === 'loading') return <p>Loading…</p>;
  const repo = createSettingsRepo(db);
  return <StrengthSettingsForm settings={settings.value} onSave={(s, edit) => repo.saveStrength(s, edit)} />;
}

function Advanced({ db }: { db: PoeDb }) {
  const settings = useEnergySettings(db);
  if (settings.status === 'error') return <p role="alert">Could not read the settings: {String(settings.error)}</p>;
  if (settings.status === 'loading') return <p>Loading…</p>;
  const repo = createSettingsRepo(db);
  return <AdvancedForm settings={settings.value} onSave={(s, edit) => repo.saveEnergy(s, edit)} />;
}

/** What this browser holds, and its backup. */
function BackupContent() {
  const [version, setVersion] = useState(0);
  return (
    <>
      <Status version={version} />
      <Backup
        onChanged={() => {
          setVersion((v) => v + 1);
        }}
      />
    </>
  );
}

function pageOf(path: string, db: PoeDb): { title: string; content: ReactNode } | null {
  switch (path) {
    case 'appearance':
      return { title: 'Appearance', content: <AppearancePage /> };
    case 'training':
      return { title: 'Training', content: <Training db={db} /> };
    case 'sync':
      return { title: 'Sync', content: <SyncSection /> };
    case 'backup':
      return { title: 'Backup', content: <BackupContent /> };
    case 'import':
      return {
        title: 'Import',
        content: (
          <>
            <HevyImport />
            <NutriDatabazeImport />
          </>
        ),
      };
    case 'advanced':
      return { title: 'Advanced', content: <Advanced db={db} /> };
    default:
      return null;
  }
}

interface Props {
  /** The address below `#/settings`; '' or an unknown one shows the list. */
  path: string;
  db?: PoeDb;
  now?: Date;
  timeZone?: string;
}

export function SettingsScreen({ path, db = getDb(), now = new Date(), timeZone = deviceTimeZone() }: Props) {
  const page = pageOf(path, db);
  if (page === null) return <SettingsList db={db} now={now} timeZone={timeZone} />;
  return (
    <section>
      <PageHeader title={page.title} back={{ href: '#/settings', label: 'Settings' }} />
      {page.content}
    </section>
  );
}
