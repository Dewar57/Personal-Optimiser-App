import { versionText } from './versionText.ts';

/** Which version this device runs, to compare devices (Kuba, 2026-12-25). */
export function Version() {
  return <p className="muted">Version {versionText(import.meta.env.VITE_VERSION)}</p>;
}
