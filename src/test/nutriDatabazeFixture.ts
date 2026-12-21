// A synthetic NutriDatabáze export: the real column layout (M3d plan §5) with
// invented foods and values. The database's terms (licence point 5) forbid
// passing on any part of it, so never put a real row here.
import type { NdbFood } from '../adapters/food/nutriDatabaze.ts';
import type { Nutrients } from '../storage/schema/food.ts';

export const NDB_COLUMNS = [
  'OrigFdCd', 'OrigFdNm', 'EngFdNam', 'SciNam', 'EDIBLE', 'NCF', 'FACF', 'ENERC [kJ]', 'ENERC [kcal]', 'FAT [g]', 'FASAT [g]',
  'FAMS [g]', 'FAPU [g]', 'FATRN [g]', 'CHOT [g]', 'CHO [g]', 'SUGAR [g]', 'FIBT [g]', 'PROT [g]', 'ASH [g]', 'NA [mg]',
  'NACL [g]', 'WATER [g]',
] as const;
type Cells = Partial<Record<(typeof NDB_COLUMNS)[number], string>>;

/** An invented food with every column filled in. */
export const FULL_ROW: Cells = {
  OrigFdCd: '901',
  OrigFdNm: 'Zkušební příšera, žlutá',
  EngFdNam: 'Test monster, yellow',
  SciNam: 'Monstrum fictum',
  EDIBLE: '0.8',
  NCF: '6.25',
  FACF: '0.9',
  'ENERC [kJ]': '920',
  'ENERC [kcal]': '220',
  'FAT [g]': '10',
  'FASAT [g]': '4',
  'FAMS [g]': '3',
  'FAPU [g]': '2',
  'FATRN [g]': '0',
  'CHOT [g]': '25',
  'CHO [g]': '20',
  'SUGAR [g]': '5.5',
  'FIBT [g]': '5',
  'PROT [g]': '10',
  'ASH [g]': '2',
  'NA [mg]': '400',
  'NACL [g]': '1',
  'WATER [g]': '53',
};

/** An export like the owner's: tab-separated, with a leading space in the cells. */
export const ndbExport = (rows: readonly Cells[], columns: readonly (keyof Cells)[] = NDB_COLUMNS): string =>
  [columns.join('\t'), ...rows.map((r) => columns.map((c) => ` ${r[c] ?? ''}`).join('\t'))].join('\r\n');

/** A parsed invented food, for the import tests. */
export const ndbFood = (code: string, nutrients: Partial<Nutrients> = {}): NdbFood => ({
  id: `ndb-${code}`,
  code,
  name: `Potravina ${code}`,
  nutrients: { kcal: 100, proteinG: 5, fatG: 4, carbsG: 10, fibreG: 2, sugarsG: null, saturatedFatG: null, saltG: null, ...nutrients },
  ediblePortion: null,
});
