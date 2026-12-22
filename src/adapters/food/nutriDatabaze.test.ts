import { describe, expect, it } from 'vitest';
import { FULL_ROW, NDB_COLUMNS, ndbExport } from '../../test/nutriDatabazeFixture.ts';
import { decodeExport, parseNutriDatabaze } from './nutriDatabaze.ts';

function parse(text: string) {
  const result = parseNutriDatabaze(text);
  if (!result.ok) throw new Error(result.reason);
  return result;
}

const FULL_FOOD = {
  id: 'ndb-901',
  code: '901',
  name: 'Zkušební příšera, žlutá',
  nameEn: 'Test monster, yellow',
  // Available carbohydrate (CHO 20), not the total (CHOT 25).
  nutrients: { kcal: 220, proteinG: 10, fatG: 10, carbsG: 20, fibreG: 5, sugarsG: 5.5, saturatedFatG: 4, saltG: 1 },
  ediblePortion: 0.8,
};

describe('parseNutriDatabaze', () => {
  it('reads a food with every column', () => {
    expect(parse(ndbExport([FULL_ROW]))).toEqual({
      ok: true,
      foods: [FULL_FOOD],
      missingValues: 0,
      unreadableValues: 0,
      changes: [],
      issues: [],
    });
  });

  it('matches columns by name, not position', () => {
    expect(parse(ndbExport([FULL_ROW], NDB_COLUMNS.toReversed())).foods).toEqual([FULL_FOOD]);
  });

  it('reads comma and semicolon files, quoted cells and decimal commas', () => {
    const cells = NDB_COLUMNS.map((c) => FULL_ROW[c] ?? '');
    const comma = [NDB_COLUMNS.join(','), cells.map((c) => `"${c}"`).join(',')].join('\n');
    expect(parse(comma).foods).toEqual([FULL_FOOD]);
    const semicolon = [NDB_COLUMNS.join(';'), cells.map((c) => c.replace('.', ',')).join(';')].join('\r\n');
    expect(parse(semicolon).foods).toEqual([FULL_FOOD]);
  });

  it('keeps an empty cell as not known, and does not take CHOT for CHO', () => {
    const { foods, missingValues, unreadableValues, changes } = parse(
      ndbExport([{ OrigFdCd: '902', OrigFdNm: 'Prázdná', 'ENERC [kcal]': '50', 'CHOT [g]': '12', 'FAT [g]': '0' }]),
    );
    expect(foods).toEqual([
      {
        id: 'ndb-902',
        code: '902',
        name: 'Prázdná',
        nutrients: { kcal: 50, proteinG: null, fatG: 0, carbsG: null, fibreG: null, sugarsG: null, saturatedFatG: null, saltG: null },
        ediblePortion: null,
      },
    ]);
    // Edible part, protein, carbohydrate, fibre, sugars, saturated fat and salt.
    expect(missingValues).toBe(7);
    expect(unreadableValues).toBe(0);
    expect(changes).toEqual([]);
  });

  it('reads a dash as a value the database does not have', () => {
    const { foods, missingValues, unreadableValues } = parse(
      ndbExport([{ ...FULL_ROW, 'SUGAR [g]': '-', 'FASAT [g]': '-', 'FATRN [g]': '-' }]),
    );
    expect(foods[0]?.nutrients).toEqual({ ...FULL_FOOD.nutrients, sugarsG: null, saturatedFatG: null });
    // FATRN is not read, so it does not count.
    expect([missingValues, unreadableValues]).toEqual([2, 0]);
  });

  it('takes CHOT for a missing CHO only when fibre is 0 (Q90)', () => {
    const { foods, missingValues, changes } = parse(
      ndbExport([
        { ...FULL_ROW, 'CHO [g]': '-', 'FIBT [g]': '0' },
        { ...FULL_ROW, OrigFdCd: '902', 'CHO [g]': '-', 'FIBT [g]': '-' },
        { ...FULL_ROW, OrigFdCd: '903', 'CHO [g]': '-' },
        { ...FULL_ROW, OrigFdCd: '904', 'CHO [g]': '-', 'CHOT [g]': '-', 'FIBT [g]': '0' },
      ]),
    );
    expect(foods.map((f) => f.nutrients.carbsG)).toEqual([25, null, null, null]);
    expect(missingValues).toBe(4);
    expect(changes).toEqual([{ row: 2, reason: expect.stringMatching(/^901 .*the total is used, as fibre is 0$/) as string }]);
  });

  it('imports a food whose sugars exceed its carbohydrate, without the sugars (Q89)', () => {
    const { foods, missingValues, unreadableValues, changes, issues } = parse(
      ndbExport([
        { ...FULL_ROW, 'SUGAR [g]': '21.5' },
        // Within the 1 g allowed for rounding.
        { ...FULL_ROW, OrigFdCd: '902', 'SUGAR [g]': '21' },
      ]),
    );
    expect(foods.map((f) => f.nutrients)).toEqual([
      { ...FULL_FOOD.nutrients, sugarsG: null },
      { ...FULL_FOOD.nutrients, sugarsG: 21 },
    ]);
    expect([missingValues, unreadableValues, issues]).toEqual([0, 0, []]);
    expect(changes).toEqual([
      { row: 2, reason: '901 Zkušební příšera, žlutá: sugars (21.5 g) exceed carbohydrate (20 g); sugars saved as not known' },
    ]);
  });

  it('counts values that are not numbers and keeps them as not known', () => {
    const { foods, unreadableValues } = parse(ndbExport([{ ...FULL_ROW, 'FIBT [g]': 'tr', 'NACL [g]': '-1', EDIBLE: '80', 'ASH [g]': 'x' }]));
    expect(foods[0]).toMatchObject({ nutrients: { fibreG: null, saltG: null }, ediblePortion: null });
    // ASH is not read, so it does not count.
    expect(unreadableValues).toBe(3);
  });

  it('reports every row it cannot use, by row and food', () => {
    const { foods, issues } = parse(
      ndbExport([
        FULL_ROW,
        { ...FULL_ROW, OrigFdNm: 'Dvojník' },
        {},
        { ...FULL_ROW, OrigFdCd: '903', 'ENERC [kcal]': '' },
        { ...FULL_ROW, OrigFdCd: '904', 'ENERC [kcal]': 'n/a' },
        { ...FULL_ROW, OrigFdCd: '' },
        { ...FULL_ROW, OrigFdCd: '905', 'FASAT [g]': '40' },
        { ...FULL_ROW, OrigFdCd: '906', OrigFdNm: 'Posunutá\tnavíc' },
      ]),
    );
    expect(foods.map((f) => f.code)).toEqual(['901']);
    expect(issues.map((i) => i.row)).toEqual([3, 5, 6, 7, 8, 9]);
    expect(issues.map((i) => i.reason)).toEqual([
      expect.stringMatching(/^901 Dvojník: this code is in the file twice/),
      expect.stringMatching(/^903 .*no energy in kcal$/),
      expect.stringMatching(/^904 .*the energy "n\/a" is not a number$/),
      expect.stringMatching(/no food code$/),
      expect.stringMatching(/^905 .*saturated fat exceeds fat$/),
      expect.stringMatching(/^906 Posunutá: more cells than columns$/),
    ]);
  });

  it('reports a quotation mark that is never closed', () => {
    const text = [NDB_COLUMNS.join('\t'), NDB_COLUMNS.map((c) => (c === 'OrigFdNm' ? '"Otevřená' : (FULL_ROW[c] ?? ''))).join('\t')].join('\n');
    expect(parse(text).issues[0]?.reason).toMatch(/quotation mark is not closed/);
  });

  it('refuses an empty file and one with a renamed column or unit', () => {
    expect(parseNutriDatabaze(' \n')).toEqual({ ok: false, reason: 'The file is empty.' });
    const renamed = parseNutriDatabaze(ndbExport([FULL_ROW]).replace('NACL [g]', 'NACL [mg]').replace('CHO [g]', 'CHOAVL [g]'));
    expect(renamed).toMatchObject({ ok: false, reason: expect.stringContaining('missing CHO [g], NACL [g].') as string });
  });
});

describe('decodeExport', () => {
  it('reads UTF-8, UTF-16 and Windows-1250', () => {
    expect(decodeExport(new TextEncoder().encode('žlutá'))).toBe('žlutá');
    expect(decodeExport(new Uint8Array([0xff, 0xfe, 0x7e, 0x01, 0x6c, 0x00]))).toBe('žl');
    expect(decodeExport(new Uint8Array([0x9e, 0x6c, 0x75, 0x74, 0xe1]))).toBe('žlutá');
  });
});
