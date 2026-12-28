import { describe, expect, it } from 'vitest';
import { BodyMeasurementSchema } from '../../storage/schema/body.ts';
import { tapeDay } from '../../test/logRefitFixtures.ts';
import { SITE_KEYS, type SiteKey } from '../../types/body.ts';
import { buildMeasurement, formFromMeasurement, GROUPS, sitesOf, typedReadings, WAIST, type MeasureForm, type ReadingTexts } from './measureForm.ts';

const DAY = { date: '2026-12-28', timeZone: 'Europe/Prague' };
const typed = (sites: Partial<Record<SiteKey, ReadingTexts>>, note = ''): MeasureForm => {
  const empty = formFromMeasurement(null);
  return { sites: { ...empty.sites, ...sites }, note };
};
const measuredCm = (readingsCm: [number] | [number, number]) => ({ readingsCm, quality: 'measured', source: 'manual' });

describe('the measuring form', () => {
  it('has a field for each of the 13 sites, once', () => {
    expect(sitesOf([WAIST, ...GROUPS.flatMap((g) => g.places)])).toEqual([...SITE_KEYS]);
  });

  it('gives a stored day back as it was', () => {
    const { date, timeZone } = tapeDay;
    expect(buildMeasurement(formFromMeasurement(tapeDay), { date, timeZone })).toEqual({ ok: true, measurement: tapeDay });
  });

  it('keeps one or two readings as typed, with a decimal comma, and a site not measured is absent', () => {
    const result = buildMeasurement(typed({ waist: ['84,5', '84.9'], calfLeft: ['38', ''] }, ' nový metr '), DAY);
    const measurement = { ...DAY, note: 'nový metr', sites: { waist: measuredCm([84.5, 84.9]), calfLeft: measuredCm([38]) }, schemaVersion: 1 };
    expect(result).toEqual({ ok: true, measurement });
    expect(BodyMeasurementSchema.safeParse(measurement).success).toBe(true);
  });

  it('takes a second reading without a first one as the only one', () => {
    expect(buildMeasurement(typed({ chest: ['', '101'] }), DAY)).toMatchObject({ measurement: { sites: { chest: { readingsCm: [101] } } } });
  });

  it('never refuses readings that are far apart', () => {
    expect(buildMeasurement(typed({ waist: ['84', '94'] }), DAY).ok).toBe(true);
  });

  it('says which field is wrong: no number, or outside the limits of the site', () => {
    const result = buildMeasurement(typed({ waist: ['84', 'x'], calfLeft: ['384', '38'], chest: ['101', ''] }), DAY);
    expect(result).toMatchObject({ ok: false, errors: { sites: { waist: { field: 1, message: 'Enter a number, e.g. 85.5' }, calfLeft: { field: 0 } } } });
    expect(result.ok ? null : result.errors.sites.calfLeft?.message).toMatch(/at most 100 cm/);
    expect(result.ok ? null : result.errors.sites.chest).toBeUndefined();
  });

  it('nothing typed is nothing measured, and a note alone cannot be saved', () => {
    expect(buildMeasurement(typed({}), DAY)).toEqual({ ok: true, measurement: null });
    expect(buildMeasurement(typed({}, 'nový metr'), DAY)).toEqual({ ok: false, errors: { sites: {}, note: 'A note needs at least one reading' } });
  });

  it('has readings to compare only once both are possible values', () => {
    expect(typedReadings('waist', ['', ''])).toBeNull();
    expect(typedReadings('waist', ['84,5', ''])).toEqual([84.5]);
    // On the way to 84.9.
    expect(typedReadings('waist', ['84,5', '8'])).toBeNull();
    expect(typedReadings('waist', ['84,5', '84.'])).toBeNull();
    expect(typedReadings('waist', ['84,5', '84.9'])).toEqual([84.5, 84.9]);
  });
});
