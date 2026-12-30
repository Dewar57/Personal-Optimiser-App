// Synthetic goals, measurements and supplements for storage tests (M3g).
import type { BodyMeasurement } from '../storage/schema/body.ts';
import type { EnergyGoal } from '../storage/schema/energyGoal.ts';
import type { Supplement, SupplementEntry } from '../storage/schema/supplement.ts';

const STAMP = '2026-12-21T10:00:00.000Z';

export const maintain: EnergyGoal = { date: '2026-12-20', goalOffsetKcal: 0, proteinGPerKgRange: [1.6, 2], schemaVersion: 1 };

export const tapeDay: BodyMeasurement = {
  date: '2026-12-20',
  timeZone: 'Europe/Prague',
  note: 'nový metr',
  sites: {
    waist: { readingsCm: [84.5, 84.9], quality: 'measured', source: 'manual' },
    upperArmFlexedLeft: { readingsCm: [36.2], quality: 'measured', source: 'manual' },
  },
  schemaVersion: 1,
};

/** Counted in pieces, with caffeine and another ingredient. */
export const focusPill: Supplement = {
  id: 'supplement-focus',
  name: 'Kofein s L-theaninem',
  doseUnit: 'piece',
  usualDose: 2,
  doseQuality: 'measured',
  caffeineMgPerUnit: 100,
  ingredients: [{ name: 'L-theanin', perUnit: 200, unit: 'mg' }],
  daily: true,
  archived: false,
  createdAt: STAMP,
  updatedAt: STAMP,
  schemaVersion: 1,
};

/** A scoop, with nothing known about its caffeine. */
export const creatine: Supplement = {
  id: 'creatine',
  name: 'Kreatin',
  doseUnit: 'g',
  usualDose: 5,
  doseQuality: 'estimated',
  daily: true,
  archived: false,
  createdAt: STAMP,
  updatedAt: STAMP,
  schemaVersion: 1,
};

/** Taken with "Take daily". */
export const focusTaken = {
  id: `2026-12-20-${focusPill.id}`,
  date: '2026-12-20',
  timeZone: 'Europe/Prague',
  supplementId: focusPill.id,
  name: focusPill.name,
  source: 'manual',
  schemaVersion: 1,
  status: 'taken',
  time: '07:30',
  dose: 2,
  unit: 'piece',
  caffeineMg: 200,
  ingredients: [{ name: 'L-theanin', dose: 400, unit: 'mg' }],
  quality: 'measured',
} satisfies SupplementEntry;

export const focusSkipped = {
  id: `2026-12-21-${focusPill.id}`,
  date: '2026-12-21',
  timeZone: 'Europe/Prague',
  supplementId: focusPill.id,
  name: focusPill.name,
  source: 'manual',
  schemaVersion: 1,
  status: 'skipped',
} satisfies SupplementEntry;
