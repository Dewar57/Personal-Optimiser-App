// Supplement library and log (M3g plan §2 and §4.3, spec D36). Facts only, no
// efficacy claims (D16). Only caffeine ever reaches an engine; the other
// ingredients are logged and shown.
import { z } from 'zod';
import { boundedNumber, IsoDateSchema, LocalTimeSchema, TimeZoneSchema } from './primitives.ts';
import { RecordIdSchema } from './strength.ts';

export const SUPPLEMENT_SCHEMA_VERSION = 1;
export const SUPPLEMENT_ENTRY_SCHEMA_VERSION = 1;

export const DOSE_UNITS = ['g', 'mg', 'µg', 'IU', 'ml', 'piece'] as const;
export const INGREDIENT_UNITS = ['mg', 'µg', 'g'] as const;

/** Largest dose in any unit (a typo guard above high-dose vitamin D in IU, not a limit of safe use). */
export const MAX_DOSE = 100_000;
/** Same upper bound as a caffeine dose in the daily log and in a food entry. */
const MAX_CAFFEINE_MG = 1000;

const dose = boundedNumber(0, MAX_DOSE, '').refine((v) => v > 0, 'must be more than 0');
const caffeineMg = boundedNumber(0, MAX_CAFFEINE_MG, 'mg').nullable();
const name = z.string().trim().min(1).max(120);
/** Weighed or counted, or a scoop (`docs/evidence/nutrition.md`, Conventions: supplement log). */
const DoseQualitySchema = z.enum(['measured', 'estimated']);

/** The longest id with which `dailyEntryId` still fits a record key (64). */
const SupplementIdSchema = RecordIdSchema.max(53);

/** Absent means not known, so an empty list is refused. */
const ingredientList = <T extends z.ZodType<{ name: string }>>(ingredient: T) =>
  z
    .array(ingredient)
    .min(1)
    .max(50)
    .refine((list) => new Set(list.map((i) => i.name.toLocaleLowerCase('en'))).size === list.length, 'ingredient listed twice')
    .optional();

export const SupplementSchema = z
  .strictObject({
    id: SupplementIdSchema,
    name,
    doseUnit: z.enum(DOSE_UNITS),
    usualDose: dose,
    doseQuality: DoseQualitySchema,
    /** From the label; absent or `null` = not known. */
    caffeineMgPerUnit: caffeineMg.optional(),
    /** Other ingredients per dose unit, named as on the label (D36); absent = not known. */
    ingredients: ingredientList(z.strictObject({ name, perUnit: dose, unit: z.enum(INGREDIENT_UNITS) })),
    /** Logged by "Take daily". */
    daily: z.boolean(),
    archived: z.boolean(),
    note: z.string().trim().min(1).max(500).optional(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
    schemaVersion: z.literal(SUPPLEMENT_SCHEMA_VERSION),
  })
  .superRefine((s, ctx) => {
    const issue = (message: string, ...path: (string | number)[]): void => {
      ctx.addIssue({ code: 'custom', message, path });
    };
    // Or the usual dose could not be logged as an entry.
    if ((s.caffeineMgPerUnit ?? 0) * s.usualDose > MAX_CAFFEINE_MG) {
      issue(`the usual dose has more than ${String(MAX_CAFFEINE_MG)} mg of caffeine`, 'caffeineMgPerUnit');
    }
    s.ingredients?.forEach((ingredient, i) => {
      if (ingredient.perUnit * s.usualDose > MAX_DOSE) {
        issue(`the usual dose has more than ${String(MAX_DOSE)} ${ingredient.unit} of it`, 'ingredients', i, 'perUnit');
      }
    });
    if (s.updatedAt < s.createdAt) issue('updated before it was created', 'updatedAt');
  });

export type Supplement = z.infer<typeof SupplementSchema>;

/**
 * Id of an entry from "Take daily" and "Skip": one per day and supplement, so
 * two devices cannot log the same daily dose twice, and a day never holds both states.
 */
export const dailyEntryId = (date: string, supplementId: string): string => `${date}-${supplementId}`;

const entryBase = {
  /** `dailyEntryId` from "Take daily" and "Skip", else a UUID. */
  id: RecordIdSchema,
  date: IsoDateSchema,
  timeZone: TimeZoneSchema,
  supplementId: SupplementIdSchema,
  /** Snapshot of the supplement's name. */
  name,
  source: z.literal('manual'),
  schemaVersion: z.literal(SUPPLEMENT_ENTRY_SCHEMA_VERSION),
};

/** A snapshot, like a food entry: a later change of the supplement leaves it alone. */
export const SupplementEntrySchema = z
  .discriminatedUnion('status', [
    z.strictObject({
      ...entryBase,
      status: z.literal('taken'),
      time: LocalTimeSchema.nullable(),
      dose,
      unit: z.enum(DOSE_UNITS),
      /** For the dose; `null` = not known. */
      caffeineMg,
      /** Other ingredients, for the dose (D36); absent = not known. */
      ingredients: ingredientList(z.strictObject({ name, dose, unit: z.enum(INGREDIENT_UNITS) })),
      quality: DoseQualitySchema,
    }),
    // No dose, time or caffeine at all: `null` would say "not known".
    z.strictObject({ ...entryBase, status: z.literal('skipped') }),
  ])
  .superRefine((e, ctx) => {
    const dailyId = dailyEntryId(e.date, e.supplementId);
    if (e.id !== dailyId && (e.status === 'skipped' || /^\d{4}-\d{2}-\d{2}-/.test(e.id))) {
      ctx.addIssue({ code: 'custom', message: `expected the id ${dailyId}`, path: ['id'] });
    }
  });

export type SupplementEntry = z.infer<typeof SupplementEntrySchema>;
