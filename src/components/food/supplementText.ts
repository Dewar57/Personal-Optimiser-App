// Words for doses, shared by the supplement library and the log. Apart from the
// editor's model, because Today starts with them.
import type { Supplement, SupplementEntry } from '../../storage/schema/supplement.ts';

/** An amount without the noise of a division, as it can be typed. */
export const plain = (value: number, digits: number): string =>
  value.toLocaleString('en', { maximumSignificantDigits: digits, useGrouping: false });

/** "2 pieces", "5 g". */
export const doseText = (dose: number, unit: Supplement['doseUnit']): string =>
  `${plain(dose, 6)} ${unit === 'piece' && dose !== 1 ? 'pieces' : unit}`;

type Contents = Pick<Extract<SupplementEntry, { status: 'taken' }>, 'caffeineMg' | 'ingredients'>;

/** What a dose contains, as far as it is known: "caffeine 100 mg", "L-theanine 200 mg". */
export const contentsText = ({ caffeineMg, ingredients }: Contents): string[] => [
  ...(caffeineMg === null || caffeineMg === 0 ? [] : [`caffeine ${plain(caffeineMg, 4)} mg`]),
  ...(ingredients ?? []).map((i) => `${i.name} ${plain(i.dose, 4)} ${i.unit}`),
];

/** The line under the name of an entry of the log. */
export const entryText = (e: SupplementEntry): string =>
  e.status === 'skipped' ? 'Skipped' : [`Taken ${e.time ?? 'without a time'}`, `${doseText(e.dose, e.unit)}, ${e.quality}`, ...contentsText(e)].join(' · ');
