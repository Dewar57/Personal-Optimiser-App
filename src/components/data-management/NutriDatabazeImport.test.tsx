// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { applyNdbImport } from '../../storage/nutriDatabazeImport.ts';
import { freshDb } from '../../test/db.ts';
import { FULL_ROW, ndbExport, ndbFood } from '../../test/nutriDatabazeFixture.ts';
import { NutriDatabazeImport } from './NutriDatabazeImport.tsx';

afterEach(cleanup);

function setup() {
  const db = freshDb();
  const user = userEvent.setup();
  render(<NutriDatabazeImport db={db} />);
  const upload = (text: string) =>
    user.upload(screen.getByLabelText('NutriDatabáze file'), new File([text], 'export.txt', { type: 'text/plain' }));
  return { db, user, upload };
}

const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });

describe('NutriDatabazeImport', () => {
  it('previews, asks for the version, and imports', async () => {
    const { db, user, upload } = setup();
    await upload(
      ndbExport([
        { ...FULL_ROW, 'FIBT [g]': 'tr', 'SUGAR [g]': '40', 'FASAT [g]': '-', 'NACL [g]': '-' },
        { ...FULL_ROW, OrigFdCd: '902', 'ENERC [kcal]': '' },
      ]),
    );
    await screen.findByRole('heading', { name: 'Preview: export.txt' });
    expect(screen.getByText('1 food: 1 new, 0 already in the library.')).toBeTruthy();
    expect(screen.getByText('1 value could not be read and will be saved as not known.')).toBeTruthy();
    expect(screen.getByText('2 values are not in the database (a dash or an empty cell) and will be saved as not known.')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Imported with a change (1)' })).toBeTruthy();
    expect(screen.getByText(/^Row 2: 901 .*sugars saved as not known$/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Not imported (1)' })).toBeTruthy();
    expect(screen.getByText(/^Row 3: 902 .*no energy in kcal$/)).toBeTruthy();
    expect(button('Import 1 food').disabled).toBe(true);
    expect(await db.foods.count()).toBe(0);

    await user.type(screen.getByLabelText('Database version'), '1.0');
    await user.click(button('Import 1 food'));
    expect((await screen.findByRole('status')).textContent).toBe('Added 1 food, updated 0; 0 already up to date.');
    expect(await db.foods.get('ndb-901')).toMatchObject({ name: 'Zkušební příšera, žlutá', sourceRef: { ndbVersion: '1.0' } });
  });

  it('a newer file says which foods it updates and which it leaves alone', async () => {
    const { db, user, upload } = setup();
    await applyNdbImport(db, [ndbFood('901'), ndbFood('902')], '1.0');
    await db.foods.update('ndb-902', { source: 'own', quality: 'assumed' });
    await upload(ndbExport([FULL_ROW, { ...FULL_ROW, OrigFdCd: '902' }]));
    expect(await screen.findByText('2 foods: 0 new, 1 already in the library.')).toBeTruthy();
    expect(screen.getByText(/because you changed their source to label or own estimate: Potravina 902\./)).toBeTruthy();
    await user.type(screen.getByLabelText('Database version'), '2.0');
    await user.click(button('Import 2 foods'));
    expect((await screen.findByRole('status')).textContent).toBe(
      'Added 0 foods, updated 1; 0 already up to date. Entries already logged stay as they are.',
    );
  });

  it('cancel writes nothing; another file is refused', async () => {
    const { db, user, upload } = setup();
    await upload(ndbExport([FULL_ROW]));
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('status').textContent).toBe('Import cancelled. Nothing was written.');
    await upload('Date,Weight\n2026-01-01,80\n');
    expect((await screen.findByText(/^Not a NutriDatabáze export/)).textContent).toContain('missing OrigFdCd');
    expect(await db.foods.count()).toBe(0);
  });
});
