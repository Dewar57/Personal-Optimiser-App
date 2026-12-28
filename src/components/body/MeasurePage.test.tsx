// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { clearUndoLine } from '../../app/undo.ts';
import { UndoLine } from '../../app/UndoLine.tsx';
import { newDay } from '../../storage/dayValues.ts';
import type { DayLog } from '../../storage/schema/dayLog.ts';
import type { BodyMeasurement } from '../../storage/schema/body.ts';
import { freshDb } from '../../test/db.ts';
import { tapeDay } from '../../test/logRefitFixtures.ts';
import { MeasurePage } from './MeasurePage.tsx';

const NOW = new Date('2026-12-28T07:00:00Z');
const TODAY = '2026-12-28';
const TZ = 'Europe/Prague';
const oldDay: DayLog = { ...newDay(tapeDay.date, TZ), waistCm: { value: 86, quality: 'measured', source: 'csv-import' } };

afterEach(() => {
  cleanup();
  act(clearUndoLine);
  window.location.hash = '';
});

async function setup({ day, measured, logs = [] }: { day?: string; measured?: BodyMeasurement; logs?: DayLog[] } = {}) {
  const db = freshDb();
  if (measured) await db.bodyMeasurements.put(measured);
  await db.dayLogs.bulkPut(logs);
  window.location.hash = `#/body/measure${day === undefined ? '' : `?day=${day}`}`;
  render(
    <>
      <MeasurePage db={db} now={NOW} timeZone={TZ} />
      <UndoLine />
    </>,
  );
  await screen.findByRole('button', { name: 'Save' });
  return { db, user: userEvent.setup(), stored: (date = TODAY) => db.bodyMeasurements.get(date) };
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const reading = (site: string, which: 'first' | 'second') => screen.getByRole<HTMLInputElement>('textbox', { name: `${site}, ${which} reading, cm` });
const noReading = (site: string, which: 'first' | 'second') => screen.queryByRole('textbox', { name: `${site}, ${which} reading, cm` });
const group = (name: string) => button(new RegExp(`^${name} \\d+ of \\d+$`));
const isOpen = (name: string) => group(name).getAttribute('aria-expanded') === 'true';

describe('the measuring form', () => {
  it('shows the waist, and the other sites folded in three groups that open with one tap', async () => {
    const { user } = await setup();
    expect(noReading('Waist', 'first')).not.toBeNull();
    expect(['Torso', 'Arms', 'Legs'].map((name) => [group(name).textContent, isOpen(name)])).toEqual([
      ['Torso 0 of 2', false],
      ['Arms 0 of 6', false],
      ['Legs 0 of 4', false],
    ]);
    expect(noReading('Calf, left', 'first')).toBeNull();
    await user.click(group('Legs'));
    expect(noReading('Calf, left', 'first')).not.toBeNull();
    expect(noReading('Calf, right', 'first')).not.toBeNull();
  });

  it('opens a group with values of that day', async () => {
    await setup({ day: tapeDay.date, measured: tapeDay });
    expect(isOpen('Arms')).toBe(true);
    expect(isOpen('Legs')).toBe(false);
    expect(reading('Upper arm, flexed, left', 'first').value).toBe('36.2');
    expect(reading('Waist', 'second').value).toBe('84.9');
    expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: /^Note/ }).value).toBe('nový metr');
  });

  it('shows the second field after the first, then the mean and the difference, and saves all with one button', async () => {
    const { user, stored } = await setup();
    expect(noReading('Waist', 'second')).toBeNull();
    await user.type(reading('Waist', 'first'), '84,5');
    expect(screen.queryByText(/^Mean/)).toBeNull();
    await user.type(reading('Waist', 'second'), '84,9');
    expect(screen.getByText('Mean 84.7 cm · difference 0.4 cm')).toBeTruthy();
    await user.click(group('Arms'));
    await user.type(reading('Upper arm, relaxed, left', 'first'), '35');
    await user.type(screen.getByRole('textbox', { name: /^Note/ }), 'nový metr');
    await user.click(button('Save'));
    await screen.findByText('Saved: measurements of 28.12.2026.');
    expect(await stored()).toEqual({
      date: TODAY,
      timeZone: TZ,
      note: 'nový metr',
      sites: {
        waist: { readingsCm: [84.5, 84.9], quality: 'measured', source: 'manual' },
        upperArmLeft: { readingsCm: [35], quality: 'measured', source: 'manual' },
      },
      schemaVersion: 1,
    });
  });

  it('asks to measure again only above the limit, clears both fields then, and never blocks saving', async () => {
    const { user, stored } = await setup();
    const again = () => screen.queryByRole('button', { name: /^Measure again\?/ });
    await user.type(reading('Waist', 'first'), '84');
    await user.type(reading('Waist', 'second'), '85');
    expect(again()).toBeNull();
    await user.type(reading('Waist', 'second'), '.1');
    expect(screen.getByText('More than 1.0 cm apart. Better take both readings again.')).toBeTruthy();
    await user.click(button('Save'));
    await waitFor(async () => {
      expect((await stored())?.sites.waist?.readingsCm).toEqual([84, 85.1]);
    });
    await user.click(button('Measure again? Waist'));
    expect(reading('Waist', 'first').value).toBe('');
    expect(document.activeElement).toBe(reading('Waist', 'first'));
    expect(noReading('Waist', 'second')).toBeNull();
    await user.click(group('Legs'));
    await user.type(reading('Calf, left', 'first'), '38');
    await user.type(reading('Calf, left', 'second'), '38.5');
    expect(again()).toBeNull();
    await user.clear(reading('Calf, left', 'second'));
    await user.type(reading('Calf, left', 'second'), '38.6');
    expect(screen.getByText(/^More than 0.5 cm apart/)).toBeTruthy();
  });

  it('opens the group of a wrong value, goes to its field and saves nothing', async () => {
    const { user, stored } = await setup();
    await user.type(reading('Waist', 'first'), '84');
    await user.click(group('Legs'));
    await user.type(reading('Calf, left', 'first'), '384');
    await user.click(group('Legs'));
    await user.click(button('Save'));
    expect((await screen.findByRole('alert')).textContent).toMatch(/at most 100 cm/);
    expect(document.activeElement).toBe(reading('Calf, left', 'first'));
    expect(await stored()).toBeUndefined();
    await user.type(reading('Calf, left', 'first'), '{Backspace}');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says that there is nothing to save, and that a note needs a reading', async () => {
    const { user, stored } = await setup();
    await user.click(button('Save'));
    expect(screen.getByText('Nothing to save yet.')).toBeTruthy();
    await user.type(screen.getByRole('textbox', { name: /^Note/ }), 'x');
    await user.click(button('Save'));
    expect(screen.getByRole('alert').textContent).toBe('A note needs at least one reading');
    expect(await stored()).toBeUndefined();
  });

  it('deletes the day when every field was emptied, with Undo', async () => {
    const only: BodyMeasurement = { date: TODAY, timeZone: TZ, sites: { waist: { readingsCm: [84], quality: 'measured', source: 'manual' } }, schemaVersion: 1 };
    const { user, stored } = await setup({ measured: only });
    await user.clear(reading('Waist', 'first'));
    await user.click(button('Save'));
    await screen.findByText('Deleted: measurements of 28.12.2026');
    expect(await stored()).toBeUndefined();
    await user.click(button('Undo'));
    await waitFor(() => {
      expect(reading('Waist', 'first').value).toBe('84');
    });
    expect(await stored()).toEqual(only);
  });

  it('labels the how-to and the frequency as conventions, with their level', async () => {
    const { user } = await setup();
    await user.click(button('About Waist'));
    const waist = within(screen.getByRole('dialog', { name: 'Waist' }));
    expect(waist.getByText(/^Halfway between the lowest rib/)).toBeTruthy();
    expect(waist.getByText('once a week')).toBeTruthy();
    expect(waist.getByText(/^Where, evidence unknown: A convention.*WHO report/)).toBeTruthy();
    expect(waist.getByText(/^How often, evidence unknown: A convention/)).toBeTruthy();
    await user.click(button('Close'));
    await user.click(group('Torso'));
    await user.click(button('About Chest'));
    expect(screen.getByText(/own choice: no protocol for it was read/)).toBeTruthy();
    expect(screen.getByText('every 2 to 4 weeks')).toBeTruthy();
  });
});

