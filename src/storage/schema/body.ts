// Body measurements (M3g plan §2 and §4.1): one record per day, one or two
// tape readings per site, as typed.
import { z } from 'zod';
import type { SiteKey } from '../../types/body.ts';
import { WaistCmSchema } from './dayLog.ts';
import { boundedNumber, IsoDateSchema, TimeZoneSchema } from './primitives.ts';

export const BODY_MEASUREMENT_SCHEMA_VERSION = 1;

// Limits against typos, not physiology. They can be made wider later, never
// tighter: a stored value would stop loading. The waist has the day log's.
const TorsoCmSchema = boundedNumber(40, 200, 'cm');
const LimbCmSchema = boundedNumber(10, 100, 'cm');

/** The values a reading of each site may have. */
export const SITE_CM = {
  waist: WaistCmSchema,
  chest: TorsoCmSchema,
  shoulders: TorsoCmSchema,
  upperArmLeft: LimbCmSchema,
  upperArmRight: LimbCmSchema,
  upperArmFlexedLeft: LimbCmSchema,
  upperArmFlexedRight: LimbCmSchema,
  forearmLeft: LimbCmSchema,
  forearmRight: LimbCmSchema,
  thighLeft: LimbCmSchema,
  thighRight: LimbCmSchema,
  calfLeft: LimbCmSchema,
  calfRight: LimbCmSchema,
} satisfies Record<SiteKey, z.ZodType<number>>;

/** The longest note of a day. */
export const NOTE_MAX = 500;

const site = (cm: z.ZodType<number>) =>
  z
    .strictObject({
      /** The mean is computed when shown, never stored. */
      readingsCm: z.union([z.tuple([cm]), z.tuple([cm, cm])]),
      quality: z.literal('measured'),
      source: z.literal('manual'),
    })
    .optional();

export const BodyMeasurementSchema = z.strictObject({
  date: IsoDateSchema,
  timeZone: TimeZoneSchema,
  /** About the day, e.g. "new tape". */
  note: z.string().trim().min(1).max(NOTE_MAX).optional(),
  /** A site not measured is absent. */
  sites: z
    .strictObject({
      waist: site(SITE_CM.waist),
      chest: site(SITE_CM.chest),
      shoulders: site(SITE_CM.shoulders),
      upperArmLeft: site(SITE_CM.upperArmLeft),
      upperArmRight: site(SITE_CM.upperArmRight),
      upperArmFlexedLeft: site(SITE_CM.upperArmFlexedLeft),
      upperArmFlexedRight: site(SITE_CM.upperArmFlexedRight),
      forearmLeft: site(SITE_CM.forearmLeft),
      forearmRight: site(SITE_CM.forearmRight),
      thighLeft: site(SITE_CM.thighLeft),
      thighRight: site(SITE_CM.thighRight),
      calfLeft: site(SITE_CM.calfLeft),
      calfRight: site(SITE_CM.calfRight),
    } satisfies Record<SiteKey, z.ZodType>)
    .refine((sites) => Object.values(sites).some((s) => s !== undefined), 'needs at least one site'),
  schemaVersion: z.literal(BODY_MEASUREMENT_SCHEMA_VERSION),
});

export type BodyMeasurement = z.infer<typeof BodyMeasurementSchema>;
