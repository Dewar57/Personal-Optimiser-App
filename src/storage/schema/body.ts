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
  note: z.string().trim().min(1).max(500).optional(),
  /** A site not measured is absent. */
  sites: z
    .strictObject({
      waist: site(WaistCmSchema),
      chest: site(TorsoCmSchema),
      shoulders: site(TorsoCmSchema),
      upperArmLeft: site(LimbCmSchema),
      upperArmRight: site(LimbCmSchema),
      upperArmFlexedLeft: site(LimbCmSchema),
      upperArmFlexedRight: site(LimbCmSchema),
      forearmLeft: site(LimbCmSchema),
      forearmRight: site(LimbCmSchema),
      thighLeft: site(LimbCmSchema),
      thighRight: site(LimbCmSchema),
      calfLeft: site(LimbCmSchema),
      calfRight: site(LimbCmSchema),
    } satisfies Record<SiteKey, z.ZodType>)
    .refine((sites) => Object.values(sites).some((s) => s !== undefined), 'needs at least one site'),
  schemaVersion: z.literal(BODY_MEASUREMENT_SCHEMA_VERSION),
});

export type BodyMeasurement = z.infer<typeof BodyMeasurementSchema>;
