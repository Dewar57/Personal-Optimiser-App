// Pure model behind the measuring form: the measurements of a day ⇄ what is typed.
import { NOTE_MAX, SITE_CM, type BodyMeasurement } from '../../storage/schema/body.ts';
import type { TapePlaceKey } from '../../evidence/tapePlaces.ts';
import type { ReadingsCm } from '../../engines/body/measurements.ts';
import { SITE_KEYS, type SiteKey } from '../../types/body.ts';
import { parseDecimal } from '../parseNumber.ts';

/** The first and the second reading as typed; parsed on save. */
export type ReadingTexts = readonly [string, string];

export interface MeasureForm {
  sites: Readonly<Record<SiteKey, ReadingTexts>>;
  note: string;
}

export interface PlaceSites {
  place: TapePlaceKey;
  /** One site, or left and right. */
  sites: readonly { site: SiteKey; side: 'Left' | 'Right' | null }[];
}

const both = (place: TapePlaceKey, left: SiteKey, right: SiteKey): PlaceSites => ({
  place,
  sites: [
    { site: left, side: 'Left' },
    { site: right, side: 'Right' },
  ],
});

export const WAIST: PlaceSites = { place: 'waist', sites: [{ site: 'waist', side: null }] };

/** The sites besides the waist, folded in groups (Kuba, 2026-12-28). */
export const GROUPS: readonly { name: string; places: readonly PlaceSites[] }[] = [
  {
    name: 'Torso',
    places: [
      { place: 'chest', sites: [{ site: 'chest', side: null }] },
      { place: 'shoulders', sites: [{ site: 'shoulders', side: null }] },
    ],
  },
  {
    name: 'Arms',
    places: [
      both('upperArm', 'upperArmLeft', 'upperArmRight'),
      both('upperArmFlexed', 'upperArmFlexedLeft', 'upperArmFlexedRight'),
      both('forearm', 'forearmLeft', 'forearmRight'),
    ],
  },
  { name: 'Legs', places: [both('thigh', 'thighLeft', 'thighRight'), both('calf', 'calfLeft', 'calfRight')] },
];

export const sitesOf = (places: readonly PlaceSites[]): SiteKey[] => places.flatMap((p) => p.sites.map((s) => s.site));

export function formFromMeasurement(measurement: BodyMeasurement | null): MeasureForm {
  const texts = (site: SiteKey): ReadingTexts => {
    const [first, second] = measurement?.sites[site]?.readingsCm ?? [];
    return [first === undefined ? '' : String(first), second === undefined ? '' : String(second)];
  };
  return { sites: Object.fromEntries(SITE_KEYS.map((site) => [site, texts(site)])) as Record<SiteKey, ReadingTexts>, note: measurement?.note ?? '' };
}

export const isFilled = (text: string): boolean => text.trim() !== '';

/** One typed reading: a value in cm, null when empty, or what is wrong with it. */
function parseReading(site: SiteKey, text: string): { cm: number | null } | { error: string } {
  const cm = parseDecimal(text);
  if (cm === null) return { cm };
  if (cm === 'invalid') return { error: 'Enter a number, e.g. 85.5' };
  const checked = SITE_CM[site].safeParse(cm);
  return checked.success ? { cm } : { error: checked.error.issues[0]?.message ?? 'Not a possible value' };
}

/** The readings while typing; null as long as there is none or one of them is not a possible value yet. */
export function typedReadings(site: SiteKey, texts: ReadingTexts): ReadingsCm | null {
  const all = texts.map((text) => parseReading(site, text));
  if (all.some((r) => 'error' in r)) return null;
  return toReadings(all.flatMap((r) => ('cm' in r && r.cm !== null ? [r.cm] : [])));
}

/** A second reading without a first one is the only reading. */
function toReadings([first, second]: readonly number[]): [number] | [number, number] | null {
  if (first === undefined) return null;
  return second === undefined ? [first] : [first, second];
}

export interface MeasureErrors {
  sites: Partial<Record<SiteKey, { field: 0 | 1; message: string }>>;
  note?: string;
}

/** `measurement` null: nothing is measured on this day (any more). */
export type MeasureResult = { ok: true; measurement: BodyMeasurement | null } | { ok: false; errors: MeasureErrors };

/** What saving the form writes. The readings are kept as typed; the mean is never stored. */
export function buildMeasurement(form: MeasureForm, { date, timeZone }: { date: string; timeZone: string }): MeasureResult {
  const errors: MeasureErrors = { sites: {} };
  const sites: BodyMeasurement['sites'] = {};
  for (const site of SITE_KEYS) {
    const parsed = form.sites[site].map((text) => parseReading(site, text));
    const field = parsed.findIndex((r) => 'error' in r);
    const wrong = parsed[field];
    if (wrong && 'error' in wrong) {
      errors.sites[site] = { field: field === 0 ? 0 : 1, message: wrong.error };
      continue;
    }
    const readingsCm = toReadings(parsed.flatMap((r) => ('cm' in r && r.cm !== null ? [r.cm] : [])));
    if (readingsCm) sites[site] = { readingsCm, quality: 'measured', source: 'manual' };
  }
  const note = form.note.trim();
  const isEmpty = Object.keys(sites).length === 0;
  if (note.length > NOTE_MAX) errors.note = `At most ${String(NOTE_MAX)} characters`;
  else if (note !== '' && isEmpty && Object.keys(errors.sites).length === 0) errors.note = 'A note needs at least one reading';
  if (Object.keys(errors.sites).length > 0 || errors.note !== undefined) return { ok: false, errors };
  return { ok: true, measurement: isEmpty ? null : { date, timeZone, ...(note === '' ? {} : { note }), sites, schemaVersion: 1 } };
}
