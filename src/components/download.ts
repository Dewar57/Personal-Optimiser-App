/** Saves text as a file via a temporary object URL. */
export function downloadText(fileName: string, text: string, mimeType: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mimeType }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** The device's IANA time zone, stored on imported days. */
export function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

// UI hint only (not health data): when the last JSON backup was downloaded.
const LAST_BACKUP_KEY = 'poe.lastBackupAt';

export function readLastBackupAt(): Date | null {
  const raw = localStorage.getItem(LAST_BACKUP_KEY);
  const date = raw ? new Date(raw) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
}

export function writeLastBackupAt(at: Date): void {
  localStorage.setItem(LAST_BACKUP_KEY, at.toISOString());
}
