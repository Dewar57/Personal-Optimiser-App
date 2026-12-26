// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EnergyGoal } from '../../storage/schema/energyGoal.ts';
import { createSettingsRepo } from '../../storage/repos/settingsRepo.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../../storage/schema/settings.ts';
import { freshDb } from '../../test/db.ts';
import { SettingsScreen } from './SettingsScreen.tsx';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const TODAY = '2026-12-26';
// Already the 26th in Prague, still the 25th in UTC.
const NOW = new Date('2026-12-25T23:30:00Z');

async function setup(stored = DEFAULT_ENERGY_SETTINGS, changes: EnergyGoal[] = []) {
  const db = freshDb();
  const repo = createSettingsRepo(db);
  await repo.saveEnergy(stored);
  await db.energyGoals.bulkPut(changes);
  render(<SettingsScreen db={db} now={NOW} timeZone="Europe/Prague" />);
  await screen.findByRole('button', { name: 'Save goal' });
  return { db, repo, user: userEvent.setup() };
}

const target = () => screen.getByRole<HTMLSelectElement>('combobox', { name: /Daily target relative to TDEE/ });
const validFrom = () => screen.getByLabelText<HTMLInputElement>('Valid from');
const pickDate = (date: string) => fireEvent.change(validFrom(), { target: { value: date } });
const saveGoal = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('button', { name: 'Save goal' }));
const listed = () => within(screen.getByRole('list', { name: 'Goal changes' })).getAllByRole('listitem').map((li) => li.textContent);

