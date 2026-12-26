import { z } from 'zod';

export const DataQualitySchema = z.enum(['measured', 'estimated', 'assumed']);
/** Stored sources: `food-log` and `workout-log` are left out, because they are computed from the entries and workouts, never stored. */
export const PresentSourceSchema = z.enum(['manual', 'csv-import', 'apple-health', 'imputed', 'default']);

/** Missing data has no quality (decision C7). */
export const MissingReadingSchema = z.strictObject({
  value: z.null(),
  source: z.literal('missing'),
});

/** Zod mirror of `Reading<T>` (src/types/quality.ts). */
export function ReadingSchema<T extends z.ZodType>(valueSchema: T) {
  const present = z
    .strictObject({
      value: valueSchema,
      quality: DataQualitySchema,
      source: PresentSourceSchema,
    })
    .refine((r) => !(r.source === 'imputed' && r.quality === 'measured'), {
      error: 'an imputed value cannot be measured',
      path: ['quality'],
    });
  return z.union([present, MissingReadingSchema]);
}
