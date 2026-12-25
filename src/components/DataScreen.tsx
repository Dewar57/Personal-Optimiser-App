import { useState } from 'react';
import { Backup } from './data-management/Backup.tsx';
import { CsvImport } from './data-management/CsvImport.tsx';
import { HevyImport } from './data-management/HevyImport.tsx';
import { NutriDatabazeImport } from './data-management/NutriDatabazeImport.tsx';
import { Status } from './data-management/Status.tsx';
import { SyncSection } from './data-management/SyncSection.tsx';
import { Version } from './data-management/Version.tsx';

/** Import, export, backup (M2) and sync (M3s). Unstyled by design (decision C6). */
export function DataScreen() {
  const [version, setVersion] = useState(0);
  const changed = () => {
    setVersion((v) => v + 1);
  };
  return (
    <>
      <Status version={version} />
      <CsvImport onChanged={changed} />
      <HevyImport onChanged={changed} />
      <NutriDatabazeImport />
      <Backup onChanged={changed} />
      <SyncSection />
      <Version />
    </>
  );
}
