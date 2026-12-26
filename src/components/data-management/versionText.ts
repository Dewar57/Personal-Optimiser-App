import { localTime } from './localTime.ts';

/** "25.12.2026 22:05 (a1b2c3d)" from "a1b2c3d 1798232700"; the time is that of the commit, in local time. */
export function versionText(version: string | undefined): string {
  const [commit = '', seconds = ''] = (version ?? '').split(' ');
  return /^\d+$/.test(seconds) ? `${localTime(Number(seconds) * 1000)} (${commit})` : 'development';
}
