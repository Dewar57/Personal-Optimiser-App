import { useState } from 'react';
import { Backup } from './data-management/Backup.tsx';
import { CsvImport } from './data-management/CsvImport.tsx';
import { HevyImport } from './data-management/HevyImport.tsx';
import { ServerCheck } from './data-management/ServerCheck.tsx';
import { Status } from './data-management/Status.tsx';

/** Import, export and backup (M2). Unstyled by design (decision C6). */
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
      <Backup onChanged={changed} />
      <ServerCheck />
    </>
  );
}
