import { expect, it } from 'vitest';
import { versionText } from './versionText.ts';

it('shows the time and the commit, and says when it is no build from git', () => {
  expect(versionText('a1b2c3d 1798232700')).toMatch(/^\d\d\.12\.2026 \d\d:05 \(a1b2c3d\)$/);
  expect(versionText(undefined)).toBe('development');
  expect(versionText('')).toBe('development');
});
