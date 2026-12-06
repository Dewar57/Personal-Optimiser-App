// Typed access to the golden fixture plus a tolerance helper.
// The fixture is the parity contract: read it, never write it.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect } from 'vitest';
import type { LegacyConfig, LegacyLog } from '../engines/energy/legacy-ewma-v0/types.ts';

export const REPO_ROOT = resolve(import.meta.dirname, '../..');
export const GOLDEN_PATH = resolve(REPO_ROOT, 'fixtures/legacy-tdee-golden.json');

export interface GoldenRow {
  date: string;
  effectiveCal: number;
  trendWt: number;
  trendCal: number;
  trendWaist: number | null;
  tdee: number | null;
}

export interface GoldenFixture {
  meta: {
    source: string;
    algorithmVersion: string;
    generatedAt: string;
    defaultConfig: LegacyConfig;
    note: string;
  };
  processEWMA: Record<string, { input: LegacyLog[]; output: GoldenRow[] }>;
  calculateTargets: {
    input: { tdee: number; goalOffset: number; shiftPercent: number; calFloor: number };
    output: { weekdayTarget: number; weekendTarget: number; warning: string | null };
  }[];
  calculateMacros: {
    input: {
      weight: number;
      targetCalories: number;
      isBulking: boolean;
      isTrainingDay: boolean;
      proteinMultiplier: number;
    };
    output: { p: number; f: number; c: number };
  }[];
}

export function readGoldenBytes(): Buffer {
  return readFileSync(GOLDEN_PATH);
}

export function loadGolden(): GoldenFixture {
  return JSON.parse(readGoldenBytes().toString('utf8')) as GoldenFixture;
}

/** Parity tolerance from AGENTS rule 5. */
export const PARITY_TOLERANCE = 1e-6;

/** Asserts |actual − expected| ≤ tol; null must match null exactly. */
export function expectClose(
  actual: number | null,
  expected: number | null,
  label: string,
  tol: number = PARITY_TOLERANCE,
): void {
  if (expected === null || actual === null) {
    expect(actual, label).toBe(expected);
    return;
  }
  expect(Math.abs(actual - expected), `${label}: ${actual} vs ${expected}`).toBeLessThanOrEqual(tol);
}
