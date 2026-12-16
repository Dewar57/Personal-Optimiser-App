// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { createSettingsRepo } from '../../storage/repos/settingsRepo.ts';
import { DEFAULT_ENERGY_SETTINGS } from '../../storage/schema/settings.ts';
import { freshDb } from '../../test/db.ts';
import { SettingsScreen } from './SettingsScreen.tsx';

afterEach(cleanup);

async function setup(stored = DEFAULT_ENERGY_SETTINGS) {
  const db = freshDb();
  const repo = createSettingsRepo(db);
  await repo.saveEnergy(stored);
  render(<SettingsScreen db={db} />);
  await screen.findByRole('button', { name: 'Save settings' });
  return { repo, user: userEvent.setup() };
}

describe('SettingsScreen', () => {
  it('labels goal presets with approximate kg per week and saves the choice', async () => {
    const { repo, user } = await setup();
    const select = screen.getByRole('combobox', { name: /Daily target relative to TDEE/ });
    expect(screen.getByRole('option', { name: 'Lose ≈ 0.50 kg/week (−550 kcal/day)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Gain ≈ 0.25 kg/week (+275 kcal/day)' })).toBeTruthy();
    expect(screen.getByText(/assume 7700 kcal per kg of body weight. That is an approximation/)).toBeTruthy();

    await user.selectOptions(select, '-275');
    await user.click(screen.getByRole('button', { name: 'Save settings' }));
    await screen.findByText('Settings saved.');
    expect((await repo.getEnergy()).goalOffsetKcal).toBe(-275);
  });

  it('shows a goal that is not a preset', async () => {
    await setup({ ...DEFAULT_ENERGY_SETTINGS, goalOffsetKcal: -400 });
    expect(screen.getByRole('option', { name: /−400 kcal\/day/ })).toBeTruthy();
  });

  it('saves an advanced override, badges it and resets it', async () => {
    const { repo, user } = await setup();
    expect(screen.queryByText('· custom config')).toBeNull();
    await user.click(screen.getByText(/Advanced energy settings/));
    await user.type(screen.getByRole('textbox', { name: /Calorie target minimum/ }), '1600');
    expect(screen.getByText(/· custom config/)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Save settings' }));
    await waitFor(async () => {
      expect((await repo.getEnergy()).legacyConfig).toEqual({ calFloor: 1600 });
    });

    await user.click(await screen.findByRole('button', { name: 'Reset to defaults' }));
    expect(screen.getByRole('status').textContent).toMatch(/Save to apply/);
    await user.click(screen.getByRole('button', { name: 'Save settings' }));
    await waitFor(async () => {
      expect((await repo.getEnergy()).legacyConfig).toEqual({});
    });
  });

  it('reports invalid input without saving', async () => {
    const { repo, user } = await setup();
    const high = screen.getByRole('textbox', { name: 'to' });
    await user.clear(high);
    await user.type(high, '1,2');
    await user.click(screen.getByRole('button', { name: 'Save settings' }));
    expect((await screen.findByRole('alert')).textContent).toBe('protein range must be ascending');
    expect((await repo.getEnergy()).proteinGPerKgRange).toEqual([1.6, 2.0]);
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
