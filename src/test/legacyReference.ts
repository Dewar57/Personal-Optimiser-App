// Runs the legacy Trenda MathEngine from reference/trenda/Trenda_final.html,
// extracted with the same markers as tools/extract-legacy-golden.mjs.
// Test-only: used for differential tests on paths the golden fixture does not
// exercise. The legacy code is the owner's own app, committed to this repo.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { LegacyConfig, LegacyLog, LegacyMacros, LegacyProcessedLog } from '../engines/energy/legacy-ewma-v0/types.ts';
import { REPO_ROOT } from './golden.ts';

export const LEGACY_HTML_PATH = resolve(REPO_ROOT, 'reference/trenda/Trenda_final.html');

export interface LegacyMathEngine {
  processEWMA(rawLogs: LegacyLog[], cfg: LegacyConfig): LegacyProcessedLog[];
  calculateTargets(
    tdee: number | null,
    goalOffset: number,
    shiftPercent: number,
    calFloor: number,
  ): { weekdayTarget: number; weekendTarget: number; warning: string | null } | null;
  calculateMacros(
    weight: number,
    targetCalories: number,
    isBulking: boolean,
    isTrainingDay: boolean,
    proteinMultiplier: number,
    cfg: LegacyConfig,
  ): LegacyMacros;
}

function sliceBetween(src: string, startMarker: string, endMarker: string): string {
  const start = src.indexOf(startMarker);
  if (start < 0) throw new Error(`Marker not found: ${startMarker}`);
  const end = src.indexOf(endMarker, start);
  if (end < 0) throw new Error(`End marker not found after: ${startMarker}`);
  return src.slice(start, end + endMarker.length);
}

export function loadLegacyEngine(): { DEFAULT_CONFIG: LegacyConfig; MathEngine: LegacyMathEngine } {
  const html = readFileSync(LEGACY_HTML_PATH, 'utf8').replace(/\r\n/g, '\n');
  const configSrc = sliceBetween(html, 'const DEFAULT_CONFIG = {', '};');
  const engineSrc = sliceBetween(html, 'const MathEngine = {', '\n        };');
  // Executing the legacy source verbatim is the point of a differential test.
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  const factory = new Function(`${configSrc}\n${engineSrc}\nreturn { DEFAULT_CONFIG, MathEngine };`) as () => {
    DEFAULT_CONFIG: LegacyConfig;
    MathEngine: LegacyMathEngine;
  };
  return factory();
}

export interface LegacyCsvRow {
  date: string;
  wt: number;
  cal: number | null;
  waist: number | null;
  /** `cols[4] && …` yields "" for an empty cell, which Trenda treats as No. */
  training: boolean | '';
}

/** Trenda's importCSV row loop, without FileReader, confirm() or localStorage. */
export function loadLegacyCsvImport(): (text: string) => LegacyCsvRow[] {
  const html = readFileSync(LEGACY_HTML_PATH, 'utf8').replace(/\r\n/g, '\n');
  const start = 'const rows = e.target.result.replace(';
  const end = 'if (newLogs.length > 0) {';
  const from = html.indexOf(start);
  const to = html.indexOf(end, from);
  if (from < 0 || to < 0) throw new Error('importCSV loop not found in legacy HTML');
  const body = html.slice(from, to).replace('e.target.result', 'text');
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  return new Function('text', `${body}\nreturn newLogs;`) as (text: string) => LegacyCsvRow[];
}