describe('an old waist from the day log', () => {
  it('is shown on its day only, and a new one wins while the old one stays stored', async () => {
    const { db, user, stored } = await setup({ day: tapeDay.date, logs: [oldDay] });
    expect(screen.getByText('Old entry: 86 cm')).toBeTruthy();
    expect(reading('Waist', 'first').value).toBe('');
    await user.type(reading('Waist', 'first'), '84');
    await user.click(button('Save'));
    await screen.findByText('The new waist of this day counts; this one is only kept.');
    expect((await stored(tapeDay.date))?.sites.waist?.readingsCm).toEqual([84]);
    expect(await db.dayLogs.get(tapeDay.date)).toEqual(oldDay);
  });

  it('is not on another day', async () => {
    await setup({ logs: [oldDay] });
    expect(screen.queryByText(/^Old entry/)).toBeNull();
  });
});

describe('leaving with unsaved values', () => {
  const question = () => screen.queryByRole('dialog', { name: 'Not saved yet' });
  const back = () => screen.getByRole('link', { name: 'Back to Body' });

  it('asks nothing when nothing changed', async () => {
    const { user } = await setup({ measured: { ...tapeDay, date: TODAY } });
    await user.click(back());
    expect(question()).toBeNull();
    expect(window.location.hash).toBe('#/body');
  });

  it('asks at ‹: back to the form keeps the values, leaving drops them', async () => {
    const { user, stored } = await setup();
    await user.type(reading('Waist', 'first'), '84');
    await user.click(back());
    expect(question()).not.toBeNull();
    await user.click(button('Back to the form'));
    expect(question()).toBeNull();
    expect(reading('Waist', 'first').value).toBe('84');
    expect(window.location.hash).toBe('#/body/measure');
    await user.click(back());
    await user.click(button('Leave without saving'));
    expect(window.location.hash).toBe('#/body');
    expect(await stored()).toBeUndefined();
  });

  it('saves and leaves with Save, and stays when a value is wrong', async () => {
    const { user, stored } = await setup();
    await user.type(reading('Waist', 'first'), '8');
    await user.click(back());
    await user.click(within(screen.getByRole('dialog', { name: 'Not saved yet' })).getByRole('button', { name: 'Save' }));
    await screen.findByRole('alert');
    expect(window.location.hash).toBe('#/body/measure');
    await user.type(reading('Waist', 'first'), '4');
    await user.click(back());
    await user.click(within(screen.getByRole('dialog', { name: 'Not saved yet' })).getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(window.location.hash).toBe('#/body');
    });
    expect((await stored())?.sites.waist?.readingsCm).toEqual([84]);
  });

  it('asks before another day, which then stands in the address', async () => {
    const { user } = await setup({ measured: tapeDay });
    await user.type(reading('Waist', 'first'), '84');
    const pick = (value: string) => {
      const day = screen.getByLabelText<HTMLInputElement>('Day', { selector: 'input' });
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(day, value);
        day.dispatchEvent(new Event('input', { bubbles: true }));
      });
    };
    pick(tapeDay.date);
    await user.click(button('Leave without saving'));
    await waitFor(() => {
      expect(reading('Waist', 'first').value).toBe('84.5');
    });
    expect(window.location.hash).toBe(`#/body/measure?day=${tapeDay.date}`);
    pick('2027-05-01');
    await waitFor(() => {
      expect(window.location.hash).toBe('#/body/measure');
    });
  });
});