describe('SettingsScreen', () => {
  it('labels goal presets in kcal/day and saves the choice', async () => {
    const { db, user } = await setup();
    expect(screen.getByRole('option', { name: 'Maintain: 0 kcal/day' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Lose: −550 kcal/day' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Gain: +275 kcal/day' })).toBeTruthy();
    expect(screen.queryByRole('option', { name: /kg\/week/ })).toBeNull();

    await user.selectOptions(target(), '-275');
    await saveGoal(user);
    await screen.findByText('Goal saved, valid from 26.12.2026.');
    expect(await db.energyGoals.toArray()).toEqual([
      { date: TODAY, goalOffsetKcal: -275, proteinGPerKgRange: [1.6, 2], schemaVersion: 1 },
    ]);
  });

  it('notes the kg/week figure for the chosen goal with its basis and evidence', async () => {
    const { user } = await setup({ ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: -550 });
    const note = screen.getByText(/kg\/week/).textContent;
    expect(note).toMatch(/≈ 0\.50 kg\/week loss at 7700 kcal\/kg, an approximation/);
    expect(note).toMatch(/not a forecast: water, glycogen and adaptation change it/);
    expect(note).toMatch(/Evidence low/);
    // Confidence is shown only where it differs from the evidence; for this Estimate both are low.
    expect(note).not.toMatch(/confidence/);

    await user.selectOptions(screen.getByRole('combobox', { name: /Daily target relative to TDEE/ }), '275');
    expect(screen.getByText(/kg\/week/).textContent).toMatch(/≈ 0\.25 kg\/week gain/);

    await user.selectOptions(screen.getByRole('combobox', { name: /Daily target relative to TDEE/ }), '0');
    expect(screen.queryByText(/kg\/week/)).toBeNull();
  });

  it('adds the note for a cut to the protein note only while the chosen goal is a cut', async () => {
    const { user } = await setup();
    const note = () => screen.getByText(/^Default 1\.6–2\.0 g\/kg/).textContent;
    const cutNote = 'individual variation. In a cut, aim for the upper part of the range (evidence: low).';
    expect(note()).toContain(cutNote);
    for (const goal of ['0', '275']) {
      await user.selectOptions(target(), goal);
      expect(note()).not.toContain('In a cut');
    }
    await user.selectOptions(target(), '-275');
    expect(note()).toContain(cutNote);
  });

  it('shows a goal that is not a preset', async () => {
    await setup({ ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: -400 });
    expect(screen.getByRole('option', { name: /−400 kcal\/day/ })).toBeTruthy();
  });

  it('saves an advanced override, badges it and resets it', async () => {
    const { repo, user } = await setup();
    expect(screen.queryByText('· custom config')).toBeNull();
    await user.click(screen.getByText(/Advanced energy settings/));
    await user.type(screen.getByRole('textbox', { name: /Calorie target app floor/ }), '1600');
    expect(screen.getByText(/· custom config/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Save advanced settings' }));
    await waitFor(async () => {
      expect((await repo.getEnergy()).legacyConfig).toEqual({ calFloor: 1600 });
    });

    await user.click(await screen.findByRole('button', { name: 'Reset to defaults' }));
    expect(screen.getByRole('status').textContent).toMatch(/Save to apply/);
    await user.click(screen.getByRole('button', { name: 'Save advanced settings' }));
    await waitFor(async () => {
      expect((await repo.getEnergy()).legacyConfig).toEqual({});
    });
  });

  it('labels the fat values as conventions and notes a value below the 0.8 g/kg minimum', async () => {
    const { user } = await setup();
    await user.click(screen.getByText(/Advanced energy settings/));
    expect(screen.queryByText(/Fat minimum/)).toBeNull();
    expect(screen.getAllByText(/Trenda default \(convention\)\. The 0\.8 g\/kg minimum is a nutritional constraint/)).toHaveLength(4);
    const field = screen.getByRole('textbox', { name: /Fat, bulk, rest day/ });
    const belowNote = () => screen.queryByText(/Below the 0\.8 g\/kg nutritional minimum/);
    expect(belowNote()).toBeNull();
    await user.type(field, '0.79');
    expect(belowNote()).toBeTruthy();
    await user.clear(field);
    await user.type(field, '0.8');
    expect(belowNote()).toBeNull();
    await user.clear(field);
    await user.type(field, '1.1');
    expect(belowNote()).toBeNull();
  });

  it('reports invalid input without saving', async () => {
    const { db, user } = await setup();
    const high = screen.getByRole('textbox', { name: 'to' });
    await user.clear(high);
    await user.type(high, '1,2');
    await saveGoal(user);
    expect((await screen.findByRole('alert')).textContent).toBe('protein range must be ascending');
    expect(await db.energyGoals.count()).toBe(0);
  });
});

describe('Goals and body weight', () => {
  const options = () => within(target()).getAllByRole('option').map((o) => o.textContent);
  const weigh = (db: Awaited<ReturnType<typeof setup>>['db'], value: number) =>
    act(() =>
      db.dayLogs.put({
        date: '2026-12-24',
        timeZone: 'Europe/Prague',
        weightKg: { value, quality: 'measured', source: 'manual' },
        intakeKcal: { value: null, source: 'missing' },
        isTrainingDay: null,
        schemaVersion: 1,
      }),
    );

  it('lists only goals up to 1 % loss or 0.5 % gain, each with its share of the weight', async () => {
    const { db } = await setup();
    expect(options()).toHaveLength(7);
    expect(screen.getByText(/No weight logged yet, so the list also has goals that may be too fast/)).toBeTruthy();
    await weigh(db, 80);
    await screen.findByText(/^Listed are goals up to 1 % loss or 0\.5 % gain of body weight per week\. Evidence low/);
    expect(options()).toEqual([
      'Maintain: 0 kcal/day',
      'Lose: −275 kcal/day (≈ 0.3 %/week)',
      'Lose: −550 kcal/day (≈ 0.6 %/week)',
      'Lose: −825 kcal/day (≈ 0.9 %/week)',
      'Gain: +275 kcal/day (≈ 0.3 %/week)',
    ]);
    expect(screen.getByText(/≈ 0\.50 kg\/week loss \(0\.6 % of your trend weight, 80\.0 kg on 24\.12\.2026\) at 7700/)).toBeTruthy();
    expect(screen.queryByRole('note')).toBeNull();
  });

  it('keeps a saved goal that is too fast, and says so', async () => {
    const { db, user } = await setup({ ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: -1100 });
    await weigh(db, 82);
    expect((await screen.findByRole('note')).textContent).toMatch(/^Faster than 1 % loss of body weight per week/);
    expect(target().value).toBe('-1100');
    await user.selectOptions(target(), '-550');
    expect(screen.queryByRole('note')).toBeNull();
    // Still there to go back to.
    expect(options()).toContain('Lose: −1,100 kcal/day (≈ 1.2 %/week)');
  });
});

describe('Dated goals', () => {
  const cut = DEFAULT_ENERGY_SETTINGS;
  const change = (date: string, goalOffsetKcal: number): EnergyGoal => ({ date, goalOffsetKcal, proteinGPerKgRange: [1.6, 2], schemaVersion: 1 });

  it('never writes the goal into the settings, whatever is saved', async () => {
    const { db, repo, user } = await setup();
    await user.selectOptions(target(), '275');
    await saveGoal(user);
    await screen.findByText(/^Goal saved/);
    await user.type(screen.getByRole('textbox', { name: /Calorie target app floor/ }), '1600');
    await user.click(screen.getByRole('button', { name: 'Save advanced settings' }));
    await screen.findByText('Advanced settings saved.');
    expect(await repo.getEnergy()).toEqual({ ...cut, legacyConfig: { calFloor: 1600 } });
    expect(await db.energyGoals.count()).toBe(1);
  });

  it('starts with the goal of today and says that no change is known', async () => {
    const { db, user } = await setup();
    expect(validFrom().value).toBe(TODAY);
    expect(target().value).toBe('-550');
    expect(screen.getByText(/No change yet\. Lose: −550 kcal\/day · protein 1\.6–2\.0 g\/kg counts for every day.*\(assumed\)/)).toBeTruthy();
    await saveGoal(user);
    await screen.findByText('Nothing to save: 26.12.2026 already has this goal.');
    expect(await db.energyGoals.count()).toBe(0);
  });

  it('lists the changes newest first, and the goal before them as assumed', async () => {
    await setup(cut, [change('2026-11-01', -275), change('2026-12-20', 0)]);
    expect(target().value).toBe('0');
    expect(listed()).toEqual([
      expect.stringMatching(/^From 20\.12\.2026 Maintain: 0 kcal\/day/),
      expect.stringMatching(/^From 01\.11\.2026 Lose: −275 kcal\/day/),
      expect.stringMatching(/^Before 01\.11\.2026 Lose: −550 kcal\/day.*Assumed/),
    ]);
  });

  it('replaces the change of the same day', async () => {
    const { db, user } = await setup();
    for (const goal of ['0', '275']) {
      await user.selectOptions(target(), goal);
      await saveGoal(user);
      await waitFor(async () => {
        expect((await db.energyGoals.toArray()).map((g) => String(g.goalOffsetKcal))).toEqual([goal]);
      });
      await waitFor(() => {
        expect(listed()).toHaveLength(2);
      });
    }
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('takes an earlier start date, which holds until the next change', async () => {
    const { db, user } = await setup(cut, [change('2026-12-20', 0)]);
    pickDate('2026-12-10');
    // The goal of that day, not today's.
    expect(target().value).toBe('-550');
    expect(screen.getByText(/It holds to 19\.12\.2026, because the next change is from 20\.12\.2026/)).toBeTruthy();
    await user.selectOptions(target(), '-275');
    await saveGoal(user);
    await screen.findByText('Goal saved, valid from 10.12.2026 to 19.12.2026.');
    expect(await db.energyGoals.toArray()).toEqual([change('2026-12-10', -275), change('2026-12-20', 0)]);
    // Back to today and its goal.
    await waitFor(() => {
      expect([validFrom().value, target().value]).toEqual([TODAY, '0']);
    });
  });

  it('refuses a start date in the future', async () => {
    const { db, user } = await setup();
    expect(validFrom().max).toBe(TODAY);
    pickDate('2026-12-27');
    await user.selectOptions(target(), '0');
    await saveGoal(user);
    expect((await screen.findByRole('alert')).textContent).toMatch(/not in the future/);
    expect(await db.energyGoals.count()).toBe(0);
  });

  it('deletes a change once confirmed; the last one leaves the goal in the settings', async () => {
    const { db, user } = await setup(cut, [change('2026-12-20', 0)]);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true);
    const button = screen.getByRole('button', { name: 'Delete the goal from 20.12.2026' });
    await user.click(button);
    expect(await db.energyGoals.count()).toBe(1);
    await user.click(button);
    await screen.findByText('Goal from 20.12.2026 deleted.');
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(await db.energyGoals.count()).toBe(0);
    await waitFor(() => {
      expect(target().value).toBe('-550');
    });
  });

  it('keeps typed text over a delete here, and then saves without blaming another device', async () => {
    const { db, user } = await setup(cut, [change(TODAY, 0)]);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await user.selectOptions(target(), '275');
    await user.click(screen.getByRole('button', { name: 'Delete the goal from 26.12.2026' }));
    await screen.findByText(/deleted\.$/);
    expect(target().value).toBe('275');
    await saveGoal(user);
    await screen.findByText(/^Goal saved/);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await db.energyGoals.toArray()).toEqual([change(TODAY, 275)]);
  });

  it('does not write an old goal back when one arrives while the protein is being typed', async () => {
    const { db, user } = await setup();
    const low = screen.getByRole('textbox', { name: 'From' });
    await user.clear(low);
    await user.type(low, '1,8');
    // Made yesterday on another device, synced only now.
    await act(() => db.energyGoals.put(change('2026-12-25', 0)));
    await waitFor(() => {
      expect(target().value).toBe('0');
    });
    await saveGoal(user);
    await screen.findByText(/^Goal saved/);
    expect(await db.energyGoals.get(TODAY)).toEqual({ ...change(TODAY, 0), proteinGPerKgRange: [1.8, 2] });
  });
});

describe('Strength settings', () => {
  it('saves effort input, a 1.25 kg load step and the default rest', async () => {
    const { repo, user } = await setup();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Effort input' }), 'rpe');
    await user.selectOptions(screen.getByRole('combobox', { name: /Load step/ }), '1.25');
    const rest = screen.getByRole('textbox', { name: /Default rest/ });
    await user.clear(rest);
    await user.type(rest, '150');
    await user.click(screen.getByRole('button', { name: 'Save strength settings' }));
    await screen.findByText('Strength settings saved.');
    expect(await repo.getStrength()).toMatchObject({ effortInput: 'rpe', loadStepKg: 1.25, defaultRestSec: 150, hardSetMaxRir: 4 });
  });

  it('rejects a rest that is out of range and saves nothing', async () => {
    const { repo, user } = await setup();
    const rest = screen.getByRole('textbox', { name: /Default rest/ });
    await user.clear(rest);
    await user.type(rest, '5');
    await user.click(screen.getByRole('button', { name: 'Save strength settings' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/defaultRestSec/);
    await waitFor(async () => {
      expect((await repo.getStrength()).defaultRestSec).toBe(120);
    });
  });
});
