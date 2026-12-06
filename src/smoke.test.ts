import { describe, expect, it } from 'vitest';

// M0 placeholder so `npm run test` has something to run. Removed in M1.
describe('toolchain', () => {
  it('runs TypeScript tests', () => {
    const sum = (a: number, b: number): number => a + b;
    expect(sum(2, 3)).toBe(5);
  });
});
